package app.bazaarshell

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class ForumPagesTest {
    // Layouts copied from the live forum (checked Dec 23, 2026).
    private val list = """
        <div class="forum-topic" id="post_271"><div class="forum-topic-info"><div class="forum-topic-title">
          <img class="user-badge" alt="Pinned"><a href="https://xmrbazaar.com/forum/topic/271/"> ToS Rule: Fraud &amp; Setup </a></div>
          <div class="forum-topic-publisher"><a href="https://xmrbazaar.com/user/Admin/"> Admin </a></div></div>
          <div class="forum-topic-stat"><span class="forum-topic-stat-label"> Tips: </span><a href="/forum/topic/271/"> 0 XMR </a></div>
          <div class="forum-topic-stat"><span class="forum-topic-stat-label"> Posts: </span><a href="/forum/topic/271/"> 28 </a></div></div>"""
    private val topic = """
        <div id="post_2549" class="forum-post "><div class="forum-post-user"><div class="forum-post-username">
          <span class="text-username"><a href="https://xmrbazaar.com/user/USAGI/" class="forum-profile-link"> USAGI </a></span></div></div>
          <div class="forum-post-message"><div class="forum-post-message-content"> When you get a<br>notification </div></div></div>"""

    @Test fun `topics and posts are read`() {
        assertEquals(listOf(ForumPages.Topic(271, "ToS Rule: Fraud & Setup", 28)), ForumPages.topics(list))
        assertEquals(listOf(ForumPages.Post("post_2549", "USAGI", "When you get a notification")), ForumPages.posts(topic))
    }

    @Test fun `sections leave out other orders of the same topics`() {
        val html = listOf("suggestions", "sort-tips", "threaded-view", "casual-chat", "suggestions", "topic/12")
            .joinToString("") { "<a href='https://xmrbazaar.com/forum/$it/'>x</a>" }
        assertEquals(listOf("suggestions", "casual-chat"), ForumPages.sections(html, "https://xmrbazaar.com"))
    }

    @Test fun `only pages with something new are read`() {
        assertEquals(1..8, ForumPages.pagesToRead(0, 155))
        assertEquals(8..8, ForumPages.pagesToRead(155, 156))
        assertEquals(9..9, ForumPages.pagesToRead(160, 161))
        assertEquals(1..1, ForumPages.pagesToRead(0, 0))
    }

    @Test fun `typed text cannot break the search`() {
        assertEquals("push* notif*", ForumPages.query(" Push, \"NOTIF\"* "))
        assertEquals("a* or* b*", ForumPages.query("a OR b"))
        assertNull(ForumPages.query(" -- * "))
    }
}
