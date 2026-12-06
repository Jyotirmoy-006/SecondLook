package app.secondlook.guard.core

import app.secondlook.guard.data.Store
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class LinkTargetTest {
    @Test fun backslashTrickResolvesToTheRealHost() {
        val t = LinkTarget.parse("https://evil.com\\@google.com/")!!
        assertEquals("evil.com", t.host)
        assertFalse(t.canSkipCheck)
    }

    @Test fun credentialsInTheAuthorityAreNeverTrusted() {
        val t = LinkTarget.parse("https://google.com@evil.top/login")!!
        assertEquals("evil.top", t.host)
        assertFalse(t.canSkipCheck)
        assertFalse(LinkTarget.parse("https://user:pw@google.com/")!!.canSkipCheck)
    }

    @Test fun openRedirectsOnTrustedSitesAreChecked() {
        listOf(
            "https://www.google.com/url?q=https://evil.top",
            "https://www.youtube.com/redirect?q=evil.top",
            "https://l.facebook.com/l.php?u=https%3A%2F%2Fevil.top",
            "https://www.linkedin.com/redir/redirect?url=evil.top",
            "https://www.google.com/search?next=//evil.top",
        ).forEach { assertFalse(it, LinkTarget.parse(it)!!.canSkipCheck) }
    }

    @Test fun ordinaryTrustedLinksStillOpenAtOnce() {
        assertTrue(LinkTarget.parse("https://www.hdfcbank.com/personal")!!.canSkipCheck)
        assertTrue(LinkTarget.parse("https://www.youtube.com/watch?v=abc")!!.canSkipCheck)
    }

    @Test fun rejectsNonWebSchemesAndJunk() {
        assertNull(LinkTarget.parse("javascript:alert(1)"))
        assertNull(LinkTarget.parse("intent://x#Intent;end"))
        assertNull(LinkTarget.parse("file:///sdcard/x.html"))
        assertNull(LinkTarget.parse(""))
        assertNull(LinkTarget.parse(null))
    }

    @Test fun apiUrlMustBeWellFormedHttps() {
        assertEquals("https://secondlook-six.vercel.app", Store.validApiUrl(" https://secondlook-six.vercel.app/ "))
        assertNull(Store.validApiUrl("http://secondlook-six.vercel.app"))
        assertNull(Store.validApiUrl("https://"))
        assertNull(Store.validApiUrl("https://bad host"))
    }
}
