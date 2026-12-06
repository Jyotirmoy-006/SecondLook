package app.secondlook.guard.data

import android.content.Context
import androidx.core.content.edit
import app.secondlook.guard.BuildConfig
import app.secondlook.guard.net.AnalysisResult
import app.secondlook.guard.net.SecondLookApi
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.Serializable
import kotlinx.serialization.builtins.ListSerializer
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull

/** A check the user can look back at. Stored only on this phone, newest first. */
@Serializable
data class HistoryItem(
    val id: String,
    val at: Long,
    val app: String,
    val preview: String,
    val result: AnalysisResult,
)

/** Settings and local history in private SharedPreferences (excluded from backups). */
class Store(context: Context) {
    private val prefs = context.getSharedPreferences("secondlook", Context.MODE_PRIVATE)
    private val _history = MutableStateFlow(loadHistory())
    val history: StateFlow<List<HistoryItem>> = _history.asStateFlow()

    var protectionOn: Boolean
        get() = prefs.getBoolean(KEY_ON, true)
        set(v) = prefs.edit { putBoolean(KEY_ON, v) }

    var consentGiven: Boolean
        get() = prefs.getBoolean(KEY_CONSENT, false)
        set(v) = prefs.edit { putBoolean(KEY_CONSENT, v) }

    var language: String
        get() = prefs.getString(KEY_LANG, "en") ?: "en"
        set(v) = prefs.edit { putString(KEY_LANG, v.takeIf { it in setOf("en", "hi", "te") } ?: "en") }

    var watchedPackages: Set<String>
        get() = prefs.getStringSet(KEY_WATCHED, null)?.toSet() ?: DEFAULT_WATCHED
        set(v) = prefs.edit { putStringSet(KEY_WATCHED, v) }

    /** Backend URL. Must be a valid HTTPS URL; falls back to the build-time default otherwise. */
    var apiBaseUrl: String
        get() = prefs.getString(KEY_API, null)?.let(::validApiUrl) ?: BuildConfig.API_BASE_URL
        set(v) = prefs.edit { putString(KEY_API, validApiUrl(v)) }

    fun api(): SecondLookApi = SecondLookApi(apiBaseUrl)

    fun addHistory(item: HistoryItem) {
        val next = (listOf(item) + _history.value.filterNot { it.id == item.id }).take(MAX_HISTORY)
        prefs.edit { putString(KEY_HISTORY, SecondLookApi.json.encodeToString(listSerializer, next)) }
        _history.value = next
    }

    fun findHistory(id: String): HistoryItem? = _history.value.firstOrNull { it.id == id }

    fun clearHistory() {
        prefs.edit { remove(KEY_HISTORY) }
        _history.value = emptyList()
    }

    private fun loadHistory(): List<HistoryItem> {
        val raw = prefs.getString(KEY_HISTORY, null) ?: return emptyList()
        return runCatching { SecondLookApi.json.decodeFromString(listSerializer, raw) }.getOrDefault(emptyList())
    }

    companion object {
        /** Returns the normalized URL, or null when it is not a well-formed https URL. */
        fun validApiUrl(raw: String): String? {
            val url = raw.trim().trimEnd('/').toHttpUrlOrNull() ?: return null
            return if (url.isHttps) url.toString().trimEnd('/') else null
        }

        private const val KEY_ON = "protection_on"
        private const val KEY_CONSENT = "consent"
        private const val KEY_LANG = "language"
        private const val KEY_WATCHED = "watched"
        private const val KEY_API = "api_base"
        private const val KEY_HISTORY = "history"
        private const val MAX_HISTORY = 40
        private val listSerializer = ListSerializer(HistoryItem.serializer())

        val DEFAULT_WATCHED = setOf(
            "com.google.android.apps.messaging", // Google Messages
            "com.samsung.android.messaging",
            "com.android.mms",
            "com.whatsapp",
            "com.whatsapp.w4b",
            "com.google.android.gm", // Gmail
            "org.telegram.messenger",
        )
    }
}
