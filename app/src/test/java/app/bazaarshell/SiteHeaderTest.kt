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

    // Built from the class names in the site's stylesheets, not from a real logged in page.
    private fun loggedIn(messages: String, bell: String, items: String) = page(
        """<li class="header-nav-link header-nav-link-notifications"><img class="header-nav-link-img $bell"></li>
           <li class="header-nav-link header-nav-link-messages"><img class="header-nav-link-img $messages"></li>""",
        "<ul>$items</ul>",
    )

    @Test fun `logged out page is recognized`() {
        val header = SiteHeader.parse(loggedOut, site)!!
        assertFalse(header.loggedIn)
        assertTrue(header.notifications.isEmpty())
    }

    @Test fun `unread state and items are read`() {
        val header = SiteHeader.parse(
            loggedIn("icon-unread", "icon-read", """<li><a href="/order/1/"> New order </a></li>"""), site
        )!!
        assertTrue(header.loggedIn)
        assertTrue(header.messagesUnread)
        assertFalse(header.notificationsUnread)
        assertEquals(listOf(SiteHeader.Item("New order", "https://xmrbazaar.com/order/1/")), header.notifications)
    }

    @Test fun `links to other sites are ignored`() {
        val header = SiteHeader.parse(
            loggedIn("icon-read", "icon-unread", """<li><a href="https://example.com/"> Hi </a></li>"""), site
        )!!
        assertTrue(header.notifications.isEmpty())
    }

    @Test fun `unknown pages are not mistaken for logged in`() {
        assertNull(SiteHeader.parse("<html><body>502 Bad Gateway</body></html>", site))
        assertNull(SiteHeader.parse(page("", ""), site))
    }
}
