package app.secondlook.guard.ui

import android.content.ActivityNotFoundException
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.widget.Toast
import androidx.browser.customtabs.CustomTabsIntent
import androidx.core.net.toUri

/**
 * Opens a link in a real browser. SecondLook may itself be the default browser, so
 * the target package is chosen explicitly to avoid sending the link back to us.
 */
object Browser {
    private val preferred = listOf("com.android.chrome", "com.sec.android.app.sbrowser", "org.mozilla.firefox", "com.microsoft.emmx", "com.brave.browser")

    fun pickPackage(context: Context): String? {
        val probe = Intent(Intent.ACTION_VIEW, "https://example.com".toUri()).addCategory(Intent.CATEGORY_BROWSABLE)
        val candidates = context.packageManager
            .queryIntentActivities(probe, PackageManager.MATCH_ALL)
            .map { it.activityInfo.packageName }
            .filter { it != context.packageName }
            .distinct()
        return preferred.firstOrNull { it in candidates } ?: candidates.firstOrNull()
    }

    fun open(context: Context, url: String) {
        val uri = url.toUri()
        if (uri.scheme != "https" && uri.scheme != "http") return
        val pkg = pickPackage(context)
        if (pkg == null) {
            Toast.makeText(context, "No other browser is installed to open this link.", Toast.LENGTH_LONG).show()
            return
        }
        try {
            val tabs = CustomTabsIntent.Builder().setShowTitle(true).build()
            tabs.intent.setPackage(pkg)
            tabs.intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            tabs.launchUrl(context, uri)
        } catch (_: ActivityNotFoundException) {
            val fallback = Intent(Intent.ACTION_VIEW, uri).setPackage(pkg).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            runCatching { context.startActivity(fallback) }
        }
    }
}
