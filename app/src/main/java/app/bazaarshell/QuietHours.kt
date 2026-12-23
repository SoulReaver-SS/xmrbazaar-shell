package app.bazaarshell

/** Quiet hours in minutes since midnight. They may run past midnight; equal ends mean none. */
data class QuietHours(val from: Int, val to: Int) {
    fun covers(minute: Int): Boolean =
        if (from <= to) minute in from until to else minute >= from || minute < to

    companion object {
        fun clock(minute: Int): String = "%02d:%02d".format(minute / 60, minute % 60)
    }
}
