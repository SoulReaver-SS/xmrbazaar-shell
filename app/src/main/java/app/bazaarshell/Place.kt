package app.bazaarshell

/**
 * Where someone can be hidden. Every place has a list of the hidden people who still show there. Whoever is on none of
 * these lists is hidden everywhere, which is how it was before there were places, and includes any that come later.
 */
enum class Place(val key: String, val title: String, val inText: String, val detail: String = "") {
    TROLLBOX("trollbox", "Trollbox", "the trollbox"),
    FORUM("forum", "Forum topics and posts", "the forum"),
    COMMENTS("comments", "Comments and reviews", "comments and reviews"),
    LISTINGS("listings", "Their listings", "their listings"),
    MESSAGES("messages", "Private messages", "private messages", "Their chat disappears from your messenger, and you get no alert when they write.");

    /** The setting with the people who still show here. */
    val shown get() = "${key}_shown"

    companion object {
        val ALL = entries.toSet()

        /** What following someone tells you about. */
        val FOLLOWED = setOf(FORUM, LISTINGS)

        /** What comes after "You're hiding someone". */
        fun tail(hidden: Set<Place>): String = when {
            hidden == ALL -> ""
            hidden.size > ALL.size / 2 -> ", except " + (ALL - hidden).joinToString(" and ") { it.inText }
            else -> " only here: " + inOrder(hidden)
        }

        /** The same for the list of hidden people. */
        fun summary(hidden: Set<Place>): String = when {
            hidden.size > ALL.size / 2 -> "Everything" + tail(hidden).removePrefix(",")
            else -> "Only " + inOrder(hidden)
        }

        /** Always in the order of the boxes, whatever was ticked first. */
        private fun inOrder(places: Set<Place>) = entries.filter { it in places }.joinToString { it.inText }

        /** What stays hidden when you follow someone. If you could not see anything they post, that comes back. */
        fun whenFollowed(hidden: Set<Place>): Set<Place> = when {
            hidden == ALL -> emptySet()
            hidden.containsAll(FOLLOWED) -> hidden - FOLLOWED
            else -> hidden
        }
    }
}
