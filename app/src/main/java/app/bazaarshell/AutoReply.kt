package app.bazaarshell

/** When to answer for you. The sending itself happens in listen.js. */
object AutoReply {
    const val AGAIN_HOURS = 12
    const val AFTER_USE_MINUTES = 30

    /**
     * @param lastReply when this person last got the auto reply, null for never
     * @param lastUse when you last had the messenger open yourself
     */
    fun due(now: Long, lastReply: Long?, lastUse: Long): Boolean =
        (lastReply == null || now - lastReply >= AGAIN_HOURS * 3_600_000L) && now - lastUse >= AFTER_USE_MINUTES * 60_000L
}
