package app.bazaarshell

import org.jsoup.Jsoup

/**
 * What the site's page header says about the account. Every page carries it, so alerts can read a
 * plain page and never open the inbox or the notifications page, which might mark things as read.
 */
data class SiteHeader(
    val loggedIn: Boolean,
    val messagesUnread: Boolean,
    val notificationsUnread: Boolean,
    val notifications: List<Item>,
    /** How many are unread. The list itself can be shorter. */
    val count: Int = notifications.size,
    val username: String? = null,
) {
    data class Item(val text: String, val link: String) {
        val key: String get() = "$link|$text".hashCode().toString(16)

        fun mentions(names: Collection<String>) = names.any { Regex("\\b${Regex.escape(it)}\\b", RegexOption.IGNORE_CASE) in text }
    }

    companion object {
        private val COUNT = Regex("(\\d+) unread")
        private val USER = Regex("^https://xmrbazaar\\.com/user/(\\w+)/?$")

        /** Null when the page has no recognizable header, for example an error page or a redesign. */
        fun parse(html: String, baseUrl: String): SiteHeader? {
            val header = Jsoup.parse(html, baseUrl).selectFirst(".header") ?: return null
            fun unread(name: String) =
                header.selectFirst(".header-nav-link-$name .icon-unread, .header-nav-link-$name .unread-badge") != null

            val loggedOut = header.selectFirst(".header-nav-link-login") != null
            val hasAccountLinks = header.selectFirst(".header-nav-link-notifications, .header-nav-link-messages") != null
            if (!loggedOut && !hasAccountLinks) return null

            val dropdown = header.selectFirst(".header-notifications")
            var items = dropdown?.select("li a").orEmpty()
                .map { Item(it.text().trim(), it.absUrl("href")) }
                .filter { it.text.isNotEmpty() && it.link.startsWith("https://xmrbazaar.com/") }
            // "3 unread notifications:" with no readable list still deserves an alert.
            val count = dropdown?.selectFirst("p")?.text()?.let { COUNT.find(it)?.groupValues?.get(1)?.toIntOrNull() } ?: 0
            if (items.isEmpty() && count > 0) {
                items = listOf(Item("$count unread notifications", "https://xmrbazaar.com/notifications/"))
            }

            return SiteHeader(
                loggedIn = !loggedOut,
                messagesUnread = unread("messages"),
                notificationsUnread = unread("notifications") || count > 0,
                notifications = items,
                count = maxOf(count, items.size),
                // Not from the notifications, those link to other people.
                username = header.select("a[href*=/user/]").filter { it.closest(".header-notifications") == null }.firstNotNullOfOrNull { USER.find(it.absUrl("href"))?.groupValues?.get(1) },
            )
        }
    }
}
