package app.bazaarshell

/**
 * Settings that only automated tests have tried, never a real account, order or listing, by their title. They say
 * "Automated tests only" in front of their description. Once one of these has been seen to work for real, take it out,
 * and out of the lists in README.md, FEATURES.md and extension/settings.js.
 */
object Untested {
    val TITLES = setOf(
        "Check after you close the site", "Full details", "Remind me until I read it", "Quiet hours", "Tell me when alerts stop", "Home screen widget",
        "Watch for new listings", "Price drops on my wishlist", "Keep drafts", "Keep listing photos",
        "Vote and subscribe in place", "Clear the red dot for messages you read", "Auto reply", "Copy part of an order note", "Names for screen readers",
    )

    /** Nobody knows yet whether these can work at all. */
    val EXPERIMENTS = setOf("Native notifications")

    fun label(title: String) = if (title in EXPERIMENTS) "Experimental" else if (title in TITLES) "Automated tests only" else null
}
