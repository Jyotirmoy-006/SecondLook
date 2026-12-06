package app.secondlook.guard.core

import app.secondlook.guard.service.RateBudget
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class MaskerTest {
    @Test fun masksOtpAndKeepsLength() {
        val input = "Your OTP is 482913 for login"
        val r = Masker.mask(input)
        assertFalse(r.text.contains("482913"))
        assertEquals(input.length, r.text.length)
        assertEquals(1, r.count)
    }

    @Test fun masksCodeBeforeKeyword() {
        assertFalse(Masker.mask("556677 is your OTP").text.contains("556677"))
    }

    @Test fun masksLuhnValidCardButKeepsLastFour() {
        val r = Masker.mask("Card 4111 1111 1111 1111 blocked").text
        assertTrue(r.contains("1111 blocked"))
        assertFalse(r.contains("4111 1111"))
    }

    @Test fun keepsPhoneNumbers() {
        assertTrue(Masker.mask("Call 9876543210 now").text.contains("9876543210"))
    }

    @Test fun masksAadhaarAndPan() {
        assertFalse(Masker.mask("Aadhaar 2345 6789 0123").text.contains("2345 6789"))
        assertFalse(Masker.mask("PAN ABCDE1234F").text.contains("ABCDE1234F"))
    }

    @Test fun luhn() {
        assertTrue(Masker.luhn("4111111111111111"))
        assertFalse(Masker.luhn("4111111111111112"))
    }
}

class PreFilterTest {
    @Test fun ignoresOrdinaryChats() {
        listOf("Reached home?", "Are we still on for lunch tomorrow?", "Happy birthday beta!", "ok").forEach {
            assertFalse(it, PreFilter.evaluate("Amma", it).check)
        }
    }

    @Test fun ignoresGenuineOtpDeliveries() {
        val d = PreFilter.evaluate("AX-HDFCBK", "123456 is your OTP for login. Do not share it with anyone. -HDFC Bank")
        assertFalse(d.check)
    }

    @Test fun checksMessagesWithLinks() {
        assertTrue(PreFilter.evaluate("Mom", "check this out bit.ly/abc").check)
        assertTrue(PreFilter.evaluate("x", "Update now at sbi-kyc.top/login").check)
    }

    @Test fun checksTypicalScams() {
        assertTrue(PreFilter.evaluate("VM-ALERTS", "Your account will be blocked today, update KYC immediately").check)
        assertTrue(PreFilter.evaluate("Priya", "Part time job, earn ₹3000 daily from home").check)
        assertTrue(PreFilter.evaluate("Support", "Please install AnyDesk so we can help").check)
    }

    @Test fun oneWeakHintIsEnoughOnlyFromStrangers() {
        assertFalse(PreFilter.evaluate("Ravi", "please pay me back tomorrow").check)
        assertTrue(PreFilter.evaluate("+91 98765 43210", "please pay the amount today").check)
    }
}

class SenderInfoTest {
    @Test fun detectsNumbersAsUnknownSenders() {
        assertTrue(SenderInfo.looksLikePhoneNumber("+91 98765 43210"))
        assertTrue(SenderInfo.looksLikePhoneNumber("~ 9876543210"))
        assertFalse(SenderInfo.looksLikePhoneNumber("Amma"))
        assertFalse(SenderInfo.looksLikePhoneNumber("AX-SBIBNK"))
        assertFalse(SenderInfo.looksLikePhoneNumber(null))
    }
}

class SafeDomainsTest {
    @Test fun trustsOfficialDomainsAndSubdomains() {
        assertTrue(SafeDomains.isTrusted("www.hdfcbank.com"))
        assertTrue(SafeDomains.isTrusted("netbanking.hdfcbank.com"))
        assertTrue(SafeDomains.isTrusted("www.incometax.gov.in"))
    }

    @Test fun rejectsLookalikesAndTricks() {
        assertFalse(SafeDomains.isTrusted("fakehdfcbank.com"))
        assertFalse(SafeDomains.isTrusted("hdfcbank.com.evil.top"))
        assertFalse(SafeDomains.isTrusted("xn--pypal-4ve.com"))
        assertFalse(SafeDomains.isTrusted(null))
    }

    @Test fun alwaysChecksUserContentOnTrustedCompanies() {
        assertFalse(SafeDomains.isTrusted("docs.google.com"))
        assertFalse(SafeDomains.isTrusted("sites.google.com"))
    }
}

class TtlCacheTest {
    @Test fun expiresEntries() {
        var now = 0L
        val c = TtlCache<String, Int>(10, 1000) { now }
        c.put("a", 1)
        assertEquals(1, c.get("a"))
        now = 1500
        assertNull(c.get("a"))
    }

    @Test fun evictsLeastRecentlyUsed() {
        val c = TtlCache<String, Int>(2, 10_000)
        c.put("a", 1); c.put("b", 2); c.get("a"); c.put("c", 3)
        assertNull(c.get("b"))
        assertEquals(1, c.get("a"))
    }

    @Test fun firstSeenDeduplicates() {
        val c = TtlCache<String, Boolean>(10, 10_000)
        assertTrue(c.firstSeen("x", true))
        assertFalse(c.firstSeen("x", true))
    }
}

class RateBudgetTest {
    @Test fun capsChecksPerWindow() {
        var now = 0L
        val b = RateBudget(2, 1000) { now }
        assertTrue(b.tryAcquire()); assertTrue(b.tryAcquire()); assertFalse(b.tryAcquire())
        now = 1001
        assertTrue(b.tryAcquire())
    }
}
