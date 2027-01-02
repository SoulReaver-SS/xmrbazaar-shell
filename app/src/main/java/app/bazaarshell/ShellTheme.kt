package app.bazaarshell

import android.content.Context
import android.graphics.Color
import androidx.core.graphics.ColorUtils
import org.json.JSONArray
import org.json.JSONObject

/** Sections of the theme picker. ORIGINAL leaves the site's own colors alone. */
enum class Group(val title: String) {
    DARK("Dark"), BLACK("Black"), LIGHT("Light"), ORIGINAL("Original site colors"), CUSTOM("Your own"), SCENE("Themes")
}

/** A theme is four colors. theme.js derives everything else from them, plus whatever you changed about it. */
data class ShellTheme(
    val id: String,
    val name: String,
    val bg: Int,
    val surface: Int,
    val text: Int,
    val accent: Int,
    val group: Group,
    /** The preset a copy was made from. */
    val base: String = id,
    /** Links follow the accent unless you gave them their own color. */
    val link: Int? = null,
    /** What you changed, see Look.kt. Already part of the colors above. */
    val changes: Map<String, String> = emptyMap(),
) {
    val recolor: Boolean get() = group != Group.ORIGINAL
    val isDark: Boolean get() = ColorUtils.calculateLuminance(bg) < 0.4

    /** Which decorations season.js puts up, if any. */
    val season: String? get() = SEASONS.firstOrNull { base.startsWith(it) }

    /** Whether season.js has something to do. */
    val busy: Boolean get() = season != null || listOf(Choice.SNOW, Choice.STORM, Choice.PICTURE).any { chosen(it) != "off" }

    /** Which options of Look.kt go with this theme, by the last word there. Snow and rain go with all of them, also with the site's own colors. */
    private val kinds: Set<String?> get() = buildSet {
        add("weather")
        if (recolor) add(null)
        season?.let(::add)
        if (season != "lich" && season != "zone") add("yours") // those two have a place for your picture already
        SHARED.forEach { (kind, seasons) -> if (season in seasons) add(kind) }
    }

    /** The settings that make sense for this theme. The site's own colors stay the way the site made them. */
    val choices: List<Choice> get() = kinds.let { kinds -> Choice.entries.filter { it.season in kinds || it == Choice.SIZE || it == Choice.FONT } }

    /** How an option is before you change it. It snows at Christmas, it rains around the Lich Witch, and some come in a font that fits them. */
    fun usual(choice: Choice): String = when {
        choice == Choice.FONT -> FONTS[base] ?: choice.usual
        choice == Choice.SNOW && season == "christmas" || choice == Choice.STORM && season == "lich" -> "normal"
        choice == Choice.CORNER && chosen(Choice.WORDS) == "off" -> "off" // whoever turned the text off, before there was a switch for each
        else -> choice.usual
    }

    /** What you picked for an option, or how it is without that. */
    fun chosen(choice: Choice): String = changes[choice.key] ?: usual(choice)

    /** The theme that takes the place of this one at an hour of the day, or null while this one stays. See Choice.DUSK. */
    fun turnsInto(hour: Int): String? {
        if (Choice.DUSK !in choices || chosen(Choice.DUSK) == "off") return null
        val day = hour >= chosen(Choice.LIGHT_FROM).toInt() && hour < chosen(Choice.DARK_FROM).toInt()
        return (if (day) "solarpunk" else "lunarpunk").takeIf { it != season }
    }

    /** Under which name your own picture is kept. The Zone has one for each of its wallpapers, and All three takes that of the truck, which it replaced. */
    private val slot: String get() = id + if (season == "zone") "-${chosen(Choice.WALLPAPER).let { if (it == "all") "truck" else it }}" else ""

    /** A copy shows the picture and plays the music of the theme it came from until it has its own. See themes.js for the same in the settings. */
    val pictureKeys: List<String> get() = listOf(slot, slot.replace(id, base)).map { "picture_$it" }
    val musicKeys: List<String> get() = listOf(id, base).map { "music_$it" }

    /** How loud your own music plays, from 0 to 100. */
    val volume get() = (changes["volume"]?.toIntOrNull() ?: 30).coerceIn(0, 100)

    val textSize: Int get() = chosen(Choice.SIZE).toIntOrNull() ?: 100

    /** For season.js: how much of each decoration, or false for none. */
    fun look() = JSONObject().also { look ->
        choices.filter { it.season != null }.forEach { look.put(it.key, if (chosen(it) == "off") false else chosen(it)) }
    }

    /** What theme.js needs, null for a theme that leaves the site's colors alone. */
    fun values(): JSONObject? {
        if (!recolor) return null
        val values = JSONObject()
            .put("id", id)
            .put("bg", hex(bg))
            .put("surface", hex(surface))
            .put("text", hex(text))
            .put("accent", hex(accent))
        link?.let { values.put("link", hex(it)) }
        listOf(Choice.CORNERS, Choice.BORDERS, Choice.BAR).filter { chosen(it) != it.usual }.forEach { values.put(it.key, chosen(it)) }
        return values
    }

    companion object {
        private fun theme(group: Group, id: String, name: String, bg: String, surface: String, text: String, accent: String) =
            ShellTheme(id, name, Color.parseColor(bg), Color.parseColor(surface), Color.parseColor(text), Color.parseColor(accent), group)

        const val CUSTOM = "custom"

        /** Every scene season.js can draw. The id of a theme with one starts with its name. */
        private val SEASONS = listOf("christmas", "halloween", "matrix", "anonymous", "robot", "silkroad", "onion", "lich", "zone", "dandelion", "bazaar", "rings", "cypherpunk", "localmonero", "manifesto", "sovereign", "cryptonote", "solarpunk", "lunarpunk", "citizenfour", "cats")

        /** Options that several scenes have. drawn: see the drawn scenes in season.js. */
        private val SHARED = mapOf(
            "drawn" to listOf("dandelion", "bazaar", "rings", "cypherpunk", "localmonero", "manifesto", "sovereign", "cryptonote", "solarpunk", "lunarpunk", "citizenfour", "cats"),
            "scenic" to listOf("lich", "zone", "dandelion", "bazaar", "rings", "cypherpunk", "localmonero", "manifesto", "sovereign", "cryptonote", "solarpunk", "lunarpunk", "citizenfour", "cats"),
            "typed" to listOf("cypherpunk", "manifesto"),
            "turns" to listOf("solarpunk", "lunarpunk"),
            "paper" to listOf("solarpunk", "lunarpunk", "cats"),
            "filmed" to listOf("solarpunk", "lunarpunk", "citizenfour"),
        )

        /** Themes that come in a font of their own. Every other one keeps the site's. Only fonts that read well in long text. */
        private val FONTS = mapOf(
            "terminal" to "terminal", "amber" to "terminal", "matrix" to "terminal", "manifesto" to "terminal", "cypherpunk" to "mainframe",
            "cyberpunk" to "cyberpunk", "neon-noir" to "cyberpunk", "replicant" to "cyberpunk", "grid" to "hardware", "ghost" to "hardware", "blackwall" to "hardware",
            "robot" to "tech", "anonymous" to "tech", "darknet" to "tech", "rings" to "space", "zone" to "dossier", "sovereign" to "literata", "cryptonote" to "literata", "citizenfour" to "courier",
        )

        /** Options that recolor something large in the picture take the buttons and links along, unless you picked an accent yourself. */
        private val TINTS = mapOf(
            "sun_color" to mapOf("orange" to "#B5480F", "gold" to "#86620A"),
            "glow_color" to mapOf("white" to "#6E7880", "ember" to "#AE5D27", "green" to "#45804F"),
        )

        /** The accent that goes with these changes, or null for the preset's own. */
        fun tint(changes: Map<String, String>): Int? = TINTS.firstNotNullOfOrNull { (key, colors) -> colors[changes[key]] }?.let(Color::parseColor)

        /** For building your own from nothing. */
        val BLANK get() = EARLIER.copy(id = CUSTOM, name = "From scratch", group = Group.CUSTOM, base = CUSTOM)

        val PRESETS = listOf(
            theme(Group.DARK, "amber", "Amber terminal", "#0A0600", "#151003", "#FFD58A", "#C98A12"),
            theme(Group.DARK, "terminal", "Green terminal", "#020602", "#0A120A", "#B8F5B8", "#2E9E3F"),
            theme(Group.DARK, "monero", "Monero", "#121212", "#212121", "#F2F2F2", "#FF6600"),
            theme(Group.DARK, "cyberpunk", "Cyberpunk", "#0B0B08", "#17170F", "#F7F2C4", "#FCE205"),
            theme(Group.DARK, "neon-noir", "Neon noir", "#0A0812", "#161226", "#E8F6FF", "#00C2E0"),
            theme(Group.DARK, "grid", "The grid", "#02060A", "#08131C", "#D5F3FF", "#1FA8D8"),
            theme(Group.DARK, "ghost", "Ghost", "#04100E", "#0A1E1B", "#D3FFF4", "#17B890"),
            theme(Group.DARK, "darknet", "Darknet", "#050505", "#121212", "#D8D8D8", "#B3202E"),
            theme(Group.DARK, "blackwall", "Black wall", "#0A0204", "#1C080D", "#FFDDE1", "#FF2A4D"),
            theme(Group.DARK, "acid", "Acid", "#080A04", "#13170A", "#EFF8D8", "#A4DB00"),
            theme(Group.DARK, "replicant", "Replicant", "#0C0A10", "#1B141A", "#FFE6D2", "#FF6A3D"),
            theme(Group.DARK, "cash", "Digital cash", "#0A110C", "#142018", "#E6F0E2", "#6FA653"),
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

            theme(Group.BLACK, "black", "Pitch black", "#000000", "#0E0E10", "#ECECF1", "#FF6600"),
            theme(Group.BLACK, "black-mono", "Black and white", "#000000", "#101010", "#F2F2F2", "#9A9A9A"),
            theme(Group.BLACK, "black-ice", "Black ice", "#000000", "#0B0F13", "#E6EEF5", "#3E9BD6"),
            theme(Group.BLACK, "black-emerald", "Black emerald", "#000000", "#0B110E", "#E6F0EA", "#2FA36F"),
            theme(Group.BLACK, "black-ruby", "Black ruby", "#000000", "#120B0D", "#F3E8EA", "#D43D5A"),
            theme(Group.BLACK, "black-gold", "Black gold", "#000000", "#12100A", "#F3EEDF", "#C79A2B"),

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

            theme(Group.SCENE, "matrix", "Matrix", "#010A04", "#06170C", "#B6FFC9", "#00B34A"),
            theme(Group.SCENE, "anonymous", "Anonymous", "#050505", "#121412", "#EEF2EE", "#1E9E4A"),
            theme(Group.SCENE, "robot", "Mr. Robot", "#080606", "#161111", "#F1ECEA", "#DF2D2F"),
            theme(Group.SCENE, "silkroad", "Silk Road", "#F1F3EF", "#FFFFFF", "#1D231B", "#2F8F0F"),
            theme(Group.SCENE, "onion", "Onion routing", "#120B18", "#1F1429", "#EFE6F5", "#9B5FC0"),
            theme(Group.SCENE, "lich", "Lich Witch", "#0A0E19", "#161C30", "#E6E6F5", "#7A68EE"),
            theme(Group.SCENE, "zone", "The Zone", "#0B0D09", "#1B1F17", "#DDD8C6", "#E0A02C"),
            theme(Group.SCENE, "sovereign", "Sovereign Individual", "#101A2A", "#152235", "#EFE9DC", "#E8B45A"),
            theme(Group.SCENE, "manifesto", "Hacker Manifesto", "#0D0D0D", "#151715", "#CDEFCD", "#8CF08C"),
            theme(Group.SCENE, "cypherpunk", "Cypherpunk 1993", "#060606", "#111111", "#C4C4C4", "#F2F2F2"),
            theme(Group.SCENE, "dandelion", "Dandelion", "#0A1122", "#131C31", "#E9EEF8", "#F3A75B"),
            theme(Group.SCENE, "bazaar", "Night bazaar", "#140D1E", "#211629", "#F6EAD9", "#F0983A"),
            theme(Group.SCENE, "rings", "Ring signatures", "#0B0B0E", "#17171B", "#ECECEF", "#FF7A1A"),
            theme(Group.SCENE, "localmonero", "LocalMonero", "#0A182B", "#12243D", "#E6F1FC", "#4C97F0"),
            theme(Group.SCENE, "cryptonote", "CryptoNote", "#F1EAD9", "#FBF8EF", "#231F1A", "#2F4E86"),
            theme(Group.SCENE, "solarpunk", "Solarpunk", "#E3E3E3", "#F8F8F7", "#161616", "#832829"),
            theme(Group.SCENE, "lunarpunk", "Lunarpunk", "#0F0F0F", "#202020", "#E6E6E4", "#527A95"),
            theme(Group.SCENE, "citizenfour", "Citizenfour", "#F2EFE6", "#FBFAF5", "#1A1A1A", "#A3222A"),
            theme(Group.SCENE, "cats", "Cats at night", "#1D1826", "#2A2336", "#F1E7D8", "#B9561A"),
            theme(Group.SCENE, "cats-day", "Cats by day", "#F1E6D0", "#FFFBF2", "#2B1D14", "#B9501A"),
            theme(Group.SCENE, "christmas", "Christmas night", "#07101C", "#101D2E", "#EEF4FA", "#D7374A"),
            theme(Group.SCENE, "christmas-tree", "Christmas tree", "#08130D", "#11211A", "#EDF5EE", "#C99A2E"),
            theme(Group.SCENE, "christmas-snow", "Snowy morning", "#EEF4FA", "#FFFFFF", "#1C2733", "#C22F3D"),
            theme(Group.SCENE, "halloween", "Halloween", "#0B0612", "#181024", "#EDE6F5", "#8A4FC7"),
        )

        /** The site's own colors, in its dark mode. */
        val DEFAULT = PRESETS.first { it.id == "site-dark" }

        /** The default up to version 0.1.59. Whoever has the app from back then keeps it. */
        val EARLIER = PRESETS.first { it.id == "amber" }

        /** Quick picks next to any other color. */
        val ACCENTS = listOf(
            "#FF6600", "#C98A12", "#FCE205", "#6FA653", "#00B34A", "#3F9C9E", "#00C2E0", "#4C8DFF", "#8B7CF6", "#C2559D", "#D1495B", "#9A9A9A",
        ).map(Color::parseColor)

        /** Null when it is not a color. */
        fun color(hex: String): Int? = runCatching { Color.parseColor(hex) }.getOrNull()

        fun hex(color: Int): String = String.format("#%06X", color and 0xFFFFFF)

        /** All of the above for the settings page, in the form themes.js there takes it. build.py makes the same for the extension. */
        fun data(): JSONObject {
            fun pairs(list: List<Pair<String, String>>) = JSONArray(list.map { JSONArray(listOf(it.first, it.second)) })
            fun colors(shade: Shade) = JSONArray(listOf(true, false).map { dark -> JSONArray(shade.picks(dark).map(::hex)) })
            return JSONObject()
                .put("themes", JSONArray(PRESETS.map {
                    JSONObject().put("group", it.group.name).put("id", it.id).put("name", it.name).put("bg", hex(it.bg)).put("surface", hex(it.surface)).put("text", hex(it.text)).put("accent", hex(it.accent))
                }))
                .put("groups", JSONObject().also { all -> Group.entries.forEach { all.put(it.name, it.title) } })
                .put("seasons", JSONArray(SEASONS)).put("shared", JSONObject(SHARED.mapValues { JSONArray(it.value) })).put("fonts", JSONObject(FONTS)).put("tints", JSONObject(TINTS)).put("accents", JSONArray(ACCENTS.map(::hex)))
                .put("first", DEFAULT.id).put("earlier", EARLIER.id)
                .put("shades", JSONArray(Shade.entries.map { JSONObject().put("key", it.key).put("title", it.title).put("detail", it.detail) }))
                .put("picks", JSONObject().put("text", colors(Shade.TEXT)).put("surface", colors(Shade.SURFACE)).put("bg", colors(Shade.BG)))
                .put("choices", JSONArray(Choice.entries.map {
                    JSONObject().put("key", it.key).put("title", it.title).put("detail", it.detail).put("season", it.season ?: JSONObject.NULL).put("usual", it.usual)
                        .put("options", if (it.isSwitch) JSONObject.NULL else pairs(it.options))
                }))
        }

        /** One of the page scripts that come with the app. */
        fun asset(context: Context, name: String): String =
            context.assets.open(name).bufferedReader().use { it.readText() }
    }
}
