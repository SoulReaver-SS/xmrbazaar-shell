<p align="center"><img src="docs/logo.png" width="170" alt="Pirate parrot inside two circling arrows"></p>

<h1 align="center">XmrBazaar Shell++</h1>

<p align="center">An unofficial wrapper around <a href="https://xmrbazaar.com">XmrBazaar</a> for Android, and an extension for Brave, Chrome and Firefox.<br>It shows the same site, with chats that reconnect, ways to hide people and dead listings, alerts, a forum search and other colors on top. Alpha.</p>

<p align="center"><a href="https://github.com/SoulReaver-SS/xmrbazaar-shell/releases/latest">Download</a> &nbsp;•&nbsp; <a href="#install">Install</a> &nbsp;•&nbsp; <a href="#in-your-browser-on-a-pc">For your browser</a> &nbsp;•&nbsp; <a href="FEATURES.md">Every feature explained</a> &nbsp;•&nbsp; <a href="#what-was-tested-and-how">What was tested</a> &nbsp;•&nbsp; <a href="#please-read-before-you-use-it">Please read first</a></p>

It works a bit like an ad blocker. With uBlock Origin, a website still sends you its normal page, and your browser leaves out the ads before you see them. This does the same kind of thing for XmrBazaar: the page comes straight from the site, and on your device it hides the people and listings you don't want to see, changes the colors and adds what is missing, like a forum search.

It goes further than an ad blocker in one way: for things like message alerts, it also uses your login to look at the site by itself. [One switch](#leaving-your-account-alone) turns all of that off.

## Chats that reconnect

The site closes the WebSocket connection of its messenger and trollbox when the page is in the background, and never opens it again. Until you refresh the page, no message is sent or arrives. <sup>[forum](https://xmrbazaar.com/forum/topic/12/post/1972/#post_1972)</sup>

<table>
<tr>
<td width="33%" valign="top"><img src="docs/lost.png" width="270" alt="A chat on the site after the connection was lost, with the error Websocket connection closed and a line that asks to copy the draft and refresh the page"></td>
<td width="33%" valign="top"><img src="docs/back.png" width="270" alt="The same chat with the app: no error, a message that came in the meantime, and the draft still in the box"></td>
<td valign="top"><b><a href="FEATURES.md#reconnect">With the app</a></b><br>It does what the website is supposed to do: reconnect the closed WebSocket. You stay in the same chat, messages from the meantime are there, and so is what you were typing.<br><br>In a group chat it refreshes the page for you.</td>
</tr>
<tr>
<td valign="top"><b>On the site</b><br>You get this error and have to refresh the page yourself.</td>
<td valign="top"><b>With the app</b><br>The same chat a moment later.</td>
<td></td>
</tr>
</table>

## Hiding people

Hide someone, and their trollbox messages, chats, listings, posts and comments no longer show in the app. They are not told, and nothing changes for others. <sup>[forum](https://xmrbazaar.com/forum/topic/78/)</sup>

<table>
<tr>
<td width="33%" valign="top"><img src="docs/hide.png" width="270" alt="The question when hiding someone, with a box for everything, the trollbox, the forum, comments and reviews, their listings and private messages"></td>
<td width="33%" valign="top"><img src="docs/hidden.png" width="270" alt="The list of hidden people, each with what is hidden of them and a button to show them again"></td>
<td width="33%" valign="top"><img src="docs/profile.png" width="270" alt="Follow, Hide and a private note on a profile"></td>
</tr>
<tr>
<td valign="top"><b><a href="FEATURES.md#hide-people">Hide</a></b><br>Everything, or only in the places you tick. Someone who is just a nuisance in the trollbox can be hidden only there.</td>
<td valign="top"><b><a href="FEATURES.md#hide-people">Hidden people</a></b><br>A list of everyone you hide, where you can change what is hidden, or show one or all of them again.</td>
<td valign="top"><b><a href="FEATURES.md#buttons-on-profiles">Profiles</a></b><br>Follow, Hide and a <a href="FEATURES.md#private-notes">private note</a> that only you see. A small icon marks people you wrote about: good, careful, avoid, or AI account. <a href="FEATURES.md#follow-people">Following</a> someone gets you alerts about their new listings and forum posts.</td>
</tr>
</table>

## Dead listings and the homepage

The site keeps showing listings of sellers who have not been online for months. The app can hide them, and parts of the homepage. All of this is off at first. <sup>[forum](https://xmrbazaar.com/forum/topic/409/)</sup>

<table>
<tr>
<td width="33%" valign="top"><img src="docs/switches.png" width="270" alt="Listings and pages in the app settings, with a switch for each part of the homepage"></td>
<td width="33%" valign="top"><img src="docs/before.png" width="270" alt="The homepage with its banner and the featured section"></td>
<td width="33%" valign="top"><img src="docs/after.png" width="270" alt="The same homepage with both hidden, so the newest listings come first"></td>
</tr>
<tr>
<td valign="top"><b>Switches</b><br>For <a href="FEATURES.md#hide-sellers-gone-for-30-days">sellers gone for 30 days</a>, <a href="FEATURES.md#hide-listings-older-than-30-days">listings older than 30 days</a>, and <a href="FEATURES.md#hide-parts-of-the-homepage">parts of the homepage</a>, one by one: the banner, the category icons, the row of buttons, the ad line, the featured section, and the lines under the headings.</td>
<td valign="top"><b>The homepage as it is</b><br>With the banner and paid listings first. Sellers and the sponsor are blurred for this picture.</td>
<td valign="top"><b>With two parts hidden</b><br>The newest listings come first. Boosted ones still show there and in the search.</td>
</tr>
</table>

## Alerts

The site tells you about messages and orders, and those come only sometimes. The app looks for itself and shows a notification on your phone. <sup>[forum](https://xmrbazaar.com/forum/topic/12/post/2463/#post_2463)</sup>

<table>
<tr>
<td width="33%" valign="top"><img src="docs/alerts.png" width="270" alt="Phone alerts: a message from Bob, two from Alice with their text and buttons, a review and a paid order"></td>
<td width="33%" valign="top"><img src="docs/alert-order.png" width="270" alt="An alert about a new order with the buyer, item, price, status, location, order note and payment"><br><br><img src="docs/alerts-say.png" width="270" alt="The settings for what alerts say, for messages and for the full details of orders, reviews and forum posts"></td>
<td width="33%" valign="top"><img src="docs/schedule.png" width="270" alt="Alert speeds by the hour in the app settings"></td>
</tr>
<tr>
<td valign="top"><b><a href="FEATURES.md#alerts-that-say-who-and-what">Messages</a></b><br>One alert per person, with their name and the message, decrypted on your phone. Reviews and forum replies come with their text.</td>
<td valign="top"><b><a href="FEATURES.md#alerts-that-say-who-and-what">Orders</a></b><br>With the buyer, item, price, status, payment and order note. You can make alerts say less.</td>
<td valign="top"><b><a href="FEATURES.md#alert-speed-by-the-hour">Hours</a></b><br>How often it checks, from every 5 to every 60 minutes, or off. It can differ by the hour. <a href="FEATURES.md#instant-messages">Instant messages</a> have only had automated tests so far.</td>
</tr>
</table>

Alerts have buttons to [mark something as read or be reminded in an hour](FEATURES.md#buttons-on-alerts). If the phone stops the checks, the app [says so](FEATURES.md#tell-me-when-alerts-stop).

**[Native notifications](FEATURES.md#native-notifications)** are an experiment: a switch in the same settings, in the app and in Brave and Chrome, off at first. XmrBazaar has push notifications of its own that never start in a browser because of one wrong character. This receives them instead.

- **In the browser extension it works.** In Brave, real messages came through within seconds.
- **On the phone it does not work yet.** Only the site's own test notification arrives, never one about a real message. We are looking into it, but the code of the site's push server is closed, so it is like testing a black box. Use the normal checks there, which don't depend on it.

These notifications pass through Google, which sees that something was sent, but not what.

If an alert does not come, [the log](FEATURES.md#the-log) shows what happened.

## Forum search and the menu

The site has no search for its forum. The app reads the public forum once and searches that copy. <sup>[forum](https://xmrbazaar.com/forum/topic/330/)</sup>

<table>
<tr>
<td width="33%" valign="top"><img src="docs/search.png" width="270" alt="Forum search with the best match first and the found words marked"></td>
<td width="33%" valign="top"><img src="docs/menu.png" width="270" alt="The menu behind the parrot button: app settings, themes, the forum, trollbox, forum search and more"></td>
<td width="33%" valign="top"><img src="docs/settings.png" width="270" alt="The first page of the app settings, sorted into Alerts, Follow and watch, Themes, App icon and more"></td>
</tr>
<tr>
<td valign="top"><b><a href="FEATURES.md#forum-search">Forum search</a></b><br>Every topic and post, best match or newest first. It forgives typos, works offline, and what you type stays on your phone.</td>
<td valign="top"><b>Menu</b><br>Behind the parrot at the top right, with the <a href="FEATURES.md#fullscreen-trollbox">fullscreen trollbox</a> and <a href="FEATURES.md#clear-notifications">Clear notifications</a>. <sup><a href="https://xmrbazaar.com/forum/topic/424/">forum</a></sup></td>
<td valign="top"><b>Settings</b><br>Nearly everything the app adds can be turned off, with a line on what it does.</td>
</tr>
</table>

## Colors and themes

<p align="center">
<img src="docs/amber.png" width="19%" alt="Homepage in Amber terminal">
<img src="docs/dracula.png" width="19%" alt="Homepage in Dracula">
<img src="docs/anonymous.png" width="19%" alt="Homepage in Anonymous, with the Guy Fawkes mask behind the page and the emblem in the corner">
<img src="docs/matrix.png" width="19%" alt="Homepage in Matrix, with code raining behind the page">
<img src="docs/christmas.png" width="19%" alt="Homepage in Christmas night, with Santa, a tree and a cabin behind the page, and falling snow that piles up">
</p>

<p align="center">
<img src="docs/sovereign.png" width="19%" alt="Homepage in Sovereign Individual, with someone on a rock above the fog">
<img src="docs/bazaar.png" width="19%" alt="Homepage in Night bazaar, with market stalls and lanterns that rise into the sky">
<img src="docs/dandelion.png" width="19%" alt="Homepage in Dandelion, with dandelions and seeds that drift away in the dark">
<img src="docs/manifesto.png" width="19%" alt="Homepage in Hacker Manifesto, with green binary behind the page and the text typing itself below">
<img src="docs/localmonero.png" width="19%" alt="Homepage in LocalMonero, with a city map and pins behind the page">
</p>

At first the app looks like the site's own dark mode. There are 52 color schemes, and 17 scenes with something going on behind the page. [Each can be changed](FEATURES.md#themes), [snow and rain](FEATURES.md#snow-and-rain) can fall in all of them, and there are [14 app icons](FEATURES.md#app-icons).

## Listings without a photo

Many listings have no photo, and the site shows the same gray picture for all of them. The app puts a drawing there instead, one for each kind of listing, light or dark. The minimalist set in these pictures comes with the next version:

<p align="center">
<img src="docs/no-photo-minimalist.webp" alt="Ten listings without a photo, each with a simple line drawing for its kind: price tag, magnifying glass, service bell, briefcase, shop, gavel, house and banknote">
<img src="docs/no-photo-minimalist-dark.webp" alt="The same ten listings in dark mode, with the drawings in gray lines on black">
</p>

| | Minimalist, next version | Colorful, in the app now |
|---|---|---|
| For sale | price tag | AilliA's cameras |
| Wanted | magnifying glass | paper with a magnifying glass |
| Services | service bell | toolbox |
| Jobs | briefcase | briefcase |
| Businesses | shop | shop |
| Auctions | gavel | gavel |
| Places to rent | house | house with a key |
| Monero for cash, and the other way round | banknote | coin with banknotes |

The next version starts with the minimalist set in dark, and today it is the colorful one in dark. The colorful set has several drawings of each, picked at random every time a page loads. You choose under Listings and pages in the settings, or keep the gray picture there, and it does not change with your theme. The drawings show on the homepage and in lists and searches, in the app and in your browser. An offer you open stays as it is.

**How this came to be:** AilliA made seven pictures of cameras with the Monero sign in the lens, to use in place of the gray one. Those placeholder images inspired this whole feature. They are in the app as a set of their own, for every listing without a photo:

<p align="center">
<img src="docs/no-photo-cameras.webp" alt="Seven listings without a photo, each with a different camera by AilliA that has the Monero sign in its lens">
</p>

The cameras are by AilliA, and their dark versions were made from them. The other drawings are our own. The listings in these pictures are made up. [More about it](FEATURES.md#drawings-for-listings-without-a-photo).

## Leaving your account alone

If you would rather not have an unofficial app do anything with your account, you can still use the rest of it. One switch in the settings, under Dev, turns off everything that touches your account: "Keep every feature that touches my account off". It is in the app and in the browser extension.

<table>
<tr>
<td width="33%" valign="top"><img src="docs/account-switch.png" width="270" alt="The page Dev in the app settings, with the switch Keep every feature that touches my account off turned on"></td>
<td width="33%" valign="top"><img src="docs/account-off.png" width="270" alt="The settings for chats and orders with the switch on: reconnect, the red dot and auto reply are dimmed and say that they are off and where the switch is"></td>
<td valign="top"><b>What goes off</b><br>Alerts about messages and orders, reconnecting chats, auto reply, native notifications, and everything else that reads or sends something with your login. These settings are dimmed and say why.<br><br><b>What stays</b><br>Themes, hiding people, private notes, dead listings, drafts, the forum search, and alerts for people and listings you follow. Those only read public pages.</td>
</tr>
</table>

The site itself works as always, so you can still log in and trade. Turn the switch off again and everything is the way you had it. It is off at first and had only automated tests so far. [What exactly it covers](FEATURES.md#leave-my-account-alone)

## In your browser on a PC

<p align="center">
<img src="docs/brave-alerts.png" width="49%" alt="The alert settings of the extension, with what alerts say and the unread count on the parrot">
<img src="docs/brave-search.png" width="49%" alt="The forum search in the browser, with two posts that contain the words notifications and email">
</p>

The extension has hiding, following, private notes, saved replies, drafts, alerts, forum search and the themes, and reads [the same backup file](FEATURES.md#backup). The parrot at the top of the browser shows how much is unread, and a click on it brings you to the site. Instant messages, auto reply and marking things as read from an alert are only in the app. [How it works and what was tested](FEATURES.md#browser-extension), or install it in [Brave or Chrome](#on-your-pc) or [Firefox](#in-firefox). In Firefox [a few things are different](FEATURES.md#in-firefox). The switch that [leaves your account alone](#leaving-your-account-alone) is in all of them.

## All features

Automated tests only means that it went through tests on emulated phones and in test browsers, some only in part, but that nobody has confirmed it yet with a real account, order or listing. Experimental means that nobody can say yet how reliable it is. The settings mark these too.

**Messenger**
- [Reconnects](FEATURES.md#reconnect) when the chat loses its connection, and keeps what you typed <sup>[forum](https://xmrbazaar.com/forum/topic/12/post/1972/#post_1972)</sup>
- [The red dot](FEATURES.md#the-red-dot) goes away once you have read everything, and does not show for people whose messages you hide, automated tests only
- [Fullscreen trollbox](FEATURES.md#fullscreen-trollbox)
- [Saved replies](FEATURES.md#saved-replies)
- [Auto reply](FEATURES.md#auto-reply), automated tests only
- [Names for screen readers](FEATURES.md#names-for-screen-readers) on buttons and chats, automated tests only
- [Saves the key backup](FEATURES.md#save-the-key-backup) to the phone, automated tests only

**People**
- [Hide people](FEATURES.md#hide-people), everywhere or only in the places you pick
- [Follow, Hide and your note on profiles](FEATURES.md#buttons-on-profiles), like LocalMonero had
- [Private notes](FEATURES.md#private-notes)
- [Hide comments from flagged people](FEATURES.md#hide-comments-from-flagged-people)

**Browsing and selling**
- [Hide sellers gone for 30 days](FEATURES.md#hide-sellers-gone-for-30-days)
- [Hide listings older than 30 days](FEATURES.md#hide-listings-older-than-30-days)
- [Forum search](FEATURES.md#forum-search), best match or newest first
- [Votes and subscriptions](FEATURES.md#votes-and-subscriptions-in-place) without the page loading again, automated tests only
- [Links on post numbers](FEATURES.md#links-on-post-numbers), hold one to copy it
- [Hide parts of the homepage](FEATURES.md#hide-parts-of-the-homepage), each with its own switch
- [Drawings for listings without a photo](FEATURES.md#drawings-for-listings-without-a-photo) in place of the gray picture
- [A bigger box to write in](FEATURES.md#bigger-writing-box) for forum posts and listings, that grows with the text
- [Keeps the photos of a new listing](FEATURES.md#keep-listing-photos) when the form comes back with an error, automated tests only <sup>[forum](https://xmrbazaar.com/forum/topic/340/)</sup>
- [Clear all notifications](FEATURES.md#clear-notifications) at once
- [Copy part of an order note](FEATURES.md#copy-part-of-an-order-note), automated tests only <sup>[forum](https://xmrbazaar.com/forum/topic/360/)</sup>
- [@names are links](FEATURES.md#linked-mentions) in posts, comments, listings and chats <sup>[forum](https://xmrbazaar.com/forum/topic/406/)</sup>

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
- [New listings](FEATURES.md#watch-for-new-listings) that contain your words, automated tests only
- [New listings and forum posts of people you follow](FEATURES.md#follow-people)
- [Price drops](FEATURES.md#price-drops-on-your-wishlist) on your wishlist, automated tests only
- [Home screen widget](FEATURES.md#home-screen-widget) with unread messages and orders, automated tests only

**The app itself**
- [Check for updates](FEATURES.md#check-for-updates), and install them from the app
- [Going back](FEATURES.md#instant-back) shows the page as you left it, and [pulling down](FEATURES.md#pull-down-to-refresh) refreshes it
- [Drafts](FEATURES.md#drafts) of forum posts and listings are kept when you close the app, automated tests only
- [Backup](FEATURES.md#backup) of notes, hidden people, alert settings and themes in one file
- [One switch](FEATURES.md#leave-my-account-alone) that turns off everything that touches your account, and keeps the rest
- [Small texts on the page](FEATURES.md#see-what-the-app-does) that say what the app just did, like reconnecting a chat, off at first
- [Snow and rain](FEATURES.md#snow-and-rain) on any theme, off at first

Many of these started as a post on the XmrBazaar forum, which is where the small links lead. [The feature page](FEATURES.md) says how each one works and how it was tested.

## Planned

For the next version. None of this is in the app yet:

- **Search in the settings**, in the app and in the browser extension. Type a word like "photo" or "quiet" and you get every setting about it, with its switch right there.
- **A second look for the settings, with pictures and short lines**. Eight settings get a drawing that you tap or pick from, like a small homepage where you tap the parts you want to hide. All others get one short line, with the full explanation one tap away. The settings with full texts stay the standard for now, and you switch the look under Dev.
- **Four retro looks for the app's own screens**, in the same place under Dev: an office PC from 1995, the setup screen of an old PC, a black and white desktop from 1984 and a handheld game from 1989. They change the settings, menus and windows of the app, not the website.
- **Alerts for new forum threads**, for the whole forum or only the sections you pick. Only new threads, not every reply. It works without your login. Each section of the forum gets a "Follow" button next to its name, and there is one for the whole forum. Nothing is followed until you press one.
- **Pick what you follow someone for**: their listings, their forum posts or both, for each person on their own. Trollbox messages may join them, if that turns out to work. Comments can't, because the site has no page that lists what someone wrote on other people's listings.
- **Once a day to begin with**: new listings and the forum will be checked every 24 hours for what you follow and watch, not every 30 minutes. You can still pick anything from every 15 minutes to once a day.
- **Links to the forum**: an icon at the top of every page, right of the notifications bell, on phones and on a PC, and a link in the row under the search box, next to Map. The icon turns red for what you follow in the forum with this app, like new threads in a section or posts by someone you follow, and a red dot shows which topic it is, like in your chats. Mentions and topics you subscribed to stay behind the bell, where XmrBazaar puts them. Each has its own switch, and the icon is on at first.
- **Buttons for BBCode** above the forum's writing box: bold, underline, link and picture, plus a preview of your post. A "?" next to the buttons explains how to use them, and that XmrBazaar only shows BBCode in posts by donors.
- **Report a listing with one click.** A small flag under the lock on each listing in the lists, and a button on the listing's own page, send XmrBazaar's own report form with the reason "Remove inappropriate content". You have a few seconds to undo it. Off at first.
- **A tidier list of hidden people** in the settings, grouped by what you hide of them.
- **Delete all private notes** at once, in the settings. It asks first, and offers to save a backup.
- **Hide the "New Listing" button at the top** of the site on a PC. The parrot menu then has an entry for it, so you can still post one. Off at first.
- **Hide the strip with the numbers** at the top of the homepage, the one that counts users, listings and orders. Off at first.
- **A homepage without the "Browse" buttons**: one switch removes the buttons under each section, like "Browse 16 auctions". Another one turns the headings into links, so a tap on "What's new" or "Auctions" opens the same list.
- **No empty space on the homepage** where hidden parts used to be. With everything above "What's new" hidden, that heading moves up.
- **Hide listings without a photo**, on the homepage, in searches and among new listings. Off at first.
- **More pictures for listings without a photo**: a minimalist set, pitch black and TV static, and a selector that shows a small preview of each set.
- **Trollbox where you want it**: on the left, in the middle or on the right, with a slider from 0 to 100 for how see-through it is, so it covers less of the page. At first it stays as it is on the site.
- **Full width on a PC**, in Brave and Firefox. The site stops at 1600 pixels, so wide screens stay empty at the sides. You pick which sections use the whole width: the homepage, search, profiles, offers or the forum. On a screen 2560 pixels wide the homepage then shows 8 listings in a row in place of 5. Off at first.
- **Your own picture behind any theme**, with a setting for how strong it shows. So far only Lich Witch takes one. The picture stays on your device.
- **Your own music** with any theme. You add a file once, and it stays on your device. Off at first.
- **A choice of fonts** for each theme, like typewriter, pixel or handwriting. They come with the app, so nothing is loaded from elsewhere.
- **Sharing a theme**: a short code with the colors, font and options of a theme you made. Paste it in a chat or the forum, and others can add it in their settings. Your picture is not part of it.
- **A theme set in the Zone around Chernobyl**, with three photos of the real place to pick from: the ferris wheel, an abandoned truck and the big radar. You can also use pictures of your own.
- **Cursors that match the theme**, in Brave and Firefox on a PC, like a candy cane at Christmas or a USB stick in Mr. Robot. You can turn them off.
- **A switch for every terminal in the themes**, both the small one in the lower left corner and the one that types behind the page. That is for Mr. Robot, Hacker Manifesto and Cypherpunk 1993.
- **A sharper camel in Silk Road**, with the fine lines and colors of the original logo.
- **Cypherpunk 1993 without the monitor**: the frame around the page and the lines across it go, because they cover parts of the page on phones. The gray DOS screen behind the page stays. Until then, hold the theme in the list and turn off Monitor.
- **A fix for chats that lose their connection without a sign**. Sometimes the connection of the trollbox or messenger is gone, but neither the site nor the app is told, so nothing reconnects. The app will ask for a sign of life when you come back to the page.
- **No more "Websocket connection closed"**. A switch under Dev hides the red warnings the site shows when you leave a chat and come back, because the app reconnects anyway. If reconnecting doesn't work, you still see one. Off at first.
- **A fix for the blank Monero Map**. The site's map page stays empty since a single character in one profile text trips it up. The app will read the same data in a way that can't trip, and stays out of it once the site has repaired the page.
- **A fix for "Webpage not available"** in the app, which can come up instead of a forum page when you return to it after posting or subscribing there.
- **A readable error page** in the app for when a page can't be loaded, for example without internet: in the colors of your theme, with a "Try again" button.
- **The "Search the forum" button at xmrbazaar.com/forum too.** So far it only shows when the address ends with a slash, and so do the links on post numbers.
- **Calmer themes in the site's List view**, where the rows cut the scene into slices and snow settles on every one of them. The scene will show at the sides, and you choose where snow settles: only on the top row, which is how it starts, or on every row in a thin layer.

## Install

### On your phone

Download [xmrbazaar-shell.apk](https://github.com/SoulReaver-SS/xmrbazaar-shell/releases/latest/download/xmrbazaar-shell.apk) and open it. It needs Android 8 or newer.

Everything the app adds is behind the parrot at the top right. To get alerts, pick a speed there under **App settings**, **Alerts**.

To update, tap the parrot, then **Check for updates** and **Update**. Your settings and login stay.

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

Its settings are behind the parrot at the top right of the site.

To update, click the parrot, then **Check for updates**, and follow the three steps there. Don't remove the extension for that, because it deletes its settings.

#### In Firefox

For Firefox 140 or newer on a computer. The file is signed by Mozilla, but not in their add-on store.

1. Open [xmrbazaar-shell-firefox.xpi](https://github.com/SoulReaver-SS/xmrbazaar-shell/releases/latest/download/xmrbazaar-shell-firefox.xpi) in Firefox.
2. Click **Continue to Installation**, then **Add**.

Firefox looks for new versions about once a day and installs them itself.

You don't need to trust us with any of these files: read the code and build them yourself, they are 100% reproducible. [Here is how to check](#check-that-a-release-is-this-code). Only the signatures of the app and of the Firefox file differ, because nobody else has our key or Mozilla's.

## Build it yourself

[DESIGN.md](DESIGN.md) explains how the code fits together and why it was built this way, for anyone who wants to check it or keep working on it.

The extension: `python extension/build.py`. It takes the page code and the themes from the app and puts the results in `build/extension` for Brave and Chrome, and `build/firefox`.

The app: `gradle testReleaseUnitTest assembleRelease` with JDK 17 and Gradle 8.11, or fork the repository and let its workflow run. Without the signing secrets the build is signed with a throwaway key, so it cannot update an app from here.

### Check that a release is this code

**You don't need to trust us.** The same code gives the same files, byte for byte. We had it built on Linux, Windows and macOS, and all three came out identical to ours. Only the signatures differ, because nobody else has our key or Mozilla's: the one of the app, those of the 14 tiny parts in it that [change its icon on alerts](FEATURES.md#app-icons), and the one of the file for Firefox. The script below leaves these out and compares everything else. Build it with JDK 17 and Gradle 8.11 and compare (on Windows in Git Bash):

```
git clone --branch v0.1.98-alpha https://github.com/SoulReaver-SS/xmrbazaar-shell
cd xmrbazaar-shell
GITHUB_RUN_NUMBER=98 gradle assembleRelease
python extension/build.py 0.1.98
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
- A new theme is one line in `ShellTheme.kt`.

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

| How | What |
|---|---|
| Emulated Android phones with the live site, not logged in | Themes, snow and rain, drawings for listings without a photo, app icons and how they show on alerts, settings pages, menus and windows in dark and light themes, hiding people everywhere or in some places, private notes, following and forum post alerts, forum search, alert speed by the hour, fullscreen trollbox, links on post numbers, hiding the banner and old listings, pulling down to refresh, instant back, updating the app |
| Emulated Android phones with a pretend site and real pushes through Google | Native notifications, the check after you close the site, the log |
| Emulated Android phones with a pretend site that runs the real messenger code | Alerts that say who and what, opening the right chat, order or list with a tap, instant messages, marking a message as read, the red dot, messages from people you hide, the switch that leaves your account alone, the lock screen, the themes behind a chat |
| Emulated Android phones, from an old build to a newer one | Word of a new version, and the app updating itself, and hidden people staying hidden the same way |
| Brave with a pretend site that runs the real messenger code | The extension's alerts that say who and what, its unread count, messages from people you hide, a click on its icon, and what it does when a native notification arrives |
| Firefox with the live site, not logged in | The signed file: themes, hiding people in the forum and the trollbox, hiding the banner and old listings, forum search, buttons on profiles |
| Firefox with the same pretend site and copies of pages | The whole extension for Firefox, installing the signed file, and Firefox updating it by itself |
| Copies of the site's pages in a test browser | Hiding parts of the homepage, drawings for listings without a photo, the switch that leaves your account alone, the small texts, snow and rain, the bigger writing box, telling the site what you have read, votes and subscriptions, auto reply, drafts, keeping listing photos, copying part of an order note, and the whole extension for Brave and Chrome |
| Only the rules behind them, in unit tests | Watching for new listings, price drops, the warning when alerts stop |

**Not tested at all in the app:** quiet hours, reminders, screen readers, and shaking the phone to drop the snow.

[Every feature](FEATURES.md) has its own line about this, and the scripts are [here to run yourself](tests). If you try something, [tell us](https://github.com/SoulReaver-SS/xmrbazaar-shell/issues) whether it worked.

## Limitations

This is more of a skin over the website than an app of its own. It was put together because improvements on XmrBazaar itself come slowly, and it does many things in a roundabout way, from the outside. The site has all its data in one database. This app only sees finished pages, so it has to go the long way around:

| | How it works here | If the site did it |
|---|---|---|
| **Forum search** | Downloads every post to your phone first, about 5 minutes and 8 MB, then searches that copy. An old post that someone edits later goes unnoticed. | One question to the database. Nothing to download, always up to date. |
| **Alerts** | Looks at a page every few minutes to see if something is new, which costs battery and data. For a message it even has to open the messenger in the background to find out who wrote. | Sends the alert the moment it happens. It has a push server for that, and [Native notifications](FEATURES.md#native-notifications) make use of it, which is still an experiment. |
| **Old listings** | Listings in a search carry no date, so it reads several pages of the newest ones and hides what is not among them. | It knows every date, so it could simply leave them out. |
| **Sellers who are gone** | Opens each seller's profile to see when they were last online. | The same: one more filter. |

Two more things follow from that:

- **It can break when the site changes.** Then a feature stops working until there is an update here.
- **Only you see what it adds.** Notes, hidden people and names that turn into links exist in this app and nowhere else. Someone you hide can still see and message you.

Nearly all of this would work better as a part of XmrBazaar. If they build something in, the workaround here can go.

## How much JavaScript this uses

Quite a lot, and that is not ideal. Less of it would be easier to check, and some people keep JavaScript off for good reasons.

| | JavaScript of ours | Of the site |
|---|---|---|
| Every page | about 110 KB for hiding, links, notes, drafts and colors. A moving theme takes another 125 to 145 KB, and so do snow and rain. A color scheme without them does not | two small files, for the trollbox and its push notifications |
| Messenger | the same, and 8 KB that read who wrote | all of it: it encrypts and decrypts your chats on your device |
| Alerts, settings, forum search | none in the app, where these are Kotlin. In the extension everything is JavaScript, because browsers allow nothing else | |

None of it is minified or loaded from somewhere else, and there are no libraries in it.

- **With the site's own JavaScript blocked** in Brave's settings, the extension goes on working: colors, themes, hiding, links and the notes on profiles. A change of who you hide then shows after you load the page again. Reading listings and the forum needs no JavaScript from the site either. In the app it can't be blocked.
- **What could go:** colors and hiding are style rules in the end, and only a script puts them on the page. They could be made when the app is built and added without one. That would be the largest part people use every day. The moving themes could have a still version.
- **What will stay:** a chat that is encrypted on your device needs code on your device. As long as the site's messenger is JavaScript, so is everything that touches a message. Names that become links, drafts and saved photos have to change the page or watch what you type, and that takes a script as well.

This is a possible improvement and not a promise. [The design document](DESIGN.md#how-much-javascript-and-what-could-go) goes through it file by file, for whoever wants to start.

## Please read before you use it

**Unofficial.** This app and the extension are not made by, affiliated with or endorsed by XmrBazaar. XmrBazaar's name and logo belong to XmrBazaar.

**Private.** There is no server and no tracking. The app and the extension themselves talk to xmrbazaar.com, and once a day they ask GitHub [whether a newer version is out](FEATURES.md#check-for-updates). GitHub sees your internet address then, but nothing about you or your account. You can turn that off under About in the settings, and then they talk to nobody else, unless you press Check for updates. If you would rather not have it do anything with your account, [one switch](FEATURES.md#leave-my-account-alone) turns all of that off and leaves you the themes, hiding and the rest. If you turn on native notifications, your phone or browser also gets an address at Google's push service for them, and Google sees when XmrBazaar sends something there. The site's own encrypted messenger runs inside it unchanged.

> [!WARNING]
> **This is an alpha.** Nearly everything here went through automated tests, most of it many times, and the basics were also tried by hand on a real phone and in Firefox. What nobody has confirmed with a real account, order or listing [says "automated tests only"](#all-features). Things can still break, above all when the site changes. Keep the site's own alerts on for what matters. [What was tested, and how](#what-was-tested-and-how).

> [!CAUTION]
> **Use it at your own risk.** The app opens your XmrBazaar account and holds your messenger keys, so check the code before you install it, and DYOR. We take no responsibility for anything that goes wrong, like lost messages, orders, keys or money.

**Made by AI.** All of the code, tests and documentation here was written by Claude Opus 5.6, an AI model by Anthropic, at extra effort. The owner of this repository had the idea, chose the features and directed the work. Nobody has independently reviewed the code.

## License

Our own code is under the [MIT license](LICENSE): use it, change it and pass it on, as long as the notice stays with it. That does not cover what belongs to others: XmrBazaar's name and logo, [the artwork in the themes](FEATURES.md#themes), and AilliA's cameras for [listings without a photo](#listings-without-a-photo).
