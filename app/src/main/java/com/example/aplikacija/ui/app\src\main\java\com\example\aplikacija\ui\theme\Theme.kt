package com.example.aplikacija.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable

private val SvijetlaSemaBoja = lightColorScheme(
    primary = GlavnaBoja,
    onPrimary = TekstNaGlavnoj,
    secondary = SporednaBoja,
    onSecondary = TekstNaGlavnoj,
    background = BojaPozadine,
    onBackground = BojaTeksta,
    surface = BojaPovrsine,
    onSurface = BojaTeksta
)

private val TamnaSemaBoja = darkColorScheme(
    primary = TamnaGlavnaBoja,
    onPrimary = TamniTekstNaGlavnoj,
    secondary = TamnaSporednaBoja,
    onSecondary = TamniTekstNaGlavnoj,
    background = TamnaPozadina,
    onBackground = TamnaBojaTeksta,
    surface = TamnaPovrsina,
    onSurface = TamnaBojaTeksta
)

@Composable
fun MojaAplikacijaTheme(
    darkTheme: Boolean = isSystemInDarkTheme(),
    dynamicColor: Boolean = false,
    content: @Composable () -> Unit
) {
    val colorScheme = if (darkTheme) TamnaSemaBoja else SvijetlaSemaBoja

    MaterialTheme(
        colorScheme = colorScheme,
        typography = AppTypography,
        content = content
    )
}
