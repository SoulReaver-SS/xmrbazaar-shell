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
    private var deep = 0

    /** When the phone last woke up for anything of ours, and the longest time between two of those. */
    private var last: Long? = null
    private var apart = 0L

    /** The one that is going on: when it began, and whether the connection gave a sign of life. */
    private var began: Long? = null
    private var alive = false

    /** With every alarm, also the one for a check. The minute between them is what we ask for, and Android may take longer. */
    fun woke(now: Long, instant: Boolean) {
        last?.let { apart = maxOf(apart, now - it) }
        last = if (instant) now else null
    }

    /**
     * @param deep whether Android has the phone in its deep sleep (Doze)
     * @return the line about the other way, if that was in use until now
     */
    fun begin(now: Long, up: Long, old: Boolean, deep: Boolean = false): String? {
        val before = if (old != this.old) line(now, up) else null
        end(LONGEST)
        if (count == 0) {
            since = now
            upSince = up
        }
        this.old = old
        if (deep) this.deep++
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
        return "instant messages, ${if (old) "old" else "new"} way: woke up $count times, $deep of them in deep sleep, at most ${apart / 1000} s apart, kept awake ${seconds(total / count)} each, ${seconds(longest)} at most, " +
            "${if (old) "connection open" else "site answered"} $answered of $count times, phone asleep ${asleep / 1000} of ${(now - since) / 1000} s"
                .also {
                    count = 0
                    answered = 0
                    total = 0
                    longest = 0
                    deep = 0
                    apart = 0
                }
    }

    companion object {
        /** Milliseconds the phone stays awake for this at most. */
        const val LONGEST = 5_000L
    }
}
