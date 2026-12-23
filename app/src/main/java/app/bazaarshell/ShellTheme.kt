package app.bazaarshell

import android.content.Context
import android.graphics.Color
import androidx.core.graphics.ColorUtils
import org.json.JSONObject

/** Sections of the theme picker. ORIGINAL leaves the site's own colors alone. */
enum class Group(val title: String) {
    SEASONAL("Seasonal"), BLACK("Black"), DARK("Dark"), LIGHT("Light"), ORIGINAL("Original site colors"), CUSTOM("Your own")
}

/** A theme is four colors. theme.js derives everything else from them. */
data class ShellTheme(
    val id: String,
    val name: String,
    val bg: Int,
    val surface: Int,
    val text: Int,
    val accent: Int,
    val group: Group,
) {
    val recolor: Boolean get() = group != Group.ORIGINAL
    val isDark: Boolean get() = ColorUtils.calculateLuminance(bg) < 0.4

    /** Which decorations season.js puts up, if any. */
    val season: String? get() = listOf("christmas", "halloween").firstOrNull { id.startsWith(it) }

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
        private fun theme(group: Group, id: String, name: String, bg: String, surface: String, text: String, accent: String) =
            ShellTheme(id, name, Color.parseColor(bg), Color.parseColor(surface), Color.parseColor(text), Color.parseColor(accent), group)

        const val CUSTOM = "custom"

        val PRESETS = listOf(
            theme(Group.SEASONAL, "christmas", "Christmas night", "#07101C", "#101D2E", "#EEF4FA", "#D7374A"),
            theme(Group.SEASONAL, "christmas-tree", "Christmas tree", "#08130D", "#11211A", "#EDF5EE", "#C99A2E"),
            theme(Group.SEASONAL, "christmas-snow", "Snowy morning", "#EEF4FA", "#FFFFFF", "#1C2733", "#C22F3D"),
            theme(Group.SEASONAL, "halloween", "Halloween", "#0A0608", "#171019", "#F6E9DC", "#E8741A"),

            theme(Group.BLACK, "black", "Pitch black", "#000000", "#0E0E10", "#ECECF1", "#8B7CF6"),
            theme(Group.BLACK, "black-mono", "Black and white", "#000000", "#101010", "#F2F2F2", "#9A9A9A"),
            theme(Group.BLACK, "black-ice", "Black ice", "#000000", "#0B0F13", "#E6EEF5", "#3E9BD6"),
            theme(Group.BLACK, "black-emerald", "Black emerald", "#000000", "#0B110E", "#E6F0EA", "#2FA36F"),
            theme(Group.BLACK, "black-ruby", "Black ruby", "#000000", "#120B0D", "#F3E8EA", "#D43D5A"),
            theme(Group.BLACK, "black-gold", "Black gold", "#000000", "#12100A", "#F3EEDF", "#C79A2B"),
            theme(Group.BLACK, "terminal", "Green terminal", "#020602", "#0A120A", "#B8F5B8", "#2E9E3F"),
            theme(Group.BLACK, "amber", "Amber terminal", "#0A0600", "#151003", "#FFD58A", "#C98A12"),

            theme(Group.DARK, "charcoal", "Charcoal", "#121212", "#1E1E1E", "#E4E4E4", "#7C9CBF"),
            theme(Group.DARK, "graphite", "Graphite", "#17181A", "#222427", "#E8E8EA", "#3F9C9E"),
            theme(Group.DARK, "slate", "Slate", "#1A1F27", "#252C37", "#E1E7EF", "#6C8EBF"),
            theme(Group.DARK, "midnight", "Midnight", "#0B1220", "#151F33", "#DFE7F5", "#4C8DFF"),
            theme(Group.DARK, "deep-sea", "Deep sea", "#071A1F", "#0E282F", "#D8ECEF", "#2A9DB0"),
            theme(Group.DARK, "forest", "Forest", "#0D1512", "#16221D", "#DFEAE4", "#35996B"),
            theme(Group.DARK, "moss", "Moss", "#14160D", "#1F2215", "#E9EBDC", "#8A9A3B"),
            theme(Group.DARK, "mocha", "Mocha", "#1A1411", "#271E19", "#EFE4DA", "#B97F4F"),
            theme(Group.DARK, "crimson", "Crimson", "#120A0C", "#1F1215", "#F0E4E5", "#D1495B"),
            theme(Group.DARK, "plum", "Plum", "#150D1A", "#21162A", "#EDE3F3", "#A86BD1"),
            theme(Group.DARK, "synthwave", "Synthwave", "#1A1033", "#27194A", "#F3E9FF", "#E0489C"),
            theme(Group.DARK, "dracula", "Dracula", "#282A36", "#343746", "#F8F8F2", "#BD93F9"),
            theme(Group.DARK, "nord", "Nord", "#2E3440", "#3B4252", "#ECEFF4", "#88C0D0"),
            theme(Group.DARK, "gruvbox", "Gruvbox", "#282828", "#3C3836", "#EBDBB2", "#D79921"),
            theme(Group.DARK, "tokyo-night", "Tokyo Night", "#1A1B26", "#24283B", "#C0CAF5", "#7AA2F7"),
            theme(Group.DARK, "catppuccin", "Catppuccin", "#1E1E2E", "#313244", "#CDD6F4", "#CBA6F7"),
            theme(Group.DARK, "rose-pine", "Rose Pine", "#191724", "#26233A", "#E0DEF4", "#EBBCBA"),
            theme(Group.DARK, "solarized", "Solarized", "#002B36", "#073642", "#EEE8D5", "#268BD2"),
            theme(Group.DARK, "one-dark", "One Dark", "#282C34", "#31363F", "#D7DAE0", "#61AFEF"),
            theme(Group.DARK, "everforest", "Everforest", "#2D353B", "#343F44", "#D3C6AA", "#A7C080"),
            theme(Group.DARK, "monokai", "Monokai", "#272822", "#34352D", "#F8F8F2", "#F92672"),

            theme(Group.LIGHT, "paper", "Paper", "#F4F1EA", "#FFFDF8", "#2A2622", "#8A5A2B"),
            theme(Group.LIGHT, "snow", "Snow", "#F3F5F8", "#FFFFFF", "#1B1F27", "#3366CC"),
            theme(Group.LIGHT, "concrete", "Concrete", "#DDDFE2", "#ECEDEF", "#202326", "#4A5F78"),
            theme(Group.LIGHT, "sepia", "Sepia", "#EFE6D2", "#F8F1E1", "#3B2F20", "#9A5B2A"),
            theme(Group.LIGHT, "mint", "Mint", "#EAF4EF", "#FAFFFC", "#17302A", "#1F8A66"),
            theme(Group.LIGHT, "lavender", "Lavender", "#F1EEF8", "#FFFFFF", "#2A2440", "#6D55C4"),
            theme(Group.LIGHT, "rose", "Rose", "#F9EEF0", "#FFFBFB", "#3A2229", "#C23A62"),
            theme(Group.LIGHT, "nord-light", "Nord light", "#E5E9F0", "#F2F4F8", "#2E3440", "#5E81AC"),
            theme(Group.LIGHT, "solarized-light", "Solarized light", "#EEE8D5", "#FDF6E3", "#073642", "#268BD2"),
            theme(Group.LIGHT, "gruvbox-light", "Gruvbox light", "#EBDBB2", "#FBF1C7", "#3C3836", "#AF3A03"),
            theme(Group.LIGHT, "latte", "Catppuccin Latte", "#E6E9EF", "#F5F6FA", "#4C4F69", "#8839EF"),

            theme(Group.ORIGINAL, "site-dark", "Site dark", "#080C24", "#1B2642", "#FFFFFF", "#F25C05"),
            theme(Group.ORIGINAL, "site-light", "Site light", "#F8F9FB", "#FFFFFF", "#04091A", "#F25C05"),
        )

        val DEFAULT = PRESETS.first { it.id == "amber" }

        val ACCENTS = listOf(
            "#8B7CF6", "#4C8DFF", "#3F9C9E", "#35996B", "#D1495B", "#C2559D", "#B8862B", "#F25C05",
        ).map(Color::parseColor)

        fun hex(color: Int): String = String.format("#%06X", color and 0xFFFFFF)

        fun asset(context: Context, name: String): String =
            context.assets.open(name).bufferedReader().use { it.readText() }
    }
}
