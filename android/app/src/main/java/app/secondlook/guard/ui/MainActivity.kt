package app.secondlook.guard.ui

import android.Manifest
import android.app.role.RoleManager
import android.content.ComponentName
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawingPadding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CheckboxDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.SwitchDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import app.secondlook.guard.SecondLookApp
import app.secondlook.guard.data.HistoryItem
import app.secondlook.guard.data.Store
import app.secondlook.guard.net.ApiResult
import app.secondlook.guard.service.Alerts
import app.secondlook.guard.service.GuardListenerService
import app.secondlook.guard.ui.theme.K
import app.secondlook.guard.ui.theme.SecondLookTheme
import kotlinx.coroutines.launch
import java.text.DateFormat
import java.util.Date
import java.util.UUID

class MainActivity : ComponentActivity() {
    private var resumeTick by mutableIntStateOf(0)

    override fun onCreate(savedInstanceState: Bundle?) {
        enableEdgeToEdge()
        super.onCreate(savedInstanceState)
        val store = (application as SecondLookApp).store
        setContent {
            SecondLookTheme {
                var consent by remember { mutableStateOf(store.consentGiven) }
                var picking by remember { mutableStateOf(false) }
                Column(Modifier.fillMaxSize().background(K.Paper).safeDrawingPadding()) {
                    when {
                        !consent -> Consent { store.consentGiven = true; consent = true }
                        picking -> AppPicker(store) { picking = false }
                        else -> Home(store, resumeTick) { picking = true }
                    }
                }
            }
        }
    }

    override fun onResume() {
        super.onResume()
        resumeTick++ // re-read permission state after returning from Settings
    }

    private fun listenerEnabled() = NotificationManagerCompat.getEnabledListenerPackages(this).contains(packageName)

    private fun notificationsAllowed() =
        Build.VERSION.SDK_INT < 33 || ContextCompat.checkSelfPermission(this, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED

    private fun isDefaultBrowser(): Boolean = if (Build.VERSION.SDK_INT >= 29) {
        getSystemService(RoleManager::class.java).isRoleHeld(RoleManager.ROLE_BROWSER)
    } else {
        false
    }

    private fun openListenerSettings() {
        val intent = if (Build.VERSION.SDK_INT >= 30) {
            Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS)
                .putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, ComponentName(this, GuardListenerService::class.java).flattenToString())
        } else {
            Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
        }
        runCatching { startActivity(intent) }.onFailure { startActivity(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)) }
    }

    private fun openAppDetails() {
        startActivity(Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.fromParts("package", packageName, null)))
    }

    @Composable
    private fun Consent(onAgree: () -> Unit) {
        Column(Modifier.verticalScroll(rememberScrollState()).padding(24.dp), verticalArrangement = Arrangement.spacedBy(18.dp)) {
            Eyebrow("SecondLook Guard", K.Brass)
            Text("A guard at the door of every message.", style = MaterialTheme.typography.displaySmall)
            Text(
                "SecondLook reads the preview of notifications from the apps you choose and warns you when one looks like a scam.",
                style = MaterialTheme.typography.bodyLarge,
            )
            Card {
                Text("What happens to your messages", style = MaterialTheme.typography.titleMedium)
                Bullet("Ordinary messages are filtered on this phone and never sent anywhere.")
                Bullet("Risky-looking ones are sent to SecondLook with OTPs, card and Aadhaar numbers hidden first.")
                Bullet("SecondLook's server stores nothing. Your alert history stays on this phone.")
            }
            Card {
                Text("What SecondLook never asks for", style = MaterialTheme.typography.titleMedium)
                Bullet("Accessibility access (used by banking malware to control phones)")
                Bullet("Your SMS inbox, contacts, location or files")
            }
            PrimaryButton("I understand, continue", onAgree, Modifier.fillMaxWidth())
        }
    }

    @Composable
    private fun Home(store: Store, tick: Int, onPickApps: () -> Unit) {
        @Suppress("UNUSED_EXPRESSION") tick
        val history by store.history.collectAsState()
        val scope = rememberCoroutineScope()
        var protectionOn by remember { mutableStateOf(store.protectionOn) }
        var language by remember { mutableStateOf(store.language) }
        var manual by remember { mutableStateOf("") }
        var testStatus by remember { mutableStateOf<String?>(null) }
        var showAdvanced by remember { mutableStateOf(false) }
        var server by remember { mutableStateOf(store.apiBaseUrl) }
        val listener = listenerEnabled()
        val canNotify = notificationsAllowed()
        val browser = isDefaultBrowser()

        val notifPermission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { resumeTick++ }
        val roleRequest = rememberLauncherForActivityResult(ActivityResultContracts.StartActivityForResult()) { resumeTick++ }

        LazyColumn(Modifier.fillMaxSize(), contentPadding = androidx.compose.foundation.layout.PaddingValues(20.dp), verticalArrangement = Arrangement.spacedBy(18.dp)) {
            item {
                val ready = listener && canNotify && protectionOn
                Column(
                    Modifier.fillMaxWidth().background(K.Ink, RoundedCornerShape(4.dp)).padding(20.dp),
                ) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Eyebrow("SecondLook Guard", K.Brass2)
                            Spacer(Modifier.height(6.dp))
                            Text(
                                if (ready) "You're protected" else "Finish setup",
                                style = MaterialTheme.typography.headlineMedium,
                                color = K.Paper,
                                modifier = Modifier.semantics { heading() },
                            )
                        }
                        Switch(
                            checked = protectionOn,
                            onCheckedChange = { protectionOn = it; store.protectionOn = it },
                            colors = SwitchDefaults.colors(checkedTrackColor = K.Brass2, checkedThumbColor = K.Ink),
                        )
                    }
                    Spacer(Modifier.height(8.dp))
                    Text(
                        if (ready) "Watching ${store.watchedPackages.size} apps. Ordinary messages never leave your phone." else "Two quick permissions and SecondLook starts watching.",
                        color = K.Paper.copy(alpha = 0.75f),
                    )
                }
            }

            item {
                SetupStep(
                    n = 1,
                    done = listener,
                    title = "Notification access",
                    body = "Lets SecondLook read previews from the apps you choose.",
                    action = "Turn on",
                    onAction = { openListenerSettings() },
                )
                if (!listener && Build.VERSION.SDK_INT >= 33) {
                    Card(Modifier.padding(top = 8.dp)) {
                        Text("Greyed out or “Restricted setting”?", style = MaterialTheme.typography.titleMedium)
                        Text(
                            "Android protects this switch for apps installed outside the Play Store. Open App info → ⋮ (top right) → Allow restricted settings, then come back and tap Turn on.",
                            style = MaterialTheme.typography.bodyMedium,
                        )
                        TextButton(onClick = { openAppDetails() }) { Text("Open App info", color = K.Brass, fontWeight = FontWeight.SemiBold) }
                    }
                }
            }
            item {
                SetupStep(
                    n = 2,
                    done = canNotify,
                    title = "Allow warnings",
                    body = "So SecondLook can alert you when a scam arrives.",
                    action = "Allow",
                    onAction = { if (Build.VERSION.SDK_INT >= 33) notifPermission.launch(Manifest.permission.POST_NOTIFICATIONS) },
                )
            }
            item {
                SetupStep(
                    n = 3,
                    done = browser,
                    title = "Link Guard (optional)",
                    body = "Make SecondLook your browser app: every link you tap is checked, then opened in Chrome.",
                    action = "Set up",
                    onAction = {
                        if (Build.VERSION.SDK_INT >= 29) {
                            val rm = getSystemService(RoleManager::class.java)
                            if (rm.isRoleAvailable(RoleManager.ROLE_BROWSER)) roleRequest.launch(rm.createRequestRoleIntent(RoleManager.ROLE_BROWSER))
                            else startActivity(Intent(Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS))
                        } else {
                            startActivity(Intent(Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS))
                        }
                    },
                )
            }

            item {
                Card {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Column(Modifier.weight(1f)) {
                            Text("Apps being watched", style = MaterialTheme.typography.titleMedium)
                            Text("${store.watchedPackages.size} selected", color = K.Muted)
                        }
                        TextButton(onClick = onPickApps) { Text("Choose", color = K.Brass, fontWeight = FontWeight.SemiBold) }
                    }
                    Spacer(Modifier.height(10.dp))
                    Text("Explain warnings in", style = MaterialTheme.typography.titleMedium)
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        listOf("en" to "English", "hi" to "हिन्दी", "te" to "తెలుగు").forEach { (code, label) ->
                            FilterChip(selected = language == code, onClick = { language = code; store.language = code }, label = { Text(label) })
                        }
                    }
                }
            }

            item {
                Card {
                    Text("Check something now", style = MaterialTheme.typography.titleMedium)
                    OutlinedTextField(
                        value = manual,
                        onValueChange = { manual = it.take(6000) },
                        modifier = Modifier.fillMaxWidth(),
                        minLines = 3,
                        placeholder = { Text("Paste a message or link") },
                    )
                    Spacer(Modifier.height(8.dp))
                    PrimaryButton("Check it", {
                        if (manual.isNotBlank()) {
                            startActivity(Intent(this@MainActivity, CheckActivity::class.java).setAction(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, manual))
                        }
                    }, Modifier.fillMaxWidth())
                    TextButton(onClick = {
                        testStatus = "Sending a sample scam to SecondLook…"
                        scope.launch {
                            val sample = "Dear consumer your electricity power will be disconnected tonight at 9.30pm. Update bill immediately at tgspdcl-bill.top/pay or call 9876501234"
                            when (val r = store.api().checkText(sample, null, store.language)) {
                                is ApiResult.Ok -> {
                                    val item = HistoryItem(UUID.randomUUID().toString(), System.currentTimeMillis(), "Test", sample.take(160), r.result)
                                    store.addHistory(item)
                                    Alerts.warn(this@MainActivity, item)
                                    testStatus = if (Alerts.canPost(this@MainActivity)) "Done. Check your notifications." else "Checked. Allow warnings to see the alert."
                                }
                                is ApiResult.Failed -> testStatus = r.message
                            }
                        }
                    }) { Text("Send a test scam warning", color = K.Brass, fontWeight = FontWeight.SemiBold) }
                    testStatus?.let { Text(it, color = K.Muted, style = MaterialTheme.typography.bodyMedium) }
                }
            }

            item {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Recent checks", style = MaterialTheme.typography.titleLarge, modifier = Modifier.weight(1f).semantics { heading() })
                    if (history.isNotEmpty()) TextButton(onClick = { store.clearHistory() }) { Text("Clear", color = K.Muted) }
                }
                if (history.isEmpty()) Text("Nothing yet. Warnings and checks appear here, stored only on this phone.", color = K.Muted)
            }
            items(history, key = { it.id }) { HistoryRow(it) }

            item {
                TextButton(onClick = { showAdvanced = !showAdvanced }) { Text(if (showAdvanced) "Hide advanced" else "Advanced", color = K.Muted) }
                if (showAdvanced) {
                    OutlinedTextField(value = server, onValueChange = { server = it }, label = { Text("SecondLook server (https)") }, singleLine = true, modifier = Modifier.fillMaxWidth())
                    TextButton(onClick = { store.apiBaseUrl = server; server = store.apiBaseUrl }) { Text("Save", color = K.Brass) }
                }
            }
        }
    }

    @Composable
    private fun HistoryRow(item: HistoryItem) {
        val s = styleFor(item.result.verdict)
        Row(
            Modifier
                .fillMaxWidth()
                .background(K.Card, RoundedCornerShape(4.dp))
                .border(1.dp, K.Ink.copy(alpha = 0.12f), RoundedCornerShape(4.dp))
                .clickable { startActivity(Intent(this, CheckActivity::class.java).putExtra(CheckActivity.EXTRA_HISTORY_ID, item.id)) }
                .padding(14.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text("${item.result.score}", style = MaterialTheme.typography.titleLarge, color = s.color, modifier = Modifier.width(48.dp))
            Column(Modifier.weight(1f)) {
                Text("${s.stamp.lowercase().replaceFirstChar { it.uppercase() }} · ${item.app}", style = MaterialTheme.typography.titleMedium, color = s.color)
                Text(item.preview, maxLines = 2, overflow = TextOverflow.Ellipsis, style = MaterialTheme.typography.bodyMedium)
                Text(DateFormat.getDateTimeInstance(DateFormat.SHORT, DateFormat.SHORT).format(Date(item.at)), style = MaterialTheme.typography.labelSmall, color = K.Muted)
            }
        }
    }

    @Composable
    private fun AppPicker(store: Store, onDone: () -> Unit) {
        val pm = packageManager
        val apps = remember {
            val launcher = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
            pm.queryIntentActivities(launcher, 0)
                .map { it.activityInfo.packageName to it.loadLabel(pm).toString() }
                .distinctBy { it.first }
                .filter { it.first != packageName }
                .sortedWith(compareByDescending<Pair<String, String>> { it.first in Store.DEFAULT_WATCHED }.thenBy { it.second.lowercase() })
        }
        var selected by remember { mutableStateOf(store.watchedPackages) }
        Column(Modifier.fillMaxSize().padding(20.dp)) {
            Text("Apps to watch", style = MaterialTheme.typography.headlineMedium)
            Text("SecondLook reads notification previews only from these apps.", color = K.Muted)
            Spacer(Modifier.height(12.dp))
            LazyColumn(Modifier.weight(1f)) {
                items(apps, key = { it.first }) { (pkg, label) ->
                    val on = pkg in selected
                    Row(
                        Modifier.fillMaxWidth().clickable { selected = if (on) selected - pkg else selected + pkg }.padding(vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Checkbox(checked = on, onCheckedChange = null, colors = CheckboxDefaults.colors(checkedColor = K.Ink))
                        Spacer(Modifier.width(8.dp))
                        Text(label, style = MaterialTheme.typography.bodyLarge)
                    }
                }
            }
            PrimaryButton("Save", { store.watchedPackages = selected; onDone() }, Modifier.fillMaxWidth())
        }
    }
}

@Composable
private fun Card(modifier: Modifier = Modifier, content: @Composable () -> Unit) {
    Column(
        modifier
            .fillMaxWidth()
            .background(K.Card, RoundedCornerShape(4.dp))
            .border(1.dp, K.Ink.copy(alpha = 0.15f), RoundedCornerShape(4.dp))
            .padding(16.dp),
        verticalArrangement = Arrangement.spacedBy(8.dp),
    ) { content() }
}

@Composable
private fun Bullet(text: String) {
    Row {
        Text("•", color = K.Brass, fontWeight = FontWeight.Bold)
        Spacer(Modifier.width(8.dp))
        Text(text, style = MaterialTheme.typography.bodyMedium)
    }
}

@Composable
private fun SetupStep(n: Int, done: Boolean, title: String, body: String, action: String, onAction: () -> Unit) {
    Row(
        Modifier
            .fillMaxWidth()
            .background(K.Card, RoundedCornerShape(4.dp))
            .border(if (done) 1.dp else 2.dp, if (done) K.Safe.copy(alpha = 0.4f) else K.Ink, RoundedCornerShape(4.dp))
            .padding(16.dp),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Column(
            Modifier.size(34.dp).background(if (done) K.Safe else K.Ink, CircleShape),
            verticalArrangement = Arrangement.Center,
            horizontalAlignment = Alignment.CenterHorizontally,
        ) { Text(if (done) "✓" else "$n", color = if (done) K.Paper else K.Brass2, fontWeight = FontWeight.Bold) }
        Spacer(Modifier.width(14.dp))
        Column(Modifier.weight(1f)) {
            Text(title, style = MaterialTheme.typography.titleMedium)
            Text(body, style = MaterialTheme.typography.bodyMedium, color = K.Muted)
        }
        if (!done) TextButton(onClick = onAction) { Text(action, color = K.Brass, fontWeight = FontWeight.SemiBold) }
    }
}
