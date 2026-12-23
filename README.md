<p align="center"><img src="docs/logo.png" width="170" alt="Pirate parrot inside two circling arrows"></p>

<h1 align="center">XmrBazaar Shell++</h1>

<p align="center"><b>The real <a href="https://xmrbazaar.com">xmrbazaar.com</a> in an Android app, with the things it lacks on a phone.</b><br>Alerts that arrive, chats that reconnect, 44 themes, and full control over who and what you see.</p>

<p align="center"><a href="#install">Install</a> &nbsp;•&nbsp; <a href="FEATURES.md">Every feature explained</a> &nbsp;•&nbsp; <a href="#please-read-before-you-use-it">Unofficial alpha, please read</a></p>

<p align="center">
<img src="docs/amber.png" width="19%" alt="Homepage in Amber terminal">
<img src="docs/dracula.png" width="19%" alt="Homepage in Dracula">
<img src="docs/christmas.png" width="19%" alt="Homepage in Christmas night, with snow and a snowman">
<img src="docs/halloween.png" width="19%" alt="Homepage in Halloween">
<img src="docs/nord-light.png" width="19%" alt="Homepage in Nord light">
</p>

## What's new

| Feature | What it does |
|---|---|
| **[Hide the homepage banner](FEATURES.md#hide-the-homepage-banner-or-the-featured-section)** | The artwork and sponsor at the top are gone, so listings come first. |
| **[Hide the featured section](FEATURES.md#hide-the-homepage-banner-or-the-featured-section)** | The block of boosted listings on the homepage is gone. They still show among the other listings. |
| **[Hide anyone everywhere](FEATURES.md#hide-people)** | Their listings, forum posts, comments and trollbox messages disappear. |
| **[Hide old listings](FEATURES.md#hide-listings-older-than-30-days)** | Skip listings older than 30 days, and [sellers gone for 30 days](FEATURES.md#hide-sellers-gone-for-30-days). |
| **[Price drop alerts](FEATURES.md#price-drops-on-your-wishlist)** | Your phone tells you when something on your wishlist gets cheaper. |
| **[Follow sellers](FEATURES.md#follow-sellers)** | Get an alert when a seller you like posts a new listing. |
| **[Forum search](FEATURES.md#forum-search)** | Search every forum post from inside the app, even offline. |
| **[Private notes](FEATURES.md#private-notes)** | Write "paid late" or "good buyer" on anyone. Only you see it. |
| **[Keep listing photos](FEATURES.md#keep-listing-photos)** | A missed checkbox no longer wipes the photos of your new listing. |
| **[Auto reply](FEATURES.md#auto-reply)** | Answers messages for you while you are away. Experimental. |
| **[Home screen widget](FEATURES.md#home-screen-widget)** | Unread messages and orders without opening the app. |
| **[Names for screen readers](FEATURES.md#names-for-screen-readers)** | Names the messenger's buttons and chats for blind users. |
| **[14 app icons](FEATURES.md#app-icons)** | The pirate parrot, the full pirate logo or XmrBazaar's own logo. |

### Your homepage, before and after

<table>
<tr><th>As the site shows it</th><th>Banner and featured section hidden</th><th>The switches</th></tr>
<tr>
<td><img src="docs/before.png" width="270" alt="The homepage with its banner and the featured section"></td>
<td><img src="docs/after.png" width="270" alt="The same homepage with both hidden, so the newest listings come first"></td>
<td><img src="docs/switches.png" width="270" alt="The hide switches in the app settings"></td>
</tr>
</table>

These switches are off until you turn them on. Sellers and the sponsor are blurred here, not in the app.

### More from the app

<p align="center">
<img src="docs/menu.png" width="32%" alt="The menu behind the parrot button">
<img src="docs/speeds.png" width="32%" alt="Alert speeds from instant messages to every hour">
<img src="docs/search.png" width="32%" alt="Forum search results for the word notifications">
</p>

## Everything else

**Alerts**
- [Messages, orders and forum replies](FEATURES.md#notifications-that-arrive) as real phone notifications, checked every 1 to 60 minutes, with quiet hours and reminders
- [Instant messages](FEATURES.md#instant-messages-experimental) within seconds, with the sender's name. Experimental.
- [New listings](FEATURES.md#watch-for-new-listings) that match your words

**Messenger**
- [Reconnects by itself](FEATURES.md#reconnect) and keeps your half typed message
- [Saved replies](FEATURES.md#saved-replies) for the questions you get every day
- [Saves your key backup](FEATURES.md#save-the-key-backup) to the phone

**People**
- [Hide comments from flagged people](FEATURES.md#hide-comments-from-flagged-people)

**Browsing**
- [Clear all notifications](FEATURES.md#clear-notifications) in one tap
- [Copy just part of an order note](FEATURES.md#copy-part-of-an-order-note)
- [Tap an @mention](FEATURES.md#linked-mentions) to open that profile

**Looks**
- [44 themes](FEATURES.md#themes), from Dracula, Nord and Gruvbox to a snowy Christmas and a haunted Halloween, or your own colors
- [14 app icons](FEATURES.md#app-icons) to pick from

<p align="center"><img src="docs/app-icons.png" width="60%" alt="All fourteen app icons"></p>

Nearly every extra has its own switch. Many of them started as a post on the XmrBazaar forum: [each feature's page](FEATURES.md) says who asked for it, links to the post and explains how it works.

## Install

1. Get your recovery code from the site's messenger first. Your messenger keys stay on each device, so you need the code to read your chats in the app.
2. On GitHub, open Actions > build > the latest run > Artifacts and download the APK. GitHub asks you to log in for that.
3. Install it on your phone (Android 8 or newer), log in to the site and enter the recovery code.
4. Tap the parrot at the top right, then App settings, and choose how fast you want your alerts.

New builds install over old ones and keep your login.

## Build it yourself

`gradle testReleaseUnitTest assembleRelease` with JDK 17 and Gradle 8.11, or fork the repository and let its workflow run. Without the signing secrets the build is signed with a throwaway key, so it cannot update an app from here.

The key for builds from here is in the repository's secrets `SIGNING_KEY` and `SIGNING_PASSWORD`. The keystore in versions before December 23, 2026 is retired. Do not install anything signed with it.

## If something breaks

- *Page layout not recognized* under Check now: the site changed its header. Fix the selectors in `SiteHeader.kt`.
- Someone hidden still shows somewhere: add the place to `PLACES` in `browse.js`.
- A part of the site keeps its old color: adjust `map()` in `theme.js`.
- A new theme is one line in `ShellTheme.kt`.

## Please read before you use it

**Unofficial.** This app is not made by, affiliated with or endorsed by XmrBazaar. XmrBazaar's name and logo belong to XmrBazaar.

**Private.** There is no server and no tracking. The app itself talks to xmrbazaar.com and to nobody else. The site's own encrypted messenger runs inside it unchanged.

> [!WARNING]
> **This is an alpha. It is very experimental.** Many features have never been tested on a real phone. So far only the basic alerts are confirmed to work on one. Things may break, alerts may be late or missing, and features may do nothing. Do not rely on this app alone for orders or messages that matter, keep the site's own alerts on, and keep a backup of your messenger's recovery code. [What was tested, feature by feature](FEATURES.md#what-has-been-tested).

> [!CAUTION]
> **Use it at your own risk.** Check the code yourself before you install it, and DYOR. The app opens your XmrBazaar account and holds your messenger keys, so do not take our word for any of this. We accept no responsibility for anything that goes wrong, including lost messages, orders, keys, accounts or money. Using it is entirely your own responsibility.

**Made by AI.** All of the code, tests and documentation here was written by Claude Opus 5.6, an AI model by Anthropic, at extra effort. The owner of this repository had the idea, chose the features and directed the work. Nobody has independently reviewed the code.
