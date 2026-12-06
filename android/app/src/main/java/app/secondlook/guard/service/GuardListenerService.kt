package app.secondlook.guard.service

import android.app.Notification
import android.content.pm.PackageManager
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification
import android.util.Log
import androidx.core.app.NotificationCompat
import app.secondlook.guard.SecondLookApp
import app.secondlook.guard.core.Masker
import app.secondlook.guard.core.PreFilter
import app.secondlook.guard.core.SenderInfo
import app.secondlook.guard.core.TtlCache
import app.secondlook.guard.data.HistoryItem
import app.secondlook.guard.net.ApiResult
import app.secondlook.guard.net.Source
import kotlinx.coroutines.CoroutineExceptionHandler
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Semaphore
import kotlinx.coroutines.sync.withPermit
import java.security.MessageDigest

/**
 * Reads notification previews from the apps the user picked. Messages that the
 * on-device pre-filter considers ordinary are dropped immediately and never sent.
 */
class GuardListenerService : NotificationListenerService() {
    // A failed check must never take the listener down with it.
    private val scope = CoroutineScope(
        SupervisorJob() + Dispatchers.IO + CoroutineExceptionHandler { _, e -> Log.w(TAG, "check failed: ${e.javaClass.simpleName}") },
    )
    private val inFlight = Semaphore(2)
    private val seen = TtlCache<String, Boolean>(maxEntries = 300, ttlMillis = 15 * 60_000L)
    private val budget = RateBudget(maxPerWindow = 10, windowMillis = 60_000L)

    private val store get() = (application as SecondLookApp).store

    override fun onNotificationPosted(sbn: StatusBarNotification) {
        val store = store
        if (!store.protectionOn || !store.consentGiven) return
        if (sbn.packageName == packageName || sbn.packageName !in store.watchedPackages) return
        val n = sbn.notification
        if (sbn.isOngoing || n.flags and Notification.FLAG_GROUP_SUMMARY != 0) return

        val (title, text) = extract(n) ?: return
        val decision = PreFilter.evaluate(title, text)
        if (!decision.check) return
        if (!seen.firstSeen(hash(sbn.packageName + "\u0000" + title + "\u0000" + text), true)) return
        if (!budget.tryAcquire()) return

        val masked = Masker.mask(text).text
        val appName = appLabel(sbn.packageName)
        val unknownSender = SenderInfo.looksLikePhoneNumber(title)
        // Saved contact names stay on the phone; only an unknown number is sent,
        // because "a bank writing from a mobile number" is itself a scam signal.
        val source = Source(
            app = appName.take(80),
            sender = if (unknownSender) title?.trim()?.take(40) else null,
            senderKnown = if (unknownSender) false else null,
        )

        scope.launch {
            inFlight.withPermit {
                when (val res = store.api().checkText(masked, source, store.language)) {
                    is ApiResult.Ok -> {
                        val item = HistoryItem(
                            id = hash(sbn.key + sbn.postTime).take(16),
                            at = System.currentTimeMillis(),
                            app = appName,
                            preview = masked.take(160),
                            result = res.result,
                        )
                        store.addHistory(item)
                        if (!res.result.isSafe) Alerts.warn(this@GuardListenerService, item)
                    }
                    is ApiResult.Failed -> Log.i(TAG, "check skipped: ${res.retryable}")
                }
            }
        }
    }

    override fun onDestroy() {
        scope.cancel()
        super.onDestroy()
    }

    /** Title and the newest message text. Handles WhatsApp/Messages "MessagingStyle". */
    private fun extract(n: Notification): Pair<String?, String>? {
        val extras = n.extras ?: return null
        val messaging = NotificationCompat.MessagingStyle.extractMessagingStyleFromNotification(n)
        val last = messaging?.messages?.lastOrNull()
        val title = (last?.person?.name ?: extras.getCharSequence(Notification.EXTRA_TITLE))?.toString()
        val text = (last?.text
            ?: extras.getCharSequence(Notification.EXTRA_BIG_TEXT)
            ?: extras.getCharSequence(Notification.EXTRA_TEXT))?.toString()?.trim()
        if (text.isNullOrEmpty()) return null
        return title to text.take(4000)
    }

    private fun appLabel(pkg: String): String = try {
        packageManager.getApplicationLabel(packageManager.getApplicationInfo(pkg, 0)).toString()
    } catch (_: PackageManager.NameNotFoundException) {
        pkg
    }

    private fun hash(s: String): String =
        MessageDigest.getInstance("SHA-256").digest(s.toByteArray()).joinToString("") { "%02x".format(it) }

    companion object {
        private const val TAG = "SecondLookGuard"
    }
}

/** Caps how many checks the phone sends per minute, so a notification storm cannot drain the quota. */
class RateBudget(private val maxPerWindow: Int, private val windowMillis: Long, private val clock: () -> Long = System::currentTimeMillis) {
    private val times = ArrayDeque<Long>()

    @Synchronized
    fun tryAcquire(): Boolean {
        val now = clock()
        while (times.isNotEmpty() && now - times.first() >= windowMillis) times.removeFirst()
        if (times.size >= maxPerWindow) return false
        times.addLast(now)
        return true
    }
}
