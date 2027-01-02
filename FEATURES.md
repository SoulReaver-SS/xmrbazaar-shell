# Features

What XmrBazaar Shell++, an unofficial alpha, adds to xmrbazaar.com, why, and how it works. Where someone asked for it on the forum, their post is linked. [Please read this before you use it](#please-read-before-you-use-it). If you would rather not have it do anything with your account, [one switch](#keep-every-feature-that-touches-my-account-off) does that and leaves you the rest.

An app like this was also asked for in [Mobile App for XmrBazaar](https://xmrbazaar.com/forum/topic/317/) by xxxb and in [funding a WebView wrapper app](https://xmrbazaar.com/forum/topic/398/) by babyboi098.

- **Alerts:** [Notifications that arrive](#notifications-that-arrive), [Native notifications](#native-notifications), [The log](#the-log), [Alerts that say who and what](#alerts-that-say-who-and-what), [Alert speed by the hour](#alert-speed-by-the-hour), [Buttons on alerts](#buttons-on-alerts), [Tell me when alerts stop](#tell-me-when-alerts-stop), [Check for updates](#check-for-updates), [Instant messages](#instant-messages), [Auto reply](#auto-reply), [Words you watch for](#words-you-watch-for), [Follow people](#follow-people), [New forum threads](#new-forum-threads), [Price drops on your wishlist](#price-drops-on-your-wishlist), [Home screen widget](#home-screen-widget)
- **Messenger:** [Reconnect](#reconnect), [The red dot](#the-red-dot), [Fullscreen trollbox](#fullscreen-trollbox), [Trollbox where you want it](#trollbox-where-you-want-it), [Hide repeats and words in the trollbox](#hide-repeats-and-words-in-the-trollbox), [The saved trollbox chat](#the-saved-trollbox-chat), [Names for screen readers](#names-for-screen-readers), [Saved replies](#saved-replies), [Save the key backup](#save-the-key-backup)
- **People:** [Hide people](#hide-people), [Buttons on profiles](#buttons-on-profiles), [Private notes](#private-notes), [Look-alike names](#look-alike-names), [Warnings in chats](#warnings-in-chats), [Count the reviews](#count-the-reviews), [Report a scam](#report-a-scam), [Hide comments from flagged people](#hide-comments-from-flagged-people)
- **Browsing:** [Hide sellers gone for 30 days](#hide-sellers-gone-for-30-days), [Hide listings older than 30 days](#hide-listings-older-than-30-days), [Hide listings without a photo](#hide-listings-without-a-photo), [Hide listings by words](#hide-listings-by-words), [New sellers](#new-sellers), [Only Top Sellers](#only-top-sellers), [Forum icon and red dots](#forum-icon-and-red-dots), [Forum search](#forum-search), [Linked @mentions](#linked-mentions), [Links for web addresses](#links-for-web-addresses), [Votes and subscriptions in place](#votes-and-subscriptions-in-place), [Links on post numbers](#links-on-post-numbers), [Clear notifications](#clear-notifications), [Copy part of an order note](#copy-part-of-an-order-note), [Hide parts of the homepage](#hide-parts-of-the-homepage), [Drawings for listings without a photo](#drawings-for-listings-without-a-photo), [Report a listing with one click](#report-a-listing-with-one-click), [The Monero Map](#the-monero-map), [Instant back](#instant-back), [Pull down to refresh](#pull-down-to-refresh), [When a page does not load](#when-a-page-does-not-load)
- **Writing and selling:** [Keep listing photos](#keep-listing-photos), [Photos that fit](#photos-that-fit), [Drafts](#drafts), [Bigger writing box](#bigger-writing-box), [Buttons for BBCode](#buttons-for-bbcode)
- **On a PC:** [Browser extension](#browser-extension), [Full width](#full-width), [Cursors](#cursors), [In Firefox](#in-firefox)
- **Looks:** [Themes](#themes), [Your own picture, fonts and music](#your-own-picture-fonts-and-music), [Share a theme](#share-a-theme), [Snow and rain](#snow-and-rain), [App icons](#app-icons), [Backup](#backup), [The settings](#the-settings)
- **Dev:** [Keep every feature that touches my account off](#keep-every-feature-that-touches-my-account-off), [A wall between our code and the site's](#a-wall-between-our-code-and-the-sites), [See what the app does](#see-what-the-app-does), [The log](#the-log)

*Automated tests only* under a heading means that it went through tests on emulated phones and in test browsers, some only in part, but that nobody has confirmed it yet with a real account, order or listing. *Experimental* means that nobody can say yet how reliable it is. Every feature has a line that says what was tested. Everything is on from the start, unless its text says otherwise.

## Alerts

### Notifications that arrive

Real Android notifications for messages, orders, forum replies and the rest, checked every 5 to 60 minutes. Quiet hours, and an optional reminder until you have read them. **Send a test alert** in the settings shows whether they reach you, without waiting for a real one. In the app these alerts are off until you pick a speed under Alerts. The extension checks every 15 minutes from the start.

<p align="center">
<img src="docs/alert-messages.webp" width="62%" align="top" alt="Alerts with two messages from Alice, a message from Bob, an order and a review, each with the buttons Mark as read and Remind me in an hour">
</p>

- **Why:** The site's emails either come soon or never, and its own push notifications don't start, see [below](#native-notifications).
- **Asked for by:** SoulReaver in [post 1501](https://xmrbazaar.com/forum/topic/12/post/1501/#post_1501); SoulReaver in [post 2463](https://xmrbazaar.com/forum/topic/12/post/2463/#post_2463); nobswebdev in [Notifications](https://xmrbazaar.com/forum/topic/245/).
- **How it works:** The app loads one small page with your session and reads the header: is the message icon marked unread, and which notifications are listed. That alone never marks anything as read. What it takes to say more is [further down](#alerts-that-say-who-and-what). Below 15 minutes Android requires a permanent notification, and the settings say so once before you turn it on, not again between one fast speed and the next. It never checks more often than every 5 minutes, to go easy on the site's server.
- **Beside the site's own notifications:** These alerts are a layer on top. They read what the bell shows and change nothing there. One forum post gives one alert, whether the bell, a person, a word or a section you follow would bring it, and none if you had it on your screen already. If several fit, the alert names the strongest: the bell, then the person, the word, the section. It is the same for a message in the trollbox: a person you follow there comes before a word.
- **Off and on again:** You can turn them off at any time, and the site's own notifications go on as if this had never been there. Turned on again, they start fresh: nothing that came meanwhile alerts. Turning off native notifications takes back only the sign-up of this app or extension, never the one a browser has with the site itself. If you remove the app or the extension without turning them off, that address stops working by itself, and the site only finds out when it next sends something to it.
- **Also in the settings:** **Check now** looks right away and says what it found. In the app, **Sounds and muting** opens Android's own settings, with a switch for each kind of alert. **Allow background use** keeps the phone from pausing the checks. **Hide the permanent notification** takes it out of sight, and the checks keep running.
- **Tested:** Basic alerts are **confirmed on a real phone**. Fast checks, the permanent notification and the logged out warning work on emulated Android 14 and 15 phones. Quiet hours and reminders in Chromium with a pretend site, and never in the app. One post with one alert, and off and on again, in Chromium with a pretend site, which also saw that nothing behind the bell was touched. In the app only by reading the code.
- **Code:** [Alerts.kt](app/src/main/java/app/bazaarshell/Alerts.kt), [SiteHeader.kt](app/src/main/java/app/bazaarshell/SiteHeader.kt), [FastCheckService.kt](app/src/main/java/app/bazaarshell/FastCheckService.kt), [QuietHours.kt](app/src/main/java/app/bazaarshell/QuietHours.kt), [SiteHeaderTest.kt](app/src/test/java/app/bazaarshell/SiteHeaderTest.kt)

### Native notifications

*Experimental: it works in the browser extension, but not on the phone yet*

An attempt to get XmrBazaar's own push notifications going. They never worked in browsers. If one comes, the app takes it as the signal to look, and the alert says as much as before. Off until you turn it on under Alerts, and not something to rely on alone. In the app and in the extension for Brave and Chrome.

- **On the phone:** The site accepts the app's sign-up, and its greeting and its test notification arrive within a second or two. But none of the real messages we sent did. We tried it with only the phone signed up, with an address written the way a browser writes it, with a sign-up from inside a page of the site like the extension does it, and with the app closed. None of that changed anything. The code of the site's push server is closed, so we can only try things from the outside and see what comes back, like testing a black box. We are still looking into it. Until then, use [the normal checks](#notifications-that-arrive) on the phone.

- **Why:** The site has a push server. But the file that should receive its messages in a browser, [service-worker.js](https://xmrbazaar.com/service-worker.js), has a semicolon in a place where it is an error, so no browser ever starts it. A second mistake waits behind that one: the file only remembers in memory which account it belongs to. Once the browser puts it to sleep, that is gone, and the next notification is dropped and the sign-up cancelled.
- **Reported by:** SoulReaver in [post 1972](https://xmrbazaar.com/forum/topic/12/post/1972/#post_1972), and in detail in [post 3097](https://xmrbazaar.com/forum/topic/12/post/3097/#post_3097).
- **How it works:** Nothing on the site is changed or tricked. Its push server takes the sign-up and sends its test. The app does that file's part. It asks Google Play services on the phone, or the browser, for an address that only XmrBazaar can send to, and gives it to the site with your login, as the site's own page would. What arrives is encrypted for your device and says little, like "New message". So the app takes it as the signal to look, and a normal check finds out [who wrote and what](#alerts-that-say-who-and-what). The site's own words only show if that check finds nothing and it is not about a message, or if the site does not answer.
- **Signing up once more:** Google can refuse a notification for an address that it gave out only a moment ago, as if it had expired. A push server that is told so usually forgets the address, and then the site's test still works but nothing else comes. We saw this on an emulated phone. So the app waits 15 seconds before it signs up with a new address, and signs up once more at a later check. The site greets you each time it gets your address. That greeting shows once and is not counted as news.
- **When the site sends nothing:** While you are online. That means that you have the messenger open in a tab or opened any page of the site in the last 5 minutes, says [its changelog](https://xmrbazaar.com/changelog/). Our own look at your account opens a page with your login too, but it does not seem to count: in the first real test a notification came 3 minutes after one. It may still hold back the site's emails.
- **Check after you close the site:** Because of those 5 minutes, the app looks once by itself about 6 minutes after you leave. If it finds something, it looks again 6 minutes later, until nothing new comes. It has its own switch.
- **Backup check:** The app still looks by itself, every hour unless you pick 15 minutes to 3 hours, in case a notification gets lost. You can turn that off too. Then you only hear about messages and orders if XmrBazaar sends something, and the app only opens a page every 3 hours to renew the sign-up, because the site forgets everyone when its server restarts. The settings count what arrived from the site, how many alerts came of it, and how many only the backup check found. If signing up fails, the normal checks go on, and the settings say what is wrong.
- **How fast:** That setting is dimmed while native notifications work, because the backup check replaces it. If they stop working, it takes over again. With hours of the day, the hours that are off stay off.
- **What it saves:** The permanent notification on the phone, and most of the checks. People you follow, new listings and prices are still looked up every 15 minutes at most, because the site sends nothing about those.
- **What Google sees:** That XmrBazaar sent something to this device, and when. Not what it says, and not from whom. The app contains no library of Google's and needs no Google account, but the phone needs Google Play services. Brave has them turned off at first: its privacy settings have a switch called "Use Google services for push messaging".
- **If the site repairs its file:** This keeps working. A browser that gets both then shows two notifications, so turn one of them off.
- **Turning it off:** The same switch. It signs you out at the site's push server and throws the address away.
- **Not in Firefox:** Signing up for push takes a service worker, and Firefox does not give extensions one.
- **Tested:** On emulated phones with Android 11, 15 and 16.1, with a pretend XmrBazaar that sends real push notifications through Google. The alert was there within about 5 seconds with full details, also while another app was open, after Android had closed the app, and while the phone was asleep. Also checked: signing up, being logged out, a refused sign-up, the backup check and turning that off, the check after leaving the site, a notification for another account, and turning it all off. In Brave with a pretend push service, and by hand with the real one: XmrBazaar's own test notification arrived in Brave on a PC and in the app on a phone, both with a real account. In Brave one also arrived for each of four real messages, and the alert with the name and the text was there about 6 seconds after it. On a phone with the same account none arrived, as described above. Orders have not been tried on either.
- **Code:** [NativePush.kt](app/src/main/java/app/bazaarshell/NativePush.kt), [PlayServices.kt](app/src/main/java/app/bazaarshell/PlayServices.kt), [PushKeys.kt](app/src/main/java/app/bazaarshell/PushKeys.kt), [PushKeysTest.kt](app/src/test/java/app/bazaarshell/PushKeysTest.kt), [push.js](extension/push.js), [signup.js](extension/signup.js)

### The log

For finding out why an alert came late or not at all, and what goes wrong anywhere else. Off until you turn it on under Dev. In the app and in both extensions.

- **What it writes down:** When each check ran and why, which kind of page it loaded and what the site answered, how much was unread, what arrived from XmrBazaar's push server and what became of it, which kinds of alerts were shown, and which were held back and why. Also each setting that changes, but only its name and whether it is on or off, or its number. Above that, when you take it out: how much went wrong, your phone's model or your browser's version, and your alert settings.
- **What goes wrong:** Every error has the word ERROR in its line, what the app was doing, and the place in the code: a page that fails or is slow, a part of the site's page that isn't there anymore, an error in the code on a page, the trollbox not answering, a crash of the app. The same error again only counts up, so it can't fill the log. While the log is off none of this runs.
- **What it never writes down:** Who wrote, what they wrote, your name, the words you watch for, what an order is about, or anything that could log in as you. Where it quotes the site's push server or an error, everything long enough to be a key is cut out, and from an error also what stands in quotes, because that can be someone's words.
- **Taking it out:** Copy it, share it, or save it as a file. It stays on your device until you do, and nothing is sent by itself. A backup does not hold it.
- **Tested:** On an emulated phone, and in Brave and Firefox, with a pretend site: what it says about checks, sign-ups and notifications, and that names, texts, addresses and logins are not in it. Errors in Chromium, by breaking things on purpose: a page that fails, a missing part of a page, an error in a page script and in the background, and the trollbox cut off. In the app only the wording of errors, with unit tests.
- **Code:** [Logbook.kt](app/src/main/java/app/bazaarshell/Logbook.kt), [Faults.kt](app/src/main/java/app/bazaarshell/Faults.kt), [problems.js](app/src/main/assets/problems.js), [log.js](extension/log.js), [native.py](tests/phone/native.py), [native_log.py](tests/brave/native_log.py)

### Alerts that say who and what

*Messages confirmed on a real phone and in Firefox, automated tests only for the rest*

The alert itself has the story: who wrote you and what, who ordered which item for how much, the stars and text of a review, the forum post someone answered with.

<p align="center">
<img src="docs/alert-order.webp" width="32%" align="top" alt="An alert about a new order with its price, status, location, order note and payment">
<img src="docs/locked-shows.webp" width="32%" align="top" alt="A locked phone with two messages from Alice and a new order, with their text">
<img src="docs/locked-hides.webp" width="32%" align="top" alt="The same locked phone, where the alerts only say New message and Order update">
</p>

- **Why:** "You have unread messages" says nothing about whether it can wait.
- **Messages:** One alert for each person, with all their unread texts, up to five. The site's pages only say that something is unread, so the app opens the site's own messenger for a few seconds without showing it, asks who has unread messages and decrypts the texts on the phone. It never opens a chat and never sends the "read" command, so everything stays unread for you and for the other person. The first time it checks whether the site counted the messages as read anyway. If so, it stops asking for the text and says only who wrote. While messages stay unread it asks again at most every 15 minutes, for someone else who wrote in the meantime.
- **Orders:** The other person, item, price, status, location, payment and order note, read from the order's page. The first time the app looks whether opening that page made the site count the notification as read. If so, it reads your lists of sales and purchases instead, which have a little less. With **Simple order alerts** under Dev it never opens an order by itself and always uses the lists. Off at first. The log says which way each alert took.
- **Reviews and the forum:** Read from the public pages without your login, so they stay unread.
- **When something can't be read:** The alert says what the site says, as before.
- **Several at once:** Android folds them into a stack for each kind. Tapping a stack opens the list it belongs to: your messages, What's new for listings, the forum for posts of people you follow, and your notifications for everything else. Tapping a single alert in it opens that chat, order or post.
- **Who else can see it:** Anyone who sees your phone. Android can hide sensitive notifications while the phone is locked, then these only say "New message" or "Order update". Under App settings, Alerts, What alerts say you can leave the text out, or the name too.
- **What it needs:** The site's messenger set up in the app once.
- **Tested:** With a pretend site that runs the real site's messenger code, on emulated Android 15 and 16 phones: messages from two people, a new order, a payment, a review and a forum post showed their details, nothing was marked as read, a second check stayed quiet, and a locked phone that hides private content showed no text. When the pretend site counted an opened order as read, the app noticed and used the lists from then on. Showing only who wrote, showing only that something is new, and a messenger that is not set up yet work too. At most four orders, reviews and posts per check get their details. Tapping an alert opened that order or that chat, also with another chat open and after Android had closed the app. Tapping a stack opened the right list on emulated Android 11 and 15 phones, the stack of messages only on Android 15. A web view from 2020, like the one the Android 11 emulator comes with, is too old for the names and texts of messages, so there the alert only says "New message". Alerts about real messages with name and text are **confirmed on a real phone** and in Firefox. **It has never run with a real order, review or forum reply.**
- **Code:** [News.kt](app/src/main/java/app/bazaarshell/News.kt), [Alerts.kt](app/src/main/java/app/bazaarshell/Alerts.kt), [InstantListener.kt](app/src/main/java/app/bazaarshell/InstantListener.kt), [listen.js](app/src/main/assets/listen.js), [NewsTest.kt](app/src/test/java/app/bazaarshell/NewsTest.kt)

### Alert speed by the hour

Every 5 minutes at work, every 15 in the evening, nothing while you sleep. Each row has its hours, its days and its speed. Until you set it up, the speed is the same all day.

<p align="center">
<img src="docs/alert-hours.webp" width="62%" align="top" alt="Alert speeds by the hour: every 5 minutes on weekdays from 08:00 to 17:00, every 15 minutes in the evening, off at night">
</p>

- **Why:** Active sellers need fast alerts during the day, and nobody needs them at 4 in the morning.
- **How it works:** An alarm switches to the next speed when its hours begin, and checks right away for what came in before. Hours that no row covers count as off, and the settings list them. The permanent notification is only there during fast hours.
- **Tested:** On an emulated Android 15 phone with a moved clock, the app switched by itself at 17:00, 23:00 and 8:00. Unit tests cover nights, weekdays and gaps.
- **Code:** [Schedule.kt](app/src/main/java/app/bazaarshell/Schedule.kt), [FastCheckService.kt](app/src/main/java/app/bazaarshell/FastCheckService.kt), [SettingsActivity.kt](app/src/main/java/app/bazaarshell/SettingsActivity.kt), [ScheduleTest.kt](app/src/test/java/app/bazaarshell/ScheduleTest.kt)

### Buttons on alerts

*Automated tests only*

**Mark as read** and **Remind me in an hour**, right on the notification.

- **Why:** Often you see an alert at the wrong moment.
- **How it works:** Mark as read opens the page behind the alert in the background, which is what makes the site count it as read, then checks whether it did. For messages it sends the site's own "read" command through the messenger, for that chat only. If it did not work, the alert comes back and says so. The reminder only comes if the thing is still unread by then.
- **Tested:** On an emulated Android 15 phone the reminder button shows and plans the reminder. Mark as read on a message reached the pretend site on the same phone. **It has never run on the real site.**
- **Code:** [AlertButtons.kt](app/src/main/java/app/bazaarshell/AlertButtons.kt), [Alerts.kt](app/src/main/java/app/bazaarshell/Alerts.kt), [listen.js](app/src/main/assets/listen.js)

### Tell me when alerts stop

*Automated tests only*

If no check ran for several hours although one should have, the app says so and offers the fix.

- **Why:** Some phones quietly stop apps in the background to save battery, and silence looks the same as no news.
- **How it works:** A second job looks every 2 hours how long ago the last check was. It waits for at least 4 hours, ignores hours that you switched off, time without a connection and time the phone was off, and warns once a day at most. The button opens the battery question that Android has for this. If checks do run but none has worked for that long, the alert says that and what the last one ran into.
- **Tested:** Only the timing rules, with unit tests. The alert itself has not been seen on any phone yet.
- **Code:** [Watchdog.kt](app/src/main/java/app/bazaarshell/Watchdog.kt), [ScheduleTest.kt](app/src/test/java/app/bazaarshell/ScheduleTest.kt)

### Check for updates

<img src="docs/update.png" width="300" alt="The update page: version 0.1.9 is out, you have 0.1.5, with an Update button">

A button that looks for a newer version. In the app you press Update, and it downloads and installs the new version by itself. An alert tells you once about each new version, and tapping it opens the same page.

- **Why:** Neither the app nor the extension comes from a store, so nothing else would tell you or update them.
- **Where to find it:** At the end of the menu behind the coin at the top right, and under About in the settings.
- **How it works in the app:** It asks GitHub for the newest release and compares the number with its own. Update downloads the file from the release here and hands it to Android, which only installs it when it is signed with the same key as the version you have. The first time, Android asks you to allow the app to install updates. On Android 15 that was the only question in our tests. Android 11 and older also ask before each update. The app closes when it is done, and a notification brings you back. Settings, notes and login stay.
- **How it works in the extension:** A browser gives an extension that was loaded by hand no way to replace its own files. So it downloads the zip, shows you which folder to replace, and restarts by itself once the new files are there.
- **Who it talks to:** GitHub, once a day and when you press the button. The app and the extension themselves talk to nobody else but xmrbazaar.com, except for [pictures in the preview of a post](#buttons-for-bbcode). GitHub sees your internet address, as with any page you open. No login, cookie or name goes along, and the app does not send the model of your phone.
- **Turning it off:** The daily look can be switched off under App settings, About, or in the extension under Settings, About. The button works either way.
- **If it does not work:** When an update fails in the app, a row below the error downloads the file in your browser instead. **See what is new** opens the page of the version on GitHub.
- **Tested:** On emulated phones, a build with an old number really updated itself to a newer one, from a pretend release page. On Android 15 one press was enough after allowing it once, on Android 11 the phone asked before installing. The theme and other settings stayed. A download that breaks off, saying no to Android, a renamed project and the daily look switched off were tried too. Another old build fetched the real file from the real release page on an emulated Android 14 phone, and Android refused it as it should, because test builds are signed with another key. The extension was tested in Brave with pretend answers from GitHub: the files got replaced, it restarted by itself and kept its settings. **Nobody has updated a real phone this way yet.**
- **Code:** [Updates.kt](app/src/main/java/app/bazaarshell/Updates.kt), [UpdateActivity.kt](app/src/main/java/app/bazaarshell/UpdateActivity.kt), [UpdatesTest.kt](app/src/test/java/app/bazaarshell/UpdatesTest.kt), [background.js](extension/background.js)

### Instant messages

*Automated tests only*

Every message alerts within seconds. Off until you turn it on.

- **Why:** The other checks run every 5 minutes at most, and a deal can depend on a quick answer.
- **How it works:** A hidden page keeps the site's own messenger open on the chat list and reports who wrote and what. It never opens a chat. The site hangs up when its page is hidden, so this one always says that it is visible. If the connection is lost or silent for 5 minutes, the next check loads the page again, and waits longer after each failure, up to 30 minutes. The page has to tell the site every 50 seconds that it is still there, so the phone wakes up once a minute for that, in deep sleep too, while everything else is checked every 5 minutes. Each time the app asks the site for a sign of life, and lets the phone sleep as soon as that is there, after 5 seconds at most. You look online the whole time, and the site holds back its own alerts while the messenger is open.
- **On Android 11 and older:** Turn on **Allow background use** under Alerts as well. Without it Android wakes the app only once in 9 minutes while the phone is in deep sleep, and messages can come that late.
- **If messages come late:** **Instant messages the old way**, under Dev, goes back to how earlier versions stayed connected. The phone is then kept awake for 5 seconds every minute, whether the site answered or not. The log says every few minutes which way was in use, how long the phone was awake, and how often the site answered, so you can compare a night with each.
- **Tested:** With the site's real messenger code and a pretend server, never with a real account. On an emulated Android 15 phone the other checks ran 5 minutes apart while it was on. How much battery either way takes, and whether the connection holds while a phone sleeps for hours, **nobody has measured on a real phone yet.**
- **Code:** [listen.js](app/src/main/assets/listen.js), [InstantListener.kt](app/src/main/java/app/bazaarshell/InstantListener.kt), [FastCheckService.kt](app/src/main/java/app/bazaarshell/FastCheckService.kt), [Wakings.kt](app/src/main/java/app/bazaarshell/Wakings.kt), [WakingsTest.kt](app/src/test/java/app/bazaarshell/WakingsTest.kt)

### Auto reply

*Automated tests only*

Answers new messages for you while you are away. Off until you turn it on.

- **Why:** Buyers should know that the seller is not ignoring them.
- **Asked for by:** sepia in [Add Automated Message Reply](https://xmrbazaar.com/forum/topic/150/).
- **How it works:** Works on top of Instant messages. The site's own code encrypts and sends the text you wrote, without opening the chat, so the message stays unread for you. One person gets it once in 12 hours at most, nobody gets it until 30 minutes after you last used the messenger in the app, and groups and people whose private messages you hide never do.
- **Tested:** With the site's real messenger code and a pretend server. It has never sent a real message. The timing rules have unit tests, and turning it on works on emulated Android 14 and 15 phones.
- **Code:** [listen.js](app/src/main/assets/listen.js), [InstantListener.kt](app/src/main/java/app/bazaarshell/InstantListener.kt), [AutoReply.kt](app/src/main/java/app/bazaarshell/AutoReply.kt), [AutoReplyTest.kt](app/src/test/java/app/bazaarshell/AutoReplyTest.kt)

### Words you watch for

*Automated tests only*

Alerts when your words come up in a new listing, on the forum or in the trollbox. Put your own nick there to hear when people mention you.

- **What you can type:** One or more words for each row, under Alerts, **Words you watch for**. All words of a row have to appear, and a word with - in front must not, like `gift card -amazon`.
- **Where:** Each row has a box for new listings, for the forum and for the trollbox. Rows from before there were boxes are about listings only. In listings a word also counts as part of a longer one. On the forum and in the trollbox only whole words count, so "ann" is not found in "channel".
- **Your nick:** `nick` finds it with and without an @ in front, and `@nick` only with the @.
- **What gives no alert:** Your own posts and messages, and those of people you hide there. A post that the site's bell reports already comes only once. In the trollbox, a repeat or a message with words you hide gives none either, if you hide those.
- **Needs alerts:** They are part of the normal checks, so nothing comes while alerts are off. The same goes for people, forum threads and prices.
- **Why:** The site's saved search emails became unreliable.
- **Asked for by:** SoulReaver in [post 2463](https://xmrbazaar.com/forum/topic/12/post/2463/#post_2463).
- **How it works:** Everything is read as a guest and compared on your device, so your words never leave it.
  - **Listings:** The site's public RSS feed, once a day at first, or as often as you pick, down to every 15 minutes. The feed goes back about three days.
  - **Forum:** The same look as for [people you follow](#follow-people), so only topics that grew are opened. Once a day at first.
  - **Trollbox:** A check connects to it, asks for what was said since the last time, and hangs up again, every hour at first. It asks for 30 messages, and for more only after a long break, so nothing in between is missed. Deleted messages can't be found. With a page of the site open and the box closed you hear of a new message at once, and with the box open in front of you there is no alert, because you see it.
- **Cost:** A look at the trollbox is estimated at about 11 KB, so 0.3 MB a day if it looks every hour.
- **Tested:** Listings with unit tests. All three in Chromium with a pretend site and trollbox: only whole words, with and without the @, not your own, nobody you hide, nothing twice, the long break, the box open and closed, and the bell before and after. What the app does by itself has unit tests: the words, and the connection to the trollbox against a pretend server. On an emulated Android 15 phone it also read the real trollbox as a guest, 20 to 30 messages in about half a second to a second. No alert from the real one has been seen yet.
- **Code:** [words.js](app/src/main/assets/words.js), [WordList.kt](app/src/main/java/app/bazaarshell/WordList.kt), [TrollboxFeed.kt](app/src/main/java/app/bazaarshell/TrollboxFeed.kt), [Trollbox.kt](app/src/main/java/app/bazaarshell/Trollbox.kt), [ListingFeed.kt](app/src/main/java/app/bazaarshell/ListingFeed.kt), [Alerts.kt](app/src/main/java/app/bazaarshell/Alerts.kt), [background.js](extension/background.js), [WordListTest.kt](app/src/test/java/app/bazaarshell/WordListTest.kt), [TrollboxFeedTest.kt](app/src/test/java/app/bazaarshell/TrollboxFeedTest.kt)

### Follow people

Alerts when someone you follow posts a new listing, writes on the forum or writes in the trollbox. You pick for each person which of the three. Follow is on their profile, or hold their name anywhere. On a PC, right click it.

<p align="center">
<img src="docs/follow.webp" width="62%" align="top" alt="The choice of what to hear about from someone you follow: everything, new listings, forum posts or trollbox messages">
</p>

- **Why:** Relevant listings and posts find you, and you decide whose.
- **Asked for by:** sepia and TernLatch in [Social Media Style Feed System](https://xmrbazaar.com/forum/topic/385/).
- **How it works:** Pressing Follow asks what, with listings and forum posts ticked at first. Pressing it again for someone you follow shows the same boxes, to change them or to stop. Listings come from the same feed as above. For the forum, the app reads the front page, which says how many posts each section has, and only opens topics that grew. One alert per person and topic, however much they write. Comments on listings are not included, because the site has no page that lists what someone wrote on other people's listings. The list stays on the phone, and nobody is told that you follow them. It looks once a day at first, or as often as you pick, down to every 15 minutes.
- **In the trollbox:** Off until you tick it, also for everyone you followed before this was there. Their messages come with the next check, which looks there every hour at first, in the same short connection as for [words you watch for](#words-you-watch-for), and reads everything since the last time. So nothing stays connected for it. With a page of the site open and the box closed you hear of it at once, and with the box open in front of you not at all, because you see it. All they write goes into one alert for each person, which keeps the last five messages for as long as it is there. What they said before you ticked it, messages with words you hide, repeats if you hide those, and people you hide there give no alert.
- **Tested:** With the live forum on emulated Android 14 and 15 phones: a new post and a new topic each gave one alert, tapping one opened that post, and nothing came twice. New listings by people you follow have unit tests only. The question with the boxes in Chromium on a made up profile. The trollbox part in Chromium with a made up trollbox, never with the real one.
- **Code:** [ForumFeed.kt](app/src/main/java/app/bazaarshell/ForumFeed.kt), [ListingFeed.kt](app/src/main/java/app/bazaarshell/ListingFeed.kt), [MainActivity.kt](app/src/main/java/app/bazaarshell/MainActivity.kt), [ListingFeedTest.kt](app/src/test/java/app/bazaarshell/ListingFeedTest.kt)

### New forum threads

*Automated tests only*

Follow the whole forum or only some of its sections, and get told about new threads there. Nothing is followed until you press a button.

- **Where:** Each section of the forum has a **Follow** button next to its name, and the forum's front page has one for all of it. The settings have the same list under Alerts.
- **How it works:** The forum's front page says how many posts each section has, and the app only opens what grew. Only new threads count, not every reply. It needs no login. At first it looks once a day.
- **On the site:** New threads get a red dot, see [the forum icon](#forum-icon-and-red-dots). You can keep the dots and turn the alerts off.
- **Tested:** In Brave and Firefox on copies of the forum: following a section, the dot, the list on top and Clear. The Follow button also on an emulated Android 15 phone with the live forum. Which threads count has unit tests. No alert about a new thread of the real forum has been seen yet.
- **Code:** [forum.js](app/src/main/assets/forum.js), [ForumNew.kt](app/src/main/java/app/bazaarshell/ForumNew.kt), [ForumFeed.kt](app/src/main/java/app/bazaarshell/ForumFeed.kt)

### Price drops on your wishlist

*Automated tests only*

"Now $100.00, was $120.00" when a seller lowers a price. On from the start while alerts are on, and off while the switch for your account is on.

- **Why:** The site does not tell you.
- **How it works:** Reads your wishlist page as often as you pick, from every hour to once a day, and compares it with the prices from last time. Only a lower price in the same currency counts. It covers the first page of the wishlist.
- **Tested:** In Chromium with a pretend wishlist: the first look only learns, a lower price alerts once, a higher one doesn't. In the app unit tests. No real price drop has been seen yet.
- **Code:** [Wishlist.kt](app/src/main/java/app/bazaarshell/Wishlist.kt), [Alerts.kt](app/src/main/java/app/bazaarshell/Alerts.kt), [WishlistTest.kt](app/src/test/java/app/bazaarshell/WishlistTest.kt)

### Home screen widget

*Automated tests only*

Unread messages, orders and the rest, without opening the app.

- **Why:** A glance is faster than opening the app.
- **How it works:** Shows what the last check found, so it uses no data of its own. Tapping the time checks again. Tapping the messages opens the messenger, and the other numbers open your notifications.
- **Tested:** Adding it works on an emulated Android 15 phone, logged out. Never with real messages or orders.
- **Code:** [StatusWidget.kt](app/src/main/java/app/bazaarshell/StatusWidget.kt)

## Messenger

### Reconnect

Chats and the trollbox come back by themselves when you return to the app. The open chat and what you were typing stay.

<p align="center">
<img src="docs/lost.png" width="44%" align="top" alt="A chat on the site after the connection was lost, with the error Websocket connection closed and a line that asks to copy the draft and refresh the page">
<img src="docs/back.png" width="44%" align="top" alt="The same chat with the app: no error, a message that came in the meantime, and the draft still in the box">
</p>

- **Why:** The site closes the connection when the page is hidden, on purpose, but never opens it again. Until a reload, messages do not send or arrive.
- **Asked for by:** SoulReaver in [post 248](https://xmrbazaar.com/forum/topic/12/post/248/#post_248); SoulReaver in [post 1972](https://xmrbazaar.com/forum/topic/12/post/1972/#post_1972); SoulReaver in [post 2251](https://xmrbazaar.com/forum/topic/12/post/2251/#post_2251); SoulReaver in [post 2874](https://xmrbazaar.com/forum/topic/12/post/2874/#post_2874).
- **How it works:** The app cannot stop the site from closing the connection, so it notices and opens it again with the site's own functions.
  - **Noticing:** It wraps the browser's WebSocket before the site's code runs, and watches the connections of the messenger and the trollbox.
  - **When it tries:** When the page is visible again, when your phone or PC is back online, or at your next tap. At most one try in 5 seconds for each.
  - **Connections that die without a word:** Sometimes the connection is gone, but neither the site nor the app is told. When you come back to the page, when you are online again and now and then when you tap, the app asks the server for a sign of life, the way the site does. If none comes within five seconds, it connects again.
  - **Without a reload:** It calls the site's own connect function, gets what arrived in the meantime and shows the open chat again. The trollbox comes back the same way.
  - **The red line:** The site puts one under the text box when it loses the connection, and leaves it there until your next message. The app takes it away once the chat is connected again. A switch, "Hide warnings about closed connections", keeps such lines from showing at all, unless connecting again does not work. It is on from the start.
  - **Staying connected:** The site tells its server every 50 seconds that it is still there, but stops for good once that fails. After a reconnect the app starts it again if it stopped.
  - **If that fails, or in a group chat:** It reloads the page, at most once in 20 seconds. A chat with one person opens again with your text put back.
  - **While the app is closed:** This only works on a page you have open. [Instant messages](#instant-messages) keep a connection of their own.
- **Tested:** With the site's real messenger code and a pretend server, and confirmed by hand with a real account. The sign of life and the switch for the red lines only in Brave and Firefox, with a pretend server that went silent.
- **Code:** [reconnect.js](app/src/main/assets/reconnect.js), [quiet.js](app/src/main/assets/quiet.js)

### The red dot

*Automated tests only*

The red dot on the messages icon goes away once you have read everything.

- **Why:** On the site it can stay after you have read a message, even when you load the page again.
- **How it works:** The site's messenger tells its server that a chat is read when you open it with something unread in it. A message that arrives while that chat is already open is shown as read, but the server never hears of it. The app then sends the same command the site would. That also means the other person sees it as read, like with any chat you open. It only happens while the chat is on your screen.
  - **On pages that are open:** The site draws the dot when a page loads and never changes it after that. The app updates it on the pages you have open, and takes the alerts about messages away with it.
  - **People you hide:** The site only says that something is unread, not from whom. If you hide someone's private messages, the app looks at the list of chats in the site's messenger to see who wrote. If it was only people you hide, the dot, the number and the alerts stay away. Nothing gets marked as read, so on their side it looks unread, which it is. Groups always count. If the app can't find out, the dot stays.
- **Turning it off:** Under Chats and orders, "Clear the red dot for messages you read". The part about hidden people goes with hiding their private messages.
- **Tested:** With a pretend site that runs the real messenger code, in Brave, in Firefox and on an emulated Android 15 phone: the site was told once the message was on screen, the dot and the alert went away, and the dot stayed away after going back and loading a page again. With the setting off, it stayed like on the website. The part about hidden people in Brave, in Firefox and on an emulated Android 15 phone: only a hidden person wrote, someone else wrote too, that one was read, a group, a person hidden everywhere but in messages, and a messenger that gives no answer. Never with a real account.
- **Code:** [read.js](app/src/main/assets/read.js), [browse.js](app/src/main/assets/browse.js), [listen.js](app/src/main/assets/listen.js), [Alerts.kt](app/src/main/java/app/bazaarshell/Alerts.kt), [MainActivity.kt](app/src/main/java/app/bazaarshell/MainActivity.kt)

### Fullscreen trollbox

A button in its top bar, left of the X, makes it fill the screen, and back makes it small again. You can also open it from the coin menu, or have it always open that way, which is off until you turn it on.

- **Why:** The site shows it in a small box, even on a phone.
- **How it works:** One style class on the page. Hidden people stay hidden, and it reconnects like before.
  - **The X:** It stays in its corner and is as wide as a fingertip. Browsers move a finger's tap to the nearest thing that listens for one, and the site listens on the whole bar, not on the X. So the app makes the X listen too.
- **Tested:** Opening it from the menu, and going back to the small one, work on an emulated Android 16 phone with the live trollbox. Tapping the X, small and fullscreen, works on emulated Android 16 and 17 phones. The site's trollbox only connects with a web view from 2024 or newer.
- **Code:** [trollbox.js](app/src/main/assets/trollbox.js)

### Trollbox where you want it

*Automated tests only*

On the left, in the middle or on the right, with a slider from 0 to 100 for how see-through it is, so it covers less of the page. At first it stays as it is on the site. It stays see-through while you press it or write in it. Only when it fills the screen it is solid.

- **The same height on every page:** On lists of listings the site has a bar with page numbers along the bottom edge, and lifts the trollbox above it so that Next stays free. On the right it still does. On the left and in the middle the box stays down like on other pages, and the bar makes room for it. In a window narrower than 1000 pixels, like on a phone, there is no room for that, so there it goes up with the bar.
- **How it works:** Style rules. Figures of a theme that stand in the same corner move out of its way.
- **Tested:** In Brave and Firefox on copies of the site's pages, and on an emulated Android 15 phone with the live site on the left and half see-through. That it stays see-through while you press it and write in it, and that it sits at the same height on the homepage, a list and a listing without covering anything in the bar, in Chromium on made up pages.
- **Code:** [trollbox.js](app/src/main/assets/trollbox.js)

### Hide repeats and words in the trollbox

*Automated tests only*

Two ways to keep spam out of the trollbox, under Trollbox in the settings. Both are off until you turn them on. Nothing is deleted: a line above the messages says how many are hidden, and one press shows them.

- **Repeated messages:** When the same person posts the same text again, only the first one shows. Capital letters, spaces, punctuation and emoji make no difference. Texts with fewer than 12 letters, like gm or thanks, never count, and neither do your own.
- **How long a text counts:** One week at first, from the first time it showed to you. After that it shows once more. You can pick 3 days, 1 or 2 weeks, 1 or 3 months, or forever.
- **Messages with words you pick:** Your own list, with the same rules as [Words you watch for](#words-you-watch-for), and only whole words.
- **Why:** The same ads, over and over.
- **How it works:** It does not guess what an ad is. For each text that showed, a number is kept on your device, worked out from the name and the bare letters. Nobody can read the text out of it. New messages are looked up together, and while the box is closed nothing is looked up at all. The copy that showed first is remembered, so it is still there after the page loads again.
- **Tested:** In Chromium on a made up page: other capitals, spaces and emoji, short texts, your own, someone else with the same text, a reload, the first copy gone from the box, before and after the time is over, words with and without -, and the closed box.
- **Code:** [repeats.js](app/src/main/assets/repeats.js), [words.js](app/src/main/assets/words.js), [ChatStore.kt](app/src/main/java/app/bazaarshell/ChatStore.kt), [chat.js](extension/chat.js)

### The saved trollbox chat

*Automated tests only*

Keeps what was said in the trollbox on your device, so you can search it and save it as a file. Off until you pick "The messages themselves" under Trollbox, Saved chat. At first only the numbers that find repeats are saved, and only if you hide those.

- **What is saved:** Who wrote what and when, for as long as you pick, one week at first. Messages are saved while a page with the trollbox is open, also with the box closed. If you [watch for a word](#words-you-watch-for) or [follow someone](#follow-people) there, the checks save what was said in between as well.
- **Search:** By word or name, the newest first, at most 200 at a time. People you hide in the trollbox don't show in it.
- **As a file:** A text file with a line for each message: when, who and what.
- **Deleting it:** One button deletes everything that is saved. Going back to only the numbers deletes the messages too.
- **Where it stays:** In the app in a database of its own, and in the browser in the extension's own storage, where the site can't read it. It is not in a backup.
- **Speed:** With 100,000 made up messages in Chromium on a server, looking up the 90 messages of a page took 3 to 22 milliseconds, one new message under 1, saving 90 took 3, and a search took at most 0.15 seconds. Every build tests that a search stays under 2. In the app, on an emulated Android 15 phone, the newest 200 showed after about 0.02 seconds, and a search took 0.1 to 0.8 seconds. Saving 30 took 28 milliseconds.
- **Tested:** In Chromium on made up pages: saving each message once, the search, the file, and deleting.
- **Code:** [ChatStore.kt](app/src/main/java/app/bazaarshell/ChatStore.kt), [chat.js](extension/chat.js), [repeats.js](app/src/main/assets/repeats.js)

### Names for screen readers

*Automated tests only*

Buttons, chats and messages in the messenger have names, chats open from a keyboard, and the focus goes where the content is.

- **Why:** Blind users could sign up, but not use the messenger.
- **Asked for by:** Pluto in [XMR Bazaar is not accessible with screenreaders](https://xmrbazaar.com/forum/topic/310/).
- **How it works:** Adds ARIA names and roles to the site's elements, and again after each time the site redraws them. **Not yet tested by anyone who uses TalkBack.** Reports are very welcome.
- **Tested:** On a copy of the messenger. Never with a screen reader.
- **Code:** [access.js](app/src/main/assets/access.js)

### Saved replies

Write common answers once, tap one to put it in the message box. You still press send.

<p align="center">
<img src="docs/replies.webp" width="62%" align="top" alt="A list of saved replies, like Yes, still available. Ships within 2 days">
</p>

- **Why:** Sellers type the same answers all day.
- **How it works:** Inserts the text at the cursor and never sends anything.
- **Tested:** On a copy of the messenger, and confirmed by hand with a real account.
- **Code:** [shell.js](app/src/main/assets/shell.js), [Replies.kt](app/src/main/java/app/bazaarshell/Replies.kt)

### Save the key backup

*Automated tests only*

The messenger's backup button saves the file to your phone.

- **Why:** Inside an app the site's download button does nothing. Without the backup you can lose your chats.
- **How it works:** Catches the file that the site creates and hands it to Android's save dialog. The app keeps no copy, and says so if saving failed.
- **Tested:** The page's half on a copy of the messenger. Saving the file on a phone is not tested.
- **Code:** [shell.js](app/src/main/assets/shell.js), [MainActivity.kt](app/src/main/java/app/bazaarshell/MainActivity.kt)

## People

### Hide people

Pressing Hide asks where, with a box for each place: the trollbox, forum topics and posts, comments and reviews, their listings, and private messages. All are ticked at first, and "Everything" ticks or clears them together. Someone who only spams the trollbox can be hidden just there. Their profile stays readable, with a bar on top that says what you hide of them. The button there opens the same boxes, so you can show some of it again or all of it. App settings, People, Hidden people has everyone you hide, grouped by what is hidden of them. Press a name to change it, or show everyone again with the button on top, which asks first.

<p align="center">
<img src="docs/hide.png" width="44%" align="top" alt="The question when hiding someone, with a box for everything, the trollbox, the forum, comments and reviews, their listings and private messages">
<img src="docs/hidden.png" width="44%" align="top" alt="The list of hidden people, grouped by what is hidden of them">
</p>

- **Why:** Trolls and spammers, above all in the trollbox.
- **Asked for by:** CharliePrime in [Fuction Needed to Hide/Block Users](https://xmrbazaar.com/forum/topic/78/).
- **How it works:** What belongs to them gets a mark as it arrives and is hidden before it shows, also new trollbox messages. The names you hide are never written into the page, so the site's code can't read the list. It could only tell who is missing from the page you look at. On their own profile only the trollbox is hidden. With private messages ticked, their chat is gone from the messenger and they cause no alert and get no auto reply. It is called hide and not block because that is all it does: they can still see and message you.
- **Following and hiding:** You can follow someone and hide the rest of them, for example the trollbox. Following someone whose posts and listings are both hidden brings those back, and hiding both ends the following.
- **What stays visible:** Orders, with everything in them, whoever they are with.
- **Tested:** On emulated Android 15 and 16 phones with the live site, not logged in: picking places on a profile, in the menu on a name and under Hidden people, the trollbox, the forum and the search page. Version 0.1.65 with hidden people in it was updated to this one, and they stayed hidden the same way. In Brave and Firefox on copies of the site's pages, private messages with the real messenger code and a pretend server.
- **Code:** [Place.kt](app/src/main/java/app/bazaarshell/Place.kt), [Hiding.kt](app/src/main/java/app/bazaarshell/Hiding.kt), [browse.js](app/src/main/assets/browse.js), [people.js](app/src/main/assets/people.js), [prefs.js](app/src/main/assets/settings/prefs.js)

### Buttons on profiles

Follow, Hide and your private note, right on the profile and beside the seller of a listing. In a chat they are behind the ⋯ next to the name. Holding a name anywhere, or a right click on it, offers the same. In the browser's own menu that is **Follow, hide or write a note**. A switch under People takes the buttons away, and then the coin menu has them while you are on a profile.

<p align="center">
<img src="docs/profile.png" width="46%" align="top" alt="Follow, Hide, a private note and the button Count the reviews on a profile">
</p>

- **Why:** So they are where you look at someone.
- **How it works:** The box sits in a closed part of the page that the site's own code cannot look into.
- **Tested:** Follow, Hide and the note work on profiles, and show beside the seller of a listing, on an emulated Android 15 phone. The ⋯ in chats was only tested on a copy of the messenger.
- **Code:** [people.js](app/src/main/assets/people.js), [MainActivity.kt](app/src/main/java/app/bazaarshell/MainActivity.kt)

### Private notes

"Paid late", "good buyer". Always visible on their profile, with the date, and above your chat. Mark it good, careful, avoid or AI account, and a small icon next to their name on listings, in the forum and the trollbox reminds you. **Your notes** in the settings lists all of them, to change one or to delete all at once.

<p align="center">
<img src="docs/note.webp" width="62%" align="top" alt="Writing a private note that says Paid late, with the labels Good, Careful, Avoid and AI account">
</p>

- **Why:** You forget who was who. LocalMonero had this.
- **How it works:** The note stays on the phone. The site's own code could notice that a name has an icon, but not what you wrote. Good, careful, avoid and AI account (a robot) have their own shapes, so they work without telling colors apart. AI account is your own label: the app does not detect or guess who is one. If you leave the text empty, the label is the note. The list of your notes in the settings has a button that deletes all of them. It asks first, and offers to save a backup.
- **Tested:** Writing one, labeling it careful and then AI account, and seeing it on the profile works on an emulated Android 15 phone, and the page's own code could not read it. The icons beside names and the bar above chats were only tested on copies of the site's pages.
- **Code:** [Notes.kt](app/src/main/java/app/bazaarshell/Notes.kt), [people.js](app/src/main/assets/people.js), [MainActivity.kt](app/src/main/java/app/bazaarshell/MainActivity.kt)

### Look-alike names

*Automated tests only*

"Not JAnon", in red, behind a name that is almost the same as one you can trust. A press on it says why. It shows on listings, profiles, in the forum, in reviews and comments, in the trollbox and in chats.

- **Why:** Scammers copy the name of someone with a good reputation and change one letter, like an l in place of an I.
- **Who it compares with:** The site's admins and mediators, its Top Sellers, and people you follow, wrote a note about or traded with. For those you traded with it reads the names on your pages of sales and purchases when you open them.
- **How it works:** Everything happens on your device. Two names look alike when they are the same after l, I, j and 1 count as one letter, and so do o and 0, rn and m, vv and w and a few more. They also do when only one letter is different, or two in names of 12 letters or more, and when someone put "official", "support" or a number behind it. Names of up to 5 letters only count when they look the same.
- **The list:** It comes with the app and learns as you browse. When a page shows someone with the badge of a Top Seller, mediator or admin, the name goes on your list. When a page shows someone from the list without the badge, it goes off. It looks at the picture of the badge, not at its name. The app asks the site for nothing for this and sends nothing.
- **The list it starts with:** The 126 Top Sellers the site showed on January 1, 2027. It grew out of the one SoulReaver collected in [this forum topic](https://xmrbazaar.com/forum/topic/458/).
- **How they were found:** By the picture of the badge, without logging in. First came every page of live listings, 9,265 listings by 2,857 sellers. Then all 115 names of the list before were looked up again. Last came 286 profiles, with names from the forum and from the Internet Archive's index of saved profile pages, which brought nine Top Sellers who had nothing for sale that day.
- **What it may miss:** The site has no list of its members, so nobody can prove from outside that the list is complete. About 2,100 more names from the archive and 111 people who wrote reviews were not looked up.
- **How it goes on:** Your app adds every Top Seller, mediator or admin it sees while you browse. What it learns stays on your device, so it helps you and nobody else. Everyone else gets new names with the next version, which brings a fresh list.

<details><summary>The 126 names</summary>

`1689Cigars`, `abitofcoin`, `AgoristShop`, `AilliA`, `aka_TheAC`, `alastor`, `Ammortel`, `AnonCats`, `anonjpn`, `AshleyJones`, `AuroraGeneralStore`, `Awiteb`, `Bunki`, `Camylopez`, `CaptainCanaryLLC`, `ChadXMR`, `coffee`, `coincartstore`, `CryptoForYou`, `CryptoIsCash`, `Cryptosteel`, `cypherpink`, `Cypherpunk_Store`, `cyrix126`, `deavmi`, `Denis_the_Guy`, `Detections`, `dev`, `DoctorPepper`, `Douglas_Tuman`, `drukknoopje`, `DumpSurveillance`, `EasternCapybara03`, `eatfatchips`, `edisondotme`, `EvianX`, `FiatDemise`, `Fierfek`, `FiroSpark`, `FLOS`, `FlyingCoyote`, `GhostXMR`, `GiftcardxXMR`, `glamorous_oak`, `Hanze`, `harlequins`, `HeliosJewelry`, `hiddenbb`, `holysoulfood`, `HydratedBaguette`, `iDrive`, `Isabellas_Coffee`, `ItaliaShop`, `Jahsoldier`, `Janoher`, `JAnon`, `jumanji`, `kafi`, `KambingGanteng`, `knitmachine`, `kyle404moore404`, `livestockmultiply`, `lnvpn`, `MadHatter`, `Mapletrade`, `MathNodes`, `MAVMCQ`, `MDS_2025`, `Mek`, `MGold`, `MiCocco`, `MoneroChud`, `monerokon`, `MoneroMAGO`, `MoneroMaster`, `MoneroModel`, `moneromonday`, `Mynymbox`, `Neobees`, `nihilist`, `nobswebdev`, `notbawdy`, `nthpyrodev`, `OrangeFren`, `Parrotoftwaine`, `Plattelandsbewoner`, `Proteus`, `quadriocellata`, `Radanne`, `rovingtrader`, `S3_Digital`, `SalTheAgorist`, `SamBent`, `sct`, `sebp888`, `sepia`, `shortwavesurfer2009`, `SimplifiedPrivacy`, `SlowBearDigger`, `snex`, `SoulReaver`, `SovereignSkincare`, `SpotifyForXMR`, `TerraVista`, `tessellated`, `TheDutchCheeseBoy`, `TheRenegade`, `UlyssesXYZ`, `untraceable`, `USAGI`, `VagantaEsperantisto`, `VegasDreams`, `virtualp2p`, `wadejbeckett`, `wardsace`, `We_are_all_burning`, `Willowes`, `xaibott`, `xenu`, `xmrbizare`, `xmrcirculareconomy`, `XMRisCash`, `xmrRedux`, `XmrStreet`, `xmrxmrxmr`, `YuurinBee`

</details>

- **What a badge means:** The site's admins checked someone before they gave it out. That is no guarantee, and no mark behind a name does not mean that someone is real.
- **Tested:** In Chromium on made up pages: fakes of each kind, real names, learning and forgetting a badge, the trollbox, a profile, and that the site's code can't read which name on your lists it was. Compared with the 535 names in a part of the forum, one was marked by mistake, Monerodon, for monerokon. On an emulated Android 15 phone with the live site, no name on the forum page and in two topics was marked by mistake.
- **Code:** [names.js](app/src/main/assets/names.js)

### Warnings in chats

*Automated tests only*

A bar above an open chat when the other person sent a link that leaves XmrBazaar, when the chat is about money for a trip, or when the site put its warning badge on them. OK takes it away until you load the page again.

- **Why:** Fake login pages are sent in chats, and people on the forum reported that they paid for someone's trip and nobody came.
- **How it works:** The page looks at the messages that are open, on your device. Your own messages don't count. It knows a link that only starts like the site's address, such as `xmrbazaar.com.login.top`. For trips it looks for English words close to each other, so it misses some and is wrong about others. Nothing is blocked or hidden.
- **Tested:** In Chromium on a made up chat. Never with a real one.
- **Code:** [safety.js](app/src/main/assets/safety.js)

### Count the reviews

*Automated tests only*

A button on profiles that reads the newest 200 reviews and counts them: the most on one day, how many are from accounts that had just joined, how many from accounts with the site's warning badge, and the average with and without those.

- **Why:** Many reviews in one day from new accounts are easier to see as a number.
- **No verdict:** Only numbers. An honest seller can get several reviews in one day, and new people leave real ones. "Just joined" means the month of the review or the one before, because the site only shows the month.
- **How it works:** Only when you press it. It turns the pages of the reviews with the site's own form, one after the other, at most ten.
- **Tested:** In Chromium on a made up profile with two pages of reviews. The real form was only looked at. On an emulated Android 15 phone it counted the 18 reviews of a real profile.
- **Code:** [safety.js](app/src/main/assets/safety.js)

### Report a scam

*Automated tests only*

A button on the page of an order that opens the forum's [topic for scam reports](https://xmrbazaar.com/forum/topic/51/) with the form that the admins ask for: the name, the order and its date are filled in. You write what happened and post it yourself.

- **Why:** A report without the order number helps nobody, and looking everything up is work at a bad moment.
- **How it works:** The three lines wait in the tab until the topic is open, then they go into the box. Nothing is ever posted by itself.
- **Tested:** In Chromium on a made up order and topic.
- **Code:** [safety.js](app/src/main/assets/safety.js)

### Hide comments from flagged people

Comments by accounts that carry the site's warning badge disappear. Off until you turn it on.

- **Why:** A warning only helps those who notice it.
- **Related:** SoulReaver in [A Case for Banning Verified Scammer Accounts](https://xmrbazaar.com/forum/topic/284/).
- **How it works:** A style rule that looks for the badge.
- **Tested:** On copies of the site's pages.
- **Code:** [browse.js](app/src/main/assets/browse.js)

## Browsing

### Hide sellers gone for 30 days

Listings of sellers who have not been online for a month disappear from the homepage, search and categories. A line says how many, and shows them on tap. Off until you turn it on.

- **Why:** Search is full of listings from people who left.
- **Asked for by:** SoulReaver in [Filter to hide listings from sellers offline over 30/x days](https://xmrbazaar.com/forum/topic/409/); shortwavesurfer2009 in [Auto Cleanup](https://xmrbazaar.com/forum/topic/272/); Sammy in [Auto-delete stale/dead ads](https://xmrbazaar.com/forum/topic/303/).
- **How it works:** Cards show a badge for sellers who were online recently. For the rest the app looks at the public profile, at most four at a time, a little ahead of where you scroll, and remembers the answer for days.
- **Tested:** On copies of the site's pages.
- **Code:** [browse.js](app/src/main/assets/browse.js)

### Hide listings older than 30 days

The same, by the age of the listing. Off until you turn it on.

- **Why:** Listings never expire.
- **Asked for by:** SoulReaver in [Listing expiration and renewal, like Craigslist](https://xmrbazaar.com/forum/topic/415/).
- **How it works:** Cards carry no date. The app reads the newest first search once, about four pages, to learn which listings are recent, then keeps that current from the RSS feed. Anything not on that list is older, so later pages need no lookup at all.
- **What stays:** Boosted listings, and those under "What's new" on the homepage. A seller's own page and your wishlist stay complete with this, with the switch for sellers who are gone and with the one for listings without a photo.
- **Tested:** On the live site without an account, on an emulated Android 15 phone and in Brave: a search page full of old listings was cleared within about two seconds in Brave and five on the phone the first time, and right away after that.
- **Code:** [browse.js](app/src/main/assets/browse.js)

### Hide listings without a photo

*Automated tests only*

One switch that takes every listing without a photo off the homepage, searches and lists, jobs and services too. Off at first.

- **Why:** If a seller did not bother with a photo, you may not want to bother with the listing.
- **How it works:** Such listings have the site's gray picture, and the app hides the cards that have it. Your own stay.
- **Tested:** In Brave and Firefox on copies of the homepage.
- **Code:** [browse.js](app/src/main/assets/browse.js)

### Hide listings by words

*Automated tests only*

Your own list of words, and listings that have them in their title don't show on the homepage, in lists and in searches. Empty at first. It is under Listings in the settings.

- **What you can type:** One line for each. All words of a line must be in the title, and a word with - in front must not, like `phone case -leather`. A word also counts as part of a longer one.
- **How it works:** The app reads the titles on the page and hides the cards. A line above the list says how many, and one press shows them. Your own listings stay, and so do the pages of sellers and your wishlist.
- **Tested:** In Chromium on a made up page.
- **Code:** [browse.js](app/src/main/assets/browse.js), [words.js](app/src/main/assets/words.js)

### New sellers

*Automated tests only*

A small green sprout behind the name of a seller who joined this month or last month, on the homepage, in lists and in searches. A press says which month.

- **Why:** New is not bad, but it is good to know before you send money first.
- **How it works:** The site only says the month someone joined, so the sprout can't be exact to the day. The app reads the public profile, as a guest and at most four at a time, when a listing comes near the screen, and remembers the month for good. It shares that look with the switch for sellers who are gone. Top Sellers and mediators are skipped.
- **Tested:** In Chromium on made up pages: this month, last month and older, one look for each seller, and none for Top Sellers. On an emulated Android 15 phone with the live site, 23 sellers were looked up once each, and those from this month and the last got the mark.
- **Code:** [browse.js](app/src/main/assets/browse.js)

### Only Top Sellers

*Automated tests only*

Hides every listing whose seller doesn't have the site's Top Seller badge. Off at first. It is under Listings in the settings.

- **How it works:** The app looks at the badge on the card. A line above the list says how many are hidden, and one press shows them. Your own listings stay, and so do the pages of sellers and your wishlist.
- **Good to know:** The admins check someone before they give out the badge, but it is no guarantee.
- **Tested:** In Chromium on a made up page. On an emulated Android 15 phone it hid the others on the live homepage.
- **Code:** [browse.js](app/src/main/assets/browse.js)

### Forum icon and red dots

*Automated tests only*

Two speech bubbles at the top of every page, right of the bell, open the forum. They get a red dot when there is something new for you in it.

<p align="center">
<img src="docs/forum.png" width="46%" align="top" alt="The forum with the speech bubbles at the top, the button Search the forum, and Follow buttons next to the sections">
</p>

- **What is new for you:** New threads in the sections you follow, and new forum posts by people you follow. Mentions and topics you subscribed to on the site stay behind the bell, where XmrBazaar puts them.
- **On the forum:** The topics it is about have a red dot, like chats with something unread. What is not on the front page stands in a short list on top. Opening a topic takes its dot away, and **Clear** takes all of them away.
- **Without a visit:** Hold the icon, or right click it on a PC, from any page while it has its dot. A small menu says how many things are new, and **Clear** there does the same as on the forum. The next new post or thread brings the dot back. A normal press always opens the forum.
- **The Follow buttons:** They look like the site's own. Beside New Topic they have its size, its corners and its color in every theme, filled when you follow the section and an outline when you don't. Follow and Hide on profiles and listings, Count the reviews and Search the forum have the same text, height and corners too.
- **A link in the row under the search box:** Next to Map, off at first.
- **Turning it off:** The icon, the dots, the Follow buttons and the link each have a switch under Forum.
- **Tested:** In Brave and Firefox on copies of the forum, and on an emulated Android 15 phone with the live forum: the icon and the buttons. The dots, the menu and the new look of the Follow buttons only in the browsers.
- **Code:** [forum.js](app/src/main/assets/forum.js)

### Forum search

Search every topic and post, best match or newest first. It forgives typos, and the words you looked for are marked in the results. It downloads only when you ask, and the daily update is off until you turn it on.

<p align="center">
<img src="docs/search.png" width="46%" align="top" alt="Forum search with the best match first and the found words marked">
</p>

- **Why:** The forum has no search.
- **Asked for by:** coffee in [forum search feature](https://xmrbazaar.com/forum/topic/330/).
- **How it works:** Downloads the public forum once, about 8 MB, one page at a time with a pause between, and only after you say yes. It goes on in the background, with a notification that shows how far it is and a button to stop it, and picks up where it left off. After that only what is new, if you like once a day on wifi. The search runs on the phone, without a connection, and skips people you hide. Going back from a result returns to your results.
- **What it finds first:** Every word has to be in the same post or title, and the start of a word is enough. Posts are ranked with BM25, the formula that most search engines build on: rare words count more than common ones, and a short post about your words beats a long one that mentions them. Words in the title count extra, and so do words that stand close together.
- **What you can type:** "words in quotes" for exactly these, -word to leave a word out, and by:name for one person's posts. If nobody wrote a word, it takes the closest one that exists and says so.
- **In the app itself:** A short text under the empty search says the same.
- **As a file:** Under Forum in the settings, "Save the forum as a file" writes the whole copy into a text file, topic by topic.
- **Why no AI:** A search by meaning needs a language model of hundreds of megabytes on your phone, or a server that sees what you search for. For a forum of this size, words do the job.
- **Tested:** On an emulated Android 15 phone the download went on after leaving the screen and after Android had stopped the app, and going back from a post returned to the results. On emulated Android 11 and 15 phones with part of the real forum, both orders, typos, quotes, -word and by:name found the right posts, and a copy made by an older version was taken over without a new download. In the browser, with 1,403 real posts, every answer took less than 0.2 seconds. The app and the extension have to give the same results for a shared list of examples. Saving it as a file has not been tried on a phone yet.
- **Code:** [ForumSearchActivity.kt](app/src/main/java/app/bazaarshell/ForumSearchActivity.kt), [ForumWorker.kt](app/src/main/java/app/bazaarshell/ForumWorker.kt), [ForumIndex.kt](app/src/main/java/app/bazaarshell/ForumIndex.kt), [ForumQuery.kt](app/src/main/java/app/bazaarshell/ForumQuery.kt), [search.js](extension/search.js), [the examples](tests/search.json), [ForumPages.kt](app/src/main/java/app/bazaarshell/ForumPages.kt), [ForumPagesTest.kt](app/src/test/java/app/bazaarshell/ForumPagesTest.kt)

### Linked @mentions

@Name opens their profile, in forum posts, comments, reviews, listings, profiles, chats and the trollbox. Your own name is highlighted.

- **Why:** Checking someone meant copying the name by hand.
- **Asked for by:** SoulReaver in [Hyperlink @mentions to user profiles](https://xmrbazaar.com/forum/topic/406/).
- **How it works:** Turns typed names into links, and also the names that the site itself marks as mentions without linking them. In descriptions, profile texts, chats and the trollbox, a name next to a word like Telegram, X or Signal stays plain text, because there it is often someone else on XmrBazaar.
- **Tested:** On an emulated Android 15 phone all 35 names in one forum topic became links, both the typed ones and those the site marks itself. Listings, comments and chats were only tested on copies. The trollbox too, with 1,000 messages in it, and messages that come later. **Automated tests only** there.
- **Code:** [browse.js](app/src/main/assets/browse.js)

### Links for web addresses

*Automated tests only*

Web addresses that people write in the trollbox and in private messages become links. Off until you turn it on, under Settings > People, right below Link @names.

- **Why:** The site shows them as plain text there, so you had to copy them.
- **Asked for by:** SoulReaver.
- **How it works:** With or without `https://` or `www.` in front, like xmrbazaar.com. Without them, the ending has to be one of the common ones. The text stays as it was written, so the address you read is where the link leads. Pages of XmrBazaar open right here, others in a new tab or in your phone's browser.
- **What stays plain text:** mail addresses, file names and version numbers, numbers in place of a name, and everything that could pass for another address: one with a login in it, like `xmrbazaar.com@example.com`, or letters of other alphabets that look like Latin ones.
- **What the other site learns:** nothing before you press the link, and then not where you came from.
- **Be careful anyway.** Anybody can write in the trollbox. Never enter your login or recovery code on a page that a message sent you to.
- **Tested:** In Chromium on made up pages: 90 texts, nasty ones among them, messages that come later, 1,000 messages at once, with @names and together with hiding.
- **Code:** [links.js](app/src/main/assets/links.js), [browse.js](app/src/main/assets/browse.js), [links.mjs](tests/links.mjs)

### Votes and subscriptions in place

*Automated tests only*

Voting on a post or a listing and subscribing to a topic no longer load the page again.

- **Why:** The site loads the whole page for each press and jumps to the post.
- **How it works:** The app sends the site's own form in the background, once, and puts the new numbers and buttons from the site's answer into the page you have open. If the site refuses, its message shows under the post. If the answer looks different than expected, the page loads like it does on the site.
- **Turning it off:** Under Forum, "Vote and subscribe in place".
- **Tested:** In Brave and Firefox on copies of the site's pages with a pretend server: votes, taking one back, subscribing, a refused vote and a lost connection. Never with a real account.
- **Code:** [browse.js](app/src/main/assets/browse.js)

### Links on post numbers

The #1234 at the top right of a forum post is a link to that post. Hold it to copy the link.

- **Why:** The site has an address for each post, but nothing that leads to it.
- **How it works:** The number of the topic and the post make up the address.
- **Turning it off:** Under Forum, "Links on post numbers".
- **Tested:** In Brave and Firefox on copies of the forum, and on an emulated Android 15 phone with the real forum: a tap opened the post, and holding the number copied its link and stayed on the page.
- **Code:** [browse.js](app/src/main/assets/browse.js), [MainActivity.kt](app/src/main/java/app/bazaarshell/MainActivity.kt)

### Clear notifications

**Clear all** at the top of the list behind the bell, or in the coin menu, marks all notifications as read in one tap.

- **Why:** The list only grows.
- **Asked for by:** USAGI in [Ability to Delete Notifications](https://xmrbazaar.com/forum/topic/424/).
- **How it works:** Presses the site's own "mark as read" button and checks that it worked. The site has no way to delete them. If the button looks different than expected, the app opens the page and leaves it to you.
- **Tested:** On copies of the page with a pretend server, and confirmed by hand with a real account.
- **Code:** [browse.js](app/src/main/assets/browse.js), [MainActivity.kt](app/src/main/java/app/bazaarshell/MainActivity.kt)

### Copy part of an order note

*Automated tests only*

Select just the address or the tracking number.

- **Why:** The site selects the whole note.
- **Asked for by:** USAGI in [Order Note Copying](https://xmrbazaar.com/forum/topic/360/).
- **How it works:** Lifts the site's select everything style from text with several words. Addresses and codes still select whole.
- **Tested:** On copies of the site's pages. Never on a real order.
- **Code:** [browse.js](app/src/main/assets/browse.js)

<a id="hide-the-homepage-banner-or-the-featured-section"></a>
### Hide parts of the homepage

Ten switches, in the order of the page. The nine that hide something are off until you turn them on, the last one is on from the start:

<p align="center">
<img src="docs/before.png" width="32%" align="top" alt="The homepage with its banner and the featured section">
<img src="docs/settings-pictures.png" width="32%" align="top" alt="The settings for the homepage in the look with pictures: a small homepage where you tap the parts you want to hide">
<img src="docs/homepage-hidden.webp" width="32%" align="top" alt="A homepage with most parts hidden: the newest listings start right below the search, in the Christmas theme with snow">
</p>

- **New Listing button at the top:** on a PC. In the extension the coin menu then has an entry for it, so you can still post one. In the app the plus at the bottom stays.
- **Strip with users and orders:** the colored line with the numbers of the site.
- **Banner:** the picture on top with the sponsor.
- **Shop with Monero and the category icons:** the heading and the row of icons under it.
- **Buy & Sell, Map and Forum buttons:** the row under the icons. All three are in the menu of the site as well.
- **Ad line under the buttons:** the one line of text there. It goes by its place, so it stays away whoever advertises next.
- **Featured section:** the paid listings that come before the new ones. Boosted listings still show among the others.
- **Lines under the headings:** like "Browse a selection of boosted listings".
- **"Browse" buttons:** the ones under each section, like "Browse 16 auctions".
- **Headings open their list:** a tap on "What's new" or "Auctions" opens what the button below would. This one hides nothing.
- **One line under the header:** The site draws two right above each other on its search pages, and so did the homepage with the strip and the banner hidden. Now there is one.

With everything above "What's new" hidden, that heading moves up, so no empty space stays behind.

- **Why:** Personal taste.
- **How it works:** A style rule for each.
- **Tested:** The banner, the buttons, the ad line and the featured section work on an emulated Android 15 phone with the live site, all of them in Brave and most in Firefox on a copy of the homepage. [Before and after](README.md#customizing-the-homepage).
- **Code:** [browse.js](app/src/main/assets/browse.js)

### Drawings for listings without a photo

*Automated tests only*

Many listings have no photo, and the site shows the same gray picture for each. The app puts a drawing there, one for each kind of listing. AilliA's placeholder images inspired this, and the cameras are hers.

<p align="center">
<img src="docs/no-photo-minimalist-dark.webp" width="90%" align="top" alt="The same ten listings in dark mode, with the drawings in gray lines on black">
</p>

- **What you can choose:** Under Listings: minimalist line drawings, a colorful set, only AilliA's images, plain black, the static of an old TV, or the site's gray picture. The first three come in dark and light. Each choice has a small preview. It starts with the minimalist set in dark. This is a setting of its own and does not change with your theme.
- **How it works:** The label on the card says what kind of listing it is. The minimalist set has one drawing for each kind. Of the colorful one and the cameras, the app picks one at random every time a page loads. It remembers nothing about it.
- **Where:** On the homepage, in lists, in searches and on profiles. An offer you open stays as the site shows it, without a picture. The pictures are in the app, so nothing is loaded for them.
- **Tested:** On an emulated Android 15 phone with the live site, and in Brave and Firefox on copies of its pages: the sets, other drawings after loading again, and an open offer that stays as it is. Black and static only in the browsers.
- **Artwork:** The seven cameras are by [AilliA](README.md#listings-without-a-photo), and their dark versions were made from them. They are not under this repository's license. The other drawings are our own.
- **Code:** [photos.js](app/src/main/assets/photos.js), [the pictures](app/src/main/assets/photos)

### Report a listing with one click

*Automated tests only*

A small flag under the lock on each listing in lists, and a button on the listing's own page. They send XmrBazaar's own report form with the reason "Remove inappropriate content". Both are off at first.

- **Undo:** You have 3, 5 or 10 seconds to take it back, 5 at first. Nothing is sent before that. If you go to another page in the meantime, it is sent right away.
- **The flag stays black:** In every theme, with a thin light edge where the cards are dark, and red when you point at it. A switch beside it turns that off, and then it is gray on the darkest cards.
- **How it works:** The app loads the site's report page of that listing in the background, picks the reason and sends the form, once. If the form looks different than expected, it opens the page and leaves it to you.
- **When it does not report:** Your own listings have no flag. While you are logged out, it opens the site's own report page instead. After a report the card goes away until the page loads again.
- **Good to know:** It is a real report that people at XmrBazaar look at. Please use it like one.
- **Tested:** Only against a copy of the site, so that no real listing got reported: Undo, the reason, leaving the page, and a form that looks different. The color of the flag in Chromium on made up cards, in two dark themes and a light one.
- **Code:** [report.js](app/src/main/assets/report.js)

### The Monero Map

*Automated tests only*

The map page of the site has been blank at times, because a single character in one profile text trips up the script that loads it. The app reads the same data in a way that can't trip, and does nothing while the page works by itself.

- **Tested:** On a copy of the real map page from the day it was blank, and in Brave and Firefox on a made up one with the same problem.
- **Code:** [map.js](app/src/main/assets/map.js)

### Instant back

Going back shows the page before at once, right where you were.

- **Why:** The site tells browsers not to keep its pages, so every step back loaded the whole page again.
- **How it works:** Each page opens in front of the last one, and up to two earlier ones wait behind it. Older ones load again. A page that waited longer than 10 minutes, or from before you logged in, is refreshed. Chats, orders and forms are never kept.
- **Tested:** On an emulated Android 16 phone, going back to the search took about 0.2 seconds with this on, and 1.8 seconds with it off.
- **Code:** [Tabs.kt](app/src/main/java/app/bazaarshell/Tabs.kt), [MainActivity.kt](app/src/main/java/app/bazaarshell/MainActivity.kt)

### Pull down to refresh

At the top of a page, drag down and let go.

- **Why:** That is how other apps do it.
- **How it works:** Off in chats and the trollbox, where dragging down shows older messages. If you have typed something on the page, it asks first.
- **Tested:** On an emulated Android 15 phone it refreshes from the top, and does nothing from further down the page.
- **Code:** [Tabs.kt](app/src/main/java/app/bazaarshell/Tabs.kt), [MainActivity.kt](app/src/main/java/app/bazaarshell/MainActivity.kt), [shell.js](app/src/main/assets/shell.js)

### When a page does not load

*Automated tests only*

Only in the app. In place of Android's gray error page you get a readable one in the colors of your theme, with a button to try again and one for the menu.

<p align="center">
<img src="docs/offline.webp" width="62%" align="top" alt="A page that says No internet, with the buttons Try again and App menu">
</p>

- **Without internet:** The page loads by itself once you are back online.
- **After posting on the forum:** Going back to a page that was the answer to a form could end in "Webpage not available". The app now loads the topic again in the normal way.
- **Tested:** On an emulated Android 15 phone in airplane mode and back.
- **Code:** [ErrorPage.kt](app/src/main/java/app/bazaarshell/ErrorPage.kt), [MainActivity.kt](app/src/main/java/app/bazaarshell/MainActivity.kt)

## Selling

### Keep listing photos

*Automated tests only*

Says what is missing before you publish, and puts your photos back if the site refuses the listing.

- **Why:** If anything is missing, like the "my listing complies" box, the form comes back without your photos, and it is easy to publish without them.
- **Asked for by:** dreamingofelectric in [Cant upload pictures on listings](https://xmrbazaar.com/forum/topic/340/); cause explained by SoulReaver in [post 1895](https://xmrbazaar.com/forum/topic/340/post/1895/#post_1895); SoulReaver in [post 1308](https://xmrbazaar.com/forum/topic/12/post/1308/#post_1308).
- **How it works:** Checks the form before it is sent, also for photos over the site's limit of 2 MB or in another format than PNG or JPEG. Pressing the button again sends it anyway, since the site's own rules decide. The photos wait in the phone's storage for the page until the listing is through.
- **Tested:** On a copy of the form that loses photos the way the real one does. Never with a real listing.
- **Code:** [listing.js](app/src/main/assets/listing.js)

### Photos that fit

*Automated tests only*

When you pick a photo for a listing that the site would refuse, because it is WEBP or AVIF or over 2 MB, it becomes a JPEG that fits. A line under it says so.

- **Why:** The site only takes JPEG and PNG up to 2 MB, and most phones take bigger ones.
- **How it works:** Right on your device. It is at most 2400 pixels on the longer side. If it is still too big, the quality goes down in steps, and after that the size. That also takes out where and when the photo was taken. Photos that fit already stay as they are, with everything in them.
- **Tested:** In Chromium on a made up form: a WEBP, and a PNG of 11 MB, which took a quarter of a second. AVIF was not tried.
- **Code:** [listing.js](app/src/main/assets/listing.js)

### Drafts

*Automated tests only*

Half written forum posts and listings come back when you open the same form again, even after closing the app.

- **Why:** One wrong tap, and a long post is gone.
- **How it works:** Saved on the phone while you type, for two weeks at most. Photos and the site's hidden form fields are not saved. The draft goes away once the site has taken the post, or when you throw it away.
- **Tested:** Saving, bringing back and throwing away work on copies of the site's pages. The real forms need an account, so they are not tested.
- **Code:** [drafts.js](app/src/main/assets/drafts.js)

### Bigger writing box

The box for forum posts and listings is nearly half the window high from the start, when you write and when you edit. All boxes to write in grow with the text, up to most of the window. You can still drag the corner.

- **Why:** The site makes every box 120 pixels high, however long the post is.
- **How it works:** Style rules. Browsers that can't let a box grow by themselves get a few lines of script for it.
- **Turning it off:** Under Forum, "Bigger writing box".
- **Tested:** In Brave and Firefox on a copy of a forum topic with a form added, because the real forms need an account.
- **Code:** [browse.js](app/src/main/assets/browse.js)

### Buttons for BBCode

*Automated tests only*

Bold, underline, link and picture above the forum's writing box, and a preview of your post.

<p align="center">
<img src="docs/bbcode.png" width="46%" align="top" alt="The box for a forum post with the buttons B, U, Link, Picture and Preview above it, and the preview of the post below">
</p>

- **How to use them:** Mark some text and press a button, or press Ctrl+B, Ctrl+U or Ctrl+K on a keyboard. A link pasted over marked text turns it into a link. Text you copied from a page keeps its bold, underline, links and pictures as BBCode when you paste it. The "?" next to the buttons explains the same.
- **Good to know:** XmrBazaar only shows BBCode in posts by people who donated 0.05 XMR or more. The "?" says so.
- **How it works:** The buttons write the site's own tags into the box. The preview is made on your device out of plain text and elements, so nothing you paste can run. A tag you forgot to close is mentioned below the box.
- **Pictures in the preview:** They load from wherever they are, like in the post itself. So that server sees your internet address, but not which page you are on. This only happens while you have the preview open.
- **Tested:** In Brave and Firefox on a copy of a forum topic with a form added, because the real form needs an account.
- **Code:** [write.js](app/src/main/assets/write.js)

## Looks

### Themes

52 color schemes, like Amber terminal, Monero, Dracula, Nord, Pitch black and light ones, and 24 scenes, which are colors with something going on behind the page. Both are on one page in the settings, under Themes. Hold any of them, or press its gear, to change its colors, text, corners and top bar, save it as a copy, or put it back. The text can be softer or stronger, and in the app also larger or smaller. **From scratch** is a color scheme for your own colors, and **Reset all themes** puts every one back and keeps your copies. It starts with Site dark, the website's own dark mode.

The scenes:

- **Matrix:** its code rain falls behind the page.
- **Anonymous:** the mask behind the page and the emblem in the corner.
- **Mr. Robot:** a terminal that types behind the page.
- **Silk Road:** a big camel behind the page, and a caravan that walks along the bottom.
- **Onion routing:** a message that loses a layer at every relay.
- **Lich Witch:** a dark tower and bare trees, with rain, lightning and violet magic.
- **The Zone:** the exclusion zone around Chernobyl as in S.T.A.L.K.E.R. 2, in three pictures: a ferris wheel, someone on an abandoned truck, and the forest at the big radar. On an upright screen all three are below each other with a thin passage of fog in between. A wide screen shows one of them, whole, and another one each time you open the site or refresh. From page to page it stays the same. You can also pick one of the three for good.
- **Sovereign Individual:** someone on a rock above the fog, with a parliament and a temple sinking into it, and a net of equal points in the sky.
- **Hacker Manifesto:** green binary that spells the manifesto of 1986, while its text types itself at the side of the page, or in a small box at the bottom where there is no room for that.
- **Cypherpunk 1993:** a gray DOS screen on which someone makes a key with PGP.
- **Dandelion:** seeds that drift away, after Dandelion++, the way Monero passes on a transaction so that nobody sees where it came from.
- **Night bazaar:** market stalls under lanterns that rise into the sky.
- **Ring signatures:** rings of points, in which any one could be the signer.
- **LocalMonero:** a city map with pins, in the colors of the site that closed in 2024.
- **CryptoNote:** a paper that someone worked through with a pen. The formulas Monero uses stand in the margins, with a ring of keys on which a red pencil keeps guessing who signed. The sections of the homepage are numbered, and the text is set in a book font. A light theme.
- **Solarpunk:** a collage of torn paper and print dots under a burning sun, where everything can be seen. Eyes in the sky open now and then and look at where you tapped, and blocks of black get wiped clear as glass. A light theme.
- **Lunarpunk:** the same paper world at night, a forest that gives cover. The moon shows its real phase of tonight, worked out on the device, and the plants and small lights become more as it fills.
- **Citizenfour:** the site as a leaked page, on top of a hotel room at night. The papers on the wall quote the public record, word for word: what courts, Congress, an oversight board and the Justice Department wrote about the collecting of phone records and about Snowden, for and against. Each names its source, and after a while another one is put up. Our own black bars slide over some of the words and lift when you tap them or point at them. Windows in the city go on and off, and someone types on a laptop under a red blanket. On a phone, which has no margins, the city is a pale print along the bottom. Set in typewriter letters. A light theme.
- **Cats at night and Cats by day:** the page lies on packing paper in an open cardboard box, and cats have moved in, cut out of paper. They sleep on the cards, look around the edge, walk along a line and sit on the top bar with their tails hanging down. One pushes its cup off the box. The cursor is the red dot of a laser pointer, which shimmers like on a real wall. All who are awake turn their heads after it, and when it holds still, a cat ducks and jumps. A white paper cat, folded so that it stands, next to the hole it was cut from, is in view when you open the homepage, a search, a listing, a profile or the forum, and no listing, button or trollbox lies over it. Your orders and the site's settings have no cats, since no theme draws there. On a phone it stands beside the heading, like What's new. Where a page has no free spot, the listings move down a little for it. Now and then it asks "You created me?" in a paper speech bubble at its feet, and always when you point at the hole or tap it, as long as there is free room for the bubble. Stroke it, and it purrs. Keep on, and it bites. On a wide screen **Paper cat** in the theme's options lets it follow: when you stop scrolling, it comes to where you are. At first it stays at the top of the page. Rarely, a giant one comes up behind the page. The first is dark, the other light.
- **Christmas night, Christmas tree and Snowy morning:** falling snow, and a wallpaper of snowy hills, a few trees and lights. The first two are dark, the last one is light.
- **Halloween:** the moon, bats, webs and ghosts. The site is called XMRBoozaar then, in the logo and the page title, which you can turn off.

Each has its own options, like how strong the picture is and whether it moves. Every terminal in a theme, in a corner or behind the page, has a switch.

Solarpunk and Lunarpunk move like a film made of cut-outs, with another drawing of each thing seven times a second. They can also take turns: **Go dark at dusk**, off at first, shows Solarpunk by day and Lunarpunk from 19:00 to 7:00, by your own clock. Both times can be changed. The change comes with the next page you open, never while you read or write, and that first page opens through a torn hole. What you changed in each of the two stays with it.

Both have a long list of options of their own. Solarpunk: the side, size and color of the sun (with orange or gold, buttons and links go along), how wild its flames are, the beams of light, how many eyes, and whether they follow you, how many blocks and how long their shadows are. Lunarpunk: tonight's moon, a full one or a crescent, its side and size, the stars, how many plants and how often new ones shoot up, the tree trunks, the small lights and their color, which the buttons and links wear too, and how often someone stands in the dark. Both: the clouds, the pace, a hole that tears open on every page, the print dots, the edges of the paper, specks and scratches, colors out of line, and the tone, from black and white to yellowed or blueprint.

Citizenfour has its own: how many papers hang there and how restless their bars are, the blanket, the lights in the city, rain or fog outside, the light of the laptop, cars that pass, the red line at the top and bottom, how often the page was copied, and a black and white or a night camera tone. Marks like (TS) before the headings of the homepage are off at first.

The cats too: how many there are and in which coats, the tails under the top bar, how many walk on the line, how restless the cup is, whether petting ends in a bite, whether the paper cat stays or follows (on windows from 800 pixels of width), how often the giant one comes, whether they follow the laser, how large its dot is, and sleep from 23:00 to 7:00, which is off at first. On a phone the dot shows for a moment where you tap. In a narrow window there is no room beside the page, so only those on the page itself are there.

<p align="center">
<img src="docs/solarpunk.webp" width="49%" alt="Moving picture of Solarpunk: torn clouds, a burning paper sun and eyes that look around, on both sides of a homepage with made up listings">
<img src="docs/lunarpunk.webp" width="49%" alt="Moving picture of Lunarpunk: a forest of printed plants that sway and shoot up under the moon, behind a homepage with made up listings">
</p>

<p align="center">
<img src="docs/citizenfour.webp" width="75%" alt="Moving picture of Citizenfour: black bars slide over papers from the public record on a hotel wall, windows in the city go on and off, and someone types on a laptop under a red blanket">
</p>

<p align="center">
<img src="docs/cats.webp" width="75%" alt="Moving picture of Cats at night: a homepage with made up listings in a cardboard box, a cat made of three letters asleep on a card, a white paper cat that stands next to the hole it was cut from, says something in a paper speech bubble and gets petted, a black cat that pushes a cup over the edge, and a red laser dot that they all watch">
</p>

<p align="center">
<img src="docs/matrix.png" width="24%" alt="Homepage in Matrix, with code raining behind the page">
<img src="docs/anonymous.png" width="24%" alt="Homepage in Anonymous, with the Guy Fawkes mask behind the page and the emblem in the corner">
<img src="docs/robot.png" width="24%" alt="Homepage in Mr. Robot, with a terminal typing behind the page">
<img src="docs/silkroad.png" width="24%" alt="Homepage in Silk Road, with a big camel behind the page and a caravan at the bottom">
</p>
<p align="center">
<img src="docs/onion.png" width="24%" alt="Homepage in Onion routing, with the Tor onion behind the page">
<img src="docs/lich.png" width="24%" alt="Homepage in Lich Witch, with a dark tower, bare trees, rain and lightning behind the page">
<img src="docs/sovereign.png" width="24%" alt="Homepage in Sovereign Individual, with someone on a rock above the fog">
<img src="docs/manifesto.png" width="24%" alt="Homepage in Hacker Manifesto, with green binary behind the page and the text typing itself below">
</p>
<p align="center">
<img src="docs/cypherpunk.png" width="24%" alt="Homepage in Cypherpunk 1993, with a gray DOS screen behind the page">
<img src="docs/dandelion.png" width="24%" alt="Homepage in Dandelion, with dandelions and seeds that drift away in the dark">
<img src="docs/bazaar.png" width="24%" alt="Homepage in Night bazaar, with market stalls and lanterns that rise into the sky">
<img src="docs/rings.png" width="24%" alt="Homepage in Ring signatures, with rings of glowing points">
</p>
<p align="center">
<img src="docs/localmonero.png" width="24%" alt="Homepage in LocalMonero, with a city map and pins behind the page">
<img src="docs/christmas.png" width="24%" alt="Homepage in Christmas night, with Santa, a tree and a cabin behind the page, and falling snow that piles up">
<img src="docs/halloween.png" width="24%" alt="Homepage in Halloween, with the moon, webs, ghosts and a gravestone">
<img src="docs/theme-settings.png" width="24%" alt="The settings of the Matrix theme, with a live preview at the top">
</p>

- **Why:** The site only has one dark and one light mode, and sometimes forgets which one you chose.
- **Asked for by:** SoulReaver in [post 2279](https://xmrbazaar.com/forum/topic/12/post/2279/#post_2279).
- **How it works:** Reads the site's stylesheets and recolors them by role: page, card, text, link, border, accent. If you pick a color that cannot be read, the text adjusts. In the Christmas themes the snow falls as small uneven specks at a calm speed, settles as an even layer on cards and buttons, piles up at the bottom, gets deeper the longer a page stays open until it buries what is above it (posts and comments only get a thin layer), and can be pushed around and rolled into snowballs with a finger. It follows you from page to page, and a refresh clears it. It comes in five strengths: Mild, Mid, High, Blizzard with a fast wind that comes in gusts, and Tornado with a funnel that wanders over the page. A phone that cannot keep up gets fewer flakes. Every moving theme slows down by itself on a weak computer, and holds still while the page is hidden. In your messages everything moves behind the text: the scene shows through the chat, while the bubbles, the names in the list and the field you type in stay solid. Orders and forms stay plain. The wallpaper is faint unless you make it stronger. Santa loses a present now and then: tap it, and it pops open with a little confetti and an XMR coin. A link or button under a falling present still gets the tap. The themes move even when Android's own animations are turned off, because that is what they are for. For a page that holds still, pick a color scheme.
- **Tested:** All 76 were opened in Chromium on ten kinds of made up pages, with every option of each, and the text of all 52 color schemes was measured there. Every build does that again. Before that, 68 of the 74 that recolor the site were measured for readable text on three or four kinds of pages. The theme settings, copies, the falling snow, Santa, the Christmas wallpaper, the Matrix rain and the Halloween scene work on an emulated Android 15 phone, Anonymous, Mr. Robot, Silk Road and Onion routing on an emulated Android 16 phone, all with Android's animations turned off. Picking another theme refreshes the open page. A new install that starts in Site dark, and an old one that keeps Amber terminal, were tested on an emulated Android 15 phone and in Brave. All five snow strengths ran on an emulated Android 15 phone. The camels were checked in Brave over a full step. Presents pop open in Brave and on a real phone. The scenes behind a chat were checked in Brave and on an emulated Android 15 phone with a made up chat, also while typing. The Zone, Sovereign Individual, Hacker Manifesto, Cypherpunk 1993, Dandelion, Night bazaar, Ring signatures and LocalMonero only had automated tests: on an emulated Android 15 phone with the live site, and in Brave on a wide and a narrow window. CryptoNote, Solarpunk, Lunarpunk and Citizenfour, and the three full size pictures of The Zone, were only looked at on made up pages that copy the site's homepage, search, forum and chat, in Chromium at the size of a phone and of two desktop windows. The hours of Go dark at dusk were tested with the code of the extension, and the phase of the moon against the dates of full and new moon. That nothing crosses text in those four was measured by script, with 14 sets of options, three sizes of window, at the top and scrolled. None of that was tried on a phone or the live site. Shaking the phone is not tested. Cats at night and Cats by day were only tried on made up pages in Chromium: nine sizes of window, three kinds of pages and three mixes of options, each at three places down the page, and no cat lay behind a word. Petting, jumping, the cup, turning heads, the tap on a phone, the three sizes of the dot, sleeping and standing still were looked at one by one. Not yet on a phone or on the live site. How much work the moving themes are was measured on a made up page in Chromium, in a window of 1920 x 1080, at normal speed and on a processor slowed down 4 and 6 times, without a graphics chip: the scripts of each theme take 1 to 3% of one core at rest. Painting without a graphics chip takes up to 36% of a core there, and on the slowed processor the themes draw less often and take between a third and a good half of it, and more while the mouse moves. How much a graphics chip takes over, and whether a fan starts, wasn't measured. The three pictures of The Zone below each other were looked at on made up pages at seven sizes of screen, turned both ways, and with a slow connection. The contrast of every text on them was measured with the shadow around it: 4.5 to 1 or more at Normal, and 3.7 or more at Strong. Not yet on a phone or on the live site. The paper cat was looked for in about 1,900 views of made up pages in Chromium: eleven kinds of page in eleven window sizes, with the trollbox open and closed, more listings loading, large letters, scrolled, and following. It was there and uncovered in all of them. Not tried on a real phone yet.
- **Code:** [theme.js](app/src/main/assets/theme.js), [ShellTheme.kt](app/src/main/java/app/bazaarshell/ShellTheme.kt), [Look.kt](app/src/main/java/app/bazaarshell/Look.kt), [season.js](app/src/main/assets/season.js) and a file with the artwork of most scenes, like [art-sovereign.js](app/src/main/assets/art-sovereign.js)
- **Artwork:** The pictures in these themes are the originals, or as close as a free license allows. Their use here does not mean that anyone behind them supports this app.
  - Anonymous: the [emblem](https://commons.wikimedia.org/wiki/File:Anonymous_emblem.svg) by Kephir and the [Guy Fawkes mask](https://commons.wikimedia.org/wiki/File:Anonymous.svg) by Clipart Guru, both public domain.
  - Mr. Robot: the [logo of the show](https://commons.wikimedia.org/wiki/File:Mr._Robot_Logo.svg), too simple for copyright, but a trademark of USA Network.
  - Silk Road: the camel with its rider is the [logo of the Silk Road marketplace](https://en.wikipedia.org/wiki/File:Silk_road_logo.svg), cut into parts so that its legs can move. Whoever drew it is not known to us. It is not under the license of this repository.
  - The coin in Santa's presents: the Monero symbol from [cryptocurrency-icons](https://github.com/spothq/cryptocurrency-icons), CC0.
  - Onion routing: the [Tor onion](https://commons.wikimedia.org/wiki/File:Tor_Icon_Flat.svg) by The Tor Project, Inc., [CC BY 3.0 US](https://creativecommons.org/licenses/by/3.0/us/), a trademark of theirs.
  - LocalMonero: the logo is redrawn. LocalMonero closed in 2024. The theme is a tribute to it, and nobody from there is involved.
  - Hacker Manifesto: the text is "The Conscience of a Hacker" by The Mentor, 1986. We found no license for it, so it stands here with their name.
  - Cypherpunk 1993: what is typed there follows the manual of PGP 2.2 from March 1993 and "A Cypherpunk's Manifesto" by Eric Hughes from the same month. A few lines come from a later version of PGP or are our guess.
  - Sovereign Individual: drawn for this app, after the painting "Wanderer above the Sea of Fog" by Caspar David Friedrich from 1818. Nothing is taken from the book of that name.
  - The Zone: three pieces of official art of [S.T.A.L.K.E.R. 2](https://www.stalker2.com/) by GSC Game World, in full size and otherwise unchanged. For upright screens there is one more file with a part of each, in the size of a phone. They belong to GSC Game World and are not under the license of this repository. Nobody there is involved.
  - CryptoNote: drawn and written for this app, after the idea of the CryptoNote whitepaper from 2013 that Monero goes back to. Nothing is copied from it.
  - Solarpunk and Lunarpunk: drawn for this app, after the ideas in "Lunarpunk and the Dark Side of the Cycle" by Rachel-Rose O'Leary and the film Rekt News made of it. Nothing is taken from either, and nobody from there is involved.
  - Citizenfour: drawn and written for this app, after the film of that name by Laura Poitras from 2014 and what it tells. It shows nobody's face and no seal of an agency. The papers quote works of the US government, which have no copyright, and none of them is classified. Every sentence was read in the document itself, and [the drawing](app/src/main/assets/art-citizenfour.js) lists them with page and address. The black bars are ours: nothing was blacked out there. Nothing is taken from the film or from leaked papers, and nobody from there is involved.
  - Cats at night and Cats by day: drawn for this app.
  - Dandelion, Night bazaar and Ring signatures: drawn for this app. So are all the [cursors](#cursors).
  - Lich Witch: drawn for this app and inspired by [Path of Exile 2](https://pathofexile2.com/) by Grinding Gear Games. No art of the game is in the app, because that is theirs to give away.

### Your own picture, fonts and music

*Automated tests only*

Any theme or color scheme takes a picture of yours as its background, another font, and a music file. Hold a theme, or press its gear.

<p align="center">
<img src="docs/own-picture.webp" width="62%" align="top" alt="The theme settings to choose your own picture and your own music">
</p>

- **Picture:** As one large picture or as a pattern, and you set how strong it shows. The app looks how bright it is and darkens it until the text on it is easy to read, more so in posts, listings and chats. A smaller copy without the photo's own details stays on your device.
- **Fonts:** Helvetica, which the site itself comes with, or one of 17 others, and each name in the list shows its font:
  - Plain: Helvetica, Plain and Book.
  - Writing: Typewriter, Dossier, Handwriting and Comic.
  - Hacker: Code, Terminal, Tech, Mainframe, Space, Hardware and Cyberpunk.
  - Pixels: Pixels, Home computer, Arcade and Dot matrix. The last three are hard to read when they are small.
- **Nothing breaks in another font:** Letters get the size at which a line of text is as long as in the site's own font, and lines stay as high. So buttons, cards and menus keep their place. Addresses, keys and codes keep the site's font, so that no letter can be taken for another.
- **Themes with a font of their own:** Green terminal, Amber terminal, Matrix and Hacker Manifesto come in Terminal. Cypherpunk 1993 comes in Mainframe, and Ring signatures in Space. Cyberpunk, Neon noir and Replicant come in Cyberpunk, and The grid, Ghost and Black wall in Hardware. Mr. Robot, Anonymous and Darknet come in Tech, The Zone in Dossier, Citizenfour in Typewriter, and Sovereign Individual and CryptoNote in Book. If you picked a font yourself, yours stays, and **Helvetica, as on the site** is still in the list.
- **Where the fonts are from:** They come with the app, and nothing is loaded from elsewhere. They are Inter, Literata, Courier Prime, Special Elite, Patrick Hand, Comic Neue, JetBrains Mono, VT323, Share Tech Mono, IBM Plex Mono, Space Mono, Tektur, Chakra Petch, Pixelify Sans, Sixtyfour, Silkscreen and Doto. Special Elite is under the Apache License 2.0 and the others under the SIL Open Font License, [see here](app/src/main/assets/fonts/LICENSE.txt).
- **Music:** You add a file once, up to 60 MB. It plays over and over while XmrBazaar is in front, goes on from page to page, and a small button at the bottom of the page stops it. Off at first, with its own volume. There is no music in the app itself.
- **Yours stays yours:** Pictures, cursors and music are part of no backup and no shared theme.
- **Tested:** In Brave: a picture, darker on a forum topic, two fonts, and music from page to page. On an emulated Android 15 phone: a font, music that starts, goes on to the next page and pauses in the background, and a picture from an older version that is still there after the update. In Chromium on made up pages, as wide as a phone and as a PC: nothing wraps, sticks out, is cut off or moves in any of the 17 fonts. The same check on the real site has not run yet.
- **Code:** [OwnFiles.kt](app/src/main/java/app/bazaarshell/OwnFiles.kt), [Music.kt](app/src/main/java/app/bazaarshell/Music.kt), [font.js](app/src/main/assets/font.js), [player.js](app/src/main/assets/player.js), [sound.js](extension/sound.js)

### Share a theme

*Automated tests only*

A short code with the colors, font and options of a theme you changed. Paste it in a chat or the forum, and others can add it under Themes in their settings.

- **What is in it:** Its name, the theme it is based on, and your changes. Never your picture, cursor or music.
- **Is a code safe:** Only options and colors the app knows get through. Anything else in a code is left out, and a damaged one does nothing.
- **Tested:** In Brave and Firefox, with damaged and made up codes too.
- **Code:** [themes.js](app/src/main/assets/settings/themes.js)

### Snow and rain

*Automated tests only*

Both can fall in every color scheme and theme, the site's own light and dark mode included. Off at first, except for the snow in the Christmas themes and the rain in Lich Witch, and you can turn those off too. Hold a theme, or press its gear, and look for Snow and Rain.

<p align="center">
<img src="docs/christmas.png" width="44%" align="top" alt="Homepage in Christmas night, with Santa, a tree and a cabin behind the page, and falling snow that piles up">
<img src="docs/rain.webp" width="44%" align="top" alt="The choice of rain: off, drizzle, rain, downpour, storm or thunderstorm">
</p>

- **Snow:** The same as in the Christmas themes, in five strengths from Mild to Tornado. It settles on cards and buttons, piles up, and you can push it around.
- **In the List view of the site:** Snow settles on the first row only, or in a thin layer on each if you prefer. The scene of a theme shows at the sides, so the rows do not cut it into slices.
- **Rain:** Five strengths: Drizzle, Rain, Downpour, Storm with wind, and Thunderstorm with lightning. It splashes on cards and buttons, leaves a thin film of water and drops that hang from the edges and fall, and small puddles at the bottom of the page.
- **Battery:** Both draw all the time while a page is open, so they cost more battery than a color scheme that holds still. A phone that can't keep up gets fewer flakes and drops, and they come back when it has time again.
- **Tested:** On an emulated Android 16 phone in six themes, among them the site's light mode, a Thunderstorm, and snow and rain together. In Brave and Firefox that they are off at first and that both come on.
- **Code:** [season.js](app/src/main/assets/season.js), [Look.kt](app/src/main/java/app/bazaarshell/Look.kt)

### App icons

Twelve icons drawn like the website's logo, but with our pirate hat on the coin, sixteen versions of the pirate parrot, and the full pirate logo in three colors. The hat is there so that nobody takes the app for the official one: XmrBazaar's logo belongs to XmrBazaar, and it did not make this app. It starts with the big coin. If you had picked another icon, or the pirate logo yourself, you keep it.

![All 31 app icons](docs/app-icons.png)

![The same alert with four different icons](docs/alert-icons.png)

- **Why:** Why not.
- **How it works on the home screen:** One launcher entry per icon, of which one is on.
- **How it works on alerts:** Up to about Android 15, alerts show an outline in one color. The app draws that one itself, in the shape and color of your icon. Newer phones show the icon that is built into the installed app, and an app cannot change that while it is installed. But Android can take an app in several parts, which is how the Play Store delivers most of them. So this app carries 31 tiny parts of itself, one for each icon. Each says nothing but "the icon is this one now". When you pick an icon, the app hands Android the right part to install. Nothing is downloaded for it, there is only one version of the app, and updates bring the right part along.
- **What you notice:** The first time, Android asks you to allow the app to install, which is the same permission that updates need. All alerts disappear for about four seconds, because Android holds on to the old icon as long as any alert is there. They come back without a sound, though in one of our tests two of them did not. From the second change on, Android also closes the app for that, and then the alerts that were open are gone for good. A new alert tells you when it is done, with the new icon on it.
- **You can turn it off** under App icon. Before Android 15 it is off until you turn it on, because those phones have little use for it. Before Android 12 it is not there, since Android would ask you each time.
- **Tested:** On emulated Android 16.1 and 17 phones, which put the built-in icon on alerts, several icons replaced it one after the other. The permanent notification followed too, and so did the icon after the app was installed again by hand. Opening the app over and over during a change did it no harm. A build with an old number kept the Christmas icon when it updated itself. On an emulated Android 15 phone, outline and color follow the picked icon. The 17 icons that came with the big coin were only looked at as pictures, and the move to it after an update was not tested yet. **Nobody has tried it on a real phone yet.** Other launchers may need a moment to change the home screen, or drop the icon from it.
- **Code:** [AppIcon.kt](app/src/main/java/app/bazaarshell/AppIcon.kt), [BuiltInIcon.kt](app/src/main/java/app/bazaarshell/BuiltInIcon.kt) and [IconPieces.java](buildSrc/src/main/java/IconPieces.java), which makes the parts

### Backup

One file with your themes, hidden people, people you follow, notes, saved replies and alert settings, and a way to bring it back.

<p align="center">
<img src="docs/backup.webp" width="62%" align="top" alt="The settings to save a backup and restore it">
</p>

- **Why:** Uninstalling the app deletes all of it.
- **How it works:** A readable text file that you save where you like. Your login and the messenger's recovery code are not in it. Your notes are, so keep it private. After a restore the auto reply stays off until you turn it on.
- **Tested:** On an emulated Android 15 phone, a saved file brought the chosen theme back after the app's settings were deleted. The other settings are in the same file, but were not checked one by one.
- **Code:** [Backup.kt](app/src/main/java/app/bazaarshell/Backup.kt), [Prefs.kt](app/src/main/java/app/bazaarshell/Prefs.kt)

### The settings

They are behind the coin with a pirate hat and a gear in the site's header. In the app you can also hold its icon on the home screen and pick App settings. The settings are sorted into pages with one subject each, the same in the app and in the extension: Alerts, People, Listings, Trollbox, Forum, Chats and orders, Homepage and browsing, Themes, App icon (only in the app), Backup, Dev and About.

<p align="center">
<img src="docs/menu.png" width="32%" align="top" alt="The menu behind the coin button: app settings, themes, the forum, trollbox, forum search and more">
<img src="docs/settings.png" width="32%" align="top" alt="The first page of the app settings, sorted into Alerts, People, Listings, Trollbox, Forum and more, with a search on top">
<img src="docs/settings-retro.png" width="32%" align="top" alt="The first page of the app settings in the look of an old office computer, gray with a blue title bar">
</p>

- **Also in the coin menu:** Themes, the forum, the forum search, the [fullscreen trollbox](#fullscreen-trollbox), [Clear notifications](#clear-notifications) and [Check for updates](#check-for-updates). The app also has Reload page and Share link there, and the extension has Check for news now.
- **Search:** Type a word like "photo" or "quiet" on top, and you get every setting about it, with its switch right there. It forgives typos, and finds themes by their name.
- **Two looks:** The one it starts with has short lines with a "?" where there is more to read, and drawings for eight settings, like a small homepage where you tap the parts you want to hide. In the other, every setting explains itself with a full text. You switch it under Dev, and whoever picked one before keeps it. How faint the "?" is can be set there too, from 0 to 100.
- **Four retro looks:** An office PC from 1995, the setup screen of an old PC, a black and white desktop from 1984 and a handheld game from 1989, in the same place. They only change how the settings look, not how you use them.
- **Tested:** In Brave and Firefox: every setting can be found by its name, every switch saves, and all pages fit on a PC and a phone in every look. On an emulated Android 15 phone each look was opened.
- **Code:** [the settings page](app/src/main/assets/settings), [SettingsActivity.kt](app/src/main/java/app/bazaarshell/SettingsActivity.kt), [shell.js](app/src/main/assets/shell.js)

## Dev

A page at the bottom of the settings for looking under the hood. [The log](#the-log) and [the look of the settings](#the-settings) are there too.

### Keep every feature that touches my account off

*Automated tests only*

One switch for anyone who would rather not have an unofficial app do anything with their account. Off at first.

<p align="center">
<img src="docs/account-switch.png" width="44%" align="top" alt="The page Dev in the app settings, with the switch Keep every feature that touches my account off turned on">
<img src="docs/account-off.png" width="44%" align="top" alt="The settings for chats and orders with the switch on: Reconnect chats, the red dot and Clear all are dimmed and say that they are off and where the switch is">
</p>

- **What it turns off:** Alerts about messages, orders and replies, instant messages, auto reply, native notifications, wishlist prices, reconnecting chats, reporting messages as read, voting in place, Clear all at the bell, and the unread count. These settings are dimmed, with a line that says where the switch is.
- **What stays:** Themes, hiding people, private notes, old listings, drafts, the forum search, and alerts for people and listings you follow. Those only read public pages, without your login.
- **Turning it back on:** Everything is the way you had it.
- **What it is not:** The site itself still works as always, and you can log in and trade. It only holds back what the app adds.
- **Tested:** In Brave, in Firefox and on an emulated Android 15 phone with a pretend account: with the switch on, a check asked the site for nothing that needs a login, and turning it back brought the alerts and the number back.
- **Code:** [Prefs.kt](app/src/main/java/app/bazaarshell/Prefs.kt), [Alerts.kt](app/src/main/java/app/bazaarshell/Alerts.kt), [prefs.js](app/src/main/assets/settings/prefs.js), [background.js](extension/background.js)

### JavaScript-free mode

*Automated tests only*

For everyone who wants as little JavaScript as possible. One switch takes our own off every page of the site. In a browser your theme still brings its colors, as a plain stylesheet. Apart from that the pages come as the site made them. Off at first.

It does not touch the site's own JavaScript. The messenger, the trollbox and the map are made of it. And it does not make the whole app or extension free of it: the settings are a page, and a browser extension runs nothing else in the background.

- **Safety goes too:** No marks at look-alike names, no warnings above chats, no count of reviews, no help with a scam report.
- **What else stops:** Fonts, scenes, cursors, and in the app colors too. Full width, drawings for listings, hidden parts of the homepage. People you hide show up again, also in the messenger. Filters for listings, report flags, keeping and fitting photos, new seller marks. The forum icon, red dots, Follow buttons, voting in place, BBCode buttons, drafts, linked names. Reconnecting, saved replies, reporting messages as read, names for screen readers, everything about the trollbox. Notes and buttons on profiles, the repaired map, Clear notifications, your music.
- **Alerts:** They still come. For a message they only say that there is one, not who wrote or what, because that is read in the site's messenger with a script of ours. So they also come for people whose messages you hide. In the app, Instant messages become a check every 5 minutes and auto reply sends nothing. In Brave and Chrome, native notifications rest, and checks by the clock take over.
- **Colors in a browser:** The extension reads the site's stylesheets once a day and makes yours from them, outside of the page. A page waits for them for half a second at most, so that it doesn't show in the wrong colors first. A color that the site writes right on an element stays. Android has no way to do this, so in the app the pages only take light or dark.
- **What stays:** Alerts for orders, reviews, the forum, prices, and the people and words you follow, the forum search, your lists and notes in the settings, and backups. In the app also going back without loading, and the text size.
- **The key backup of the messenger** can't be saved in the app while this is on. Turn it off for that.
- **The way back:** The coin button is a script too, so it is gone. The app shows a line above the page that opens its menu, and you can hold its icon and pick App settings. In a browser, click the icon of the extension while you are on the site.
- **In the settings:** Everything that stops is dimmed and says why, like with the switch for your account. What only goes on in part, like Instant messages, says what is left. The switches come back the way you had them.
- **Everything you set up stays saved.** Open pages change when they load again.
- **Tested:** With a stand-in for the browser: nothing is registered for any page while it is on, also after an update, a restart and other settings that change, and everything comes back after. Also that every setting either says that it stops or is known to stay. The colors were compared with those of the script for every theme on made up pages, and no difference was left. The tests for Brave, Firefox and an emulated phone are written and have not run yet.
- **Code:** `scripts()` in [background.js](extension/background.js), `installScripts()`, `connect()` and `inPage()` in [MainActivity.kt](app/src/main/java/app/bazaarshell/MainActivity.kt), `jsFree` in [list.js](app/src/main/assets/settings/list.js), [colors.js](extension/colors.js), [loading.mjs](tests/loading.mjs)

### A wall between our code and the site's

*Automated tests only*

The app adds its own code to the pages of the site. The wall lets it run in a space of its own, as browsers do it for every extension. Only in the app, on from the start where the phone can do it, with a switch under Dev.

- **What it is for:** Without it, both codes share one space. The app closes its own off as well as it can, and who you hide stays out of reach either way. But a site that really tried could still get at the names you follow or wrote a note about, and the words you filter.
- **What it doesn't do:** The site still sees its own page, and what the app changed there. So it can tell that you use the app, and that something on the page you look at is hidden.
- **Which phones:** It takes an Android System WebView newer than version 145. That part of Android updates through the Play Store, so older phones can have it too. If yours is too old, the switch says so, and everything works as without it.
- **If something breaks:** Turn it off, and the open page loads again the old way. If our code doesn't start at all behind the wall, the app goes back by itself and the log says so.
- **In a browser:** The extension has always run like this.
- **Tested:** On emulated phones with pretend pages, one with the wall and one that is too old for it. The test puts a curious script among the site's and looks what it finds.
- **Code:** [Wall.kt](app/src/main/java/app/bazaarshell/Wall.kt), [MainActivity.kt](app/src/main/java/app/bazaarshell/MainActivity.kt)

### See what the app does

*Automated tests only*

Much of what the app does goes unnoticed when it works. These switches put a short line at the bottom left of the page when something happens. There is one for each thing the app does by itself, all off at first:

- **In the background:** checks and what they found, alerts that were held back and why, native notifications that arrive, auto replies, updates of the forum search.
- **In chats and the trollbox:** chats that got reconnected, messages reported as read, warnings about closed connections that were held back, warnings above chats, saved trollbox messages, names for screen readers.
- **On pages:** what is hidden, with its own count for people you hide, flagged people, listings and trollbox messages, parts left out, look-alike names, your notes beside names, linked @names, red dots in the forum, votes and subscriptions, a repaired map, and going back without loading.
- **Listings and writing:** drawings for listings, new sellers, public pages that were read for you, photos made to fit or put back, drafts that came back.

What you press yourself, and what you can see anyway, like a theme, has none.

<p align="center">
<img src="docs/says.webp" width="62%" align="top" alt="The homepage with a small text at the bottom: 17 listings without a photo got a picture">
</p>

- **What they say:** How many and what, like "Hidden on this page: 3 things by people you hide". Never a name or a text.
- **Tested:** In Brave, in Firefox and on an emulated Android 15 phone: off at first, and the lines about hidden things and drawings. In Chromium on made up pages also those about parts left out, profiles that were read, look-alike names, links, notes, flagged people and alerts held back. Not each of the others.
- **Code:** [tell.js](app/src/main/assets/tell.js)

## On a PC

### Browser extension

Most of the app, in Brave or Chrome on a computer: all color schemes and themes, hiding, following, private notes, saved replies, drafts, reconnecting chats, forum search, and alerts by the hour as desktop notifications that say who wrote and what.

<p align="center">
<img src="docs/brave-search.png" width="48%" align="top" alt="The forum search in the browser, with two posts that contain the words notifications and email">
<img src="docs/brave-alerts.png" width="48%" align="top" alt="The alert settings of the extension, with how often it checks and what alerts say">
</p>

- **Why:** The site has the same gaps on a computer.
- **How it works:** `build.py` takes the scripts, themes and options straight from the app, so both change together. They run apart from the site's own code. Only the part that reconnects chats has to run among the site's scripts, and it holds none of your data. Alerts work as in the app: the browser reads one small page every 5 to 60 minutes while it is running, also when no XmrBazaar page is open. On wide screens the themes use the space beside the page.
- **Alerts that say who and what:** As [in the app](#alerts-that-say-who-and-what). To find out who wrote, the site's own messenger opens for a few seconds in a frame nobody sees, on the list of chats, and the texts are decrypted in the browser. No chat is opened and nothing is marked as read. The script in there only runs in that one frame and answers only this extension. The messenger has to be set up in the browser once with your recovery code. Under Settings, Alerts, What alerts say you can leave out the text, the name, or the details of orders and reviews.
- **Unread count:** The number on the coin at the top right of the browser is how many messages and notifications are unread, as of the last check or the last XmrBazaar page you opened. People whose messages you hide are not counted. It has its own switch.
- **A click on the coin:** Brings you to the site, in the tab that has it if there is one. If you are on the site already, it opens the coin menu there, with the settings. The number is looked up again at the same time. To take a number away that is wrong or that you don't want to see, right click the coin and pick **Clear the number**. It stays away until something new comes, and nothing changes on the site.
- **Backup:** Files from the app load in the extension and the other way round. Nothing syncs by itself.
- **Forum search:** Works like [in the app](#forum-search): after you say yes, it reads the public forum once without your login, one page at a time, and keeps a copy in the extension's own storage. That goes on when you close the search, and after a restart of the browser. Later it only gets what is new, at most every half hour when you open the search, or once a day if you like. Searching happens in the browser, and what you type is not in the browser's history.
- **Not in it:** instant messages, auto reply and Mark as read on alerts. The widget, app icons, pulling down and shaking only make sense on a phone.
- **Native notifications:** An experiment, as [in the app](#native-notifications), in Brave and Chrome. While the messenger is open in a tab the site sends nothing about messages, so then the extension checks at the speed you picked.
- **What it may do:** It can only read and change pages on xmrbazaar.com. Besides that it asks for storage, notifications, alarms, an entry in the right click menu, and turning its own scripts for that site on and off. In Brave and Chrome it also asks for a page that nobody sees, to read the site with. [What each is for](DESIGN.md#16-for-auditors-what-to-check).
- **Good to know:** Alerts are checked every 15 minutes at first. If the app also runs on your phone, both alert you, so you may want to turn one off.
- **Tested:** In Brave on Windows, with copies of the site's pages, a made up account and a pretend messenger server: every settings page, hiding, notes, following, alerts, saved replies, drafts, reconnecting, backups and updating. The detailed alerts and the unread count with a pretend site that runs the real messenger's code: two people writing, a third one later, orders, a review, a forum post, hidden people, less detail, and a messenger that is not set up. Nothing was marked as read. The forum search with a stand-in forum made of 1,403 real posts, including stopping it, going on after a restart, a site that does not answer and deleted topics. **Not tested with a real account**, and not in Chrome.
- **Code:** [extension](extension), [build.py](extension/build.py), [background.js](extension/background.js), [page.js](extension/page.js), [news.js](extension/news.js), [messenger.js](extension/messenger.js), [forum.js](extension/forum.js), [copy.js](extension/copy.js)

### Full width

*Automated tests only*

The site stops at 1600 pixels, so wide screens stay empty at the sides. You pick which parts use the whole width: the homepage, search and categories, profiles, offers or the forum. None does at first.

<p align="center">
<img src="docs/brave-wide.webp" width="90%" align="top" alt="The homepage on a screen 2560 pixels wide, with eight listings in a row in place of five">
</p>

- **Tested:** In Brave and Firefox on copies of the site's pages, 2300 pixels wide.
- **Code:** [browse.js](app/src/main/assets/browse.js)

### Cursors

*Automated tests only*

Each scene has a cursor that belongs to it, like an icicle at Christmas or a USB stick in Mr. Robot. Over everything that can be pressed there is a hand, in the colors of that theme. The cursor and the hand are two settings, for each theme on its own: as it comes, a picture of yours, or the normal one. Only in the extension, since a phone has none.

<p align="center">
<img src="docs/cursors.webp" width="90%" align="top" alt="The cursors of all 24 scenes, each with its hand, like a USB stick for Mr. Robot, an onion for Onion routing and a pumpkin for Halloween">
</p>

- **Where the browser keeps its own:** In boxes to write in, and where something is switched off or can be dragged.
- **Tested:** In Brave and Firefox: that the page gets the cursor, your own one, and none when switched off. The hand on a made up page in Chromium: links, buttons, boxes to write in, things that are switched off or can be dragged, our own dialogs, and both settings off and on. Each hand's colors were measured against the page and the cards of its theme.
- **Code:** [season.js](app/src/main/assets/season.js), [the drawings](app/src/main/assets/cursors)

### In Firefox

The same extension for Firefox 140 or newer, signed by Mozilla. [Install steps](README.md#in-firefox).

- **Why:** Someone asked for it.
- **How it works:** `build.py` makes both from the same files. Firefox has no unseen page for an extension to read the site with, but its background part is a page itself, so the work happens there. Firefox puts that part to sleep after half a minute. A long task, like loading the forum, keeps it awake, and the clock wakes it for the next check.
- **Alerts that say who and what:** Every installation has an address of its own in Firefox, so the script in the messenger can't know it. A second one in the extension's own world checks who is asking and answers only this extension.
- **What is different:** Firefox has no alerts without a sound. In quiet hours they wait instead, and come when the hours are over, if it is still unread then. There is no Remind me in an hour on alerts, because it has no buttons on them either. New versions install themselves. Pages you have open then load again when you look at them, except where you typed something.
- **What it talks to:** xmrbazaar.com, and where the [pictures in the preview of a post](#buttons-for-bbcode) are. Firefox itself asks GitHub about once a day for a new version, which you can turn off for each add-on. GitHub sees your internet address then, but nothing about you or your account.
- **Good to know:** If you don't see the icon with the unread count, it is in the menu behind the puzzle piece. To get it out, click the gear next to it there, then Pin to Toolbar. Right click the icon for the settings. If Firefox does not let the extension onto the site, its settings say **Not allowed on xmrbazaar.com** on top, with a button to allow it. Alerts use the login of normal tabs. If you are only logged in to the site in a container tab, they don't see it.
- **Tested:** In Firefox 161 on Windows with a throwaway profile, on the same pretend site and copies of pages as in Brave: detailed alerts, the unread count, quiet hours, hiding, notes, following, saved replies, drafts, reconnecting, the trollbox, your own picture, the scenes, loading the forum for longer than half a minute, and a check after Firefox had put the background part to sleep. Mozilla's own checker found no errors. The signed file installs from its link on GitHub and is still there after a restart, with its settings. Firefox updated 0.1.63 to 0.1.64 by itself and kept the settings. With the signed file, on the live site as a guest: Dracula and the Christmas theme, hiding someone in the forum and the trollbox, the banner, sellers gone for 30 days, the buttons on a profile, and searching the forum while it loads. By hand, in Firefox Developer Edition 163 with a real account: a check found a new message, and the alert showed its text on the screen. The icon showed the one unread message. **Not tested:** orders, reviews and forum replies with a real account, and Firefox on Android.
- **Code:** [build.py](extension/build.py), [frame.js](extension/frame.js), [firefox-updates.json](extension/firefox-updates.json), [the workflow that gets it signed](.github/workflows/firefox.yml), [signed.py](tools/signed.py)

<p align="center">
<img src="docs/brave-christmas.png" width="49%" alt="The homepage in Brave on a wide screen in Christmas night, with Santa, snow, cabins, a few decorated trees and a snowman">
<img src="docs/brave-halloween.png" width="49%" alt="The homepage in Brave in Halloween, with a witch, a ghost and glowing eyes, and gravestones at the bottom">
</p>

## How all of it works

The technical side, with every file, message and stored setting, is in [DESIGN.md](DESIGN.md).

The app is a browser window for the real site. Before a page's own code runs, the app adds the small scripts linked above. The site's encryption runs unchanged, and its server is not involved in any of these features beyond the pages the app reads.

- **No server, no tracking.** The app itself talks to xmrbazaar.com, and once a day to GitHub to [look for a new version](#check-for-updates), unless you turn that off. It also gets updates from there when you press the button. Only with [native notifications](#native-notifications) on does something come through Google. The preview of a forum post loads [the pictures in it](#buttons-for-bbcode) from wherever they are.
- **What stays on the phone:** hidden people, people you follow, notes, saved replies, the auto reply, search words, themes, the alert hours, drafts and the forum copy.
- **What a page can see:** the site's own code cannot read the app's scripts or talk to the app. It could work out that you hide someone who is missing from the page you look at, but not read the list, and whose name has a note icon. What a note says, who you follow, your search words and your saved replies never get into the page's reach, until you put a reply in a message.
- **It is gentle with the site.** One request at a time with pauses, answers are remembered, and features that need more than a few requests are off until you turn them on.

## What has been tested

Each feature above has its own line about this, and the [overview](README.md#what-was-tested-and-how) sums it up: what was tried by hand, what only by automated tests, and what not at all. The tests are [in this repository](tests).

An up to date Android System WebView matters. With one from 2020, on an emulated Android 11 phone, the app opens, but the settings, the themes and everything else on the pages do not. With version 91, on an emulated Android 12 phone, the settings and alerts work, but the site stays plain, people you hide show, and alerts about messages only say that there is one. The app tells you to update it then.

Everything here depends on the site's page layout. When the site changes, things can break until the app is updated.

## Please read before you use it

XmrBazaar Shell++ is **unofficial**. It is not made by, affiliated with or endorsed by XmrBazaar. Being named on this page does not mean that someone knows or endorses this app.

> [!WARNING]
> **This is an alpha.** Nearly everything here went through automated tests, most of it many times, and the basics were also tried by hand on a real phone and in Firefox. What nobody has confirmed with a real account, order or listing says "automated tests only". Things can still break, above all when the site changes. Keep the site's own alerts on for what matters.

> [!CAUTION]
> **Use it at your own risk.** The app opens your XmrBazaar account and holds your messenger keys, so check the code before you install it, and DYOR. We take no responsibility for anything that goes wrong, like lost messages, orders, keys or money.

**Your account:** if you want the themes, hiding and the forum search but nothing that touches your account, [one switch](#keep-every-feature-that-touches-my-account-off) turns all of that off.

**Made by AI.** All of the code, tests and documentation here was written by Claude Opus 5.6, an AI model by Anthropic, at extra effort. The owner of this repository had the idea, chose the features and directed the work. Nobody has independently reviewed the code.
