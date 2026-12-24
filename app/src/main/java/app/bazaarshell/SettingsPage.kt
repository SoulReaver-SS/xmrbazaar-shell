package app.bazaarshell

import androidx.annotation.DrawableRes

/** The pages of the app settings, in the order they are listed. A new block starts a little further down. Block 0 opens from another page. */
enum class SettingsPage(val block: Int, val title: String, @DrawableRes val icon: Int) {
    ALERTS(1, "Alerts", R.drawable.ic_bell),
    WATCH(1, "Follow and watch", R.drawable.ic_eye),
    SCHEMES(2, "Color schemes", R.drawable.ic_drop),
    THEMES(2, "Themes", R.drawable.ic_star),
    ICON(2, "App icon", R.drawable.ic_app),
    PEOPLE(3, "People", R.drawable.ic_person),
    SITE(3, "Listings and pages", R.drawable.ic_page),
    MESSAGES(3, "Chats and orders", R.drawable.ic_chat),
    BACKUP(4, "Backup", R.drawable.ic_save),
    ABOUT(4, "About", R.drawable.ic_info),
    HIDDEN(0, "Hidden people", R.drawable.ic_person),
}
