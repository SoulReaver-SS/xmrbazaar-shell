package app.bazaarshell

import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_DEFAULT
import android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_DISABLED
import android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_ENABLED
import android.graphics.Bitmap
import androidx.core.content.ContextCompat
import androidx.core.graphics.drawable.toBitmap

private const val PARROT = "Pirate parrot"
private const val PIRATE = "Pirate logo"
private const val SITE = "XmrBazaar's own logo"

/** App icons to pick from. Each is an activity-alias in the manifest, and exactly one is enabled. */
enum class AppIcon(val set: String, val title: String, val image: Int, tint: Long) {
    Black(PARROT, "Black", R.mipmap.ic_launcher_black, 0xFF000000),
    Orange(PARROT, "Orange", R.mipmap.ic_launcher_orange, 0xFFEC6B25),
    Amber(PARROT, "Amber", R.mipmap.ic_launcher_amber, 0xFFFFB22E),
    White(PARROT, "White", R.mipmap.ic_launcher_white, 0xFFF4F4F4),
    Terminal(PARROT, "Green terminal", R.mipmap.ic_launcher_terminal, 0xFF3DDC57),
    Color(PARROT, "Full color", R.mipmap.ic_launcher_color, 0xFFF26822),
    Santa(PARROT, "Christmas", R.mipmap.ic_launcher_santa, 0xFFD8283A),
    Halloween(PARROT, "Halloween", R.mipmap.ic_launcher_halloween, 0xFFF28A1E),
    Pirate(PIRATE, "Orange", R.mipmap.ic_launcher_pirate, 0xFFEC6B25),
    PirateBlack(PIRATE, "Black", R.mipmap.ic_launcher_pirate_black, 0xFF000000),
    PirateWhite(PIRATE, "White", R.mipmap.ic_launcher_pirate_white, 0xFFF4F4F4),
    Site(SITE, "Orange", R.mipmap.ic_launcher_site, 0xFFF16924),
    SiteBlack(SITE, "Black", R.mipmap.ic_launcher_site_black, 0xFF000000),
    SiteWhite(SITE, "White", R.mipmap.ic_launcher_site_white, 0xFFF4F4F4);

    /** Its strongest color, for the alerts. Android makes it lighter or darker where it would not stand out. */
    val color = tint.toInt()

    /** The shape alone, for alerts and the status bar. Android wants those in one color. */
    val outline = when (set) {
        PIRATE -> R.drawable.ic_pirate
        SITE -> R.drawable.ic_site
        else -> R.drawable.ic_parrot
    }

    /** The whole icon, as big as it gets on an alert. */
    fun picture(context: Context): Bitmap {
        val size = context.resources.getDimensionPixelSize(android.R.dimen.notification_large_icon_width)
        return ContextCompat.getDrawable(context, image)!!.toBitmap(size, size)
    }

    private val component get() = ComponentName("app.bazaarshell", "app.bazaarshell.Icon$name")

    fun use(context: Context) {
        val packages = context.packageManager
        // The new one first, so there is never a moment without any launcher icon.
        packages.setComponentEnabledSetting(component, COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP)
        entries.filter { it != this }.forEach {
            packages.setComponentEnabledSetting(it.component, COMPONENT_ENABLED_STATE_DISABLED, PackageManager.DONT_KILL_APP)
        }
        FastCheckService.redraw()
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
