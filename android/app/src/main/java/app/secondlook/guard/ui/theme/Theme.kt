package app.secondlook.guard.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

object K {
    val Ink = Color(0xFF0F1F1B)
    val Ink2 = Color(0xFF163029)
    val Paper = Color(0xFFF4EEE3)
    val Paper2 = Color(0xFFEBE2D2)
    val Card = Color(0xFFFFFDF8)
    val Brass = Color(0xFFB97D12)
    val Brass2 = Color(0xFFE3AD45)
    val Danger = Color(0xFFC8371F)
    val DangerSoft = Color(0xFFF6D6CC)
    val Warn = Color(0xFFB86E00)
    val WarnSoft = Color(0xFFF8E4BB)
    val Safe = Color(0xFF1D7556)
    val SafeSoft = Color(0xFFCFE7DA)
    val Muted = Color(0xFF5C6A64)
}

private val Display = FontFamily.Serif

private val typography = Typography(
    displaySmall = TextStyle(fontFamily = Display, fontWeight = FontWeight.SemiBold, fontSize = 34.sp, lineHeight = 38.sp),
    headlineMedium = TextStyle(fontFamily = Display, fontWeight = FontWeight.SemiBold, fontSize = 26.sp, lineHeight = 31.sp),
    titleLarge = TextStyle(fontFamily = Display, fontWeight = FontWeight.SemiBold, fontSize = 21.sp, lineHeight = 26.sp),
    titleMedium = TextStyle(fontWeight = FontWeight.SemiBold, fontSize = 16.sp, lineHeight = 22.sp),
    bodyLarge = TextStyle(fontSize = 16.sp, lineHeight = 24.sp),
    bodyMedium = TextStyle(fontSize = 14.sp, lineHeight = 20.sp),
    labelSmall = TextStyle(fontFamily = FontFamily.Monospace, fontSize = 11.sp, letterSpacing = 1.6.sp),
)

@Composable
fun SecondLookTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = lightColorScheme(
            primary = K.Ink,
            onPrimary = K.Brass2,
            secondary = K.Brass,
            background = K.Paper,
            onBackground = K.Ink,
            surface = K.Card,
            onSurface = K.Ink,
            error = K.Danger,
        ),
        typography = typography,
        content = content,
    )
}
