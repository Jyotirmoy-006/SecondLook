package app.secondlook.guard.ui

import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.net.Uri
import app.secondlook.guard.BuildConfig
import android.os.Build
import android.os.Bundle
import android.util.Base64
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import app.secondlook.guard.SecondLookApp
import app.secondlook.guard.core.Masker
import app.secondlook.guard.data.HistoryItem
import app.secondlook.guard.net.AnalysisResult
import app.secondlook.guard.net.ApiResult
import app.secondlook.guard.ui.theme.K
import app.secondlook.guard.ui.theme.SecondLookTheme
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import java.io.ByteArrayOutputStream
import java.util.UUID

/** Checks shared text, selected text or a shared screenshot, or shows a stored alert. */
class CheckActivity : ComponentActivity() {

    private sealed interface Input {
        data class Text(val value: String) : Input
        data class Image(val uri: Uri) : Input
        data class Stored(val item: HistoryItem) : Input
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        val input = parse(intent)
        setContent {
            SecondLookTheme {
                Column(
                    Modifier
                        .fillMaxSize()
                        .background(K.Paper)
                        .safeDrawingPadding()
                        .verticalScroll(rememberScrollState())
                        .padding(20.dp),
                ) {
                    Eyebrow("SecondLook · second opinion", K.Brass)
                    Spacer(Modifier.height(16.dp))
                    when (input) {
                        null -> Text("Nothing to check. Share a message, link or screenshot to SecondLook.", style = MaterialTheme.typography.bodyLarge)
                        is Input.Stored -> Shown(input.item.result)
                        else -> Checking(input)
                    }
                }
            }
        }
    }

    @Composable
    private fun Shown(result: AnalysisResult) {
        ResultContent(result) { Browser.open(this, "${(application as SecondLookApp).store.apiBaseUrl}/recover") }
    }

    @Composable
    private fun Checking(input: Input) {
        val store = (application as SecondLookApp).store
        var result by remember { mutableStateOf<AnalysisResult?>(null) }
        var error by remember { mutableStateOf<String?>(null) }
        var attempt by remember { mutableIntStateOf(0) }

        LaunchedEffect(attempt) {
            error = null
            val res = when (input) {
                is Input.Text -> store.api().checkText(Masker.mask(input.value).text, source = null, language = store.language)
                is Input.Image -> {
                    val b64 = withContext(Dispatchers.IO) { encodeImage(this@CheckActivity, input.uri) }
                    if (b64 == null) ApiResult.Failed("SecondLook could not read that image.", retryable = false)
                    else store.api().checkImage(b64, store.language)
                }
                is Input.Stored -> ApiResult.Ok(input.item.result)
            }
            when (res) {
                is ApiResult.Ok -> {
                    result = res.result
                    val preview = (input as? Input.Text)?.value?.let { Masker.mask(it).text.take(160) } ?: "Screenshot"
                    store.addHistory(HistoryItem(UUID.randomUUID().toString(), System.currentTimeMillis(), "Shared", preview, res.result))
                }
                is ApiResult.Failed -> error = res.message
            }
        }

        val current = result
        when {
            current != null -> Shown(current)
            error != null -> Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                Text(error!!, style = MaterialTheme.typography.bodyLarge, modifier = Modifier.semantics { liveRegion = LiveRegionMode.Polite })
                PrimaryButton("Try again", { attempt++ }, Modifier.fillMaxWidth())
            }
            else -> Column(verticalArrangement = Arrangement.spacedBy(16.dp)) {
                CircularProgressIndicator(color = K.Brass)
                Text("Checking patterns, links and asking Gemini…", style = MaterialTheme.typography.bodyLarge)
                Text("Codes like OTPs are hidden before anything leaves your phone.", style = MaterialTheme.typography.bodyMedium, color = K.Muted)
            }
        }
    }

    private fun parse(intent: Intent): Input? {
        intent.getStringExtra(EXTRA_HISTORY_ID)?.let { id ->
            (application as SecondLookApp).store.findHistory(id)?.let { return Input.Stored(it) }
        }
        return when (intent.action) {
            Intent.ACTION_PROCESS_TEXT -> intent.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT)?.toString()?.takeIf { it.isNotBlank() }?.let { Input.Text(it) }
            Intent.ACTION_SEND -> {
                val stream = if (Build.VERSION.SDK_INT >= 33) {
                    intent.getParcelableExtra(Intent.EXTRA_STREAM, Uri::class.java)
                } else {
                    @Suppress("DEPRECATION") intent.getParcelableExtra(Intent.EXTRA_STREAM)
                }
                when {
                    intent.type?.startsWith("image/") == true && stream != null && isForeignContent(stream) -> Input.Image(stream)
                    else -> intent.getStringExtra(Intent.EXTRA_TEXT)?.takeIf { it.isNotBlank() }?.let { Input.Text(it) }
                }
            }
            else -> null
        }
    }

    companion object {
        const val EXTRA_HISTORY_ID = "history_id"
        private const val MAX_EDGE = 1600
        private const val MAX_BYTES = 3_000_000

        /** Decodes a shared image at reduced size and re-encodes it as JPEG (also strips EXIF/location). */
        /** Shared images must come from another app's content provider, never file:// or our own files. */
        fun isForeignContent(uri: Uri): Boolean =
            uri.scheme == "content" && uri.authority?.startsWith(BuildConfig.APPLICATION_ID) != true

        fun encodeImage(context: Context, uri: Uri): String? = runCatching {
            val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            context.contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
            if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null
            var sample = 1
            while (maxOf(bounds.outWidth, bounds.outHeight) / (sample * 2) >= MAX_EDGE) sample *= 2
            val opts = BitmapFactory.Options().apply { inSampleSize = sample }
            val bitmap = context.contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, opts) } ?: return null
            val scale = minOf(1f, MAX_EDGE.toFloat() / maxOf(bitmap.width, bitmap.height))
            val scaled = if (scale < 1f) Bitmap.createScaledBitmap(bitmap, (bitmap.width * scale).toInt(), (bitmap.height * scale).toInt(), true) else bitmap
            val out = ByteArrayOutputStream()
            scaled.compress(Bitmap.CompressFormat.JPEG, 85, out)
            if (out.size() > MAX_BYTES) return null
            Base64.encodeToString(out.toByteArray(), Base64.NO_WRAP)
        }.getOrNull()
    }
}
