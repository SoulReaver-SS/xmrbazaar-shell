<p align="center"><img src="docs/logo.png" width="170" alt="A coin with a pirate hat inside two circling arrows"></p>

<h1 align="center">XmrBazaar Shell++</h1>

<p align="center">An unofficial wrapper around <a href="https://xmrbazaar.com">XmrBazaar</a> for Android, and an extension for Brave, Chrome and Firefox.<br>It shows the same site, with chats that reconnect, ways to hide people and inactive listings, alerts, a forum search and other colors on top. Alpha.</p>

<p align="center"><a href="https://github.com/SoulReaver-SS/xmrbazaar-shell/releases/latest">Download</a> &nbsp;•&nbsp; <a href="#install">Install</a> &nbsp;•&nbsp; <a href="#in-your-browser-on-a-pc">For your browser</a> &nbsp;•&nbsp; <a href="FEATURES.md">Every feature explained</a> &nbsp;•&nbsp; <a href="#what-was-tested-and-how">What was tested</a> &nbsp;•&nbsp; <a href="#please-read-before-you-use-it">Please read first</a></p>

It works a bit like an ad blocker. With uBlock Origin, a website still sends you its normal page, and your browser leaves out the ads before you see them. This does the same kind of thing for XmrBazaar: the page comes straight from the site, and on your device it hides the people and listings you don't want to see, changes the colors and adds what is missing, like a forum search.

It goes further than an ad blocker in one way: for things like message alerts, it also uses your login to look at the site by itself. [One switch](#using-it-without-your-account) turns all of that off.

## Chats that reconnect

The site closes the WebSocket connection of its messenger and trollbox when the page is in the background, and never opens it again. Until you refresh the page, no message is sent or arrives. <sup>[forum](https://xmrbazaar.com/forum/topic/12/post/1972/#post_1972)</sup>

<p align="center">
<img src="docs/lost.png" width="36%" align="top" alt="A chat on the site after the connection was lost, with the error Websocket connection closed and a line that asks to copy the draft and refresh the page">
<img src="docs/back.png" width="36%" align="top" alt="The same chat with the app: no error, a message that came in the meantime, and the draft still in the box">
</p>

Left, the site: you get this error and have to refresh the page yourself. Right, [with the app](FEATURES.md#reconnect): it does what the website is supposed to do and reconnects the closed WebSocket. You stay in the same chat, messages from the meantime are there, and so is what you were typing. In a group chat it refreshes the page for you.

## Hiding people

Hide someone, and their trollbox messages, chats, listings, posts and comments no longer show in the app. They are not told, and nothing changes for others. <sup>[forum](https://xmrbazaar.com/forum/topic/78/)</sup>

<p align="center">
<img src="docs/hide.png" width="32%" align="top" alt="The question when hiding someone, with a box for everything, the trollbox, the forum, comments and reviews, their listings and private messages">
<img src="docs/hidden.png" width="32%" align="top" alt="The list of hidden people, grouped by what is hidden of them">
<img src="docs/profile.png" width="32%" align="top" alt="Follow, Hide, a private note and the button Count the reviews on a profile">
</p>

- **[Hide](FEATURES.md#hide-people):** Everything, or only in the places you tick. Someone who is just a nuisance in the trollbox can be hidden only there.
- **[Hidden people](FEATURES.md#hide-people):** Everyone you hide, grouped by what is hidden of them. Press a name to change it, or show one or all of them again.
- **[Profiles](FEATURES.md#buttons-on-profiles):** Follow, Hide and a [private note](FEATURES.md#private-notes) that only you see. A small icon marks people you wrote about: good, careful, avoid, or AI account. [Following](FEATURES.md#follow-people) someone gets you alerts about their new listings and forum posts, and what they write in the trollbox if you tick that.

## Inactive listings

The site keeps showing listings of sellers who have not been online for months. The app can hide [sellers gone for 30 days](FEATURES.md#hide-sellers-gone-for-30-days), [listings older than 30 days](FEATURES.md#hide-listings-older-than-30-days) and [listings without a photo](FEATURES.md#hide-listings-without-a-photo). All of this is off at first. <sup>[forum](https://xmrbazaar.com/forum/topic/409/)</sup>

## Customizing the homepage

You decide what the homepage shows. Each part has its own switch, and all of them stay visible until you hide them.

<p align="center">
<img src="docs/before.png" width="32%" align="top" alt="The homepage with its banner and the featured section">
<img src="docs/settings-pictures.png" width="32%" align="top" alt="The settings for the homepage in the look with pictures: a small homepage where you tap the parts you want to hide">
<img src="docs/homepage-hidden.webp" width="32%" align="top" alt="A homepage with most parts hidden: the newest listings start right below the search, in the Christmas theme with snow">
</p>

- **As it is:** With the numbers at the top, the banner and paid listings first.
- **[Pick what to hide](FEATURES.md#hide-parts-of-the-homepage):** Tap a part on the small homepage. That is how the settings start out. The look with full texts, under Dev, has a switch for each part: the numbers, the banner, the category icons, the row of buttons, the ad line, the featured section and more.
- **Customized:** Most parts are hidden here, so the newest listings start right below the search. It also has a Forum link in the top row, a flag for [reporting a listing](FEATURES.md#report-a-listing-with-one-click), and the Christmas theme with snow.

Sellers, their listings and the sponsor are blurred in these pictures.

## Alerts

The site tells you about messages and orders, and those come only sometimes. The app looks for itself and shows a notification on your phone. <sup>[forum](https://xmrbazaar.com/forum/topic/12/post/2463/#post_2463)</sup>

<p align="center">
<img src="docs/alerts-all.webp" width="90%" alt="Four pictures: alerts with two messages from Alice, one from Bob and an order, an alert about a new order with its price, status and order note, the choice of what message alerts say, and different alert speeds by the hour">
</p>

- **[Messages](FEATURES.md#alerts-that-say-who-and-what):** One alert per person, with their name and the message, decrypted on your phone. Reviews and forum replies come with their text.
- **[Orders](FEATURES.md#alerts-that-say-who-and-what):** With the buyer, item, price, status, payment and order note. You can make alerts say less.
- **[Hours](FEATURES.md#alert-speed-by-the-hour):** How often it checks, from every 5 to every 60 minutes, or off. It can differ by the hour. [Instant messages](FEATURES.md#instant-messages) have only had automated tests so far.

Alerts have buttons to [mark something as read or be reminded in an hour](FEATURES.md#buttons-on-alerts). If the phone stops the checks, the app [says so](FEATURES.md#tell-me-when-alerts-stop).

**[Native notifications](FEATURES.md#native-notifications)** are an experiment: a switch in the same settings, in the app and in Brave and Chrome, off at first. XmrBazaar has push notifications of its own that never start in a browser because of one wrong character. This receives them instead.

- **In the browser extension it works.** In Brave, real messages came through within seconds.
- **On the phone it does not work yet.** Only the site's own test notification arrives, never one about a real message. We are looking into it, but the code of the site's push server is closed, so it is like testing a black box. Use the normal checks there, which don't depend on it.

These notifications pass through Google, which sees that something was sent, but not what.

If an alert does not come, [the log](FEATURES.md#the-log) shows what happened.

## The forum

The site has no search for its forum. The app reads the public forum once and searches that copy. It also tells you about new threads and makes writing easier. <sup>[forum](https://xmrbazaar.com/forum/topic/330/)</sup>

<p align="center">
<img src="docs/search.png" width="32%" align="top" alt="Forum search with the best match first and the found words marked">
<img src="docs/forum.png" width="32%" align="top" alt="The forum with the speech bubbles at the top, the button Search the forum, and Follow buttons next to the sections">
<img src="docs/bbcode.png" width="32%" align="top" alt="The box for a forum post with the buttons B, U, Link, Picture and Preview above it, and the preview of the post below">
</p>

- **[Forum search](FEATURES.md#forum-search):** Every topic and post, best match or newest first. It forgives typos, works offline, and what you type stays on your phone.
- **[What is new](FEATURES.md#forum-icon-and-red-dots):** Follow the whole forum or some of its sections. The icon at the top turns red, and a red dot shows which topic it is. [Alerts](FEATURES.md#new-forum-threads) if you like.
- **[Buttons for BBCode](FEATURES.md#buttons-for-bbcode):** With a preview. XmrBazaar only shows BBCode in posts by people who donated.

## The menu and the settings

<p align="center">
<img src="docs/menu.png" width="32%" align="top" alt="The menu behind the coin button: app settings, themes, the forum, trollbox, forum search and more">
<img src="docs/settings.png" width="32%" align="top" alt="The first page of the app settings, sorted into Alerts, People, Listings, Trollbox, Forum and more, with a search on top">
<img src="docs/settings-retro.png" width="32%" align="top" alt="The first page of the app settings in the look of an old office computer, gray with a blue title bar">
</p>

- **Menu:** Behind the coin with the pirate hat at the top right, with the [fullscreen trollbox](FEATURES.md#fullscreen-trollbox) and [Clear notifications](FEATURES.md#clear-notifications). <sup>[forum](https://xmrbazaar.com/forum/topic/424/)</sup>
- **[Settings](FEATURES.md#the-settings):** Nearly everything the app adds can be turned off, with a line on what it does. Type a word on top to find a setting.
- **Another look:** With a full text for every setting, or as an old computer. You pick it under Dev.

## Colors and themes

<p align="center">
<img src="docs/solarpunk.webp" width="49%" alt="Moving picture of Solarpunk: torn clouds, a burning paper sun and eyes that look around, on both sides of a homepage with made up listings">
<img src="docs/lunarpunk.webp" width="49%" alt="Moving picture of Lunarpunk: a forest of printed plants that sway and shoot up under the moon, behind a homepage with made up listings">
</p>

<p align="center">
<img src="docs/cats.webp" width="98%" alt="Moving picture of Cats at night: a homepage with made up listings in a cardboard box, a cat made of three letters asleep on a card, a white paper cat that stands next to the hole it was cut from, says something in a paper speech bubble and gets petted, a black cat that pushes a cup over the edge, and a red laser dot that they all watch">
</p>

<p align="center">
<img src="docs/amber.png" width="19%" alt="Homepage in Amber terminal">
<img src="docs/silkroad.png" width="19%" alt="Homepage in Silk Road, with a big camel behind the page and a caravan at the bottom">
<img src="docs/anonymous.png" width="19%" alt="Homepage in Anonymous, with the Guy Fawkes mask behind the page and the emblem in the corner">
<img src="docs/matrix.png" width="19%" alt="Homepage in Matrix, with code raining behind the page">
<img src="docs/christmas.png" width="19%" alt="Homepage in Christmas night, with Santa, a tree and a cabin behind the page, and falling snow that piles up">
</p>

<p align="center">
<img src="docs/sovereign.png" width="19%" alt="Homepage in Sovereign Individual, with someone on a rock above the fog">
<img src="docs/bazaar.png" width="19%" alt="Homepage in Night bazaar, with market stalls and lanterns that rise into the sky">
<img src="docs/dandelion.png" width="19%" alt="Homepage in Dandelion, with dandelions and seeds that drift away in the dark">
<img src="docs/manifesto.png" width="19%" alt="Homepage in Hacker Manifesto, with green binary behind the page and the text typing itself below">
<img src="docs/zone.png" width="19%" alt="Homepage in The Zone, with three photos below each other behind the page">
</p>

At first the app looks like the site's own dark mode. There are 52 color schemes, and 24 scenes with something going on behind the page. [Each can be changed](FEATURES.md#themes), and takes [your own picture, another font and music](FEATURES.md#your-own-picture-fonts-and-music). A short code lets you [share a theme](FEATURES.md#share-a-theme). [Snow and rain](FEATURES.md#snow-and-rain) can fall in all of them, and there are [31 app icons](FEATURES.md#app-icons).

## Listings without a photo

Many listings have no photo, and the site shows the same gray picture for all of them. The app puts a drawing there instead, one for each kind of listing, light or dark:

<p align="center">
<img src="docs/no-photo-minimalist.webp" alt="Ten listings without a photo, each with a simple line drawing for its kind: price tag, magnifying glass, service bell, briefcase, shop, gavel, house and banknote">
<img src="docs/no-photo-minimalist-dark.webp" alt="The same ten listings in dark mode, with the drawings in gray lines on black">
</p>

It starts with this minimalist set in dark. There is also a colorful set with several drawings of each, picked at random every time a page loads. You can also have plain black, or the static of an old TV. You choose under Listings in the settings, or keep the gray picture there, and it does not change with your theme. The drawings show on the homepage and in lists and searches, in the app and in your browser. An offer you open stays as it is.

**How this came to be:** AilliA made seven pictures of cameras with the Monero sign in the lens, to use in place of the gray one. Those placeholder images inspired this whole feature. They are in the app as a set of their own, for every listing without a photo:

<p align="center">
<img src="docs/no-photo-cameras.webp" alt="Seven listings without a photo, each with a different camera by AilliA that has the Monero sign in its lens">
</p>

The cameras are by AilliA, and their dark versions were made from them. The other drawings are our own. The listings in these pictures are made up. [More about it](FEATURES.md#drawings-for-listings-without-a-photo).

## Using it without your account

If you would rather not have an unofficial app do anything with your account, you can still use the rest of it. "Keep every feature that touches my account off" is a switch in the settings, under Dev, in the app and in the browser extension.

<p align="center">
<img src="docs/account-switch.png" width="36%" align="top" alt="The page Dev in the app settings, with the switch Keep every feature that touches my account off turned on">
<img src="docs/account-off.png" width="36%" align="top" alt="The settings for chats and orders with the switch on: Reconnect chats, the red dot and Clear all are dimmed and say that they are off and where the switch is">
</p>

- **What goes off:** Alerts about messages and orders, reconnecting chats, auto reply, native notifications, and everything else that reads or sends something with your login. These settings are dimmed and say why.
- **What stays:** Themes, hiding people, private notes, inactive listings, drafts, the forum search, and alerts for people and listings you follow. Those only read public pages.

The site itself works as always, so you can still log in and trade. Turn the switch off again and everything is the way you had it. It is off at first and had only automated tests so far. [What exactly it covers](FEATURES.md#keep-every-feature-that-touches-my-account-off)

## In your browser on a PC

<p align="center">
<img src="docs/brave-alerts.png" width="49%" alt="The alert settings of the extension, with how often it checks and what alerts say">
<img src="docs/brave-search.png" width="49%" alt="The forum search in the browser, with two posts that contain the words notifications and email">
</p>
<p align="center">
<img src="docs/brave-wide.webp" width="98%" alt="The homepage on a screen 2560 pixels wide, with eight listings in a row in place of five">
</p>

The extension has hiding, following, private notes, saved replies, drafts, alerts, forum search and the themes, and reads [the same backup file](FEATURES.md#backup). The coin at the top of the browser shows how much is unread, and a click on it brings you to the site. On a wide screen the site can use [the full width](FEATURES.md#full-width), and themes have [their own cursors](FEATURES.md#cursors). Instant messages, auto reply and marking things as read from an alert are only in the app. [How it works and what was tested](FEATURES.md#browser-extension), or install it in [Brave or Chrome](#on-your-pc) or [Firefox](#in-firefox). In Firefox [a few things are different](FEATURES.md#in-firefox). The switch that [keeps it off your account](#using-it-without-your-account) is in all of them.

## All features

Automated tests only means that it went through tests on emulated phones and in test browsers, some only in part, but that nobody has confirmed it yet with a real account, order or listing. Experimental means that nobody can say yet how reliable it is. The settings mark these too.

**Messenger**
- [Reconnects](FEATURES.md#reconnect) when the chat loses its connection, and keeps what you typed <sup>[forum](https://xmrbazaar.com/forum/topic/12/post/1972/#post_1972)</sup>
- [The red dot](FEATURES.md#the-red-dot) goes away once you have read everything, and does not show for people whose messages you hide, automated tests only
- [Fullscreen trollbox](FEATURES.md#fullscreen-trollbox), or [on the left, in the middle, and see-through](FEATURES.md#trollbox-where-you-want-it), automated tests only
- [Hides repeats and words](FEATURES.md#hide-repeats-and-words-in-the-trollbox) in the trollbox, and can [save the chat](FEATURES.md#the-saved-trollbox-chat) to search it, automated tests only
- [Saved replies](FEATURES.md#saved-replies)
- [Auto reply](FEATURES.md#auto-reply), automated tests only
- [Names for screen readers](FEATURES.md#names-for-screen-readers) on buttons and chats, automated tests only
- [Saves the key backup](FEATURES.md#save-the-key-backup) to the phone, automated tests only

**People**
- [Hide people](FEATURES.md#hide-people), everywhere or only in the places you pick
- [Follow, Hide and your note on profiles](FEATURES.md#buttons-on-profiles), like LocalMonero had
- [Private notes](FEATURES.md#private-notes)
- [A warning behind look-alike names](FEATURES.md#look-alike-names), with the real name in it, automated tests only
- [Warnings in chats](FEATURES.md#warnings-in-chats) about links that leave the site and money for trips, automated tests only
- [Counts someone's reviews](FEATURES.md#count-the-reviews), and [starts a scam report](FEATURES.md#report-a-scam) for the forum, automated tests only
- [Hide comments from flagged people](FEATURES.md#hide-comments-from-flagged-people)

**Browsing and selling**
- [Hide sellers gone for 30 days](FEATURES.md#hide-sellers-gone-for-30-days)
- [Hide listings older than 30 days](FEATURES.md#hide-listings-older-than-30-days)
- [Hide listings without a photo](FEATURES.md#hide-listings-without-a-photo), or [with words you pick](FEATURES.md#hide-listings-by-words), or all but [Top Sellers](FEATURES.md#only-top-sellers), automated tests only
- [A sprout behind new sellers](FEATURES.md#new-sellers), automated tests only
- [Forum search](FEATURES.md#forum-search), best match or newest first
- [Forum icon and red dots](FEATURES.md#forum-icon-and-red-dots) for new threads and posts you follow, automated tests only
- [Buttons for BBCode](FEATURES.md#buttons-for-bbcode) with a preview, automated tests only
- [Votes and subscriptions](FEATURES.md#votes-and-subscriptions-in-place) without the page loading again, automated tests only
- [Links on post numbers](FEATURES.md#links-on-post-numbers), hold one to copy it
- [Hide parts of the homepage](FEATURES.md#hide-parts-of-the-homepage), each with its own switch
- [Drawings for listings without a photo](FEATURES.md#drawings-for-listings-without-a-photo) in place of the gray picture
- [A bigger box to write in](FEATURES.md#bigger-writing-box) for forum posts and listings, that grows with the text
- [Keeps the photos of a new listing](FEATURES.md#keep-listing-photos) when the form comes back with an error, and [makes photos fit](FEATURES.md#photos-that-fit), automated tests only <sup>[forum](https://xmrbazaar.com/forum/topic/340/)</sup>
- [Clear all notifications](FEATURES.md#clear-notifications) at once
- [Copy part of an order note](FEATURES.md#copy-part-of-an-order-note), automated tests only <sup>[forum](https://xmrbazaar.com/forum/topic/360/)</sup>
- [Report a listing](FEATURES.md#report-a-listing-with-one-click) with one click and a few seconds to undo it, off at first, automated tests only
- [The Monero Map](FEATURES.md#the-monero-map) works when the site's own page stays blank, automated tests only
- [Full width](FEATURES.md#full-width) on a PC, for the parts of the site you pick, automated tests only
- [@names are links](FEATURES.md#linked-mentions) in posts, comments, listings, chats and the trollbox <sup>[forum](https://xmrbazaar.com/forum/topic/406/)</sup>
- [Web addresses are links](FEATURES.md#links-for-web-addresses) in the trollbox and in private messages, off at first, automated tests only

**Alerts**
- [Messages, orders, reviews and forum replies](FEATURES.md#notifications-that-arrive), checked every 5 to 60 minutes, with quiet hours and reminders
- [What alerts say](FEATURES.md#alerts-that-say-who-and-what): the name and text of messages, or less
- [Full details](FEATURES.md#alerts-that-say-who-and-what) of orders, reviews and replies in the alert, automated tests only
- [Native notifications](FEATURES.md#native-notifications), sent by XmrBazaar itself, experimental: they work in the extension, not on the phone yet
- [A log](FEATURES.md#the-log) for when an alert does not come
- [Alert speed by the hour](FEATURES.md#alert-speed-by-the-hour)
- [Instant messages](FEATURES.md#instant-messages), automated tests only
- [Mark as read or remind me later](FEATURES.md#buttons-on-alerts) on the alert, automated tests only
- [A warning when alerts stop](FEATURES.md#tell-me-when-alerts-stop), automated tests only
- [Your words](FEATURES.md#words-you-watch-for) in new listings, on the forum and in the trollbox, also your own nick, automated tests only
- [New listings and forum posts of people you follow](FEATURES.md#follow-people), their trollbox messages too, or only some of it
- [New forum threads](FEATURES.md#new-forum-threads), in the whole forum or some of its sections, automated tests only
- [Price drops](FEATURES.md#price-drops-on-your-wishlist) on your wishlist, automated tests only
- [Home screen widget](FEATURES.md#home-screen-widget) with unread messages and orders, automated tests only

**The app itself**
- [Check for updates](FEATURES.md#check-for-updates), and install them from the app
- [Going back](FEATURES.md#instant-back) shows the page as you left it, and [pulling down](FEATURES.md#pull-down-to-refresh) refreshes it
- [Drafts](FEATURES.md#drafts) of forum posts and listings are kept when you close the app, automated tests only
- [A readable page](FEATURES.md#when-a-page-does-not-load) when the site or the internet is down, automated tests only
- [Search in the settings](FEATURES.md#the-settings), and other looks for them, automated tests only
- [Backup](FEATURES.md#backup) of notes, hidden people, alert settings and themes in one file
- [One switch](FEATURES.md#keep-every-feature-that-touches-my-account-off) that turns off everything that touches your account, and keeps the rest
- [JavaScript-free mode](FEATURES.md#javascript-free-mode) that takes all of our scripts off the site's pages, automated tests only
- [Small texts on the page](FEATURES.md#see-what-the-app-does) that say what the app just did, like reconnecting a chat, off at first
- [Your own picture, fonts and music](FEATURES.md#your-own-picture-fonts-and-music) for any theme, and [codes to share one](FEATURES.md#share-a-theme), automated tests only
- [Snow and rain](FEATURES.md#snow-and-rain) on any theme, off at first

Many of these started as a post on the XmrBazaar forum, which is where the small links lead. [The feature page](FEATURES.md) says how each one works and how it was tested.

## Install

### On your phone

Download [xmrbazaar-shell.apk](https://github.com/SoulReaver-SS/xmrbazaar-shell/releases/latest/download/xmrbazaar-shell.apk) and open it. It needs Android 8 or newer.

Everything the app adds is behind the coin with the pirate hat at the top right. To get alerts, pick a speed there under **App settings**, **Alerts**.

To update, tap the coin, then **Check for updates** and **Update**. Your settings and login stay.

#### If Android won't install it

From January 2027, over several months and in every country, Google makes Android check who made an app, also when it does not come from the Play Store. The maker has to show Google an ID for that, and we have not. Android still lets you install the app, but the first time takes a day:

1. Turn on developer mode in the Android settings and allow apps from unverified developers there. Android restarts and asks you to unlock the phone again.
2. Wait one day, then confirm it with your fingerprint, face or PIN. You choose whether that counts for 7 days or for good.
3. Open the APK again and choose **Install anyway**.

You do this once per phone, not once per app. Google [explains the steps here](https://developer.android.com/blog/posts/android-developer-verification-balancing-openness-and-choice-with-safety). With a computer there is no wait: connect the phone with USB debugging on and run `adb install xmrbazaar-shell.apk`.

We have not been through this ourselves yet, and don't know how Android will treat updates of an app you already have.

### On your PC

For Brave, Chrome and other browsers built on Chromium 120 or newer. It is not in any store, so you load it by hand.

1. Download [xmrbazaar-shell-brave.zip](https://github.com/SoulReaver-SS/xmrbazaar-shell/releases/latest/download/xmrbazaar-shell-brave.zip) and unpack it into a folder that you keep.
2. Open `brave://extensions` (`chrome://extensions` in Chrome) and turn on **Developer mode** at the top right.
3. Click **Load unpacked** and pick that folder.

Its settings are behind the coin with the pirate hat at the top right of the site.

To update, click the coin, then **Check for updates**, and follow the three steps there. Don't remove the extension for that, because it deletes its settings.

#### In Firefox

For Firefox 140 or newer on a computer. The file is signed by Mozilla, but not in their add-on store.

1. Open [xmrbazaar-shell-firefox.xpi](https://github.com/SoulReaver-SS/xmrbazaar-shell/releases/latest/download/xmrbazaar-shell-firefox.xpi) in Firefox.
2. Click **Continue to Installation**, then **Add**.

Firefox looks for new versions about once a day and installs them itself.

You don't need to trust us with any of these files: read the code and build them yourself, they are 100% reproducible. [Here is how to check](#check-that-a-release-is-this-code). Only the signatures of the app and of the Firefox file differ, because nobody else has our key or Mozilla's.

## Build it yourself

[DESIGN.md](DESIGN.md) explains how the code fits together and why it was built this way, for anyone who wants to check it or keep working on it. [DESIGN-LOG.md](DESIGN-LOG.md) tells how the designs came to be.

The extension: `python extension/build.py`. It takes the page code and the themes from the app and puts the results in `build/extension` for Brave and Chrome, and `build/firefox`.

The app: `gradle testReleaseUnitTest assembleRelease` with JDK 17 and Gradle 8.11, or fork the repository and let its workflow run. Without the signing secrets the build is signed with a throwaway key, so it cannot update an app from here.

### Check that a release is this code

**You don't need to trust us.** The same code gives the same files, byte for byte. We had it built on Linux, Windows and macOS, and all three came out identical to ours. Only the signatures differ, because nobody else has our key or Mozilla's: the one of the app, those of the 14 tiny parts in it that [change its icon on alerts](FEATURES.md#app-icons), and the one of the file for Firefox. The script below leaves these out and compares everything else. Build it with JDK 17 and Gradle 8.11 and compare (on Windows in Git Bash):

```
git clone --branch v0.1.106-alpha https://github.com/SoulReaver-SS/xmrbazaar-shell
cd xmrbazaar-shell
GITHUB_RUN_NUMBER=106 gradle assembleRelease
python extension/build.py 0.1.106
python tools/compare.py app/build/outputs/apk/release/app-release.apk DOWNLOADED.apk
python tools/compare.py build/xmrbazaar-shell-brave.zip DOWNLOADED.zip
python tools/compare.py build/xmrbazaar-shell-firefox.zip DOWNLOADED.xpi
```

Or let GitHub do it: fork the repository, open **Actions**, **verify a release**, and enter the version. [That workflow](.github/workflows/verify.yml) builds it on Linux, Windows and macOS and compares each with the published files.

This shows that a download was made from the code you see here. It does not show that the code is good, so [read that too](FEATURES.md).

### Keys

The key for builds from here is in the repository's secrets `SIGNING_KEY` and `SIGNING_PASSWORD`. The keystore in versions before December 23, 2026 is retired. Do not install anything signed with it.

## If something breaks

- *Page layout not recognized* under Check now: the site changed its header. Fix the selectors in `SiteHeader.kt`.
- Someone hidden still shows somewhere: add the place to `PLACES` in `browse.js`. The extension uses the same file.
- A part of the site keeps its old color: adjust `map()` in `theme.js`.
- A new theme is one line in `ShellTheme.kt`, and a new setting one line in `settings/list.js`.

## What was tested, and how

Nearly everything here went through automated tests, most of it many times: on emulated phones with Android 11 to 17, in Brave and in Firefox. The basics were also tried by hand. What nobody has confirmed yet with a real account, order or listing [says "automated tests only"](#all-features).

**Confirmed by hand, with a real account**
- Chats that lost their connection come back by themselves
- Clearing all notifications at once
- Saved replies

**Confirmed by hand, on a real phone**
- Basic alerts arrive
- Alerts about new messages say who wrote and what
- Hiding people
- Private notes, with their icon next to the name
- Listings of sellers who have been gone for 30 days disappear, and quickly
- Usernames in forum posts turn into links
- Santa's presents pop open
- Signing up for XmrBazaar's own push works with a real account, and the site's test notification arrived. Those about real messages did not, and the reason is not known yet

**Confirmed by hand, in Brave on a PC with a real account**
- Native notifications: XmrBazaar sent one for each of four real messages, and the alert with the name and the text was there about 6 seconds after it

**Confirmed by hand, in Firefox on a PC with a real account**
- The signed file installs, and an alert about a new message shows its text
- The icon in the toolbar shows how much is unread

**Only tested automatically**

Every build tests itself: each feature and each switch in a browser, every theme with its options on ten kinds of pages, and the app on emulated phones, all on a pretend XmrBazaar with made up people. Nothing becomes a release unless all of it is green. Tests on the live site are a button of their own, slow on purpose and as a guest who only reads. [A table](tests/README.md#every-feature-and-its-test) says what tests each feature and what is left for a person to try. Seen so far:

- **Emulated Android phones with the live site, not logged in:** Themes, snow and rain, drawings for listings without a photo, app icons and how they show on alerts, settings pages, menus and windows in dark and light themes, hiding people everywhere or in some places, private notes, following and forum post alerts, forum search, alert speed by the hour, fullscreen trollbox, the trollbox on the left and see-through, the forum icon and its Follow buttons, a font, your own background and music, the page you see without internet, links on post numbers, hiding the banner and old listings, pulling down to refresh, instant back, updating the app
- **Emulated Android phones with a pretend site and real pushes through Google:** Native notifications, the check after you close the site, the log
- **Emulated Android phones with a pretend site that runs the real messenger code:** Alerts that say who and what, opening the right chat, order or list with a tap, instant messages, marking a message as read, the red dot, messages from people you hide, the switch that keeps everything off that touches your account, the lock screen, the themes behind a chat
- **Emulated Android phones, from an old build to a newer one:** Word of a new version, and the app updating itself, and hidden people staying hidden the same way
- **Brave with a pretend site that runs the real messenger code:** The extension's alerts that say who and what, its unread count, messages from people you hide, a click on its icon, and what it does when a native notification arrives
- **Firefox with the live site, not logged in:** The signed file: themes, hiding people in the forum and the trollbox, hiding the banner and old listings, forum search, buttons on profiles
- **Firefox with the same pretend site and copies of pages:** The whole extension for Firefox, installing the signed file, and Firefox updating it by itself
- **Copies of the site's pages in a test browser:** The forum icon, red dots and Follow buttons, the buttons for BBCode, reporting a listing, listings without a photo, the place of the trollbox, a connection that died without a word, fonts, cursors, codes for themes, full width, the map, music, hiding parts of the homepage, drawings for listings without a photo, the switch that keeps everything off that touches your account, the small texts, snow and rain, the bigger writing box, telling the site what you have read, votes and subscriptions, auto reply, drafts, keeping listing photos, copying part of an order note, and the whole extension for Brave and Chrome
- **A browser with pages that are made up from start to end:** Everything above for the extension, and hiding by words, the saved trollbox chat, look-alike names, warnings in chats, counting reviews, the scam report, new sellers, only Top Sellers, photos that fit, all fonts, CryptoNote, Solarpunk, Lunarpunk, Citizenfour and the cats
- **Only the rules behind them, in unit tests:** In the app, words you watch for in new listings, price drops, and the warning when alerts stop

**Not tested at all in the app:** quiet hours, reminders, screen readers, and shaking the phone to drop the snow.

[Every feature](FEATURES.md) has its own line about this, and the scripts are [here to run yourself](tests#readme). If you try something, [tell us](https://github.com/SoulReaver-SS/xmrbazaar-shell/issues) whether it worked.

## Limitations

This is more of a skin over the website than an app of its own. It was put together because improvements on XmrBazaar itself come slowly, and it does many things in a roundabout way, from the outside. The site has all its data in one database. This app only sees finished pages, so it has to go the long way around:

- **Forum search:** Downloads every post to your phone first, about 5 minutes and 8 MB, then searches that copy. An old post that someone edits later goes unnoticed.<br>*If the site did it:* one question to the database. Nothing to download, always up to date.
- **Alerts:** Looks at a page every few minutes to see if something is new, which costs battery and data. For a message it even has to open the messenger in the background to find out who wrote.<br>*If the site did it:* sends the alert the moment it happens. It has a push server for that, and [Native notifications](FEATURES.md#native-notifications) make use of it, which is still an experiment.
- **Old listings:** Listings in a search carry no date, so it reads several pages of the newest ones and hides what is not among them.<br>*If the site did it:* it knows every date, so it could simply leave them out.
- **Sellers who are gone:** Opens each seller's profile to see when they were last online.<br>*If the site did it:* the same: one more filter.

Two more things follow from that:

- **It can break when the site changes.** Then a feature stops working until there is an update here.
- **Only you see what it adds.** Notes, hidden people and names that turn into links exist in this app and nowhere else. Someone you hide can still see and message you.

Nearly all of this would work better as a part of XmrBazaar. If they build something in, the workaround here can go.

## How much JavaScript this uses

Quite a lot, and that is not ideal. Less of it would be easier to check, and some people keep JavaScript off for good reasons.

- **Every page:** only what your settings need. In the extension that is about 300 KB as it comes, its own files included, and it was 780 before. A theme that moves adds between 130 and 240 KB. The site's own: two small files, for the trollbox and its push notifications.
- **Messenger:** the same, and 9 KB that read who wrote. The site's own: all of it, because it encrypts and decrypts your chats on your device.
- **Alerts, forum search:** none in the app, where these are Kotlin. In the extension everything is JavaScript, because browsers allow nothing else.
- **Settings:** one page that the app and the extension share. It is not part of the site, and nothing in it comes from the internet.

None of it is minified or loaded from somewhere else, and there are no libraries in it.

- **[JavaScript-free mode](FEATURES.md#javascript-free-mode),** under Dev, takes all of ours off the site's pages. The extension still brings the colors of your theme, as a plain stylesheet. Alerts go on, and only say that there is a message.
- **With the site's own JavaScript blocked** in Brave's settings, the extension goes on working: colors, themes, hiding, links and the notes on profiles. A change of who you hide then shows after you load the page again. Reading listings and the forum needs no JavaScript from the site either. In the app it can't be blocked.
- **What will stay:** a chat that is encrypted on your device needs code on your device. As long as the site's messenger is JavaScript, so is everything that touches a message. Names that become links, drafts and saved photos have to change the page or watch what you type, and that takes a script as well.

[The design document](DESIGN.md#how-much-javascript-and-what-could-go) goes through it file by file, for whoever wants to bring it down further.

## Please read before you use it

**Unofficial.** This app and the extension are not made by, affiliated with or endorsed by XmrBazaar. XmrBazaar's name and logo belong to XmrBazaar.

**Private.** There is no server and no tracking. The app and the extension themselves talk to xmrbazaar.com, and once a day they ask GitHub [whether a newer version is out](FEATURES.md#check-for-updates). GitHub sees your internet address then, but nothing about you or your account. You can turn that off under About in the settings, and then they talk to nobody else, unless you press Check for updates. One more exception is the preview of a forum post: it loads the pictures you put into the post from wherever they are, like the post itself would. If you would rather not have it do anything with your account, [one switch](FEATURES.md#keep-every-feature-that-touches-my-account-off) turns all of that off and leaves you the themes, hiding and the rest. If you turn on native notifications, your phone or browser also gets an address at Google's push service for them, and Google sees when XmrBazaar sends something there. The site's own encrypted messenger runs inside it unchanged.

> [!WARNING]
> **This is an alpha.** Nearly everything here went through automated tests, most of it many times, and the basics were also tried by hand on a real phone and in Firefox. What nobody has confirmed with a real account, order or listing [says "automated tests only"](#all-features). Things can still break, above all when the site changes. Keep the site's own alerts on for what matters. [What was tested, and how](#what-was-tested-and-how).

> [!CAUTION]
> **Use it at your own risk.** The app opens your XmrBazaar account and holds your messenger keys, so check the code before you install it, and DYOR. We take no responsibility for anything that goes wrong, like lost messages, orders, keys or money.

**Made by AI.** All of the code, tests and documentation here was written by Claude Opus 5.6, an AI model by Anthropic, at extra effort. The owner of this repository had the idea, chose the features and directed the work. Nobody has independently reviewed the code.

## License

Our own code is under the [MIT license](LICENSE): use it, change it and pass it on, as long as the notice stays with it. That does not cover what belongs to others: XmrBazaar's name and logo, [the artwork in the themes](FEATURES.md#themes), and AilliA's cameras for [listings without a photo](#listings-without-a-photo).
