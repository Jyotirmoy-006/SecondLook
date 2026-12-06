package app.secondlook.guard.core

object SenderInfo {
    private val phoneTitle = Regex("""^\+?[\d\s()\-]{8,18}$""")

    /**
     * Messaging apps show the contact name for saved contacts and the raw number
     * for strangers, so a number as the notification title means "unknown sender".
     */
    fun looksLikePhoneNumber(title: String?): Boolean {
        val t = title?.trim()?.removePrefix("~")?.trim() ?: return false
        return phoneTitle.matches(t) && t.count(Char::isDigit) >= 8
    }
}
