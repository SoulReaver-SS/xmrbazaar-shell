package app.bazaarshell

import android.content.Context
import android.graphics.Color
import androidx.core.graphics.ColorUtils
import org.json.JSONObject

/** A theme is four colors. theme.js derives everything else from them. */
data class ShellTheme(
    val id: String,
    val name: String,
    val bg: Int,
    val surface: Int,
    val text: Int,
    val accent: Int,
    /** False leaves the site's own colors alone. */
    val recolor: Boolean = true,
) {
    val isDark: Boolean get() = ColorUtils.calculateLuminance(bg) < 0.4

    /** Script to run before any page code: theme values followed by the recolor engine. */
    fun script(context: Context): String {
        if (!recolor) return ""
        val values = JSONObject()
            .put("id", id)
            .put("bg", hex(bg))
            .put("surface", hex(surface))
            .put("text", hex(text))
            .put("accent", hex(accent))
        return "window.__bazaarShellTheme=$values;\n" + asset(context, "theme.js")
    }

    companion object {
        private fun theme(id: String, name: String, bg: String, surface: String, text: String, accent: String, recolor: Boolean = true) =
            ShellTheme(id, name, Color.parseColor(bg), Color.parseColor(surface), Color.parseColor(text), Color.parseColor(accent), recolor)

        const val CUSTOM = "custom"

        val PRESETS = listOf(
            theme("black", "Pitch black", "#000000", "#0E0E10", "#ECECF1", "#8B7CF6"),
            theme("graphite", "Graphite", "#17181A", "#222427", "#E8E8EA", "#3F9C9E"),
            theme("midnight", "Midnight", "#0B1220", "#151F33", "#DFE7F5", "#4C8DFF"),
            theme("forest", "Forest", "#0D1512", "#16221D", "#DFEAE4", "#35996B"),
            theme("crimson", "Crimson", "#120A0C", "#1F1215", "#F0E4E5", "#D1495B"),
            theme("paper", "Paper", "#F4F1EA", "#FFFDF8", "#2A2622", "#8A5A2B"),
            theme("snow", "Snow", "#F3F5F8", "#FFFFFF", "#1B1F27", "#3366CC"),
            theme("site-dark", "Site dark (original)", "#080C24", "#1B2642", "#FFFFFF", "#F25C05", recolor = false),
            theme("site-light", "Site light (original)", "#F8F9FB", "#FFFFFF", "#04091A", "#F25C05", recolor = false),
        )

        val ACCENTS = listOf(
            "#8B7CF6", "#4C8DFF", "#3F9C9E", "#35996B", "#D1495B", "#C2559D", "#B8862B", "#F25C05",
        ).map(Color::parseColor)

        fun hex(color: Int): String = String.format("#%06X", color and 0xFFFFFF)

        fun asset(context: Context, name: String): String =
            context.assets.open(name).bufferedReader().use { it.readText() }
    }
}
