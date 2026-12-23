package app.bazaarshell

import android.content.Context
import androidx.core.content.edit

enum class AlertMode { OFF, NORMAL, FAST }

class Prefs(context: Context) {
    private val store = context.applicationContext.getSharedPreferences("shell", Context.MODE_PRIVATE)

    var themeId: String
        get() = store.getString("theme", null) ?: "black"
        set(value) = store.edit { putString("theme", value) }

    /** Accent picked on top of a preset, or null for the preset's own. */
    var accent: Int?
        get() = if (store.contains("accent")) store.getInt("accent", 0) else null
        set(value) = store.edit { if (value == null) remove("accent") else putInt("accent", value) }

    var custom: ShellTheme
        get() {
            val base = ShellTheme.PRESETS.first()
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
            val preset = ShellTheme.PRESETS.firstOrNull { it.id == themeId } ?: ShellTheme.PRESETS.first()
            val picked = accent
            return if (preset.recolor && picked != null) preset.copy(accent = picked) else preset
        }

    var alertMode: AlertMode
        get() = runCatching { AlertMode.valueOf(store.getString("alerts", null) ?: "OFF") }.getOrDefault(AlertMode.OFF)
        set(value) = store.edit { putString("alerts", value.name) }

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
