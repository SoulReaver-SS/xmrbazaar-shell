package app.bazaarshell

import java.util.Locale

/**
 * What the wakings for instant messages came to, for one line in the log every few minutes instead of one for each. The line has the
 * same numbers for both ways, see FastCheckService, so that a night with one can be compared with a night with the other.
 * All times are in milliseconds since the phone started. Those called up stand still while it sleeps.
 */
class Wakings {
    private var count = 0
    private var answered = 0
    private var total = 0L
    private var longest = 0L
    private var old = false
    private var since = 0L
    private var upSince = 0L

    /** The one that is going on: when it began, and whether the connection gave a sign of life. */
    private var began: Long? = null
    private var alive = false

    /** @return the line about the other way, if that was in use until now */
    fun begin(now: Long, up: Long, old: Boolean): String? {
        val before = if (old != this.old) line(now, up) else null
        end(LONGEST)
        if (count == 0) {
            since = now
            upSince = up
        }
        this.old = old
        began = now
        alive = false
        return before
    }

    /** The new way: the site answered. The old way: the connection is open, as far as the page knows. */
    fun answered() {
        alive = true
    }

    /** The phone may sleep again. Without this the waking took its full time. */
    fun rest(now: Long) = end(now - (began ?: now))

    private fun end(took: Long) {
        if (began == null) return
        began = null
        count++
        if (alive) answered++
        minOf(took, LONGEST).let {
            total += it
            longest = maxOf(longest, it)
        }
    }

    /** Everything since the last line, and starts over. Null if there was nothing. */
    fun line(now: Long, up: Long): String? {
        end(LONGEST)
        if (count == 0) return null
        fun seconds(ms: Long) = String.format(Locale.ROOT, "%.1f s", ms / 1000.0)
        val asleep = ((now - since) - (up - upSince)).coerceAtLeast(0)
        return "instant messages, ${if (old) "old" else "new"} way: woke up $count times, kept awake ${seconds(total / count)} each, ${seconds(longest)} at most, " +
            "${if (old) "connection open" else "site answered"} $answered of $count times, phone asleep ${asleep / 1000} of ${(now - since) / 1000} s"
                .also {
                    count = 0
                    answered = 0
                    total = 0
                    longest = 0
                }
    }

    companion object {
        /** Milliseconds the phone stays awake for this at most. */
        const val LONGEST = 5_000L
    }
}
