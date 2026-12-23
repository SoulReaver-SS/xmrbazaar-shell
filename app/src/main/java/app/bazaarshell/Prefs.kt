package app.bazaarshell

import android.content.Context
import androidx.core.content.edit
import org.json.JSONArray
import kotlin.properties.ReadWriteProperty
import kotlin.reflect.KProperty

class Prefs(context: Context) {
    private val store = context.applicationContext.getSharedPreferences("shell", Context.MODE_PRIVATE)

    var themeId: String
        get() = store.getString("theme", null) ?: ShellTheme.DEFAULT.id
        set(value) = store.edit { putString("theme", value) }

    /** Accent picked on top of a preset, or null for the preset's own. */
    var accent: Int?
        get() = if (store.contains("accent")) store.getInt("accent", 0) else null
        set(value) = store.edit { if (value == null) remove("accent") else putInt("accent", value) }

    var custom: ShellTheme
        get() {
            val base = ShellTheme.DEFAULT
            return ShellTheme(
                ShellTheme.CUSTOM, "Custom",
                store.getInt("custom_bg", base.bg),
                store.getInt("custom_surface", base.surface),
                store.getInt("custom_text", base.text),
                store.getInt("custom_accent", base.accent),
                Group.CUSTOM,
            )
        }
        set(value) = store.edit {
            putInt("custom_bg", value.bg)
            putInt("custom_surface", value.surface)
            putInt("custom_text", value.text)
            putInt("custom_accent", value.accent)
        }

    /** The theme to show, with any accent override applied. */
    val theme: ShellTheme
        get() {
            if (themeId == ShellTheme.CUSTOM) return custom
            val preset = ShellTheme.PRESETS.firstOrNull { it.id == themeId } ?: ShellTheme.DEFAULT
            val picked = accent
            return if (preset.recolor && picked != null) preset.copy(accent = picked) else preset
        }

    /** Moving parts of the seasonal themes, like snow. */
    var motion: Boolean
        get() = store.getBoolean("motion", true)
        set(value) = store.edit { putBoolean("motion", value) }

    // ---- alerts --------------------------------------------------------------------------------

    /** Minutes between checks, 0 for no alerts. */
    var checkEvery: Int
        get() = if (store.contains("check_every")) store.getInt("check_every", 0)
        // The first version had two speeds.
        else when (store.getString("alerts", null)) {
            "NORMAL" -> 15
            "FAST" -> 5
            else -> 0
        }
        set(value) = store.edit { putInt("check_every", value) }

    /** Keep the messenger connected in the background. */
    var instant: Boolean
        get() = store.getBoolean("instant", false)
        set(value) = store.edit { putBoolean("instant", value) }

    /** Android runs anything more frequent than 15 minutes only with a permanent notification. */
    val needsService: Boolean get() = checkEvery in 1..14

    /** Minutes until an unread message or order alerts again, 0 for never. */
    var remindEvery: Int
        get() = store.getInt("remind_every", 0)
        set(value) = store.edit { putInt("remind_every", value) }

    var lastAlert: Long
        get() = store.getLong("last_alert", 0)
        set(value) = store.edit { putLong("last_alert", value) }

    /** Alerts still arrive in these hours, without a sound. Null for none. */
    var quiet: QuietHours?
        get() = if (store.contains("quiet_from")) QuietHours(store.getInt("quiet_from", 0), store.getInt("quiet_to", 0)) else null
        set(value) = store.edit {
            if (value == null) {
                remove("quiet_from")
                remove("quiet_to")
            } else {
                putInt("quiet_from", value.from)
                putInt("quiet_to", value.to)
            }
        }

    /** Words to watch for in new listings, one search per entry. */
    var searches: List<String>
        get() = store.getString("searches", null).orEmpty().lines().filter { it.isNotBlank() }
        set(value) = store.edit { putString("searches", value.joinToString("\n")) }

    /** Sellers whose new listings alert, in the order they were added. */
    var followed: List<String>
        get() = store.getString("followed", null).orEmpty().lines().filter { it.isNotBlank() }
        private set(value) = store.edit { putString("followed", value.joinToString("\n")) }

    fun isFollowed(name: String) = followed.any { it.equals(name, ignoreCase = true) }

    /** Following someone also stops hiding them. */
    fun setFollowed(name: String, follow: Boolean) {
        val others = followed.filterNot { it.equals(name, ignoreCase = true) }
        followed = if (follow) others + name else others
        if (follow) setHidden(name, false)
    }

    /** Listings already in the feed at the last look. Null until the first one. */
    var seenListings: Set<String>?
        get() = store.getStringSet("seen_listings", null)?.toSet()
        set(value) = store.edit { putStringSet("seen_listings", value) }

    var lastFeed: Long
        get() = store.getLong("last_feed", 0)
        set(value) = store.edit { putLong("last_feed", value) }

    // ---- browsing ------------------------------------------------------------------------------

    /** People hidden everywhere in the app, in the order they were added. */
    var hidden: List<String>
        get() = store.getString("hidden", null).orEmpty().lines().filter { it.isNotBlank() }
        set(value) = store.edit { putString("hidden", value.joinToString("\n")) }

    fun isHidden(name: String) = hidden.any { it.equals(name, ignoreCase = true) }

    fun setHidden(name: String, hide: Boolean) {
        val others = hidden.filterNot { it.equals(name, ignoreCase = true) }
        hidden = if (hide) others + name else others
        if (hide) setFollowed(name, false)
    }

    var hideGone: Boolean
        get() = store.getBoolean("hide_gone", false)
        set(value) = store.edit { putBoolean("hide_gone", value) }

    var hideOld: Boolean
        get() = store.getBoolean("hide_old", false)
        set(value) = store.edit { putBoolean("hide_old", value) }

    var hideFlagged: Boolean
        get() = store.getBoolean("hide_flagged", false)
        set(value) = store.edit { putBoolean("hide_flagged", value) }

    /** The artwork and sponsor at the top of the homepage. */
    var hideBanner: Boolean
        get() = store.getBoolean("hide_banner", false)
        set(value) = store.edit { putBoolean("hide_banner", value) }

    /** The homepage section with listings sellers paid to boost. */
    var hideFeatured: Boolean
        get() = store.getBoolean("hide_featured", false)
        set(value) = store.edit { putBoolean("hide_featured", value) }

    // ---- chats ---------------------------------------------------------------------------------

    var replies: List<String>
        get() = JSONArray(store.getString("replies", null) ?: "[]").let { list -> List(list.length()) { list.getString(it) } }
        set(value) = store.edit { putString("replies", JSONArray(value).toString()) }

    // ---- extras, each with its own switch ------------------------------------------------------

    var showReplies by flag("show_replies")
    var reconnect by flag("reconnect")
    var linkMentions by flag("link_mentions")
    var partialCopy by flag("partial_copy")
    var clearButton by flag("clear_button")

    /** A setting that is on until you turn it off. */
    private fun flag(key: String) = object : ReadWriteProperty<Any?, Boolean> {
        override fun getValue(thisRef: Any?, property: KProperty<*>) = store.getBoolean(key, true)
        override fun setValue(thisRef: Any?, property: KProperty<*>, value: Boolean) = store.edit { putBoolean(key, value) }
    }

    // ---- state ---------------------------------------------------------------------------------

    /** The web view's own user agent, so background checks look like the same browser. */
    var userAgent: String?
        get() = store.getString("user_agent", null)
        set(value) = store.edit { putString("user_agent", value) }

    /** Hashes of notifications already shown. Null until the first successful check. */
    var seen: Set<String>?
        get() = store.getStringSet("seen", null)?.toSet()
        set(value) = store.edit { putStringSet("seen", value) }

    var messagesUnread: Boolean
        get() = store.getBoolean("messages_unread", false)
        set(value) = store.edit { putBoolean("messages_unread", value) }

    var toldLoggedOut: Boolean
        get() = store.getBoolean("told_logged_out", false)
        set(value) = store.edit { putBoolean("told_logged_out", value) }

    var lastCheck: String
        get() = store.getString("last_check", null) ?: "No check yet"
        set(value) = store.edit { putString("last_check", value) }
}
