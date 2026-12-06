package app.secondlook.guard.net

import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.KSerializer
import kotlinx.serialization.json.Json
import okhttp3.HttpUrl.Companion.toHttpUrl
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.IOException
import java.util.concurrent.TimeUnit

sealed class ApiResult {
    data class Ok(val result: AnalysisResult) : ApiResult()
    data class Failed(val message: String, val retryable: Boolean) : ApiResult()
}

/** Client for the SecondLook backend. Never throws; network problems become [ApiResult.Failed]. */
class SecondLookApi(
    baseUrl: String,
    private val client: OkHttpClient = defaultClient(),
) {
    private val endpoint = baseUrl.trimEnd('/').plus("/api/analyze").toHttpUrl().also {
        require(it.isHttps || it.host == "localhost" || it.host == "127.0.0.1") { "SecondLook API must use HTTPS" }
    }

    suspend fun checkText(text: String, source: Source?, language: String = "en"): ApiResult =
        post(TextRequest(text = text.take(MAX_TEXT), source = source, language = language), TextRequest.serializer())

    suspend fun checkUrl(url: String, language: String = "en"): ApiResult =
        post(UrlRequest(url = url.take(MAX_URL), language = language), UrlRequest.serializer())

    suspend fun checkImage(jpegBase64: String, language: String = "en"): ApiResult =
        post(ImageRequest(image = ImagePayload("image/jpeg", jpegBase64), language = language), ImageRequest.serializer())

    private suspend fun <T> post(body: T, serializer: KSerializer<T>): ApiResult = withContext(Dispatchers.IO) {
        val request = Request.Builder()
            .url(endpoint)
            .header("User-Agent", "SecondLookGuard/1.0 (Android)")
            .post(json.encodeToString(serializer, body).toRequestBody(JSON))
            .build()
        try {
            client.newCall(request).execute().use { res ->
                val text = res.body.string()
                when {
                    res.isSuccessful -> ApiResult.Ok(json.decodeFromString(AnalysisResult.serializer(), text))
                    res.code == 429 -> ApiResult.Failed("SecondLook is busy. Try again in a minute.", retryable = true)
                    else -> ApiResult.Failed(errorMessage(text) ?: "SecondLook could not check this (error ${res.code}).", res.code >= 500)
                }
            }
        } catch (e: IOException) {
            ApiResult.Failed("No internet connection, or SecondLook took too long to answer.", retryable = true)
        } catch (e: IllegalArgumentException) {
            ApiResult.Failed("SecondLook sent an answer this app could not read.", retryable = false)
        }
    }

    private fun errorMessage(body: String): String? =
        runCatching { json.decodeFromString(ApiErrorBody.serializer(), body).error.message }.getOrNull()

    companion object {
        const val MAX_TEXT = 6000
        const val MAX_URL = 2048
        private val JSON = "application/json; charset=utf-8".toMediaType()
        val json = Json { ignoreUnknownKeys = true; explicitNulls = false; encodeDefaults = true }

        fun defaultClient(): OkHttpClient = OkHttpClient.Builder()
            .connectTimeout(8, TimeUnit.SECONDS)
            .readTimeout(40, TimeUnit.SECONDS)
            .callTimeout(45, TimeUnit.SECONDS)
            .followRedirects(false)
            .build()
    }
}
