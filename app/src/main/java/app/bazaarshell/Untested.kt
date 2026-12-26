package app.bazaarshell

/**
 * Settings that were never tried with a real account, order or listing, by their title. They say "Untested" in front
 * of their description. What works on the real site does not belong here. Once one of these has been seen to work for real,
 * take it out, and out of the lists in README.md, FEATURES.md and extension/settings.js.
 */
object Untested {
    val TITLES = setOf(
        "Native notifications", "Messages", "Full details", "Remind me until I read it", "Quiet hours", "Tell me when alerts stop", "Home screen widget",
        "Watch for new listings", "Price drops on my wishlist", "Keep drafts", "Keep listing photos",
        "Vote and subscribe in place", "Clear the red dot for messages you read", "Reconnect chats", "Saved replies button", "Auto reply", "Clear all button", "Copy part of an order note", "Names for screen readers",
    )
}
