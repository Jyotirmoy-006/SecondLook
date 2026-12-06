package app.secondlook.guard.net

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

/** Request bodies for POST /api/analyze (see web/src/lib/analysis/schema.ts). */
@Serializable
data class Source(val app: String? = null, val sender: String? = null, val senderKnown: Boolean? = null)

@Serializable
data class TextRequest(
    val kind: String = "text",
    val text: String,
    val language: String = "en",
    val source: Source? = null,
)

@Serializable
data class UrlRequest(val kind: String = "url", val url: String, val language: String = "en")

@Serializable
data class ImagePayload(val mimeType: String, val data: String)

@Serializable
data class ImageRequest(val kind: String = "image", val image: ImagePayload, val language: String = "en")

@Serializable
data class Signal(
    val id: String,
    val source: String,
    val severity: String,
    val title: String,
    val detail: String,
    val tactic: String? = null,
    val floor: Int? = null,
    val trust: Boolean? = null,
)

@Serializable
data class LinkReport(
    val input: String,
    val finalUrl: String? = null,
    val hostname: String? = null,
    val official: String? = null,
    val ageDays: Int? = null,
    val redirects: List<String> = emptyList(),
)

@Serializable
data class AiInfo(val used: Boolean = false, val note: String? = null)

@Serializable
data class AnalysisResult(
    val verdict: String,
    val score: Int,
    val scamType: String,
    val summary: String,
    val text: String = "",
    val signals: List<Signal> = emptyList(),
    val actions: List<String> = emptyList(),
    val links: List<LinkReport> = emptyList(),
    val ai: AiInfo = AiInfo(),
    val language: String = "en",
    val maskedItems: Int = 0,
) {
    val isDangerous get() = verdict == "dangerous"
    val isSafe get() = verdict == "safe"

    /** The strongest reasons, for a short notification or list. */
    fun topReasons(n: Int = 3): List<String> =
        signals.filter { it.trust != true && it.severity != "info" && it.source != "ai" }
            .sortedByDescending { (it.floor ?: 0) * 10 + severityRank(it.severity) }
            .take(n)
            .map { it.title }

    private fun severityRank(s: String) = when (s) {
        "critical" -> 4; "high" -> 3; "medium" -> 2; "low" -> 1; else -> 0
    }
}

@Serializable
data class ApiErrorBody(val error: ErrorDetail) {
    @Serializable
    data class ErrorDetail(val code: String, @SerialName("message") val message: String)
}
