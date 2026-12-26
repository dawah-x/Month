package com.example.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.example.core.LocalStudyStrings
import com.example.core.stringsForLanguage

private val DarkColorScheme = darkColorScheme(
    primary = IndigoDark,
    onPrimary = Color(0xFF0F1035),
    primaryContainer = IndigoDarkContainer,
    onPrimaryContainer = IndigoDarkOnContainer,
    secondary = TealDark,
    onSecondary = Color(0xFF002D43),
    secondaryContainer = TealDarkContainer,
    onSecondaryContainer = TealDarkOnContainer,
    tertiary = EmeraldDark,
    onTertiary = Color(0xFF003828),
    tertiaryContainer = EmeraldDarkContainer,
    onTertiaryContainer = EmeraldDarkOnContainer,
    background = DarkBackground,
    onBackground = DarkOnSurface,
    surface = DarkSurface,
    onSurface = DarkOnSurface,
    surfaceVariant = DarkSurfaceVariant,
    onSurfaceVariant = DarkOnSurfaceVariant,
    surfaceContainerLowest = Color(0xFF060A14),
    surfaceContainerLow = DarkSurface,
    surfaceContainer = DarkSurfaceVariant,
    surfaceContainerHigh = DarkSurfaceElevated,
    surfaceContainerHighest = Color(0xFF253452),
    outline = DarkOutline,
    outlineVariant = DarkOutlineVariant,
    error = CrimsonErrorDark,
    onError = Color(0xFF450A0A)
)

private val LightColorScheme = lightColorScheme(
    primary = IndigoLight,
    onPrimary = Color.White,
    primaryContainer = IndigoLightContainer,
    onPrimaryContainer = IndigoLightOnContainer,
    secondary = TealLight,
    onSecondary = Color.White,
    secondaryContainer = TealLightContainer,
    onSecondaryContainer = TealLightOnContainer,
    tertiary = EmeraldLight,
    onTertiary = Color.White,
    tertiaryContainer = EmeraldLightContainer,
    onTertiaryContainer = EmeraldLightOnContainer,
    background = LightBackground,
    onBackground = LightOnSurface,
    surface = LightSurface,
    onSurface = LightOnSurface,
    surfaceVariant = LightSurfaceVariant,
    onSurfaceVariant = LightOnSurfaceVariant,
    surfaceContainerLowest = Color.White,
    surfaceContainerLow = Color(0xFFF9FAFD),
    surfaceContainer = LightSurfaceVariant,
    surfaceContainerHigh = Color(0xFFE2E8F4),
    surfaceContainerHighest = Color(0xFFD8E0EE),
    outline = LightOutline,
    outlineVariant = LightOutlineVariant,
    error = CrimsonError,
    onError = Color.White
)

private val AppShapes = Shapes(
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(16.dp),
    large = RoundedCornerShape(20.dp),
    extraLarge = RoundedCornerShape(28.dp)
)

@Composable
fun AdmissionTrackerTheme(
    themeMode: String = "dark", // "system", "dark", "light"
    language: String = "en",
    content: @Composable () -> Unit
) {
    val darkTheme = when (themeMode) {
        "dark" -> true
        "light" -> false
        else -> isSystemInDarkTheme()
    }
    val colorScheme = if (darkTheme) DarkColorScheme else LightColorScheme
    val strings = stringsForLanguage(language)

    CompositionLocalProvider(LocalStudyStrings provides strings) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = buildAppTypography(isBengali = language == "bn"),
            shapes = AppShapes,
            content = content
        )
    }
}
