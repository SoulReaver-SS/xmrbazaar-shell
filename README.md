# Bazaar Shell

Unofficial Android app for xmrbazaar.com. It wraps the real site and adds what the site lacks on a phone:

- **Themes.** `theme.js` reads the site's stylesheets and recolors them by role (page, card, text, border, accent). About 40 presets, accent colors, or four colors of your own. A new preset is one line in `ShellTheme.kt`.
- **Alerts.** Reads the page header for unread messages and notifications, every 15 or 5 minutes. It never opens the inbox or the notifications page. Messages, orders and forum posts are separate Android notification channels, so each can be muted on its own. The header only says that some messages are unread, so a second message does not alert again until the first was read.
- **Messenger reconnect.** `shell.js` notices when the messenger socket was closed in the background and reopens the same chat when you return. A half typed message is kept, and only goes back into the chat it was written for.

The site's own encrypted messenger runs unchanged inside the app. The app has no server and sends nothing anywhere except to the site.

## Install

Every push to `main` builds an APK: Actions > build > latest run > Artifacts. New builds install over old ones.

## If something breaks

- *Page layout not recognized* under Check now: the site changed its header. Fix the selectors in `SiteHeader.kt`.
- A part of the site keeps its old color: adjust `map()` in `theme.js`.

## Before making this repo public

`app/sideload.keystore` is the signing key and its password is in the build file. That is fine for a private repo. Replace it first if the repo ever goes public.
