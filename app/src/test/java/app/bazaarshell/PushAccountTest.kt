package app.bazaarshell

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class PushAccountTest {
    private fun page(guid: String, push: String) = """<div class="header"></div><script>var ws = { user_guid: 'other', session_token: 'other' };</script>
        <script>
        var pwa_globals = {
          user_guid: '$guid',
          session_name: 'name1',
          session_token: 'tok+/=1<x>',
          push_enabled: '$push',
        }
        </script>"""

    @Test
    fun readsWhoIsLoggedIn() {
        val me = PushAccount.parse(page("id1", "enabled"))!!
        assertEquals("id1", me.who)
        assertEquals(false, me.isGuest)
        assertEquals(true, me.allowed)
        // The site's own code leaves out the same characters.
        assertEquals(mapOf("action" to "ping", "subscription" to "{}", "user_guid" to "id1", "session_name" to "name1", "session_token" to "tok+/=1x", "date" to "5"), me.form("ping", "{}", 5_900))
    }

    @Test
    fun seesGuestsAndThatPushIsOff() {
        assertEquals(true, PushAccount.parse(page("guest", "disabled"))!!.isGuest)
        assertEquals(true, PushAccount.parse(page("", "disabled"))!!.isGuest)
        assertEquals(false, PushAccount.parse(page("id1", "disabled"))!!.allowed)
        assertNull(PushAccount.parse("<html>Down for maintenance</html>"))
    }

    @Test
    fun remembersItself() {
        val push = Push(who = "id1", id = "abc", keys = PushKeys.create(), address = "tok:en", addressAt = 4, since = 1, asked = 3, trouble = Push.Trouble.REFUSED, detail = "error 500")
        val again = Push.load(push.save())
        assertEquals(push.save(), again.save())
        assertEquals(false, again.works)
        assertEquals(true, again.copy(trouble = null).works)
        assertEquals(false, again.copy(trouble = null, address = null).works)
        assertEquals("https://fcm.googleapis.com/fcm/send/tok:en", org.json.JSONObject(push.subscription()).getString("endpoint"))
        assertEquals(Push(since = 7).save(), Push.load(Push(since = 7).save()).save())
    }
}
