package app.bazaarshell

import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_DEFAULT
import android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_DISABLED
import android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_ENABLED

private const val PARROT = "Pirate parrot"
private const val PIRATE = "Pirate logo"
private const val SITE = "XmrBazaar's own logo"

/** App icons to pick from. Each is an activity-alias in the manifest, and exactly one is enabled. */
enum class AppIcon(val set: String, val title: String, val image: Int) {
    Black(PARROT, "Black", R.mipmap.ic_launcher_black),
    Orange(PARROT, "Orange", R.mipmap.ic_launcher_orange),
    Amber(PARROT, "Amber", R.mipmap.ic_launcher_amber),
    White(PARROT, "White", R.mipmap.ic_launcher_white),
    Terminal(PARROT, "Green terminal", R.mipmap.ic_launcher_terminal),
    Color(PARROT, "Full color", R.mipmap.ic_launcher_color),
    Santa(PARROT, "Christmas", R.mipmap.ic_launcher_santa),
    Halloween(PARROT, "Halloween", R.mipmap.ic_launcher_halloween),
    Pirate(PIRATE, "Orange", R.mipmap.ic_launcher_pirate),
    PirateBlack(PIRATE, "Black", R.mipmap.ic_launcher_pirate_black),
    PirateWhite(PIRATE, "White", R.mipmap.ic_launcher_pirate_white),
    Site(SITE, "Orange", R.mipmap.ic_launcher_site),
    SiteBlack(SITE, "Black", R.mipmap.ic_launcher_site_black),
    SiteWhite(SITE, "White", R.mipmap.ic_launcher_site_white);

    private val component get() = ComponentName("app.bazaarshell", "app.bazaarshell.Icon$name")

    fun use(context: Context) {
        val packages = context.packageManager
        // The new one first, so there is never a moment without any launcher icon.
        packages.setComponentEnabledSetting(component, COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP)
        entries.filter { it != this }.forEach {
            packages.setComponentEnabledSetting(it.component, COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP)
        }
    }

    companion object {
        fun current(context: Context): AppIcon = entries.firstOrNull {
            when (context.packageManager.getComponentEnabledSetting(it.component)) {
                COMPONENT_ENABLED_STATE_ENABLED -> true
                COMPONENT_ENABLED_STATE_DEFAULT -> it == Pirate // enabled in the manifest
                else -> false
            }
        } ?: Pirate
    }
}
