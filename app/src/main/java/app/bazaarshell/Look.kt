package app.bazaarshell

import android.graphics.Color
import androidx.core.graphics.ColorUtils
import org.json.JSONObject

/** The colors of a theme you can change. */
enum class Shade(val key: String, val title: String, val detail: String, val of: (ShellTheme) -> Int) {
    ACCENT("accent", "Accent", "Buttons, badges and the first half of the logo.", { it.accent }),
    LINK("link", "Links", "Links and @names in text.", { it.link ?: it.accent }),
    TEXT("text", "Text", "If it would be hard to read, the app adjusts it for you.", { it.text }),
    SURFACE("surface", "Cards", "Listings, posts, menus and the fields you type in.", { it.surface }),
    BG("bg", "Background", "Everything behind the cards.", { it.bg });

    /** A few that work in a theme this dark or light. Any other color is possible too. */
    fun picks(dark: Boolean): List<Int> = when (this) {
        ACCENT, LINK -> ShellTheme.ACCENTS
        TEXT -> if (dark) colors("#FFFFFF", "#E4E4E4", "#FFD58A", "#B8F5B8", "#CDD6F4", "#FFE6D2") else colors("#000000", "#1B1F27", "#2A2622", "#17302A", "#2A2440", "#3A2229")
        SURFACE -> if (dark) colors("#0E0E10", "#1E1E1E", "#151003", "#0A120A", "#151F33", "#1F1429") else colors("#FFFFFF", "#FFFDF8", "#FAFFFC", "#ECEDEF", "#F8F1E1", "#FFFBFB")
        BG -> if (dark) colors("#000000", "#121212", "#0A0600", "#020602", "#0B1220", "#120B18") else colors("#FFFFFF", "#F3F5F8", "#F4F1EA", "#EAF4EF", "#EFE6D2", "#F9EEF0")
    }

    private fun colors(vararg hex: String) = hex.map(Color::parseColor)
}

/**
 * What else you can change about a theme, each out of a few choices.
 * season says which themes have it: one of them, a group of them (see SHARED in ShellTheme.kt), every one ("weather"), or null for all
 * that bring their own colors.
 */
enum class Choice(
    val key: String, val title: String, val detail: String, val options: List<Pair<String, String>>, val usual: String, val season: String? = null
) {
    STRENGTH("strength", "Text brightness", "Softer is easier on the eyes at night, stronger reads better in the sun.",
        listOf("soft" to "Soft", "normal" to "Normal", "strong" to "Strong"), "normal"),
    SIZE("size", "Text size", "For the whole site, on top of the text size of your phone.",
        listOf("90" to "Small", "100" to "Normal", "112" to "Large", "125" to "Very large"), "100"),
    CORNERS("corners", "Corners", "Of cards, buttons and fields.", listOf("square" to "Square", "normal" to "Normal", "round" to "Round"), "normal"),
    BORDERS("borders", "Borders", "The thin lines around cards and menus.", ON_OFF, ON),
    BAR("bar", "Top and bottom bar", "", listOf("normal" to "Like the cards", "accent" to "In the accent color"), "normal"),

    SNOW("snow", "Snow", "Push it aside with your finger, or shake the phone. The last two blow across the page with a fast wind, and use more battery.",
        listOf("off" to "Off", "light" to "Mild", "normal" to "Mid", "high" to "High", "blizzard" to "Blizzard", "tornado" to "Tornado"), "off", "weather"),
    PILE("pile", "Snow piles up", "On cards, buttons and along the bottom, deeper the longer a page stays open. A refresh clears it.", ON_OFF, ON, "weather"),
    STORM("storm", "Rain", "Splashes on cards and buttons, drips off their edges and makes puddles along the bottom. A storm blows it sideways, and the last one has lightning.",
        listOf("off" to "Off", "light" to "Drizzle", "normal" to "Rain", "heavy" to "Downpour", "storm" to "Storm", "thunder" to "Thunderstorm"), "off", "weather"),

    SANTA("santa", "Santa", "Flies by now and then, and loses a present. Tap it to see what is inside.", ON_OFF, ON, "christmas"),
    WALL("wall", "Wallpaper", "Snowy hills with a few trees, a cabin, candy canes and strings of lights behind the page.",
        listOf("off" to "Off", "light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "light", "christmas"),
    LIGHTS("lights", "String of lights", "Under the top bar.", ON_OFF, ON, "christmas"),
    FIGURES("figures", "Snowman and tree", "They step aside while you scroll.", ON_OFF, ON, "christmas"),

    BATS("bats", "Bats", "", listOf("few" to "A few", "normal" to "Normal", "swarm" to "Swarms"), "normal", "halloween"),
    GHOSTS("ghosts", "Ghosts and candy", "One ghost comes to wherever you tap.", ON_OFF, ON, "halloween"),
    WITCH("witch", "Witch", "Crosses the page on her broom.", ON_OFF, ON, "halloween"),
    GRAVES("graves", "Tree and gravestones", "They step aside while you scroll.", ON_OFF, ON, "halloween"),
    FOG("fog", "Fog", "Along the bottom.", ON_OFF, ON, "halloween"),
    NAME("name", "XMRBoozaar", "Changes the name in the logo and the page title. Listings and messages stay as they are.", ON_OFF, ON, "halloween"),

    RAIN("rain", "Code rain", "Falls behind the page, never over a card.",
        listOf("light" to "Light", "normal" to "Normal", "heavy" to "Heavy"), "normal", "matrix"),

    MASK("mask", "Mask", "Fades in and out behind the page.",
        listOf("light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "normal", "anonymous"),
    EMBLEM("emblem", "Emblem", "Stands in the corner, and steps aside while you scroll.", ON_OFF, ON, "anonymous"),
    SLOGAN("slogan", "Slogan", "Types itself behind the page.", ON_OFF, ON, "anonymous"),

    TERMINAL("terminal", "Terminal", "Types behind the page, never over a card.",
        listOf("light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "normal", "robot"),
    LOGO("logo", "Logo", "Fades in and out behind the page.", ON_OFF, ON, "robot"),
    GLITCH("glitch", "Glitches", "A short flicker every now and then.", ON_OFF, ON, "robot"),
    HELLO("hello", "Hello, friend", "A greeting on the homepage.", ON_OFF, ON, "robot"),

    SYMBOL("symbol", "Big camel", "Stands behind the middle of the page, never over a card.",
        listOf("off" to "Off", "light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "normal", "silkroad"),
    CARAVAN("caravan", "Caravan", "Walks along the bottom now and then.", ON_OFF, ON, "silkroad"),
    CAMEL("camel", "Camel", "Stands in the corner, and steps aside while you scroll.", ON_OFF, ON, "silkroad"),
    DUNES("dunes", "Dunes", "Behind the page, along the bottom.", ON_OFF, ON, "silkroad"),

    ONION("onion", "Onion", "Fades in and out behind the page.",
        listOf("light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "normal", "onion"),
    CIRCUIT("circuit", "Circuit", "A message travels through three relays and loses a layer at each one.", ON_OFF, ON, "onion"),

    BACKDROP("backdrop", "Background", "Your picture, or a ruined tower in a storm. Where there is a lot to read it stays darker.",
        listOf("off" to "Off", "light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "normal", "lich"),
    MAGIC("magic", "Magic", "A violet strand winds across the page now and then.", ON_OFF, ON, "lich"),

    VIEW("view", "Picture", "One person on a rock above the fog, while the old buildings of power sink into it.",
        listOf("off" to "Off", "light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "normal", "sovereign"),
    NET("net", "Net in the sky", "Points that are all equal, and what they send each other.", ON_OFF, ON, "sovereign"),
    BINARY("binary", "Binary", "The manifesto as zeros and ones, behind the page.",
        listOf("off" to "Off", "light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "normal", "manifesto"),
    WORDS("words", "The text", "Types itself beside the page, or in the lower left corner when there is no room. It steps aside while you scroll.", ON_OFF, ON, "manifesto"),
    SCREEN("screen", "Screen", "Someone makes a key with PGP on an old PC, in 1993.",
        listOf("off" to "Off", "light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "normal", "cypherpunk"),
    MONITOR("monitor", "Monitor", "The beige case around the page.", ON_OFF, ON, "cypherpunk"),
    MEADOW("meadow", "Meadow", "Dandelions under the moon.",
        listOf("off" to "Off", "light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "normal", "dandelion"),
    SEEDS("seeds", "Flying seeds", "Drift across behind the page.", ON_OFF, ON, "dandelion"),
    MARKET("market", "Market", "Stalls and an old town after sunset.",
        listOf("off" to "Off", "light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "normal", "bazaar"),
    LANTERNS("lanterns", "Lanterns", "Swing on their wires across the top.", ON_OFF, ON, "bazaar"),
    CIRCLES("circles", "Rings", "Sixteen possible senders each, and a light that never stops at the real one.",
        listOf("off" to "Off", "light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "normal", "rings"),
    PAYMENTS("payments", "Payments", "Go from one ring to another now and then.", ON_OFF, ON, "rings"),
    MAP("map", "Map", "Streets with pins of people who trade.",
        listOf("off" to "Off", "light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "normal", "localmonero"),
    TRADES("trades", "Trades", "A coin goes from one pin to another now and then.", ON_OFF, ON, "localmonero"),
    MOVE("move", "Movement", "Off shows the same picture standing still.", ON_OFF, ON, "drawn"),
    MONO("mono", "Typewriter letters", "All letters equally wide, like on a screen of that time.", ON_OFF, ON, "typed"),
    GLASS("glass", "See-through cards", "Lets the background shine through a little.", ON_OFF, ON, "scenic");

    val isSwitch get() = options === ON_OFF
}

private const val ON = "on"
private val ON_OFF = listOf(ON to "On", "off" to "Off")

/** This theme with your own changes on top. They hold values by the keys above. */
fun ShellTheme.withChanges(changes: Map<String, String>): ShellTheme {
    fun color(shade: Shade) = changes[shade.key]?.let { ShellTheme.color(it) }
    val bg = color(Shade.BG) ?: bg
    val surface = color(Shade.SURFACE) ?: surface
    var text = color(Shade.TEXT) ?: text
    val far = if (ColorUtils.calculateLuminance(bg) < 0.4) Color.WHITE else Color.BLACK
    when (changes[Choice.STRENGTH.key]) {
        "soft" -> text = ColorUtils.blendARGB(text, bg, 0.22f)
        "strong" -> text = ColorUtils.blendARGB(text, far, 0.7f)
    }
    // Whatever you pick, text stays readable on both the page and the cards.
    var step = 0f
    val picked = text
    while (step < 1f && minOf(ColorUtils.calculateContrast(text, bg), ColorUtils.calculateContrast(text, surface)) < 4.5) {
        step += 0.05f
        text = ColorUtils.blendARGB(picked, far, minOf(step, 1f))
    }
    return copy(bg = bg, surface = surface, text = text, accent = color(Shade.ACCENT) ?: accent, link = color(Shade.LINK), changes = changes)
}

/** Colors for what the app itself puts into a page. theme.js replaces most of them with the ones it worked out for the site. */
fun ShellTheme.paint(): JSONObject {
    val far = if (isDark) Color.WHITE else Color.BLACK
    /** Moves a color towards white or black until it can be read on the other one. 4.5 is the usual limit for text, 3 for symbols. */
    fun readable(color: Int, on: Int, contrast: Double): Int {
        var step = 0f
        while (step < 1f && ColorUtils.calculateContrast(ColorUtils.blendARGB(color, far, step), on) < contrast) step += 0.05f
        return ColorUtils.blendARGB(color, far, minOf(step, 1f))
    }
    // Softer themes get softer signal colors.
    val strength = FloatArray(3).also { ColorUtils.colorToHSL(accent, it) }[1]
    /** Green, yellow, red and blue for the kinds of notes, fitted to the theme. */
    fun signal(hex: String) = readable(ColorUtils.blendARGB(Color.parseColor(hex), text, 0.35f * (1 - strength)), surface, 3.5)
    val shown = readable(link ?: accent, surface, 4.5)
    val colors = mapOf(
        "fill" to accent,
        "onFill" to if (ColorUtils.calculateContrast(Color.WHITE, accent) >= 3) Color.WHITE else Color.BLACK,
        "text" to text,
        "muted" to ColorUtils.blendARGB(text, surface, 0.35f),
        "surface" to surface,
        "bg" to bg,
        "border" to ColorUtils.blendARGB(surface, text, 0.2f),
        "link" to shown,
        "onLink" to if (ColorUtils.calculateContrast(Color.WHITE, shown) >= 4.5) Color.WHITE else Color.BLACK,
        "plain" to text,
        "good" to signal("#4CAF50"),
        "careful" to signal("#F2B705"),
        "avoid" to signal("#E5484D"),
        "ai" to signal("#2FB4D8"),
    )
    return JSONObject(colors.mapValues { ShellTheme.hex(it.value) })
        .put("radius", when (chosen(Choice.CORNERS)) { "square" -> 0; "round" -> 16; else -> 5 })
}
