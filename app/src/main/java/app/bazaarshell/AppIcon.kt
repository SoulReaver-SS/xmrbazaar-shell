package app.bazaarshell

import android.content.ComponentName
import android.content.Context
import android.content.pm.PackageManager
import android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_DEFAULT
import android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_DISABLED
import android.content.pm.PackageManager.COMPONENT_ENABLED_STATE_ENABLED

/** App icons to pick from. Each is an activity-alias in the manifest, and exactly one is enabled. */
enum class AppIcon(val title: String, val image: Int) {
    Black("Black", R.mipmap.ic_launcher_black),
    Orange("Logo orange", R.mipmap.ic_launcher_orange),
    Amber("Amber", R.mipmap.ic_launcher_amber),
    White("White", R.mipmap.ic_launcher_white),
    Terminal("Green terminal", R.mipmap.ic_launcher_terminal),
    Color("Full color", R.mipmap.ic_launcher_color),
    Santa("Christmas", R.mipmap.ic_launcher_santa),
    Halloween("Halloween", R.mipmap.ic_launcher_halloween),

    // The site's own logo.
    Site("XmrBazaar", R.mipmap.ic_launcher_site),
    SiteBlack("XmrBazaar black", R.mipmap.ic_launcher_site_black),
    SiteWhite("XmrBazaar white", R.mipmap.ic_launcher_site_white);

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
                COMPONENT_ENABLED_STATE_DEFAULT -> it == Black // enabled in the manifest
                else -> false
            }
        } ?: Black
    }
}
