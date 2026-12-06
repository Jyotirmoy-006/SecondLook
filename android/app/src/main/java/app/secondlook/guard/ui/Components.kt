package app.secondlook.guard.ui

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.spring
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.secondlook.guard.net.AnalysisResult
import app.secondlook.guard.ui.theme.K

data class VerdictStyle(val color: Color, val soft: Color, val headline: String, val stamp: String)

fun styleFor(verdict: String) = when (verdict) {
    "dangerous" -> VerdictStyle(K.Danger, K.DangerSoft, "Very likely a scam", "SCAM")
    "suspicious" -> VerdictStyle(K.Warn, K.WarnSoft, "Suspicious. Check first", "CAREFUL")
    else -> VerdictStyle(K.Safe, K.SafeSoft, "No strong scam signs", "LOOKS OK")
}

@Composable
fun Eyebrow(text: String, color: Color = K.Muted) {
    Text(text.uppercase(), style = MaterialTheme.typography.labelSmall, color = color)
}

@Composable
fun PrimaryButton(text: String, onClick: () -> Unit, modifier: Modifier = Modifier, color: Color = K.Ink, content: Color = K.Brass2) {
    Button(
        onClick = onClick,
        modifier = modifier.height(52.dp),
        shape = RoundedCornerShape(4.dp),
        colors = ButtonDefaults.buttonColors(containerColor = color, contentColor = content),
    ) { Text(text, fontWeight = FontWeight.SemiBold, fontSize = 16.sp) }
}

@Composable
fun SecondaryButton(text: String, onClick: () -> Unit, modifier: Modifier = Modifier) {
    OutlinedButton(
        onClick = onClick,
        modifier = modifier.height(52.dp),
        shape = RoundedCornerShape(4.dp),
        border = BorderStroke(1.5.dp, K.Ink),
        colors = ButtonDefaults.outlinedButtonColors(contentColor = K.Ink),
    ) { Text(text, fontWeight = FontWeight.SemiBold) }
}

/** Rubber-stamp score that lands with a spring, like the web version. */
@Composable
fun ScoreStamp(score: Int, verdict: String) {
    val s = styleFor(verdict)
    val scale = remember { Animatable(2.2f) }
    LaunchedEffect(score) { scale.animateTo(1f, spring(dampingRatio = Spring.DampingRatioMediumBouncy, stiffness = Spring.StiffnessLow)) }
    Box(
        modifier = Modifier
            .size(112.dp)
            .scale(scale.value)
            .rotate(-6f)
            .border(4.dp, s.color, CircleShape)
            .padding(6.dp)
            .border(1.dp, s.color, CircleShape)
            .semantics { contentDescription = "Risk score $score out of 100" },
        contentAlignment = Alignment.Center,
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text("$score", style = MaterialTheme.typography.displaySmall, color = s.color, fontWeight = FontWeight.Bold)
            Text(s.stamp, style = MaterialTheme.typography.labelSmall, color = s.color)
        }
    }
}

@Composable
fun ResultContent(result: AnalysisResult, onRecovery: () -> Unit) {
    val s = styleFor(result.verdict)
    Column(verticalArrangement = Arrangement.spacedBy(20.dp)) {
        Column(
            Modifier
                .fillMaxWidth()
                .background(K.Card, RoundedCornerShape(4.dp))
                .border(2.dp, s.color, RoundedCornerShape(4.dp))
                .padding(20.dp),
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Column(Modifier.weight(1f)) {
                    Eyebrow(result.scamType)
                    Spacer(Modifier.height(8.dp))
                    Text(s.headline, style = MaterialTheme.typography.headlineMedium, color = s.color, modifier = Modifier.semantics { heading() })
                }
                Spacer(Modifier.width(12.dp))
                ScoreStamp(result.score, result.verdict)
            }
            Spacer(Modifier.height(14.dp))
            Text(result.summary, style = MaterialTheme.typography.bodyLarge)
            result.ai.note?.let {
                Spacer(Modifier.height(8.dp))
                Text(it, style = MaterialTheme.typography.bodyMedium, color = K.Muted)
            }
        }

        val reasons = result.signals.filter { it.source != "ai" && it.severity != "info" && it.trust != true }.take(6)
        if (reasons.isNotEmpty()) {
            Column {
                Text("Why", style = MaterialTheme.typography.titleLarge, modifier = Modifier.semantics { heading() })
                Spacer(Modifier.height(8.dp))
                reasons.forEach { r ->
                    Row(Modifier.padding(vertical = 8.dp)) {
                        Box(
                            Modifier
                                .padding(top = 6.dp)
                                .size(8.dp)
                                .background(if (r.severity == "critical" || r.severity == "high") K.Danger else K.Brass, CircleShape),
                        )
                        Spacer(Modifier.width(12.dp))
                        Column {
                            Text(r.title, style = MaterialTheme.typography.titleMedium)
                            Text(r.detail, style = MaterialTheme.typography.bodyMedium, color = K.Ink.copy(alpha = 0.75f))
                        }
                    }
                }
            }
        }

        Column(
            Modifier
                .fillMaxWidth()
                .background(K.Ink, RoundedCornerShape(4.dp))
                .padding(20.dp),
        ) {
            Text("What to do now", style = MaterialTheme.typography.titleLarge, color = K.Brass2, modifier = Modifier.semantics { heading() })
            Spacer(Modifier.height(12.dp))
            result.actions.forEachIndexed { i, a ->
                Row(Modifier.padding(vertical = 6.dp)) {
                    Text("${i + 1}", style = MaterialTheme.typography.titleLarge, color = K.Brass2.copy(alpha = 0.8f))
                    Spacer(Modifier.width(12.dp))
                    Text(a, style = MaterialTheme.typography.bodyLarge, color = K.Paper)
                }
            }
            if (!result.isSafe) {
                Spacer(Modifier.height(14.dp))
                PrimaryButton("Already paid or shared a code?", onRecovery, Modifier.fillMaxWidth(), color = K.Danger, content = Color.White)
            }
        }
    }
}
