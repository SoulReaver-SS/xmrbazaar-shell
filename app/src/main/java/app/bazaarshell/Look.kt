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
 * season says which themes have it: one of them, a group of them (see SHARED in ShellTheme.kt), every one ("weather"), all without a place
 * of their own for a picture ("yours"), or null for all that bring their own colors. "pointer" is only for a mouse, so the app leaves it out.
 */
enum class Choice(
    val key: String, val title: String, val detail: String, val options: List<Pair<String, String>>, val usual: String, val season: String? = null
) {
    FONT("font", "Font", "Comes along, so nothing is loaded from elsewhere. Addresses, codes and keys keep the site's font.",
        listOf(
            "site" to "Helvetica, as on the site", "inter" to "Plain", "literata" to "Book", "courier" to "Typewriter", "dossier" to "Dossier", "patrick" to "Handwriting", "comic" to "Comic",
            "jetbrains" to "Code", "terminal" to "Terminal", "tech" to "Tech", "mainframe" to "Mainframe", "space" to "Space", "hardware" to "Hardware", "cyberpunk" to "Cyberpunk",
            "pixel" to "Pixels", "computer" to "Home computer", "arcade" to "Arcade", "dots" to "Dot matrix"
        ), "site"),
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
    PILE_LIST("pile_list", "Snow in List view", "In the site's List view the listings are thin rows. A thick layer on every one of them looks striped.",
        listOf("top" to "Top row only", "thin" to "Every row, thin layer"), "top", "weather"),
    STORM("storm", "Rain", "Splashes on cards and buttons, drips off their edges and makes puddles along the bottom. A storm blows it sideways, and the last one has lightning.",
        listOf("off" to "Off", "light" to "Drizzle", "normal" to "Rain", "heavy" to "Downpour", "storm" to "Storm", "thunder" to "Thunderstorm"), "off", "weather"),

    PICTURE("picture", "How strong it is", "Behind the text it stays fainter, and orders and forms stay clear.",
        listOf("off" to "Off", "light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "off", "yours"),
    PICTURE_FIT("picture_fit", "How it fills the page", "A pattern repeats a small picture.", listOf("cover" to "One large picture", "tile" to "As a pattern"), "cover", "yours"),
    CURSOR("cursor", "Cursor", "The arrow turns into something from this theme. Boxes to write in keep the text cursor.",
        listOf("on" to "Matches the theme", "own" to "Your own file", "off" to "The normal one"), ON, "pointer"),
    HAND("hand", "Hand over links", "The hand over everything that can be pressed wears the colors of this theme.",
        listOf("on" to "Matches the theme", "own" to "Your own file", "off" to "The normal one"), ON, "pointer"),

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
        listOf("off" to "Off", "light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "normal", "robot"),
    LOGO("logo", "Logo", "Fades in and out behind the page.", ON_OFF, ON, "robot"),
    GLITCH("glitch", "Glitches", "A short flicker every now and then.", ON_OFF, ON, "robot"),
    HELLO("hello", "Terminal in the corner", "A greeting on the homepage, in a small window at the lower left.", ON_OFF, ON, "robot"),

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

    WALLPAPER("wallpaper", "Wallpaper", "Official art of S.T.A.L.K.E.R. 2. All three are below each other on an upright screen. A wide one shows one of them, another each time you open the site or refresh.",
        listOf("all" to "All three", "wheel" to "Ferris wheel", "truck" to "Truck", "radar" to "Forest at the radar"), "all", "zone"),
    PLACE("place", "How strong it is", "Where there is a lot to read it stays darker.",
        listOf("off" to "Off", "light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "normal", "zone"),

    VIEW("view", "Picture", "One person on a rock above the fog, while the old buildings of power sink into it.",
        listOf("off" to "Off", "light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "normal", "sovereign"),
    NET("net", "Net in the sky", "Points that are all equal, and what they send each other.", ON_OFF, ON, "sovereign"),
    BINARY("binary", "Binary", "The manifesto as zeros and ones, behind the page.",
        listOf("off" to "Off", "light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "normal", "manifesto"),
    WORDS("words", "The text", "Types itself beside the page, when there is room.", ON_OFF, ON, "manifesto"),
    SCREEN("screen", "Screen", "Someone makes a key with PGP on an old PC, in 1993.",
        listOf("off" to "Off", "light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "normal", "cypherpunk"),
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
    MARGINS("margins", "Notes in the margin", "Formulas, a ring of keys and a key that is used once, as if someone had worked through the page with a pen.",
        listOf("off" to "Off", "light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "normal", "cryptonote"),
    SECTIONS("sections", "Numbered headings", "On the homepage, like the sections of a paper.", ON_OFF, ON, "cryptonote"),
    COLLAGE("collage", "Picture", "A paper sun over flat land, with torn clouds and blocks of glass.",
        listOf("off" to "Off", "light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "normal", "solarpunk"),
    SUN_SIDE("sun_side", "Side of the sun", "Where there is room beside the page. In a narrow window it stays on the right, where no text is.",
        listOf("left" to "Left", "right" to "Right"), "right", "solarpunk"),
    SUN_SIZE("sun_size", "Size of the sun", "", listOf("small" to "Small", "normal" to "Normal", "large" to "Large"), "normal", "solarpunk"),
    SUN_COLOR("sun_color", "Color of the sun", "Orange and gold go for buttons and links too.", listOf("white" to "White paper", "red" to "Dark red", "orange" to "Orange", "gold" to "Gold"), "white", "solarpunk"),
    FLAMES("flames", "Flames", "", listOf("calm" to "Calm", "normal" to "Normal", "wild" to "Wild"), "normal", "solarpunk"),
    BEAMS("beams", "Beams of light", "", listOf("off" to "None", "still" to "Standing still", "turn" to "Turning"), "turn", "solarpunk"),
    EYES("eyes", "Eyes in the sky", "They open now and then.", listOf("off" to "None", "few" to "One", "normal" to "A few", "many" to "Many"), "normal", "solarpunk"),
    GAZE("gaze", "Eyes follow you", "They look at where you tapped last, or at the mouse.", ON_OFF, ON, "solarpunk"),
    CUBES("cubes", "Glass blocks", "Now and then the black one gets wiped clear.", listOf("off" to "None", "few" to "One", "normal" to "A few", "many" to "Many"), "normal", "solarpunk"),
    SHADE("shade", "Shadows of the blocks", "By the clock they are long in the morning and in the evening.", listOf("clock" to "By the clock", "short" to "Short", "long" to "Long"), "clock", "solarpunk"),

    THICKET("thicket", "Picture", "A forest at night that grows with the moon.",
        listOf("off" to "Off", "light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "normal", "lunarpunk"),
    PHASE("phase", "Moon", "Tonight's is worked out from the date, and nothing is loaded for it.",
        listOf("tonight" to "As it is tonight", "full" to "Always full", "crescent" to "Always a crescent"), "tonight", "lunarpunk"),
    MOON_SIDE("moon_side", "Side of the moon", "Where there is room beside the page. In a narrow window it stays on the right, where no text is.",
        listOf("left" to "Left", "right" to "Right"), "right", "lunarpunk"),
    MOON_SIZE("moon_size", "Size of the moon", "", listOf("small" to "Small", "normal" to "Normal", "large" to "Large"), "normal", "lunarpunk"),
    STARS("stars", "Stars", "", listOf("off" to "None", "normal" to "A few", "many" to "Many"), "normal", "lunarpunk"),
    PLANTS("plants", "Plants", "With the moon there are few at a thin crescent, and a thicket when it is full.",
        listOf("off" to "None", "few" to "A few", "moon" to "Grow with the moon", "many" to "Always a thicket"), "moon", "lunarpunk"),
    SPROUT("sprout", "New plants", "One goes down and another shoots up.", listOf("off" to "Never", "normal" to "Now and then", "often" to "All the time"), "normal", "lunarpunk"),
    TRUNKS("trunks", "Tree trunks", "At both edges.", ON_OFF, ON, "lunarpunk"),
    GLOWS("glows", "Small lights", "Drift between the plants.", listOf("off" to "None", "few" to "A few", "normal" to "Grow with the moon", "many" to "Many"), "normal", "lunarpunk"),
    GLOW_COLOR("glow_color", "Color of the lights", "Some plants, the buttons and the links wear it too.", listOf("blue" to "Cold blue", "white" to "White", "ember" to "Ember", "green" to "Green"), "blue", "lunarpunk"),
    WATCHERS("watchers", "Someone in the dark", "Two eyes between the trees. They never look at you.", listOf("off" to "Never", "normal" to "Rarely", "often" to "Often"), "normal", "lunarpunk"),

    HOTEL("hotel", "Picture", "A hotel room at night, behind a page that was not meant for you.",
        listOf("off" to "Off", "light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "normal", "citizenfour"),
    MEMOS("memos", "Papers on the wall", "Real sentences from rulings and public reports, in turn, where there is room beside the page. The black bars are ours.", listOf("off" to "None", "few" to "One", "normal" to "All"), "normal", "citizenfour"),
    CLOTH("cloth", "Blanket", "Someone sits under it and types.", listOf("off" to "Nobody there", "red" to "Red", "blue" to "Blue", "gray" to "Gray"), "red", "citizenfour"),
    WINDOWS("windows", "Lights in the city", "They go on and off.", listOf("few" to "Few", "normal" to "Normal", "many" to "Many"), "normal", "citizenfour"),
    PANE("pane", "Weather outside", "", listOf("clear" to "Clear", "rain" to "Rain on the window", "fog" to "Fog"), "clear", "citizenfour"),
    MARKING("marking", "Line at the top and bottom", "In red, where a secret paper says that it is one. This one says that it is public.", ON_OFF, ON, "citizenfour"),
    MARKS("marks", "Marks before headings", "(TS), (S) and (C), the way secret papers label their parts.", ON_OFF, "off", "citizenfour"),
    BARS("bars", "Black bars", "They slide over the lines of the papers. Tap one, or point at it, and it lifts.",
        listOf("off" to "None", "still" to "Stay where they are", "normal" to "Now and then", "often" to "All the time"), "normal", "citizenfour"),
    LAPTOP("laptop", "Light of the laptop", "", listOf("still" to "Steady", "normal" to "Flickers a little", "wild" to "Flickers a lot"), "normal", "citizenfour"),
    PASSING("passing", "Lights from the street", "Cars that turn a corner, and their light goes across the wall.", ON_OFF, ON, "citizenfour"),
    COPIED("copied", "Copy of a copy", "How often the page went through the machine.", listOf("clean" to "Clean", "normal" to "A few times", "worn" to "Too often"), "normal", "citizenfour"),
    FOOTAGE("footage", "Tone of the picture", "", listOf("color" to "In color", "gray" to "Black and white", "night" to "Night camera"), "color", "citizenfour"),

    BOX("box", "Picture", "The page lies in an open cardboard box, and the cats have moved in.",
        listOf("off" to "Off", "light" to "Faint", "normal" to "Normal", "heavy" to "Strong"), "normal", "cats"),
    CROWD("crowd", "Cats", "They sit beside the page, look around its edge and sleep on the cards. In a narrow window there are fewer.",
        listOf("few" to "A few", "normal" to "Normal", "many" to "Many"), "normal", "cats"),
    COATS("coats", "Coats", "", listOf("mixed" to "All kinds", "orange" to "Orange", "black" to "Black", "gray" to "Gray", "cream" to "Cream", "tuxedo" to "Black and white"), "mixed", "cats"),
    TAILS("tails", "Tails under the top bar", "From those who sit on it.", ON_OFF, ON, "cats"),
    MARCH("march", "Cats on a line", "They walk across the page, and one goes after the laser dot when it holds still.",
        listOf("off" to "None", "few" to "One", "normal" to "Three", "many" to "Six"), "normal", "cats"),
    CUP("cup", "Cup", "The one at the lower left pushes it off the box. Where there is room beside the page.",
        listOf("off" to "No cup", "still" to "It stays where it is", "normal" to "Now and then", "often" to "All the time"), "normal", "cats"),
    PETTING("petting", "Petting", "Stroke the paper cat, and it purrs. If you don't stop, it bites.",
        listOf("off" to "Off", "purr" to "It only purrs", "normal" to "It purrs, then it bites"), "normal", "cats"),
    ROAM("roam", "Paper cat", "Stays at the top of the page, or comes along when you stop scrolling.",
        listOf("stays" to "Stays", "follows" to "Follows"), "stays", "cats"),
    GIANT("giant", "Giant cat", "Comes up behind the page.", listOf("off" to "Never", "normal" to "Rarely", "often" to "Often"), "normal", "cats"),
    STARE("stare", "They follow the laser", "With their eyes, ears and heads. On a phone that is where you tapped last.", ON_OFF, ON, "cats"),
    LASER("laser", "Laser dot where you tap", "For a moment, and all of them look at it.", ON_OFF, ON, "cats"),
    SPOT("spot", "Laser dot size", "The cursor, and the dot where you tap.",
        listOf("small" to "Smaller", "normal" to "Normal", "large" to "Larger"), "normal", "cats"),
    NAPS("naps", "Asleep at night", "From 23:00 to 7:00 by your own clock. They don't look, walk or push anything then.", ON_OFF, "off", "cats"),

    CLOUDS("clouds", "Clouds", "", listOf("off" to "None", "few" to "Few", "normal" to "Normal", "many" to "Many"), "normal", "turns"),
    TEMPO("tempo", "Pace", "Everything is drawn a few times and takes turns, like in a film made of cut paper.",
        listOf("calm" to "Calm", "normal" to "Like a film", "wild" to "Wild"), "normal", "paper"),
    OPENING("opening", "Open through a hole", "Every page begins with a hole that gets torn open, behind the text.", ON_OFF, "off", "turns"),
    DOTS("dots", "Print dots", "As in an old newspaper.", listOf("off" to "None", "fine" to "Fine", "normal" to "Normal", "coarse" to "Coarse"), "normal", "paper"),
    EDGES("edges", "Edges of the paper", "", listOf("cut" to "Cut with scissors", "torn" to "Torn", "ragged" to "Ragged"), "torn", "paper"),
    SPECKS("specks", "Specks and hairs", "As on film.", listOf("off" to "None", "normal" to "A few", "old" to "A worn old film"), "normal", "filmed"),
    SHIFT("shift", "Colors out of line", "Red and blue edges, as if the printer had slipped.", ON_OFF, "off", "turns"),
    TONE("tone", "Tone of the picture", "", listOf("gray" to "Black and white", "sepia" to "Yellowed", "blue" to "Blueprint"), "gray", "turns"),
    DUSK("dusk", "Go dark at dusk", "Solarpunk by day and Lunarpunk at night, for as long as you use this theme. It changes when a page loads, never while you read.", ON_OFF, "off", "turns"),
    LIGHT_FROM("light_from", "Light from", "By your own clock. Counts while Go dark at dusk is on.",
        listOf("5" to "5:00", "6" to "6:00", "7" to "7:00", "8" to "8:00", "9" to "9:00", "10" to "10:00"), "7", "turns"),
    DARK_FROM("dark_from", "Dark from", "By your own clock. Counts while Go dark at dusk is on.",
        listOf("16" to "16:00", "17" to "17:00", "18" to "18:00", "19" to "19:00", "20" to "20:00", "21" to "21:00", "22" to "22:00", "23" to "23:00"), "19", "turns"),
    MOVE("move", "Movement", "Off shows the same picture standing still.", ON_OFF, ON, "drawn"),
    MONO("mono", "Typewriter letters", "All letters equally wide, like on a screen of that time.", ON_OFF, ON, "typed"),
    CORNER("corner", "Terminal in the corner", "Where there is no room beside the page, a small window at the lower left. It steps aside while you scroll.", ON_OFF, ON, "typed"),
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
    return copy(bg = bg, surface = surface, text = text, accent = color(Shade.ACCENT) ?: ShellTheme.tint(changes) ?: accent, link = color(Shade.LINK), changes = changes)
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
