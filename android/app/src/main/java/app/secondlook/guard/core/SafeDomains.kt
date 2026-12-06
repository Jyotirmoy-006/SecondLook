package app.secondlook.guard.core

import java.util.Locale

/**
 * Domains Link Guard opens instantly without a network check. Matching is exact
 * or by a real subdomain, so "fakehdfcbank.com" and "hdfcbank.com.evil.top" never match.
 */
object SafeDomains {
    private val trusted = setOf(
        "google.com", "google.co.in", "youtube.com", "youtu.be", "gmail.com", "android.com",
        "wikipedia.org", "whatsapp.com", "instagram.com", "facebook.com", "x.com", "linkedin.com",
        "microsoft.com", "live.com", "apple.com",
        "sbi.co.in", "onlinesbi.sbi", "hdfcbank.com", "icicibank.com", "axisbank.com", "kotak.com",
        "paytm.com", "phonepe.com", "npci.org.in", "rbi.org.in",
        "amazon.in", "amazon.com", "flipkart.com", "myntra.com", "irctc.co.in",
        "gov.in", "nic.in",
    )

    /** Trusted companies that host pages anyone can create, so links there are always checked. */
    private val userContent = setOf(
        "sites.google.com", "docs.google.com", "forms.google.com", "drive.google.com",
        "script.google.com", "storage.googleapis.com", "web.whatsapp.com", "wa.me",
        "onedrive.live.com", "forms.office.com", "sway.office.com",
    )

    fun isTrusted(host: String?): Boolean {
        val h = host?.lowercase(Locale.ROOT)?.trimEnd('.') ?: return false
        if (h.isEmpty() || h.any { it.code > 127 } || h.startsWith("xn--") || h.contains(".xn--")) return false
        if (userContent.any { h == it || h.endsWith(".$it") }) return false
        return trusted.any { h == it || h.endsWith(".$it") }
    }
}
