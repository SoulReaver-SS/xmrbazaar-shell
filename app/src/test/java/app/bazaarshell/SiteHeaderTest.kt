package app.bazaarshell

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

class SiteHeaderTest {
    private val site = "https://xmrbazaar.com"

    private fun page(links: String, dropdown: String) = """
        <html><body><div class="header"><ul class="header-nav-links">$links</ul>
        <div class="header-notifications">$dropdown</div></div></body></html>"""

    // Copied from the live site while logged out.
    private val loggedOut = page(
        """<li class="header-nav-link header-nav-link-login"><a href="https://xmrbazaar.com/login/"> Login </a></li>""",
        "<p> Please login </p>",
    )

    // Same layout as the live logged in header (checked Dec 23, 2026). It had nothing unread then,
    // so the list items follow the site's stylesheet.
    private fun loggedIn(messages: String, bell: String, items: String, count: Int = 0) = page(
        """<li class="header-nav-link header-nav-link-notifications"><label class="pointer">
             <img class="header-nav-link-img $bell"></label></li>
           <li class="header-nav-link header-nav-link-messages"><a href="/messenger/">
             <img class="header-nav-link-img $messages"></a></li>""",
        """<p>$count unread notifications:</p>$items
           <a class="button outline full-width-button" href="/notifications/">View all notifications</a>""",
    )

    @Test fun `logged out page is recognized`() {
        val header = SiteHeader.parse(loggedOut, site)!!
        assertFalse(header.loggedIn)
        assertTrue(header.notifications.isEmpty())
    }

    @Test fun `unread state and items are read`() {
        val header = SiteHeader.parse(
            loggedIn("icon-unread", "icon-read", """<ul><li><a href="/order/1/"> New order </a></li></ul>"""), site
        )!!
        assertTrue(header.loggedIn)
        assertTrue(header.messagesUnread)
        assertFalse(header.notificationsUnread)
        assertEquals(listOf(SiteHeader.Item("New order", "https://xmrbazaar.com/order/1/")), header.notifications)
    }

    @Test fun `nothing unread gives no alerts`() {
        val header = SiteHeader.parse(loggedIn("icon-read", "icon-read", ""), site)!!
        assertTrue(header.loggedIn)
        assertFalse(header.messagesUnread)
        assertFalse(header.notificationsUnread)
        assertTrue(header.notifications.isEmpty())
    }

    @Test fun `a count without a readable list still alerts`() {
        val header = SiteHeader.parse(loggedIn("icon-read", "icon-unread", "", count = 3), site)!!
        assertEquals("3 unread notifications", header.notifications.single().text)
    }

    @Test fun `links to other sites are ignored`() {
        val header = SiteHeader.parse(
            loggedIn("icon-read", "icon-unread", """<ul><li><a href="https://example.com/"> Hi </a></li></ul>"""), site
        )!!
        assertTrue(header.notifications.isEmpty())
    }

    @Test fun `unknown pages are not mistaken for logged in`() {
        assertNull(SiteHeader.parse("<html><body>502 Bad Gateway</body></html>", site))
        assertNull(SiteHeader.parse(page("", ""), site))
    }

    @Test fun `hidden people are matched by whole name`() {
        val item = SiteHeader.Item("Bob replied to your topic", "https://xmrbazaar.com/forum/topic/1/")
        assertTrue(item.mentions(listOf("bob")))
        assertFalse(item.mentions(listOf("Bobby", "repl")))
        assertFalse(item.mentions(emptyList()))
    }

    @Test fun `your own name comes from the account menu, not from a notification`() {
        val items = """<ul><li><a href="https://xmrbazaar.com/user/Stranger/">Stranger reviewed you</a></li></ul>"""
        val html = loggedIn("icon-read", "icon-unread", items, count = 3)
            .replace("</ul>\n        <div", """</ul><div class="header-my-account"><a href="https://xmrbazaar.com/user/Me_1/">Profile</a></div><div""")
        val header = SiteHeader.parse(html, site)!!
        assertEquals("Me_1", header.username)
        assertEquals(3, header.count)
        assertEquals(1, header.notifications.size)
    }
}
