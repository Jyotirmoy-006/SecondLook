package app.secondlook.guard.net

import kotlinx.coroutines.test.runTest
import mockwebserver3.MockResponse
import mockwebserver3.MockWebServer
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Test

class SecondLookApiTest {
    private lateinit var server: MockWebServer
    private lateinit var api: SecondLookApi

    @Before fun setUp() {
        server = MockWebServer()
        server.start()
        api = SecondLookApi(server.url("/").toString())
    }

    @After fun tearDown() = server.close()

    @Test fun parsesAResultAndIgnoresUnknownFields() = runTest {
        server.enqueue(
            MockResponse.Builder().code(200).body(
                """{"verdict":"dangerous","score":91,"scamType":"Fake KYC update","summary":"Scam","signals":[{"id":"a","source":"rules","severity":"critical","title":"Asks for OTP","detail":"d","floor":80}],"actions":["Do not share"],"highlights":[],"newField":true}""",
            ).build(),
        )
        val r = api.checkText("hi", Source(app = "WhatsApp", sender = "+91 98765 43210", senderKnown = false))
        assertTrue(r is ApiResult.Ok)
        val result = (r as ApiResult.Ok).result
        assertEquals(91, result.score)
        assertEquals(listOf("Asks for OTP"), result.topReasons())

        val sent = server.takeRequest()
        assertEquals("/api/analyze", sent.url.encodedPath)
        val body = sent.body!!.utf8()
        assertTrue(body.contains("\"kind\":\"text\""))
        assertTrue(body.contains("\"senderKnown\":false"))
    }

    @Test fun reportsRateLimitsAsRetryable() = runTest {
        server.enqueue(MockResponse.Builder().code(429).body("""{"error":{"code":"rate_limited","message":"slow down"}}""").build())
        val r = api.checkUrl("https://x.com")
        assertTrue(r is ApiResult.Failed && r.retryable)
    }

    @Test fun usesServerErrorMessages() = runTest {
        server.enqueue(MockResponse.Builder().code(400).body("""{"error":{"code":"invalid_input","message":"Paste a message to check."}}""").build())
        val r = api.checkText("x", null) as ApiResult.Failed
        assertEquals("Paste a message to check.", r.message)
    }

    @Test fun survivesGarbageResponses() = runTest {
        server.enqueue(MockResponse.Builder().code(200).body("<html>oops</html>").build())
        assertTrue(api.checkText("x", null) is ApiResult.Failed)
    }

    @Test(expected = IllegalArgumentException::class)
    fun refusesPlainHttpServers() {
        SecondLookApi("http://example.com")
    }
}
