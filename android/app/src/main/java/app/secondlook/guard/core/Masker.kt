package app.secondlook.guard.core

/**
 * Hides OTPs, card numbers, Aadhaar and PAN numbers before any text leaves the
 * phone. Mirrors web/src/lib/analysis/mask.ts and keeps the text length unchanged.
 */
object Masker {
    private const val MASK = '•'

    private val card = Regex("""\b(?:\d[ -]?){12,18}\d\b""")
    private val aadhaarGrouped = Regex("""\b[2-9]\d{3}[ -]\d{4}[ -]\d{4}\b""")
    private val aadhaarKeyword = Regex("""\b(aadhaa?r|uid)(\D{0,15})([2-9]\d{11})\b""", RegexOption.IGNORE_CASE)
    private val pan = Regex("""\b[A-Z]{5}\d{4}[A-Z]\b""")
    private val codeAfterKeyword = Regex(
        """\b(otp|one[- ]time (?:password|code)|verification code|security code|passcode|m?pin|cvv|code)\b([^\d\n]{0,25})(\d{3,8})\b""",
        RegexOption.IGNORE_CASE,
    )
    private val codeBeforeKeyword = Regex(
        """\b(\d{4,8})(\s+is\s+(?:your|the)\s+(?:otp|one[- ]time|verification|login|security)\b)""",
        RegexOption.IGNORE_CASE,
    )

    data class Result(val text: String, val count: Int)

    fun mask(input: String): Result {
        var count = 0
        var text = input

        text = card.replace(text) { m ->
            val digits = m.value.filter(Char::isDigit)
            if (digits.length in 13..19 && luhn(digits)) {
                count++
                maskDigits(m.value, keepLast = 4)
            } else {
                m.value
            }
        }
        text = aadhaarGrouped.replace(text) { count++; maskDigits(it.value, keepLast = 4) }
        text = aadhaarKeyword.replace(text) {
            count++
            it.groupValues[1] + it.groupValues[2] + maskDigits(it.groupValues[3], keepLast = 4)
        }
        text = pan.replace(text) {
            count++
            it.value.take(2) + MASK.toString().repeat(it.value.length - 3) + it.value.last()
        }
        text = codeAfterKeyword.replace(text) {
            count++
            it.groupValues[1] + it.groupValues[2] + MASK.toString().repeat(it.groupValues[3].length)
        }
        text = codeBeforeKeyword.replace(text) {
            count++
            MASK.toString().repeat(it.groupValues[1].length) + it.groupValues[2]
        }
        return Result(text, count)
    }

    private fun maskDigits(value: String, keepLast: Int): String {
        val total = value.count(Char::isDigit)
        var seen = 0
        return buildString {
            for (c in value) {
                if (c.isDigit()) {
                    seen++
                    append(if (seen > total - keepLast) c else MASK)
                } else {
                    append(c)
                }
            }
        }
    }

    internal fun luhn(digits: String): Boolean {
        var sum = 0
        var double = false
        for (i in digits.indices.reversed()) {
            var n = digits[i] - '0'
            if (double) {
                n *= 2
                if (n > 9) n -= 9
            }
            sum += n
            double = !double
        }
        return sum % 10 == 0
    }
}
