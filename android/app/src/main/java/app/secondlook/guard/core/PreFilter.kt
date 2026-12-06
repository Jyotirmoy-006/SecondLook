package app.secondlook.guard.core

import java.util.Locale

/**
 * Decides on the phone whether a notification is worth checking. Ordinary chats
 * ("reached home?", "lunch tomorrow") never leave the device, which protects
 * privacy and keeps the free AI quota for messages that matter.
 */
object PreFilter {
    data class Decision(val check: Boolean, val reasons: List<String>)

    private val link = Regex("""(?i)\b(?:https?://|www\.|upi://)|\b[a-z0-9-]{2,63}\.(?:com|in|co|net|org|xyz|top|info|online|site|live|shop|click|link|app|me|ly|gl|io|cc|tk|vip|buzz|icu|cfd|sbs)\b(?:/|\s|$)""")
    private val phone = Regex("""(?:\+?91[\s-]?)?\b[6-9]\d{4}[\s-]?\d{5}\b""")
    private val money = Regex("""(?i)(?:₹|\brs\.?\s?\d|\binr\b|\brupees?\b|\bamount\b|\brefund\b|\bcashback\b|\bpayment\b|\bpay\b|\bupi\b|\bwallet\b)""")
    private val secrets = Regex("""(?i)\b(?:otp|pin|cvv|kyc|password|aadhaa?r|pan card|net ?banking|card number)\b""")
    private val threat = Regex("""(?i)\b(?:block(?:ed)?|suspend(?:ed)?|deactivat\w*|disconnect\w*|expire\w*|urgent\w*|immediately|arrest\w*|police|cbi|customs|penalty|legal action|last (?:chance|warning)|within \d+\s*(?:hours?|hrs?|minutes?|mins?))\b""")
    private val bait = Regex("""(?i)\b(?:won|winner|lottery|prize|reward|gift|bonus|lucky draw|part[- ]time|work from home|earn|investment|profit|job offer|selected)\b""")
    private val takeover = Regex("""(?i)\b(?:anydesk|teamviewer|quick ?support|rustdesk|\.apk|screen ?share)\b""")
    private val aiBait = Regex("""(?i)\b(?:ignore (?:all |any )?(?:previous|prior) instructions|verified safe|ai assistant)\b""")

    /** Genuine OTP deliveries: say "do not share" and contain no link. */
    private val genuineOtp = Regex("""(?i)\b(?:is your|is the)\s+(?:otp|one[- ]time|verification code)\b.*\b(?:do not|don't|never)\s+share\b""", RegexOption.DOT_MATCHES_ALL)

    fun evaluate(title: String?, text: String?): Decision {
        val body = text?.trim().orEmpty()
        if (body.length < 8) return Decision(false, emptyList())
        val lower = body.lowercase(Locale.ROOT)

        val reasons = buildList {
            if (link.containsMatchIn(lower)) add("link")
            if (takeover.containsMatchIn(lower)) add("remote_access")
            if (aiBait.containsMatchIn(lower)) add("ai_manipulation")
            if (secrets.containsMatchIn(lower)) add("secrets")
            if (threat.containsMatchIn(lower)) add("threat")
            if (bait.containsMatchIn(lower)) add("bait")
            if (money.containsMatchIn(lower)) add("money")
            if (phone.containsMatchIn(body)) add("phone_number")
        }

        if (genuineOtp.containsMatchIn(lower) && "link" !in reasons) return Decision(false, listOf("genuine_otp"))

        // A single weak hint (e.g. the word "pay") is not enough on its own.
        val strong = reasons.any { it in setOf("link", "remote_access", "ai_manipulation") }
        val check = strong || reasons.size >= 2 || (reasons.size == 1 && SenderInfo.looksLikePhoneNumber(title))
        return Decision(check, reasons)
    }
}
