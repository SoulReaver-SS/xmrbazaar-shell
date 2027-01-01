package app.bazaarshell

import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_DEFAULT
import android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_DISABLED
import android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_ENABLED

private const val PARROT = "Pirate parrot"
private const val PIRATE = "Pirate logo"
private const val SITE = "Like the website, with our hat"

/** App icons to pick from. Each is an activity-alias in the manifest, and exactly one is enabled. */
enum class AppIcon(val set: String, val title: String, val image: Int, tint: Long) {
    /** The one a new install starts with. It took over the entry of the pirate logo, so that nobody who never picked an icon loses it from the home screen. */
    Coin(SITE, "Big coin", R.mipmap.ic_launcher_coin, 0xFFF16924),
    Site(SITE, "Orange", R.mipmap.ic_launcher_site, 0xFFF16924),
    SiteBlack(SITE, "Black", R.mipmap.ic_launcher_site_black, 0xFF000000),
    SiteWhite(SITE, "White", R.mipmap.ic_launcher_site_white, 0xFFF4F4F4),
    SiteMoon(SITE, "Moon", R.mipmap.ic_launcher_site_moon, 0xFF9DB7C6),
    SiteSun(SITE, "Paper sun", R.mipmap.ic_launcher_site_sun, 0xFF832829),
    SiteRing(SITE, "Ring", R.mipmap.ic_launcher_site_ring, 0xFFEC6B25),
    SitePixel(SITE, "Pixel", R.mipmap.ic_launcher_site_pixel, 0xFF2FA35C),
    SiteClose(SITE, "Close up", R.mipmap.ic_launcher_site_close, 0xFF8CCBE6),
    SiteDoubloon(SITE, "Doubloon", R.mipmap.ic_launcher_site_doubloon, 0xFFD9971E),
    SiteStealth(SITE, "Stealth", R.mipmap.ic_launcher_site_stealth, 0xFF3A3A3A),
    SiteNeon(SITE, "Neon", R.mipmap.ic_launcher_site_neon, 0xFF4FD8F0),
    Black(PARROT, "Black", R.mipmap.ic_launcher_black, 0xFF000000),
    Orange(PARROT, "Orange", R.mipmap.ic_launcher_orange, 0xFFEC6B25),
    Amber(PARROT, "Amber", R.mipmap.ic_launcher_amber, 0xFFFFB22E),
    White(PARROT, "White", R.mipmap.ic_launcher_white, 0xFFF4F4F4),
    Terminal(PARROT, "Green terminal", R.mipmap.ic_launcher_terminal, 0xFF3DDC57),
    Color(PARROT, "Full color", R.mipmap.ic_launcher_color, 0xFFF26822),
    Santa(PARROT, "Christmas", R.mipmap.ic_launcher_santa, 0xFFD8283A),
    Halloween(PARROT, "Halloween", R.mipmap.ic_launcher_halloween, 0xFFF28A1E),
    Moon(PARROT, "Moon", R.mipmap.ic_launcher_moon, 0xFF9DB7C6),
    Sun(PARROT, "Paper sun", R.mipmap.ic_launcher_sun, 0xFF832829),
    Ring(PARROT, "Ring", R.mipmap.ic_launcher_ring, 0xFFEC6B25),
    Pixel(PARROT, "Pixel", R.mipmap.ic_launcher_pixel, 0xFF2FA35C),
    Close(PARROT, "Close up", R.mipmap.ic_launcher_close, 0xFF8CCBE6),
    Doubloon(PARROT, "Doubloon", R.mipmap.ic_launcher_doubloon, 0xFFD9971E),
    Stealth(PARROT, "Stealth", R.mipmap.ic_launcher_stealth, 0xFF3A3A3A),
    Neon(PARROT, "Neon", R.mipmap.ic_launcher_neon, 0xFF4FD8F0),
    Pirate(PIRATE, "Orange", R.mipmap.ic_launcher_pirate, 0xFFEC6B25),
    PirateBlack(PIRATE, "Black", R.mipmap.ic_launcher_pirate_black, 0xFF000000),
    PirateWhite(PIRATE, "White", R.mipmap.ic_launcher_pirate_white, 0xFFF4F4F4);

    /** Its strongest color, for the alerts. Android makes it lighter or darker where it would not stand out. */
    val color = tint.toInt()

    /** The shape alone, for alerts and the status bar. Android wants those in one color. */
    val outline = when (set) {
        PIRATE -> R.drawable.ic_pirate
        SITE -> R.drawable.ic_site
        else -> R.drawable.ic_parrot
    }

    private val component get() = ComponentName("app.bazaarshell", "app.bazaarshell.Icon" + when (name) {
        "Coin" -> "Pirate"
        "Pirate" -> "PirateOrange"
        else -> name
    })

    /** Makes this the icon of the app. */
    fun use(context: Context) {
        val packages = context.packageManager
        // The new one first, so there is never a moment without any launcher icon.
        packages.setComponentEnabledSetting(component, COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP)
        entries.filter { it != this }.forEach {
            packages.setComponentEnabledSetting(it.component, COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP)
        }
        Prefs(context).iconsMoved = true
        FastCheckService.redraw()
    }

    companion object {
        /** Android itself knows which one is on, so nothing has to be saved for it. */
        fun current(context: Context): AppIcon = entries.firstOrNull {
            when (context.packageManager.getComponentEnabledSetting(it.component)) {
                COMPONENT_ENABLED_STATE_ENABLED -> true
                COMPONENT_ENABLED_STATE_DEFAULT -> it == Coin // enabled in the manifest
                else -> false
            }
        } ?: Coin

        /** After an update from a version before the big coin: whoever had picked the pirate logo in orange themselves gets it back, once. */
        fun keepPicked(context: Context) {
            if (Prefs(context).iconsMoved) return
            val picked = context.packageManager.getComponentEnabledSetting(Coin.component) == COMPONENT_ENABLED_STATE_ENABLED
            if (picked) Pirate.use(context) else Prefs(context).iconsMoved = true
        }
    }
}
