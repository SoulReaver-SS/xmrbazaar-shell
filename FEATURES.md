# Features

What XmrBazaar Shell++ adds to xmrbazaar.com, why, who asked for it, and how it works. The people named here wrote the linked forum posts. Being named here does not mean that they know or endorse this app.

XmrBazaar Shell++ is **unofficial**. It is not made by, affiliated with or endorsed by XmrBazaar.

> [!WARNING]
> **This is an alpha. It is very experimental.** Many features have never been tested on a real phone. Every feature below says what was tested and what was not.

> [!CAUTION]
> **Use it at your own risk.** Check the code yourself before you install it, and DYOR. The app opens your XmrBazaar account and holds your messenger keys, so do not take our word for any of this. We accept no responsibility for anything that goes wrong, including lost messages, orders, keys, accounts or money. Using it is entirely your own responsibility.

**Made by AI.** All of the code, tests and documentation here was written by Claude Opus 5.6, an AI model by Anthropic, at extra effort. The owner of this repository had the idea, chose the features and directed the work. Nobody has independently reviewed the code.

An app like this was also asked for in [Mobile App for XmrBazaar](https://xmrbazaar.com/forum/topic/317/) by xxxb and in [funding a WebView wrapper app](https://xmrbazaar.com/forum/topic/398/) by babyboi098.

- **Alerts:** [Notifications that arrive](#notifications-that-arrive), [Instant messages (experimental)](#instant-messages-experimental), [Auto reply](#auto-reply), [Watch for new listings](#watch-for-new-listings), [Follow sellers](#follow-sellers), [Price drops on your wishlist](#price-drops-on-your-wishlist), [Home screen widget](#home-screen-widget)
- **Messenger:** [Reconnect](#reconnect), [Names for screen readers](#names-for-screen-readers), [Saved replies](#saved-replies), [Save the key backup](#save-the-key-backup)
- **People:** [Hide people](#hide-people), [Private notes](#private-notes), [Hide comments from flagged people](#hide-comments-from-flagged-people)
- **Browsing:** [Hide sellers gone for 30 days](#hide-sellers-gone-for-30-days), [Hide listings older than 30 days](#hide-listings-older-than-30-days), [Forum search](#forum-search), [Linked @mentions](#linked-mentions), [Clear notifications](#clear-notifications), [Copy part of an order note](#copy-part-of-an-order-note), [Hide the homepage banner or the featured section](#hide-the-homepage-banner-or-the-featured-section)
- **Selling:** [Keep listing photos](#keep-listing-photos)
- **Looks:** [Themes](#themes), [App icons](#app-icons), [Settings button](#settings-button)

## Alerts

### Notifications that arrive

Real Android notifications for messages, orders, forum replies and the rest, checked every 1 to 60 minutes. Quiet hours, and an optional reminder until you have read them.

- **Why:** The site's emails come late or not at all, and its own push notifications did not start when this app was made.
- **Where it came from:** SoulReaver in [post 1501](https://xmrbazaar.com/forum/topic/12/post/1501/#post_1501); SoulReaver in [post 2463](https://xmrbazaar.com/forum/topic/12/post/2463/#post_2463); nobswebdev in [Notifications](https://xmrbazaar.com/forum/topic/245/).
- **How it works:** The app loads one small page with your session and reads the header: is the message icon marked unread, and which notifications are listed. It never opens your inbox or the notifications page, so nothing gets marked as read. Below 15 minutes Android requires a permanent notification, and the settings say so before you turn it on.
- **At first:** On.
- **Tested:** Basic alerts are **confirmed on a real phone**. Checking every minute, the permanent notification and the logged out warning work on emulated Android 14 and 15 phones. Quiet hours and reminders are not tested.
- **Code:** [Alerts.kt](app/src/main/java/app/bazaarshell/Alerts.kt), [SiteHeader.kt](app/src/main/java/app/bazaarshell/SiteHeader.kt), [FastCheckService.kt](app/src/main/java/app/bazaarshell/FastCheckService.kt), [QuietHours.kt](app/src/main/java/app/bazaarshell/QuietHours.kt), [SiteHeaderTest.kt](app/src/test/java/app/bazaarshell/SiteHeaderTest.kt)

### Instant messages (experimental)

Every message alerts within seconds, with the sender's name.

- **Why:** The header only says that something is unread, so a second message would stay silent until you have read the first.
- **Where it came from:** Our own idea, not from the forum.
- **How it works:** A hidden page keeps the site's own messenger open on the chat list and reports who wrote. It never opens a chat. You look online the whole time, and the site holds back its own alerts while the messenger is open.
- **At first:** Off.
- **Tested:** With the site's real messenger code and a pretend server. Never against the live site.
- **Code:** [listen.js](app/src/main/assets/listen.js), [InstantListener.kt](app/src/main/java/app/bazaarshell/InstantListener.kt)

### Auto reply

Answers new messages for you while you are away.

- **Why:** Buyers should know that the seller is not ignoring them.
- **Where it came from:** sepia in [Add Automated Message Reply](https://xmrbazaar.com/forum/topic/150/).
- **How it works:** Works on top of Instant messages. The site's own code encrypts and sends the text you wrote, without opening the chat, so the message stays unread for you. One person gets it once in 12 hours at most, nobody gets it until 30 minutes after you last used the messenger in the app, and groups and hidden people never do.
- **At first:** Off.
- **Tested:** With the site's real messenger code and a pretend server. It has never sent a real message. The timing rules have unit tests, and turning it on works on emulated Android 14 and 15 phones.
- **Code:** [listen.js](app/src/main/assets/listen.js), [InstantListener.kt](app/src/main/java/app/bazaarshell/InstantListener.kt), [AutoReply.kt](app/src/main/java/app/bazaarshell/AutoReply.kt), [AutoReplyTest.kt](app/src/test/java/app/bazaarshell/AutoReplyTest.kt)

### Watch for new listings

Alerts for new listings that contain your words.

- **Why:** The site's saved search emails became unreliable.
- **Where it came from:** SoulReaver in [post 2463](https://xmrbazaar.com/forum/topic/12/post/2463/#post_2463).
- **How it works:** Reads the site's public RSS feed every 30 minutes at most and compares it on the phone. No login involved.
- **At first:** Off until you add words.
- **Tested:** Unit tests only.
- **Code:** [ListingFeed.kt](app/src/main/java/app/bazaarshell/ListingFeed.kt), [Alerts.kt](app/src/main/java/app/bazaarshell/Alerts.kt), [ListingFeedTest.kt](app/src/test/java/app/bazaarshell/ListingFeedTest.kt)

### Follow sellers

Alerts when a seller you follow posts something new. Hold a username to follow.

- **Why:** Relevant listings find you, and you decide whose.
- **Where it came from:** sepia and TernLatch in [Social Media Style Feed System](https://xmrbazaar.com/forum/topic/385/).
- **How it works:** Same feed as above, compared with your list of sellers. The list stays on the phone, and the sellers are not told.
- **At first:** Off until you follow someone.
- **Tested:** Unit tests only.
- **Code:** [ListingFeed.kt](app/src/main/java/app/bazaarshell/ListingFeed.kt), [MainActivity.kt](app/src/main/java/app/bazaarshell/MainActivity.kt), [ListingFeedTest.kt](app/src/test/java/app/bazaarshell/ListingFeedTest.kt)

### Price drops on your wishlist

"Now $100.00, was $120.00" when a seller lowers a price.

- **Why:** The site does not tell you.
- **Where it came from:** Our own idea, not from the forum.
- **How it works:** Reads your wishlist page every 6 hours and compares it with the prices from last time. Only a lower price in the same currency counts. It covers the first page of the wishlist.
- **At first:** Off.
- **Tested:** Unit tests only. No real price drop has been seen yet.
- **Code:** [Wishlist.kt](app/src/main/java/app/bazaarshell/Wishlist.kt), [Alerts.kt](app/src/main/java/app/bazaarshell/Alerts.kt), [WishlistTest.kt](app/src/test/java/app/bazaarshell/WishlistTest.kt)

### Home screen widget

Unread messages, orders and the rest, without opening the app.

- **Why:** A glance is faster than opening the app.
- **Where it came from:** Our own idea, not from the forum.
- **How it works:** Shows what the last check found, so it uses no data of its own. Tapping the time checks again.
- **At first:** When you add it.
- **Tested:** Adding it works on an emulated Android 15 phone, logged out. Never with real messages or orders.
- **Code:** [StatusWidget.kt](app/src/main/java/app/bazaarshell/StatusWidget.kt)

## Messenger

### Reconnect

Chats and the trollbox come back by themselves when you return to the app. The open chat and what you were typing stay.

- **Why:** The site closes the connection when the page is hidden, on purpose, but never opens it again. Until a reload, messages do not send or arrive.
- **Where it came from:** SoulReaver in [post 248](https://xmrbazaar.com/forum/topic/12/post/248/#post_248); SoulReaver in [post 1972](https://xmrbazaar.com/forum/topic/12/post/1972/#post_1972); SoulReaver in [post 2251](https://xmrbazaar.com/forum/topic/12/post/2251/#post_2251); SoulReaver in [post 2874](https://xmrbazaar.com/forum/topic/12/post/2874/#post_2874).
- **How it works:** Wraps the browser's WebSocket to notice when the site closed one, then calls the site's own connect function when the page is visible again. At most one try in 5 seconds. If that fails, it reloads the same chat and puts your text back.
- **At first:** On.
- **Tested:** With the site's real messenger code and a pretend server. Not confirmed on a real phone.
- **Code:** [shell.js](app/src/main/assets/shell.js)

### Names for screen readers

Buttons, chats and messages in the messenger have names, chats open from a keyboard, and the focus goes where the content is.

- **Why:** Blind users could sign up, but not use the messenger.
- **Where it came from:** Pluto in [XMR Bazaar is not accessible with screenreaders](https://xmrbazaar.com/forum/topic/310/).
- **How it works:** Adds ARIA names and roles to the site's elements, and again after each time the site redraws them. **Not yet tested by anyone who uses TalkBack.** Reports are very welcome.
- **At first:** On.
- **Tested:** On a copy of the messenger. Never with a screen reader.
- **Code:** [access.js](app/src/main/assets/access.js)

### Saved replies

Write common answers once, tap one to put it in the message box. You still press send.

- **Why:** Sellers type the same answers all day.
- **Where it came from:** Our own idea, not from the forum.
- **How it works:** Inserts the text at the cursor and never sends anything.
- **At first:** On.
- **Tested:** On a copy of the messenger.
- **Code:** [shell.js](app/src/main/assets/shell.js), [Replies.kt](app/src/main/java/app/bazaarshell/Replies.kt)

### Save the key backup

The messenger's backup button saves the file to your phone.

- **Why:** Inside an app the site's download button does nothing. Without the backup you can lose your chats.
- **Where it came from:** Our own idea, not from the forum.
- **How it works:** Catches the file that the site creates and hands it to Android's save dialog. The app keeps no copy, and says so if saving failed.
- **At first:** Always.
- **Tested:** The page's half on a copy of the messenger. Saving the file on a phone is not tested.
- **Code:** [shell.js](app/src/main/assets/shell.js), [MainActivity.kt](app/src/main/java/app/bazaarshell/MainActivity.kt)

## People

### Hide people

Their listings, posts, comments, reviews, trollbox messages and chat disappear. Hold a username to hide someone, and undo it in the settings.

- **Why:** Trolls and spammers, above all in the trollbox.
- **Where it came from:** CharliePrime in [Fuction Needed to Hide/Block Users](https://xmrbazaar.com/forum/topic/78/).
- **How it works:** One style rule per person and place, so new trollbox messages are hidden too, before they show. It is called hide and not block because that is all it does: they can still see and message you.
- **At first:** On, with an empty list.
- **Tested:** On copies of the site's pages, trollbox included.
- **Code:** [browse.js](app/src/main/assets/browse.js), [MainActivity.kt](app/src/main/java/app/bazaarshell/MainActivity.kt)

### Private notes

"Paid late", "good buyer". Shown above their profile, listings and chat.

- **Why:** You forget who was who.
- **Where it came from:** Our own idea, not from the forum.
- **How it works:** The note is drawn by the app above the page, never inside it, so the site cannot read it. It stays on the phone and is gone if you uninstall.
- **At first:** On.
- **Tested:** Writing one and seeing it above a profile works on an emulated Android 14 phone. Not tested in a real chat.
- **Code:** [Notes.kt](app/src/main/java/app/bazaarshell/Notes.kt), [MainActivity.kt](app/src/main/java/app/bazaarshell/MainActivity.kt), [browse.js](app/src/main/assets/browse.js)

### Hide comments from flagged people

Comments by accounts that carry the site's warning badge disappear.

- **Why:** A warning only helps those who notice it.
- **Where it came from:** Related: SoulReaver in [A Case for Banning Verified Scammer Accounts](https://xmrbazaar.com/forum/topic/284/).
- **How it works:** A style rule that looks for the badge.
- **At first:** Off.
- **Tested:** On copies of the site's pages.
- **Code:** [browse.js](app/src/main/assets/browse.js)

## Browsing

### Hide sellers gone for 30 days

Listings of sellers who have not been online for a month disappear from the homepage, search and categories. A line says how many, and shows them on tap.

- **Why:** Search is full of listings from people who left.
- **Where it came from:** SoulReaver in [Filter to hide listings from sellers offline over 30/x days](https://xmrbazaar.com/forum/topic/409/); shortwavesurfer2009 in [Auto Cleanup](https://xmrbazaar.com/forum/topic/272/); Sammy in [Auto-delete stale/dead ads](https://xmrbazaar.com/forum/topic/303/).
- **How it works:** Cards show a badge for sellers who were online recently. For the rest the app looks at the public profile, one a second, only for cards near the screen, and remembers the answer for days.
- **At first:** Off.
- **Tested:** On copies of the site's pages.
- **Code:** [browse.js](app/src/main/assets/browse.js)

### Hide listings older than 30 days

The same, by the age of the listing.

- **Why:** Listings never expire.
- **Where it came from:** SoulReaver in [Listing expiration and renewal, like Craigslist](https://xmrbazaar.com/forum/topic/415/).
- **How it works:** Cards carry no date. The app reads the newest first search once to learn which listings are recent, then keeps that current from the RSS feed.
- **At first:** Off.
- **Tested:** On copies of the site's pages.
- **Code:** [browse.js](app/src/main/assets/browse.js)

### Forum search

Search every topic and post.

- **Why:** The forum has no search.
- **Where it came from:** coffee in [forum search feature](https://xmrbazaar.com/forum/topic/330/).
- **How it works:** Downloads the public forum once, about 8 MB, one page at a time with a pause between, and only after you say yes. After that only what is new. The search runs on the phone, without a connection, and skips people you hide.
- **At first:** Button on, download only when you ask.
- **Tested:** Downloading and searching work on an emulated Android 14 phone, with about 70 of 417 topics. The whole download has never been run.
- **Code:** [ForumSearchActivity.kt](app/src/main/java/app/bazaarshell/ForumSearchActivity.kt), [ForumIndex.kt](app/src/main/java/app/bazaarshell/ForumIndex.kt), [ForumPages.kt](app/src/main/java/app/bazaarshell/ForumPages.kt), [ForumPagesTest.kt](app/src/test/java/app/bazaarshell/ForumPagesTest.kt)

### Linked @mentions

@Name in the forum opens their profile.

- **Why:** Checking someone meant copying the name by hand.
- **Where it came from:** SoulReaver in [Hyperlink @mentions to user profiles](https://xmrbazaar.com/forum/topic/406/).
- **How it works:** Turns the text into a link on the page.
- **At first:** On.
- **Tested:** On copies of the site's pages.
- **Code:** [browse.js](app/src/main/assets/browse.js)

### Clear notifications

Marks all notifications as read in one tap.

- **Why:** The list only grows.
- **Where it came from:** USAGI in [Ability to Delete Notifications](https://xmrbazaar.com/forum/topic/424/).
- **How it works:** Presses the site's own "mark as read" button and checks that it worked. The site has no way to delete them. If the button looks different than expected, the app opens the page and leaves it to you.
- **At first:** On.
- **Tested:** On a copy of the page with a pretend server. The real button has never been pressed.
- **Code:** [browse.js](app/src/main/assets/browse.js), [MainActivity.kt](app/src/main/java/app/bazaarshell/MainActivity.kt)

### Copy part of an order note

Select just the address or the tracking number.

- **Why:** The site selects the whole note.
- **Where it came from:** USAGI in [Order Note Copying](https://xmrbazaar.com/forum/topic/360/).
- **How it works:** Lifts the site's select everything style from text with several words. Addresses and codes still select whole.
- **At first:** On.
- **Tested:** On copies of the site's pages. Never on a real order.
- **Code:** [browse.js](app/src/main/assets/browse.js)

### Hide the homepage banner or the featured section

The homepage starts with what you want to see.

- **Why:** Personal taste.
- **Where it came from:** Our own idea, not from the forum.
- **How it works:** Two style rules.
- **At first:** Off.
- **Tested:** Both work on an emulated Android 15 phone with the live site. [Before and after](README.md#your-homepage-before-and-after).
- **Code:** [browse.js](app/src/main/assets/browse.js)

## Selling

### Keep listing photos

Says what is missing before you publish, and puts your photos back if the site refuses the listing.

- **Why:** If anything is missing, like the "my listing complies" box, the form comes back without your photos, and it is easy to publish without them.
- **Where it came from:** dreamingofelectric in [Cant upload pictures on listings](https://xmrbazaar.com/forum/topic/340/); cause explained by SoulReaver in [post 1895](https://xmrbazaar.com/forum/topic/340/post/1895/#post_1895); SoulReaver in [post 1308](https://xmrbazaar.com/forum/topic/12/post/1308/#post_1308).
- **How it works:** Checks the form before it is sent. Pressing the button again sends it anyway, since the site's own rules decide. The photos wait in the phone's storage for the page until the listing is through.
- **At first:** On.
- **Tested:** On a copy of the form that loses photos the way the real one does. Never with a real listing.
- **Code:** [listing.js](app/src/main/assets/listing.js)

## Looks

### Themes

44 themes, from pitch black to paper, plus accent colors and four colors of your own. Christmas and Halloween come with snow, Santa, bats and pumpkins, which you can switch off.

- **Why:** The site only has one dark and one light mode, and sometimes forgets which one you chose.
- **Where it came from:** Our own idea. The forgetting: SoulReaver in [post 2279](https://xmrbazaar.com/forum/topic/12/post/2279/#post_2279).
- **How it works:** Reads the site's stylesheets and recolors them by role: page, card, text, border, accent. Every theme was checked for unreadable text. The seasonal decorations never take a tap and stay calm in chats.
- **At first:** Amber terminal.
- **Tested:** Every theme on copies of the site's pages, and a few on emulated phones with the live site.
- **Code:** [theme.js](app/src/main/assets/theme.js), [ShellTheme.kt](app/src/main/java/app/bazaarshell/ShellTheme.kt), [season.js](app/src/main/assets/season.js)

### App icons

Eight versions of the pirate parrot, the full pirate logo and XmrBazaar's own logo, both in orange, black and white. XmrBazaar's logo belongs to XmrBazaar and does not make this app official.

![All fourteen app icons](docs/app-icons.png)

- **Why:** Why not.
- **Where it came from:** Our own idea, not from the forum.
- **How it works:** One launcher entry per icon, of which one is on.
- **At first:** The full pirate logo in orange.
- **Tested:** Switching works on an emulated Android 15 phone. Other launchers may need a moment, or drop the icon from the home screen.
- **Code:** [AppIcon.kt](app/src/main/java/app/bazaarshell/AppIcon.kt)

### Settings button

The parrot with a gear in the site's header. It opens the settings and what fits the page you are on.

- **Why:** Everything above needs one place.
- **Where it came from:** Our own idea, not from the forum.
- **How it works:** Added to the site's own row of icons.
- **At first:** Always.
- **Tested:** The button and its menu work on an emulated Android 14 phone.
- **Code:** [shell.js](app/src/main/assets/shell.js), [SettingsActivity.kt](app/src/main/java/app/bazaarshell/SettingsActivity.kt)

## How all of it works

The app is a browser window for the real site. Before a page's own code runs, the app adds the small scripts linked above. The site's encryption runs unchanged, and its server is not involved in any of these features beyond the pages the app reads.

- **No server, no tracking.** The app itself talks to xmrbazaar.com and to nobody else.
- **What stays on the phone:** hidden people, followed sellers, notes, saved replies, the auto reply, search words, themes and the forum copy.
- **What a page can see:** the names you hide are part of the scripts in the page, so the site's own code could read them. Your notes, followed sellers, search words and saved replies are not, until you put a reply in a message.
- **It is gentle with the site.** One request at a time with pauses, answers are remembered, and features that need more than a few requests are off until you turn them on.

## What has been tested

The page scripts were tested against copies of the site's pages and its real messenger code with a pretend server. The parts that read pages have unit tests, linked above. The app itself was opened and clicked through on emulated Android 14 and 15 phones with the live site, without logging in. On a real phone only the basic alerts are confirmed so far. Everything that needs an account still has to prove itself there: instant messages, auto reply, clearing notifications, photo recovery, price drops and screen reader names.

Everything here depends on the site's page layout. When the site changes, things can break until the app is updated.
