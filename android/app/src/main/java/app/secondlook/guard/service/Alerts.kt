package app.secondlook.guard.service

import android.Manifest
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import app.secondlook.guard.SecondLookApp
import app.secondlook.guard.R
import app.secondlook.guard.data.HistoryItem
import app.secondlook.guard.ui.CheckActivity

/** Posts the warning a user sees when a scam message arrives. */
object Alerts {
    fun canPost(context: Context): Boolean =
        Build.VERSION.SDK_INT < 33 ||
            ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    fun warn(context: Context, item: HistoryItem) {
        if (!canPost(context)) return
        val r = item.result
        val open = Intent(context, CheckActivity::class.java)
            .putExtra(CheckActivity.EXTRA_HISTORY_ID, item.id)
            .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP)
        val pending = PendingIntent.getActivity(
            context,
            item.id.hashCode(),
            open,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE,
        )
        val headline = if (r.isDangerous) "Likely scam in ${item.app}" else "Be careful: message in ${item.app}"
        val reasons = r.topReasons(3)
        val big = buildString {
            append(r.scamType).append(" · risk ").append(r.score).append("/100")
            reasons.forEach { append("\n• ").append(it) }
            append("\nTap to see why and what to do.")
        }
        val notification = NotificationCompat.Builder(context, SecondLookApp.CHANNEL_ALERTS)
            .setSmallIcon(R.drawable.ic_stat_shield)
            .setColor(if (r.isDangerous) 0xFFC8371F.toInt() else 0xFFB86E00.toInt())
            .setContentTitle(headline)
            .setContentText(reasons.firstOrNull() ?: r.scamType)
            .setStyle(NotificationCompat.BigTextStyle().bigText(big))
            .setCategory(NotificationCompat.CATEGORY_RECOMMENDATION)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
            .setContentIntent(pending)
            .setAutoCancel(true)
            .build()
        try {
            NotificationManagerCompat.from(context).notify(item.id.hashCode(), notification)
        } catch (_: SecurityException) {
            // Permission revoked between the check and the call; nothing else to do.
        }
    }
}
