# Bazaar Shell

Unofficial Android app for xmrbazaar.com. It wraps the real site and adds what the site lacks on a phone:

- **Themes.** `theme.js` reads the site's stylesheets and recolors them by role (page, card, text, border, accent). About 45 presets, accent colors, or four colors of your own. A new preset is one line in `ShellTheme.kt`. The Christmas and Halloween themes also load `season.js` for snow, Santa, bats and so on.
- **Alerts.** Reads the page header for unread messages and notifications, every 1 to 60 minutes. It never opens the inbox or the notifications page. Quiet hours, reminders until read, and a separate Android channel for messages, orders, forum and new listings. The header only says that some messages are unread, so a second message does not alert again until the first was read.
- **Instant messages (experimental).** `InstantListener.kt` keeps the site's messenger open in a hidden page on the chat list, so every message alerts with the sender's name. It never opens a chat, so nothing is marked as read.
- **New listing alerts.** Matches your searches and the sellers you follow against the site's RSS feed, every 30 minutes at most.
- **Hiding.** `browse.js` hides people everywhere (listings, forum, comments, reviews, trollbox, chat list), sellers gone for 30 days, listings older than 30 days, and comments from flagged people. All of it happens on the phone.
- **Reconnect.** `shell.js` notices when the messenger or trollbox socket was closed in the background and reconnects in place when you return, keeping the open chat and what you were typing. If that fails it reloads the same chat.
- **Extras.** Saved replies in chats, saving the messenger's key backup to the phone, selecting part of an order note, linked @mentions, hiding the homepage banner or featured section, and clearing notifications by pressing the site's own "mark as read" button. All but the backup can be switched off in the settings.
- **App icons.** Eight variants of the pirate parrot, switched through activity aliases in `AppIcon.kt`.

The site's own encrypted messenger runs unchanged inside the app. The app has no server and sends nothing anywhere except to the site.

## Install

Every push to `main` builds an APK: Actions > build > latest run > Artifacts. New builds install over old ones.

## If something breaks

- *Page layout not recognized* under Check now: the site changed its header. Fix the selectors in `SiteHeader.kt`.
- Someone hidden still shows somewhere: add the place to `PLACES` in `browse.js`.
- A part of the site keeps its old color: adjust `map()` in `theme.js`.

## Before making this repo public

`app/sideload.keystore` is the signing key and its password is in the build file. That is fine for a private repo. Replace it first if the repo ever goes public.
