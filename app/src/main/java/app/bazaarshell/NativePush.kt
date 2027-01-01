package app.bazaarshell

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import androidx.work.CoroutineWorker
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.OutOfQuotaPolicy
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.delay
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.IOException
import java.util.UUID

/** What a page of the site says about who is logged in, for its push server. The session in it is never stored. */
class PushAccount private constructor(val who: String, private val name: String, private val token: String, val allowed: Boolean) {
    val isGuest get() = who.isEmpty() || who == "guest"

    fun form(action: String, subscription: String, now: Long) = mapOf(
        "action" to action, "subscription" to subscription, "user_guid" to who, "session_name" to name, "session_token" to token, "date" to "${now / 1000}",
    )

    companion object {
        /** Null when it is no page of the site, or changed too much. */
        fun parse(html: String): PushAccount? {
            val code = Regex("pwa_globals\\s*=").find(html)?.let { html.substring(it.range.last) } ?: return null
            fun value(name: String) = Regex("$name\\s*:\\s*['\"]([^'\"]*)['\"]").find(code)?.groupValues?.get(1).orEmpty().replace(Regex("[^\\w\\-+=/]"), "")
            return PushAccount(value("user_guid"), value("session_name"), value("session_token"), value("push_enabled") == "enabled")
        }
    }
}

/** This phone's sign-up at the site's push server. */
data class Push(
    /** An id for your account on the site. */
    val who: String? = null,
    /** Ours, for Google Play services. Another account gets another one. */
    val id: String? = null,
    val keys: PushKeys? = null,
    val address: String? = null,
    val addressAt: Long = 0,
    val since: Long = 0,
    /** When this last talked to the push server. */
    val asked: Long = 0,
    val trouble: Trouble? = null,
    val detail: String? = null,
    /** Whether the site was told about this address when it was no longer new, see [NativePush.SETTLE]. */
    val sure: Boolean = false,
) {
    enum class Trouble { SITE, LOGIN, OFF, PHONE, REFUSED }

    val works get() = address != null && trouble == null

    /** Like the one a browser hands out. */
    fun subscription(): String = JSONObject().put("endpoint", "https://fcm.googleapis.com/fcm/send/$address").put("expirationTime", JSONObject.NULL)
        .put("keys", JSONObject().put("p256dh", keys?.public).put("auth", keys?.shared)).toString()

    fun save(): String = JSONObject().put("who", who).put("id", id).put("keys", keys?.save()).put("address", address).put("address_at", addressAt)
        .put("since", since).put("asked", asked).put("trouble", trouble?.name).put("detail", detail).put("sure", sure).toString()

    companion object {
        fun load(saved: String) = JSONObject(saved).run {
            fun text(key: String) = if (has(key)) getString(key) else null
            Push(
                text("who"), text("id"), text("keys")?.let(PushKeys::load), text("address"), getLong("address_at"), getLong("since"), getLong("asked"),
                text("trouble")?.let(Trouble::valueOf), text("detail"), optBoolean("sure"),
            )
        }
    }
}

/**
 * Native notifications: XmrBazaar's own push, received by this app. The site has a push server, but its service-worker.js, which
 * should receive what that sends, never starts because of a stray semicolon. So this does that file's part. What arrives is only
 * the signal to look: a normal check then finds out who wrote and what. The checks by the clock go on as a backup, less often,
 * see Prefs.pace. The same rules as push.js in the browser extension.
 */
object NativePush {
    /** The public key of the site's push server, from its service-worker.js. */
    const val SITE_KEY = "BIr-vsCZ5A2ZayK5A3J_RcVKLmaqk_Dx8gn7nlXft4fsc74M-h2W9NWYpnvb36NZbUm9jkgdD-3gy3UufxgXpnU"
    private const val AGAIN = 15 * 60_000L
    private const val NEW_ADDRESS = 7 * 24 * 60 * 60_000L // Google may change it now and then
    private const val TOLD_ALREADY = 10 * 60_000L
    private const val GREETING = 60_000L

    /**
     * Google can refuse what is sent to an address that it gave out only a moment ago, with "410, unsubscribed or expired".
     * An emulated phone showed that. The site greets you the moment you sign up, and a push server that hears 410 usually
     * forgets the address for good. So let a new address rest first, and sign up once more at a later check to be sure.
     */
    private const val SETTLE = 15_000L
    private const val SURE_AFTER = 60_000L
    private val lock = Mutex()

    /** When the site last got this phone's address. It greets you then, which says nothing about whether real news arrives. */
    @Volatile private var greetedAt = 0L

    /**
     * Tells the site that this phone is still here, or signs it up when it is not: the site forgets everyone when its push
     * server restarts, and its own pages renew it every hour. Does nothing while that is recent enough.
     */
    suspend fun renew(context: Context): Unit = lock.withLock { // looks at the time in here, because two checks at once would sign up twice
        val prefs = Prefs(context)
        if (!prefs.nativePush) return
        val push = prefs.push
        val pause = if (push?.trouble != null) AGAIN else if (push?.sure == false) SURE_AFTER else (prefs.renewEvery - 5) * 60_000L
        if (System.currentTimeMillis() - (push?.asked ?: 0) >= pause) enroll(context, test = false)
    }

    /** @param test has the site send its test notification */
    suspend fun signUp(context: Context, test: Boolean = false): Unit = lock.withLock { enroll(context, test) }

    private suspend fun enroll(context: Context, test: Boolean) {
        val prefs = Prefs(context)
        val now = System.currentTimeMillis()
        var push = prefs.push ?: Push(since = now)
        suspend fun end(result: Push, trouble: Push.Trouble? = null, detail: String? = null) {
            Logbook.add(context, "sign-up: ${if (trouble == null) "fine" else "trouble, ${trouble.name.lowercase()} ${Logbook.clean(detail.orEmpty())}"}")
            if (prefs.nativePush) prefs.push = result.copy(asked = System.currentTimeMillis(), trouble = trouble, detail = detail) else forget(context, result) // you turned it off meanwhile
        }
        val me = try {
            withContext(Dispatchers.IO) { PushAccount.parse(Alerts.fetch(prefs, "${Alerts.SITE}/about/")) }
        } catch (e: IOException) {
            prefs.wrong("sign-up: the page with your account", e)
            null
        }
        if (me == null) return end(push, Push.Trouble.SITE)
        if (me.isGuest) return end(push, Push.Trouble.LOGIN)
        if (!me.allowed) return end(push, Push.Trouble.OFF)

        var action = if (test) "test" else if (push.sure) "ping" else "register"
        var isNew = false
        if (test) prefs.pushes = prefs.pushes.copy(testAt = now)
        if (push.address == null || push.who != me.who) {
            forget(context, push) // for another account it has to be another address
            push = Push(me.who, UUID.randomUUID().toString().take(13), PushKeys.create(), since = push.since)
            action = "register"
            Logbook.add(context, "sign-up: new keys, for ${if (prefs.push?.who == null) "the first time or after trouble" else if (prefs.push?.who != me.who) "another account" else "a new address"}")
        }
        if (push.address == null || now - push.addressAt > NEW_ADDRESS) {
            val address = try {
                PlayServices.address(context, SITE_KEY, push.id!!)
            } catch (e: IOException) {
                return end(push, Push.Trouble.PHONE, e.message)
            }
            Logbook.add(context, "sign-up: Google gave ${if (push.address == null) "an address" else if (address == push.address) "the same address" else "another address"}")
            isNew = address != push.address
            push = push.copy(address = address, addressAt = now)
            if (isNew) {
                action = "register"
                push = push.copy(sure = false)
                delay(SETTLE)
                if (!prefs.nativePush) return forget(context, push) // you turned it off meanwhile, so the site never hears of it
            }
        }
        // Before the site hears of it, because it greets you with a first notification at once.
        if (action == "register" && prefs.nativePush) prefs.push = push.copy(trouble = Push.Trouble.SITE)
        if (action == "register") greetedAt = System.currentTimeMillis()
        val (code, answer) = try {
            withContext(Dispatchers.IO) { Alerts.post(prefs, "${Alerts.SITE}/api/push", me.form(action, push.subscription(), now)) }
        } catch (e: IOException) {
            prefs.wrong("sign-up: the site's push server", e)
            return end(push, Push.Trouble.SITE) // no answer at all. A ping signs up as well, so the address stays good.
        }
        Logbook.add(context, "sign-up: sent \"$action\", the site's push server said $code: ${Logbook.clean(answer).ifEmpty { "(nothing)" }}")
        if (code in 200..299) end(push.copy(sure = push.sure || action == "register" && !isNew)) else end(push.copy(address = null), Push.Trouble.REFUSED, "error $code")
    }

    private suspend fun forget(context: Context, push: Push?) {
        if (push?.address == null || push.id == null) return
        try {
            PlayServices.forget(context, SITE_KEY, push.id)
        } catch (e: IOException) {
            Logbook.wrong(context, "sign-up: giving the address back to Google", e) // it gets another one in any case
        }
    }

    /** You turned it on or off. */
    suspend fun set(context: Context, on: Boolean) {
        val prefs = Prefs(context)
        prefs.nativePush = on
        prefs.pushes = Prefs.Pushes()
        if (on) {
            signUp(context)
            Alerts.check(context, Alerts.By.PUSH) // what is there already did not come too late
        } else {
            val push = prefs.push
            prefs.push = null
            if (push?.address != null) try {
                withContext(Dispatchers.IO) {
                    val me = PushAccount.parse(Alerts.fetch(prefs, "${Alerts.SITE}/about/"))
                    if (me != null && me.who == push.who) Alerts.post(prefs, "${Alerts.SITE}/api/push", me.form("unsubscribe", push.subscription(), System.currentTimeMillis()))
                }
            } catch (e: IOException) {
                prefs.wrong("sign-up: telling the site that we leave", e) // without its address nothing arrives anyway
            }
            forget(context, push)
        }
        Alerts.applyMode(context)
    }

    /** For the switch that keeps the app away from your account. Without its address nothing arrives, and the site is not told. */
    suspend fun leave(context: Context) = lock.withLock {
        val prefs = Prefs(context)
        val push = prefs.push
        prefs.push = null
        forget(context, push)
    }

    /** Something arrived. The site says little in it, so the check says the rest. */
    suspend fun arrived(context: Context, message: ByteArray?) {
        val prefs = Prefs(context)
        val push = prefs.push
        if (!prefs.nativePush || push == null) return Logbook.add(context, "push: left alone, native notifications are off")
        val now = System.currentTimeMillis()
        val said = try {
            JSONObject(push.keys!!.decrypt(message!!))
        } catch (e: Exception) { // damaged or in another format, still a signal
            Logbook.add(context, "push: could not be read, ${message?.size ?: 0} bytes, ${e.javaClass.simpleName}")
            JSONObject()
        }
        val data = said.optJSONObject("data") ?: JSONObject()
        val link = data.optString("link")
        val to = data.optString("recipient")
        val text = listOf(said.optString("title").takeIf { it != "XmrBazaar" }, said.optString("body")).filterNot { it.isNullOrBlank() }.joinToString(": ").take(500)
        // Maybe for an account that was logged in before. A look costs little, but its words are not for you.
        val other = to.isNotEmpty() && to != push.who
        // About no page in particular, right after a sign-up.
        val greeting = !other && now - greetedAt < GREETING && now - prefs.pushes.testAt > GREETING && link.removePrefix(Alerts.SITE) in setOf("", "/")
        if (!greeting) prefs.pushes = prefs.pushes.run { copy(came = came + 1, last = now) }
        prefs.tell("push", "The site sent a native notification.")
        Logbook.add(
            context, "push: for ${if (to.isEmpty()) "nobody in particular" else if (other) "ANOTHER account than the one signed up (${to.length} characters, yours has ${push.who?.length})" else "this account"}, " +
                "about ${if (link.isEmpty()) "no page" else Logbook.page(link)}, ${said.optString("title").length} and ${said.optString("body").length} characters of text, fields: ${(said.keys().asSequence() + data.keys().asSequence().map { "data.$it" }).joinToString(" ")}"
        )
        if (greeting) {
            Logbook.add(context, "push: the site's greeting, so not counted")
            // Shown once, so you see that something can arrive. A second sign-up soon after brings another one.
            if (now - push.since < 60_000 && text.isNotEmpty()) Alerts.fromTheSite(context, text, "${Alerts.SITE}/")
            return
        }
        if (prefs.bySchedule && prefs.speed == Schedule.OFF) return Logbook.add(context, "push: these are hours without alerts") // the first check after them finds it
        for (wait in listOf(0L, 4_000L)) { // in case the site sent it before its pages know of it
            delay(wait)
            Alerts.check(context, Alerts.By.PUSH)
            val found = prefs.pushes
            if (found.foundAt >= now) {
                prefs.pushes = found.copy(pushed = found.pushed + found.found)
                Alerts.afterVisit(context)
                return Logbook.add(context, "push: the check found ${found.found} new")
            }
        }
        val found = prefs.pushes
        val testing = now - found.testAt < 60_000
        if (!testing && found.open > 0 && now - found.foundAt < TOLD_ALREADY) { // a check was quicker, or one before this found both
            prefs.pushes = if (found.foundLate) found.copy(open = found.open - 1, pushed = found.pushed + 1, missed = maxOf(0, found.missed - 1)) else found.copy(open = found.open - 1)
            return Logbook.add(context, "push: a check already told you about this")
        }
        if (other) return Logbook.add(context, "push: nothing new for you, so not shown")
        // The site is fine and says that nothing is new: you read this message already, or were told about this before.
        val known = link in prefs.unreadLinks || link == "${Alerts.SITE}/notifications/" && prefs.unreadLinks.isNotEmpty()
        if (!testing && prefs.lastFull >= now && (link.startsWith("${Alerts.SITE}/messenger") || known)) return Logbook.add(context, "push: nothing new on the site, so not shown")
        // Otherwise the check failed, or this is something its pages don't list, like the test. Then its own words have to do.
        Logbook.add(context, "push: ${if (testing) "the test you asked for" else "the check could not tell more"}, ${if (text.isEmpty()) "and it says nothing" else "so its own words are shown"}")
        if (text.isNotEmpty()) Alerts.fromTheSite(context, text, link.takeIf { it.startsWith("${Alerts.SITE}/") } ?: "${Alerts.SITE}/notifications/")
    }
}

/** Gets a push from Google Play services. Nobody else is allowed to send one, see the manifest. */
class PushReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val id = Prefs(context).push?.id
        val mine = id != null && intent.getStringExtra("subtype") == PlayServices.subtype(id)
        Logbook.add(
            context, "push: Google delivered one, ${intent.getByteArrayExtra("rawData")?.size ?: 0} bytes, sent ${intent.extras?.getLong("google.sent_time")?.takeIf { it > 0 }?.let { "${System.currentTimeMillis() - it} ms ago" } ?: "at an unknown time"}" +
                (if (mine) "" else ", for an address this app gave up, so left alone") + Logbook.asleep(context)
        )
        if (!mine) return
        // A check can take longer than a receiver may.
        val work = OneTimeWorkRequestBuilder<PushWorker>().setInputData(workDataOf(PushWorker.MESSAGE to intent.getByteArrayExtra("rawData")))
        if (Build.VERSION.SDK_INT >= 31) work.setExpedited(OutOfQuotaPolicy.RUN_AS_NON_EXPEDITED_WORK_REQUEST) // before that it would need a notification of its own
        WorkManager.getInstance(context).enqueue(work.build())
    }
}

class PushWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        NativePush.arrived(applicationContext, inputData.getByteArray(MESSAGE))
        return Result.success()
    }

    companion object {
        const val MESSAGE = "message"
    }
}
