package app.secondlook.guard.core

import okhttp3.HttpUrl
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull

/**
 * A link that Link Guard is about to open, parsed the way a browser parses it.
 *
 * android.net.Uri and browsers disagree on some inputs: for
 * "https://evil.com\@google.com/" Uri reports host google.com while Chrome
 * loads evil.com. OkHttp's HttpUrl follows the WHATWG URL rules browsers use,
 * and the re-serialized [url] is what gets checked and opened, so the host that
 * was judged is the host that loads.
 */
class LinkTarget private constructor(private val parsed: HttpUrl) {
    val url: String = parsed.toString()
    val host: String = parsed.host

    /** True only when the link may skip the network check. */
    val canSkipCheck: Boolean
        get() = parsed.username.isEmpty() && parsed.password.isEmpty() && !looksLikeRedirect() && SafeDomains.isTrusted(host)

    /** Trusted sites with open redirects (google.com/url?q=…, l.facebook.com/l.php?u=…) can forward anywhere. */
    private fun looksLikeRedirect(): Boolean {
        val path = parsed.encodedPath.lowercase()
        if (REDIRECT_PATHS.any { path == it || path.startsWith("$it/") }) return true
        if (parsed.host.startsWith("l.") || parsed.host.startsWith("lm.")) return true
        return (0 until parsed.querySize).any { i ->
            val value = parsed.queryParameterValue(i)?.lowercase() ?: return@any false
            "http:" in value || "https:" in value || value.startsWith("//") || value.startsWith("www.")
        }
    }

    companion object {
        private val REDIRECT_PATHS = listOf("/url", "/redirect", "/redir", "/l.php", "/aclk", "/link", "/out", "/away")

        /** Returns null for anything that is not a well-formed http(s) link. */
        fun parse(raw: String?): LinkTarget? {
            val text = raw?.trim() ?: return null
            if (text.isEmpty() || text.length > 4000) return null
            val parsed = text.toHttpUrlOrNull() ?: return null
            return LinkTarget(parsed)
        }
    }
}
