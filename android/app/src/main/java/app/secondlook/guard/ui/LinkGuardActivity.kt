package app.secondlook.guard.ui

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.unit.dp
import app.secondlook.guard.SecondLookApp
import app.secondlook.guard.core.LinkTarget
import app.secondlook.guard.core.TtlCache
import app.secondlook.guard.net.AnalysisResult
import app.secondlook.guard.net.ApiResult
import app.secondlook.guard.ui.theme.K
import app.secondlook.guard.ui.theme.SecondLookTheme

/**
 * Link Guard. Trusted domains open at once; everything else is checked first.
 * Safe links open in the user's real browser, risky ones are stopped with a
 * reason, and if the check fails the user decides. SecondLook never silently blocks.
 */
class LinkGuardActivity : ComponentActivity() {

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        // Parse like a browser does, then check and open the same normalized URL.
        val target = LinkTarget.parse(intent?.dataString)
        if (target == null) {
            finish()
            return
        }
        val url = target.url
        if (target.canSkipCheck) {
            openAndFinish(url)
            return
        }
        cache.get(url)?.let { if (it.isSafe) { openAndFinish(url); return } }

        setContent { SecondLookTheme { Screen(target.host, url) } }
    }

    private fun openAndFinish(url: String) {
        Browser.open(this, url)
        finish()
    }

    @Composable
    private fun Screen(host: String, url: String) {
        val store = (application as SecondLookApp).store
        var result by remember { mutableStateOf(cache.get(url)) }
        var failed by remember { mutableStateOf<String?>(null) }

        LaunchedEffect(url) {
            if (result != null) return@LaunchedEffect
            when (val res = store.api().checkUrl(url, store.language)) {
                is ApiResult.Ok -> {
                    cache.put(url, res.result)
                    if (res.result.isSafe) openAndFinish(url) else result = res.result
                }
                is ApiResult.Failed -> failed = res.message
            }
        }

        Box(Modifier.fillMaxSize().safeDrawingPadding(), contentAlignment = Alignment.BottomCenter) {
            Column(
                Modifier
                    .fillMaxWidth()
                    .background(K.Paper, RoundedCornerShape(topStart = 20.dp, topEnd = 20.dp))
                    .verticalScroll(rememberScrollState())
                    .padding(22.dp),
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                Eyebrow("SecondLook Link Guard", K.Brass)
                Text(host, style = MaterialTheme.typography.titleMedium, fontFamily = FontFamily.Monospace)
                val r = result
                when {
                    r != null -> {
                        ResultContent(r) { Browser.open(this@LinkGuardActivity, "${store.apiBaseUrl}/recover") }
                        PrimaryButton("Go back (recommended)", { finish() }, Modifier.fillMaxWidth())
                        TextButton(onClick = { openAndFinish(url) }, modifier = Modifier.fillMaxWidth()) {
                            Text("I understand the risk, open anyway", color = K.Danger)
                        }
                    }
                    failed != null -> {
                        Text("Couldn't verify this link", style = MaterialTheme.typography.titleLarge)
                        Text(failed!!, style = MaterialTheme.typography.bodyLarge)
                        Text("If you were not expecting this link, don't open it.", style = MaterialTheme.typography.bodyMedium, color = K.Muted)
                        PrimaryButton("Don't open", { finish() }, Modifier.fillMaxWidth())
                        SecondaryButton("Open anyway", { openAndFinish(url) }, Modifier.fillMaxWidth())
                    }
                    else -> {
                        Text("Checking this link before it opens…", style = MaterialTheme.typography.titleLarge)
                        LinearProgressIndicator(Modifier.fillMaxWidth(), color = K.Brass, trackColor = K.Paper2)
                        Text("Lookalike domains, website age, hidden redirects and Google Safe Browsing.", style = MaterialTheme.typography.bodyMedium, color = K.Muted)
                        Spacer(Modifier.height(4.dp))
                        TextButton(onClick = { openAndFinish(url) }) { Text("Skip check", color = K.Muted) }
                    }
                }
            }
        }
    }

    companion object {
        /** Recent verdicts so the same link isn't checked twice in a few minutes. */
        private val cache = TtlCache<String, AnalysisResult>(maxEntries = 100, ttlMillis = 10 * 60_000L)
    }
}
