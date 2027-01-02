# Design document

This is for anyone who wants to check this code, change it, or take it over. It says how the parts fit together, why they are the way they are, what is easy to break, and how to build, test and release it.

- What each feature does for people, and where the wish for it came from: [FEATURES.md](FEATURES.md)
- How the designs came to be, what was tried and what was dropped: [DESIGN-LOG.md](DESIGN-LOG.md)
- How to install it, and its limits: [README.md](README.md)
- How to run the tests: [tests/README.md](tests/README.md)

It describes version 0.1.106 of December 2026. Please keep it true: whoever changes how something works changes the part about it here in the same commit.

**Contents**

1. [The idea](#1-the-idea)
2. [The big picture](#2-the-big-picture)
3. [Where things are](#3-where-things-are)
4. [How the code gets into a page](#4-how-the-code-gets-into-a-page)
5. [How a page and the app talk](#5-how-a-page-and-the-app-talk)
6. [The page scripts](#6-the-page-scripts)
7. [The Android app](#7-the-android-app)
8. [Alerts](#8-alerts)
9. [Who wrote, and what: the unseen messenger](#9-who-wrote-and-what-the-unseen-messenger)
10. [Themes and scenes](#10-themes-and-scenes)
11. [People: hide, follow, notes](#11-people-hide-follow-notes)
12. [Forum search](#12-forum-search)
13. [Updates and the app icon](#13-updates-and-the-app-icon)
14. [The browser extension](#14-the-browser-extension)
15. [What is stored, and where](#15-what-is-stored-and-where)
16. [For auditors: what to check](#16-for-auditors-what-to-check)
17. [What we rely on from the site](#17-what-we-rely-on-from-the-site)
18. [Being gentle with the site](#18-being-gentle-with-the-site)
19. [Traps that cost us time](#19-traps-that-cost-us-time)
20. [How to add something](#20-how-to-add-something)
21. [Build, test, release](#21-build-test-release)
22. [Taking it over](#22-taking-it-over)
23. [Known problems and open points](#23-known-problems-and-open-points)

---

## 1. The idea

XmrBazaar has no app and no public API. So this is a **wrapper**: it shows the real website and adds to it from the outside. There is no server of ours. That one decision explains most of what follows.

What it wants to be:

- **Useful alerts.** The site's own emails and notifications do not reach people reliably. This is why the project exists.
- **A nicer site.** Themes, hiding people, private notes, drafts, forum search.
- **Easy to check.** No tracking, no server, few dependencies, no minified code, and builds that anyone can repeat byte for byte.

What it is not:

- **Not official**, and it must never look like it is.
- **Not a new client.** Logging in, encryption, orders and payments are the site's own pages and scripts, unchanged.
- **Not a bot.** It never posts, buys or messages by itself. The one exception is the auto reply, which is off until you write one and turn it on.

Rules the code follows, and that changes should keep:

1. Every extra can be turned off, and says in the settings what it does and what it costs.
2. Everything you set up stays on your device.
3. A page of the site must never learn what you wrote in a note, who you follow or what you search for.
4. When something can't be done safely, nothing happens and the app says so. For example, no alert claims a sender it could not confirm.
5. What was never tried with a real account says "Automated tests only" in the settings.
6. Whoever wants none of this near their account can turn all of that off with one switch and keep the rest.

## 2. The big picture

```
 Android app (Kotlin)                          Extension (JavaScript)
 ┌───────────────────────────────┐             ┌───────────────────────────────┐
 │ MainActivity: a WebView with  │             │ page.js: runs on every page   │
 │ the real site                 │             │ of the site, own world        │
 │   ┌─────────────────────────┐ │             │   ┌─────────────────────────┐ │
 │   │ page scripts (shared)   │ │             │   │ page scripts (shared)   │ │
 │   └─────────────────────────┘ │             │   └─────────────────────────┘ │
 │ Alerts: checks in background  │             │ background.js: the same rules │
 │ InstantListener: the site's   │             │ messenger.js: the site's      │
 │ messenger, unseen             │             │ messenger, unseen             │
 │   └ listen.js (shared)        │             │   └ listen.js (shared)        │
 │ Prefs: settings on the phone  │             │ prefs.js: settings in browser │
 └───────────────┬───────────────┘             └───────────────┬───────────────┘
                 │                                             │
                 └──────────── https://xmrbazaar.com ──────────┘
                              github.com (new versions only)
```

**One source for each thing.** The page scripts, the themes and the theme options exist once, in the app's folder. [extension/build.py](extension/build.py) copies them into the extension. The rules behind alerts exist twice, in Kotlin and in JavaScript, because the two sides can't share that code. Each JavaScript file names its Kotlin twin at the top. **Change both together.**

| Kotlin | JavaScript | What |
|---|---|---|
| `Alerts.kt` | `background.js` | one check, what alerts |
| `SiteHeader.kt`, `ListingFeed.kt`, `Wishlist.kt`, `ForumPages.kt`, `Order` in `News.kt` | `parser.js` | reading the site's pages |
| `ForumFeed.kt` | `forumPosts()` in `background.js` | new posts of people you follow |
| `WordList.kt` | `words.js` (the pages use it too) | words you watch for or hide, and what makes two messages the same |
| `Trollbox.kt`, `TrollboxFeed.kt` | `trollbox()`, `tellTrollbox()` and `onSaid()` in `background.js` | reading the trollbox during a check, and what a page says about it |
| `ChatStore.kt` | `chat.js` | the saved trollbox chat |
| `News.kt` | `news.js` | the words of an alert |
| `Schedule.kt`, `QuietHours.kt` | `schedule.js` | when to check, when to be silent |
| `Prefs.kt`, `Place.kt`, `Backup.kt` | `prefs.js` | settings, hiding, the backup file |
| `ShellTheme.kt`, `Look.kt` | `themes.js`, with data made by `build.py` | colors and theme options |
| `ForumIndex.kt`, `ForumWorker.kt` | `store.js`, `copy.js` | the copy of the forum |

## 3. Where things are

```
app/src/main/assets/         page scripts, shared with the extension (section 6)
app/src/main/assets/settings/   the settings page, shared too (section 7)
app/src/main/java/app/bazaarshell/   the Android app (section 7)
app/src/main/res/            icons, the widget, texts
app/src/test/                unit tests for everything that reads the site or decides about alerts
buildSrc/                    IconPieces.java: makes the small parts that change the app's icon (section 13)
extension/                   the browser extension, and build.py which puts it together (section 14)
tests/                       tests in Brave, Firefox and on emulated phones, and a pretend site
tools/                       compare.py: is this the same build? fonts.py: makes the fonts. signed.py: gets a file Mozilla signed. top_sellers.py: refreshes the list for look-alike names
docs/                        pictures for the GitHub pages
tests/README.md              how to run the tests, and a table that says what tests each feature
.github/workflows/           build.yml: builds and tests everything. real-site.yml: looks at xmrbazaar.com. phones.yml: phone tests by hand. phone.yml: what those three share. firefox.yml, verify.yml: for a release
```

Libraries in the app: AndroidX (appcompat, activity, core, lifecycle, swiperefreshlayout, webkit, work) and [jsoup](https://jsoup.org) to read HTML. The extension and the page scripts use none.

The app needs Android 8 (`minSdk 26`). Themes and all page features also need an up to date Android System WebView: they use scripts at document start, style sheets added by script, and `:has()` in CSS (Chromium 105 and newer). The site's own trollbox needs one from 2024. With an older one the app says so and shows the plain site.

## 4. How the code gets into a page

### In the app

`MainActivity.pageScripts()` builds one long text and hands it to `WebViewCompat.addDocumentStartJavaScript`, only for `https://xmrbazaar.com`. The WebView runs it before the site's own code. It looks like this:

```js
(function (app, prefs, theme) {
  delete window.bazaarShell;
  /* problems.js, words.js, map.js, theme.js, font.js, tell.js, shell.js, reconnect.js, quiet.js,
     read.js, layout.js, links.js, browse.js, forum.js, write.js, report.js, people.js, names.js, safety.js,
     trollbox.js, repeats.js, drafts.js, listing.js, photos.js, access.js, player.js,
     art-SCENE.js, season.js: each only if your settings need it */
})(window.bazaarShell, {...settings...}, {...theme...});
```

Three things matter here:

- **`app`** is the line to the Kotlin side (section 5). The closure takes it and deletes the public name. Since this runs first, the site's code never gets hold of it. With the wall it isn't even there.
- **`prefs`** and **`theme`** are written into the text. Nothing asks for settings later, so pages don't wait for anything.
- **Order.** `map.js` has to be there before the script of the map page. `theme.js` goes next so that no page shows up in the wrong colors. `reconnect.js` must replace `WebSocket` before the site opens one. `tell.js` comes early, because the others hand it their lines (`__bazaarShellTell`). `season.js` goes last, because it draws on top of the others.

**The wall.** With `wall` on and a web view that can do it, this text runs in a world of its own, like the scripts of an extension: the same page, but variables and browser functions of its own. [Wall.kt](app/src/main/java/app/bazaarshell/Wall.kt) has the few lines for it, and `MainActivity` takes one of two ways for each web view (`Tab.way`):

| | Behind the wall | Among the site's scripts |
|---|---|---|
| For | web views newer than version 145 (`WebViewFeature.JS_INJECTION_IN_FRAME_AND_WORLD`) | all others, or with `wall` off |
| Our script | `addJavaScriptOnEvent` at the start of the document, in the world `bazaarshell` | `addDocumentStartJavaScript` |
| The line to the app | `addWebMessageListener` in that world, so the site has no `bazaarShell` at any time | the same without a world, and our first line deletes the name |
| The app calls a function of ours | `JavaScriptReplyProxy.executeJavaScript`, over the line, because `evaluateJavascript` only reaches the site's world. So our first line says `here` | `evaluateJavascript` |

Six files stay among the site's scripts also then, in a second text (`siteScript()`), because they replace or call something of the site's: `reconnect.js`, `quiet.js`, `read.js`, `map.js`, `save.js`, which stands in for the site's `saveAs()`, and `among.js`, which passes on their errors. They get no line to the app and only their own four switches. What they have to say goes over events on the page, as in the extension.

If nothing comes from behind the wall although a page is there, the app writes that into the log and goes the other way until it starts again. Otherwise a fault there would take away the button for the settings too. The wall needs `androidx.webkit` 1.16 or newer. We take 1.17.1, which brings no Kotlin code of its own that an older compiler could stumble over. How it starts stands in one place, `WALL` in [Prefs.kt](app/src/main/java/app/bazaarshell/Prefs.kt). It isn't in a backup, because it is about the phone.

What it keeps in and what it doesn't is in [section 11](#hiding).

Our files are read once and kept as one text (`code`), because reading and joining them took far longer than everything else about opening a page. When a setting changes, what the text is made from, the list of files and all settings, differs from what is installed (`Tab.installed`), and `onResume` loads the page again. Who you hide or wrote about is the exception: `refreshPeople()` updates the open page without loading it.

### In the extension

Brave and Firefox give an extension its own **world**: it sees the same page, but the site's code can't see its variables. `build.py` wraps each file into a function, in the folder `page`, and `page.js` calls them with the same three arguments. There `app` is a plain object with the same `postMessage` and `addEventListener`, so the shared files don't notice the difference.

Five files need the site's own functions, so they run among the site's scripts (`world: MAIN`): `reconnect.js`, `quiet.js`, `map.js` on the map page and `read.js` in the messenger, each only while its setting is on, and `listen.js`, only inside the unseen messenger.

**Which files a page gets** stands in [parts.js](extension/parts.js): each page script with the settings it needs and the pages it belongs to. `scripts()` in `background.js` registers them with the browser by that list, and brings it in line whenever a setting changes. The manifest names none, because what stands there can't be left out.

Every page depends on that, so there are three nets below it:

- **A page that is quicker.** `page.js` compares what is there with what its settings need, and asks the background part for the rest (`bring()`). This also covers a theme that goes dark at dusk. Before a page loads itself again after a change, it waits for the registration.
- **A browser that forgot.** Registered scripts outlast a restart but not an update. The background part looks once each time the browser or the extension starts (`begin()`), and after every update.
- **A page that opened in between.** `mend()` gives it the code late. In Firefox it also brings the new version into pages that were open, as Firefox does by itself for what a manifest names.

In the app, `pageScripts()` has the same rules. `tests/loading.mjs` compares the two lists.

Settings arrive a moment after a page starts, because `chrome.storage` answers later. Until then `page.js` hides the page, for at most 1.5 seconds.

## 5. How a page and the app talk

### From the page to the app

`app.postMessage(text)`, received by `MainActivity.heard()` in the app and by `heard()` in `page.js`. Always short text: a word, or a word, a colon and something. Names must match `[A-Za-z0-9_]{1,40}`, anything else is dropped.

| Message | Meaning |
|---|---|
| `menu` | the coin at the top right was pressed |
| `replies` | the saved replies button in a chat |
| `forum` | open the forum search |
| `about:NAME` | this page, profile, listing or chat is about NAME. Empty when it is about nobody |
| `who:NAME` | the box on a profile is ready and asks what it may show |
| `person:NAME` | a name was held |
| `follow:NAME`, `hide:NAME`, `edit:NAME`, `note:NAME` | buttons in that box. `hide` always asks where, also for someone who is hidden already |
| `unread:1`, `unread:0`, `unread:2` | whether the messenger's list still has an unread chat, for the red dot and the alerts. 2 means that all that is unread is from people whose messages you hide |
| `dot` | this page shows the red dot. The app takes it away if only people you hide wrote |
| `copy:TOPIC/POST` | a post number was held. The app makes the link from the two numbers itself, so a page can't choose what gets copied |
| `section:NAME,1,NUMBER`, `section:NAME,0,NUMBER` | a Follow button on the forum was pressed. NAME is a section as in its address, or `*` for the whole forum. Topics up to NUMBER count as known |
| `topic:NUMBER,POST` | a forum topic is open, with this as its newest post on the page. So its red dot can go, and nothing up to there alerts |
| `problem:{...}`, `missing:PARTS` | an error in our code on a page, and parts of the site's page that aren't there. Only while you keep a log |
| `safety:TEXT` | a line for the log from `names.js`, `safety.js`, `listing.js` or the looks at sellers. Only while you keep a log |
| `threads:[...]` | threads on this page of the forum that no check has seen yet. It comes from a page, so `ForumNew.fromPage` only takes what fits |
| `forumclear:NUMBER` | Clear was pressed in the list of what is new. Topics up to NUMBER count as known |
| `music:1`, `music:0` | the button for your own music |
| `pull:1`, `pull:0` | whether pulling down may refresh here |
| `full:1`, `full:0` | the trollbox fills the screen, so Back makes it small first |
| `cleared:done`, `cleared:none`, `cleared:open` | how clearing the notifications went |
| `said:{look: [[ID, PRINT]]}` | messages that just showed in the trollbox, with their fingerprints. The answer is `{said: {asked, repeats}}` |
| `said:{have: [ID]}`, `said:{save: [[ID, TIME, NAME, TEXT]]}` | for the saved chat: which messages are there, answered with `{said: {need}}`, and the messages themselves |
| `said:{hits: [[ID, NAME, TEXT, PRINT, TIME]], front, newest}` | messages with a word you watch for, or all new ones if you follow somebody there. `front` means that you had the box open |
| `save:{name, data}` | a file the site offered as a download, in base64, for example the messenger backup |

### From the app to the page

Two ways:

- **`tab.line.postMessage(json)`**, the answer side of the same line. It carries `{said}`, the answers about the trollbox, `{marks}`, the kinds of notes by name, and `{name, followed, hidden, hiding, notes, note, kind, changed}` for the box on a profile. The text of a note only ever travels this way.
- **`evaluateJavascript`** on functions the page scripts put on `window`: `__bazaarShellHide(lists)`, `__bazaarShellReply(text)`, `__bazaarShellClear()`, `__bazaarShellTrollbox(on)`, `__bazaarShellDot(on)`, `__bazaarShellTyped()`, `__bazaarShellForum(state)`, `__bazaarShellTell(kind, text)`.

In the app those functions are visible to the site's code, on normal pages as well as in the unseen messenger of section 9. That is accepted: they do nothing the site could not do itself, and none of them gives anything back that is private.

The unseen messenger has messages of its own, see section 9.

## 6. The page scripts

All in [app/src/main/assets](app/src/main/assets). Plain JavaScript in the style of 2017 with a few newer parts, no build step. Each file begins with what it does and which `prefs` it expects, and stops at once inside frames.

| File | What it does | Good to know |
|---|---|---|
| [theme.js](app/src/main/assets/theme.js) | gives the site other colors | section 10 |
| [shell.js](app/src/main/assets/shell.js) | the coin button in the header, saved replies button, whether pulling down refreshes, whether you typed something, downloads made in the page | sends `save:` with the file that `save.js` caught |
| [save.js](app/src/main/assets/save.js) | the messenger's key backup as a file | the WebView can't save `blob:` and `data:` downloads, so this stands in for the site's `saveAs()` and hands the file to `shell.js` with an event |
| [among.js](app/src/main/assets/among.js) | tells `problems.js` about errors in the files that stay among the site's scripts | only with the wall, see section 4 |
| [reconnect.js](app/src/main/assets/reconnect.js) | brings chats and the trollbox back after the site hung up | replaces `window.WebSocket` with a version that remembers the two sockets. A connection can also die without a word, so it asks the server for a sign of life when you come back, and connects again after five seconds of silence. Uses the site's own functions to connect again. If that fails it loads the page again and puts back what you typed |
| [browse.js](app/src/main/assets/browse.js) | hiding people, linking @names and web addresses, copying part of an order note, Clear all at the bell, old listings, listings without a photo, sellers who are gone, the height of boxes to write in, forum search button, the red dot, also for people you hide, votes and subscriptions without a reload, links on post numbers | hiding is only CSS, see section 11. Votes and the dot are explained below |
| [layout.js](app/src/main/assets/layout.js) | parts of the homepage, headings that open their list, full width | only CSS and two links, nothing is asked of the site |
| [forum.js](app/src/main/assets/forum.js) | the forum icon and its menu, red dots, Follow buttons, the link next to Map | what is new comes with `prefs.forum`, it asks the site for nothing. See section 8 |
| [write.js](app/src/main/assets/write.js) | buttons for BBCode and the preview | the preview is built from elements and text, never from HTML, and only takes `http` and `https` links |
| [report.js](app/src/main/assets/report.js) | reports a listing after a few seconds to undo | off at first. Loads the site's own report form with your login, picks the reason and sends it once. If the form looks different it opens the page |
| [quiet.js](app/src/main/assets/quiet.js) | holds back the site's lines about closed connections | shows them after 20 seconds if connecting again did not work |
| [map.js](app/src/main/assets/map.js) | the Monero Map when the site's own page stays blank | only steps in when the site's `JSON.parse` failed, and reads the same text again |
| [font.js](app/src/main/assets/font.js) | your font for a theme | the files come like the drawings of `photos.js`. The list is also in `settings/themes.js`. See section 10 for how a font gets its size |
| [player.js](app/src/main/assets/player.js) | the button for your own music | the sound is not in the page, so it goes on from page to page: `Music.kt`, or `sound.js` in the unseen page |
| [read.js](app/src/main/assets/read.js) | tells the site which messages you have read | only on messenger pages. Uses the site's own functions and variables, like `reconnect.js` |
| [people.js](app/src/main/assets/people.js) | the box with Follow, Hide and the note on profiles, the bar when someone is hidden, icons next to names | the text of notes must stay out of the site's reach, see below |
| [names.js](app/src/main/assets/names.js) | the warning behind look-alike names | the list it starts with is at the top, see section 11. The real name sits in a closed shadow root, because it can be from your own lists |
| [safety.js](app/src/main/assets/safety.js) | the bar above chats, the count of reviews, the scam report | they only tell, and never hide, block or post |
| [trollbox.js](app/src/main/assets/trollbox.js) | trollbox over the whole screen, on which side it is, how see-through, an X that a finger can hit, and opening it for an alert | the address of such an alert ends in `#trollbox` |
| [repeats.js](app/src/main/assets/repeats.js) | repeats and words in the trollbox, and what goes to the saved chat and to the alerts | only looks at the page, never at the socket. See section 11 |
| [problems.js](app/src/main/assets/problems.js) | tells the log about errors on a page | runs first. Does nothing unless you keep a log. Code that catches an error and goes on says so with the event `bazaarshell-problem`, with `what\|message` in it |
| [words.js](app/src/main/assets/words.js) | the rules for lists of words, and the fingerprint of a message | comes before the rest, because `browse.js` and `repeats.js` use it. The extension's background part uses the same file |
| [links.js](app/src/main/assets/links.js) | finds the web addresses in a text, for `browse.js` | off at first. Strict, because anybody can write in the trollbox. [tests/links.mjs](tests/links.mjs) holds what is an address and what isn't |
| [drafts.js](app/src/main/assets/drafts.js) | keeps what you type in forum posts and listings for 14 days | never hidden fields, passwords, chats or orders |
| [listing.js](app/src/main/assets/listing.js) | keeps the photos of a new listing when the site refuses the form, and makes them fit | photos wait in IndexedDB on the site's address. The form waits until a photo is ready |
| [photos.js](app/src/main/assets/photos.js) | drawings for listings without a photo | goes by the label on the card, and draws lots every time a page loads. In the app the pictures have an address on the site that `shouldInterceptRequest` answers, so no request leaves the phone. In the extension the background part hands them over, because a page can't open the extension's files |
| [tell.js](app/src/main/assets/tell.js) | the short lines about what the app just did | off at first, a switch for each kind (`Prefs.TELLS`). Parts without a page say theirs through `prefs.tell()`, or `tell()` in `background.js`, and the page in front shows it. Code that runs among the site's own scripts sends an event instead. Only how many and what, never a name or a text, because the site can read them |
| [access.js](app/src/main/assets/access.js) | names for screen readers on buttons that have none | |
| [season.js](app/src/main/assets/season.js) | snow, rain, bats, Matrix rain and the other scenes | section 10. Only loaded for a theme that has a scene, or with snow or rain on |
| `art-*.js` | drawings some scenes need, with source and license at the top | loaded only for that theme |
| [listen.js](app/src/main/assets/listen.js) | reads the messenger for the alerts | never on a page you see, section 9 |

**How notes stay private.** `people.js` draws them inside a *closed shadow root*, a part of the page the site's code has no handle on. It also takes the browser functions it needs (`attachShadow`, `postMessage` and so on) before the site's code runs, so the site can't swap them for its own. The note arrives over the line from section 5 and is never written into the script text or the normal page. What the site can see is which names have an icon, not what you wrote.

**Reading other pages.** `browse.js` asks for profiles, search pages and the RSS feed to learn how old a listing is or whether its seller is gone. It asks without your login (`credentials: 'omit'`), so those visits are not tied to your account. Only what presses one of the site's own buttons uses the login: clearing the notifications, votes and subscriptions, and reporting a listing.

**The red dot.** The site has two gaps here. Its messenger only sends `mark_as_read` for a chat that has something unread *when you open it*. For a message that arrives in the open chat it sets the message to read on the screen, but as the chat counted as read already, it sends nothing, and the server goes on counting. And the dot in the header is drawn once, when a page loads. `read.js` closes the first gap: it sends the same signed command once a new message is really on your screen, so not for a page in the background or a phone that shows the list of chats. `browse.js` closes the second: in the messenger the dot follows the list of chats, and `unread:` tells the app or the extension, which passes it on to the other open pages (`Tab.leftAt`, `state_dot`) and takes away the message alerts.

**Votes and subscriptions.** They are plain forms, so the site answers with a whole page. `browse.js` sends the same form with `fetch`, exactly once, and takes the new numbers, buttons and tokens for *every* post out of the answer, because a used token is worth nothing. It only touches forms whose hidden `action` field names a vote or a subscription (`QUIET`). A refusal is shown as text under the post. If the answer does not look like the same page, it goes there, as the site would have. It never sends a second time by itself, since a repeated vote takes the first one back.

**What we call ourselves in pages.** Names on `window` and storage keys start with `__bazaarShell`, CSS classes and ids with `bazaar-shell` or `bz`. The name is from before the project was renamed. Keep it, or drafts and caches of existing installs are lost.

### How much JavaScript, and what could go

Too much for a project whose users like to keep JavaScript off. It is there because it was the quickest way to change pages we don't own, and because one file then works in the app and in the extension. This is where it stands, in case someone wants to bring it down.

**What loads.** Only what a page needs. A file whose switch is off stays out, in the app and in the extension, and so do the drawings of every theme but yours. The extension also leaves out what belongs to another kind of page: `write.js` loads on the forum, `access.js` in the messenger. Section 4 says how. In the extension, a page gets 284 KB with the settings as they come, its own files included, where it was 780. [tests/loading.mjs](tests/loading.mjs) has a limit, so that it can't grow back unnoticed.

| Files | KB | When it loads | Needs a script? |
|---|---|---|---|
| `theme.js` | 14 | for themes that recolor, so not for the site's own two | **Not by itself.** In JavaScript-free mode the extension turns its work into a plain stylesheet, see [section 10](#colors). On other pages it stays. It has the colors there before the first thing shows, which a stylesheet put in from outside can't promise, and it adjusts to a changed site on the same page. Without it a page would get 5 percent less script |
| `browse.js` | 39 | always | **Mostly.** The height of boxes is only CSS. Hiding people could be as well, but then the rules name them, and the site could read whom you hide. Links on names and numbers change the page, old listings and gone sellers have to be looked up, votes replace a page load |
| `layout.js` | 5 | always | **No,** except for headings that link. The result is only CSS |
| `people.js` | 11 | always | **Yes,** as long as notes have to stay out of the site's reach |
| `forum.js`, `shell.js`, `trollbox.js`, `words.js` | 36 | always | **Yes.** Buttons, dots, the coin, the key backup, fullscreen, the rules for words. Which side the trollbox is on and what shines through is CSS |
| `names.js`, `safety.js` | 27 | on at first | **Yes.** CSS can't compare names or count reviews |
| `drafts.js`, `listing.js` | 16 | on at first | **Yes.** They keep what you type and pick |
| `write.js` | 15 | on at first, extension: only on the forum | **Yes.** It helps to write |
| `photos.js` | 5 | on at first | **Partly.** One picture for all could be CSS. Which kind of listing it is only stands in the text of the label |
| `access.js` | 5 | on at first, extension: only in the messenger | **Yes** |
| `report.js`, `repeats.js`, `tell.js`, `problems.js` | 12, 7, 5, 3 | only if you turn one of their switches on | **Yes** |
| `font.js` | 6 | only with a font | **Partly.** The font is CSS. Finding addresses and keys in normal text, which keep the site's font, is not |
| `player.js` | 2 | only with music of yours | **Yes** |
| `season.js` and `art-*.js` | 147, and 3 to 60 | only for themes that have a scene, or for snow, rain or a picture | **Partly.** What stands still could be a picture in CSS. Snow that piles up and can be pushed can't |
| `reconnect.js`, `quiet.js`, `read.js`, `map.js` | 10, 2, 4, 1 | on at first, extension: `read.js` only in the messenger, `map.js` only on the map | **Yes.** The site's messenger and trollbox are JavaScript: sockets, and OpenPGP on your device. Without that, someone would have to write a messenger of their own and trust it with the keys. That is another project |
| `listen.js` | 9 | in the unseen messenger, for alerts | **Yes** |
| the settings page | about 200 | in its own place, never on a page of the site | **No** in the app, where it was Kotlin until 0.1.98. **Yes** in the extension. It is one page for both now, because every setting had to be written twice and the two kept drifting apart. It has nothing to do with the site and loads nothing |
| the extension's own files | about 140 on a page, the rest in the background | always | **Yes.** Browsers run nothing else in an extension |

**JavaScript-free mode** (`js_free`) takes all of it off the site's pages, also off the unseen ones. In the extension no script is registered then, only a stylesheet that holds the page back until [its colors](#colors) are there. In the app `pageScripts()` is empty, and the line to the app is taken away too: our code deletes `window.bazaarShell` before the site's code runs, so without our code the site would find it there. Everything that still wants to run something on a page goes through `inPage()`, which does nothing in this mode. Alerts can't ask the messenger who wrote, so `only_hidden` is cleared: nobody may miss a message because of something that can't be checked anymore. What it does to each setting is in `STOPS`, `PARTLY` and `STAYS` in [list.js](app/src/main/assets/settings/list.js), and the page dims by it. A new setting has to go on one of these lists, or [loading.mjs](tests/loading.mjs) fails.

**Less JavaScript is not the same as more private.** What the site's code can see is the page, whatever we changed it with. Section 16 is about that.

In the app everything outside the page is Kotlin, except the settings page: alerts, the forum search, and everything the settings do. Only who wrote a message, and what, comes from the site's messenger, so from JavaScript.

**With the site's own scripts blocked** ("Don't allow sites to use JavaScript" in Brave), the extension still works, because browsers run its scripts apart from the page. Checked: colors, scenes, parts of the homepage, hiding people, links on names and numbers, the box on profiles. A change of who you hide shows after loading the page again. The messenger, the trollbox and the alerts' texts of messages do not work then. The app's WebView can't tell the site's scripts from ours, so there it is all or nothing.

If you start on this: `layout.js` first. Its rules could go the way the colors go in JavaScript-free mode.

## 7. The Android app

All in [app/src/main/java/app/bazaarshell](app/src/main/java/app/bazaarshell).

**Screens**

| File | What |
|---|---|
| [MainActivity.kt](app/src/main/java/app/bazaarshell/MainActivity.kt) | the site itself, the coin menu, everything a page asks for |
| [Tabs.kt](app/src/main/java/app/bazaarshell/Tabs.kt) | going back without loading: opening a listing from a list gets a WebView of its own, and the list waits in memory |
| [Screen.kt](app/src/main/java/app/bazaarshell/Screen.kt) | base of all other screens: rows, switches, tabs, questions, in the theme's colors |
| [Sheet.kt](app/src/main/java/app/bazaarshell/Sheet.kt) | every window that opens over a page. Use this, never Android's own grey dialogs |
| [SettingsActivity.kt](app/src/main/java/app/bazaarshell/SettingsActivity.kt) | shows the settings page and does for it what only an app can, see below |
| [ForumSearchActivity.kt](app/src/main/java/app/bazaarshell/ForumSearchActivity.kt) | the forum search |
| [ErrorPage.kt](app/src/main/java/app/bazaarshell/ErrorPage.kt) | what stands there when a page does not load |
| [UpdateActivity.kt](app/src/main/java/app/bazaarshell/UpdateActivity.kt) | looking for and installing a new version |
| [Hiding.kt](app/src/main/java/app/bazaarshell/Hiding.kt), [Notes.kt](app/src/main/java/app/bazaarshell/Notes.kt), [Replies.kt](app/src/main/java/app/bazaarshell/Replies.kt) | their questions and windows |
| [StatusWidget.kt](app/src/main/java/app/bazaarshell/StatusWidget.kt) | home screen widget. Shows what the last check found, never checks itself |

**The settings page.** One page for the app, Brave and Firefox, in [app/src/main/assets/settings](app/src/main/assets/settings):

| File | What |
|---|---|
| `list.js` | every setting once: title, short line, full text, what it does. `item`, `flag`, `pick` and `open` make them. `account` marks what needs the login, `untested` puts "Automated tests only" on it |
| `settings.js` | draws that list in the look you picked, and searches in it. `ONCE` leads old page names to where things are now |
| `settings.css` | the looks: text, pictures, and the four retro ones |
| `pictures.js` | the eight drawings you can tap, and the previews |
| `themes.js` | cards, the options of a theme, copies, codes to share, fonts |
| `prefs.js`, `schedule.js`, `ui.js` | what the settings mean, the hours, small helpers. The rest of the extension uses them too |
| `host-app.js`, [extension/host.js](extension/host.js) | what differs: how something is saved, and what only the app or only a browser can do |
| `old.js` | says so when the web view is too old for the page (before Chromium 86) |

In the app it runs in a WebView of its own, under an address that never leaves the phone and with a policy that lets it load nothing else. Only there is `window.bazaarSettings`, the way to the Kotlin side (`Bridge`). The site never gets into this WebView, and the settings page never into the site's.

**Your own files** ([OwnFiles.kt](app/src/main/java/app/bazaarshell/OwnFiles.kt)): pictures, cursors and music, one per theme or wallpaper, in the app's own folder. In the extension music is in its IndexedDB, and pictures and cursors are in `chrome.storage.local`. No backup and no shared theme has them.

**When a page does not load** Android draws a page of its own. `MainActivity` writes ours into it. Going back to a page that was the answer to a form fails with `ERR_CACHE_MISS`, since the WebView does not send forms twice. Then the same address is loaded in the normal way.

**`Tabs` in short.** Only pages that are safe to keep are kept (`KEPT`: lists, listings, profiles, the forum). Only known pages open in front of a kept one (`OPENED`), because an unknown address could be an action like logging out. Two pages wait, one on phones with little memory. A kept page loads again after ten minutes, or when the site's cookies changed in between, for example because you logged out.

**The WebView is closed off.** No file or content access, no unencrypted traffic, no backup of the app's data. Links to other sites and `monero:` links go to the app that handles them, and only after a tap. `intent:`, `file:`, `content:`, `javascript:`, `data:` and `blob:` links are never passed on.

**Settings** are all in [Prefs.kt](app/src/main/java/app/bazaarshell/Prefs.kt), see section 15.

## 8. Alerts

### When

`Alerts.applyMode()` looks at the settings and the time and picks one of three ways. It runs when the app opens, when a setting changes, after a restart of the phone, after an update and when the clock changes.

| Speed | How | Why |
|---|---|---|
| off | nothing runs | |
| 15 minutes or slower | WorkManager (`AlertWorker`) | Android decides the exact moment, almost no battery |
| 5 or 10 minutes, or instant | `FastCheckService`, a foreground service with exact alarms | Android runs nothing more often than every 15 minutes, unless a permanent notification shows. This is why there is one |

- **5 minutes is the fastest check**, out of respect for the site's server. Older settings with 1 to 3 minutes count as 5 (`Schedule.allowed`).
- **Hours of the day** ([Schedule.kt](app/src/main/java/app/bazaarshell/Schedule.kt)): each row has a from, a to, days and a speed. Where rows overlap the upper one counts. Hours without a row are off. `ScheduleReceiver` wakes the app when the speed changes.
- **With native notifications on** the app looks less often by itself, see below. `Prefs.pace` is how often it really looks, `Prefs.speed` what you picked.
- **Quiet hours** ([QuietHours.kt](app/src/main/java/app/bazaarshell/QuietHours.kt)) only take the sound away. Checks go on.
- **Things with a rhythm of their own** (new listings, the forum, prices) are part of a normal check, when they are due. The first two start at once a day. `Schedule.isDue` allows for half a check, since checks are never exactly on time.

### One check

`Alerts.check()` in the app, `look()` in the extension. Only one runs at a time.

1. **Load `/about/`** with your login. It is a small page, and every page has the same header.
2. **Read the header** ([SiteHeader.kt](app/src/main/java/app/bazaarshell/SiteHeader.kt)): logged in or not, whether messages are unread, the list behind the bell, your name. If there is no such header, the site has changed, and the line in the settings says that alerts need an update.
3. **Compare with last time.** The very first check only learns what is there. Otherwise everything old would alert at once.
4. **For something new, find out more** if full details are on: the order's page, the review on your public profile, the forum post. At most 8 alerts per check, the first 4 with details.
5. **Unread messages:** the header only says *that* there are some. Who wrote is asked of the unseen messenger (section 9), at the first sign and then every 15 minutes while something stays unread. It also tells whether anyone counts at all, see "Unread, but only from people you hide" below.
6. **Reminders**, if you turned them on and something is still unread.
7. **What is due:** the RSS feed with the newest 100 listings for saved searches and people you follow, your wishlist for lower prices, the forum for new posts, the trollbox for words you watch for and people you follow there.
8. **Write down** the result for the settings page and the widget, and look for a new version once a day.

**The site's own notifications stay as they are.** Ours are a layer on top that you can take off and put back on. So no check marks, clears, hides, mutes or subscribes anything on the site's side. What the bell shows is only read, and the only thing ever held back is our own alert. What you press yourself, like Clear all or Mark as read, is another matter.

There is one known exception, and we keep it because of what it brings: the first time a check opens the page of an order for an alert, it looks again whether the site now counts that one as read (`orderMarksRead`). If so, it never does it again, and orders then come from the lists of sales and purchases. With `simple_orders` on, under Dev, no order page is ever opened, and what was found out stays as it is, so the two ways can be compared. Messages are looked at the same way (`textMarksRead`), but there the site has a command of its own for reading, which alerts never send.

**One post, one alert.** `forum_told` holds the numbers of the last 200 forum posts you were told about, by the bell or by us. `forum_read` holds the newest post you had in front of you in each of the last 100 topics, which `forum.js` reports with `topic:`. A post in either gives no alert. In `checkForum` the first reason that fits wins: a person you follow, a word, a new thread in a section. When the bell lists a post twice, as a mention and as news in a subscribed topic, only the first of these alerts.

**Off and on again** (`plug`). When every speed is off and native notifications are too, `unplugged` is set. Once alerts are on again, `startFresh` forgets what was compared, so the next check only learns. Unread messages count as known, and `chats_since` keeps those from before out. Hours without alerts in the schedule are not "off", and neither is a phone without power: what came then still alerts. The switch that leaves your account alone does the same for the account only.

**Forum posts of people you follow** ([ForumFeed.kt](app/src/main/java/app/bazaarshell/ForumFeed.kt)). The front page of the forum says how many posts each section has. When nothing changed, that one page is all it loads. Otherwise only the topics that grew are opened, at most 15 at a time. It reads as a guest.

**New threads.** The same reading finds them, for the sections you follow (`forum_sections`, `*` for all, `-name` for one that is taken out). What is new is kept in `forum_new`, also when the alert for it is off, and turns the forum icon red until you opened the topic (`forum_opened`) or pressed Clear. If you look at the forum yourself before the next check, `forum.js` finds newer threads there by their number (`forum_from`) and reports them with `threads:`. The bell is left alone: the site has no way to mark a single notification as read, so taking the forum out of it would have to clear all of it.

**Clearing.** `clearAll()` in `forum.js` is behind both Clear buttons, the one on the forum and the one in the menu of the icon (`openMenu()`). It sends `forumclear:NUMBER` with the newest topic it knows. Away from the forum no topics are on the page, so the number comes from what was known and from what is marked as new. Without that, a thread you cleared would be found again. The menu comes with the event `contextmenu`, which is the right mouse button, the menu key and a finger that stays. With no dot the browser keeps its own menu, and a plain press always opens the forum, because that is what people expect of an icon like this.

**Unread, but only from people you hide.** The header can't tell. So `whoWrote` in both looks at the names in the unseen messenger's list, takes out those whose private messages are hidden, and if nothing is left, keeps that in `only_hidden` (`state_quiet` in the extension). Then no alert, no number and no red dot shows, on open pages neither. Three rules keep this from swallowing a real message:

- Chats without a name, like groups, always count (`others` in the answer of `listen.js`).
- If the messenger gives no answer, nothing is assumed and the dot stays.
- Anything new makes it look again, and so does every change of who is hidden.

Nothing is sent to the site for this, so the other person's message stays unread there.

**Without your account** (`account_off`, "Keep every feature that touches my account off"). One switch on the settings page Dev. It does not change the other settings, it only makes them read as off: `Prefs.flag(key, account = true)` and a few getters in the app, `ACCOUNT` in `prefs.js` in the extension. So everything comes back the way it was. A check then loads no page with your login and only looks at the public ones for what you follow and watch. Turning it on also throws away the address for native notifications (`leaveAccount`). The site is not told, but without the address nothing arrives. **A new feature that uses the login has to ask for this switch too.**

### Native notifications

[NativePush.kt](app/src/main/java/app/bazaarshell/NativePush.kt) in the app, [push.js](extension/push.js) in the extension, with the same rules. Off at first (`native_push`).

The site has a push server, `POST /api/push`. Its own `service-worker.js` should receive what that sends, but it can't. Two mistakes, both still there on 26 December 2026:

- **It never starts.** In `event.waitUntil( ... );` at the end of the function that shows a notification, there is a semicolon inside the brackets. Browsers refuse the whole file for that ("missing ) after argument list").
- **It would forget you.** `sw_globals.user_guid` is only a variable. Browsers stop a service worker when it has nothing to do and start it anew when something arrives, and then it is empty. The file compares it with the `recipient` of the notification, takes it for someone else's, drops it and signs off. We keep the account's id in storage (`push`, `state_push`).

The server does answer and sends its test, so nothing has to be changed or got around there. We do the file's part:

1. **Get an address.** The extension asks the browser (`pushManager.subscribe`), the app asks Google Play services ([PlayServices.kt](app/src/main/java/app/bazaarshell/PlayServices.kt)). Both hand over the public key of the site's push server, `SITE_KEY`, so nobody else can send there. The app talks to Play services directly, with the same few messages that Google's library uses, because that library would bring a lot of code along and wants a project at Google.
2. **Sign up.** `/about/` holds who you are and the session (`pwa_globals`). The app sends them with the address to `/api/push`: `register` for a new one, `ping` to renew, `test`, `unsubscribe`. The extension must not see the login cookie, so its content script does it in a frame of `/about/` that nobody sees ([signup.js](extension/signup.js)). That frame has a `sandbox` without scripts of the site, and the session never leaves it.
   **A new address needs a rest.** On an emulated phone Google answered 410, "unsubscribed or expired", to what was sent right after it gave out the address, and took the next one a minute later. On Android 15 that happened to three of four sign-ups, and to none of ten with the pause below. The site greets you as soon as you sign up, and push servers usually delete an address at a 410. The site's test would still work after that, because the address comes along with the request. So we wait 15 seconds before the first `register` (`SETTLE`, `settle`), and send `register` once more instead of `ping` when the address is at least a minute old (`Push.sure`). An install from before 0.1.87 does that at its next check.
3. **Something arrives.** Google Play services gives it to `PushReceiver`, which nobody else may call, and a `PushWorker` goes on. [PushKeys.kt](app/src/main/java/app/bazaarshell/PushKeys.kt) decrypts it (RFC 8291). The app only uses the link and the account in it. It counts as arrived before anything else happens (`pushes.came`). If it is for another account than the one that signed up, the app looks all the same, because a look costs little, but never shows its words.
4. **Look.** A normal check runs (`By.PUSH`), and again after 4 seconds if it found nothing, in case the push was faster than the page. What it finds is the alert. If the site answered and nothing is new, the push was about something you know, and nothing shows. Only if the check failed, or the link is not in the list behind the bell, the site's own words are shown.

**The checks by the clock** then skip the account until `backup_every` minutes have passed (`By.CLOCK`), but still look at the public pages for what you follow and watch, every 15 minutes and as a guest. If you want reminders and something is unread, they look at the account every time. The wishlist is read with your login, so it waits for a look at the account. No permanent notification is needed: `Prefs.paceAt` never gives less than 15 minutes then. All of this only while `Push.works`. Any trouble brings the normal speed back, and a new try every 15 minutes. In the extension an open messenger does too.

**Without a backup check** (`backup_every` is 0) the clock never looks at the account while push works. It only wakes up every 3 hours (`RENEW_ALONE`) to renew the sign-up.

**After a visit** (`Alerts.afterVisit`, `afterVisit` in `background.js`). The site's changelog says that it sends nothing about a new message while the other person is online, for example with the messenger open in a tab or after any page in the last 5 minutes. So there is one look 6 minutes after you left (`check_after`), and one more after every look that found something while you were not there. Our own requests with your login don't seem to count as being online: on 26 December 2026 a push about a real message came 3 minutes after one, and after the unseen messenger had been open. That is one observation, and the site's emails may follow another rule. So keep them few all the same: what can be read as a guest is read as a guest.

**The site forgets.** Its push server keeps sign-ups in memory, so it loses them when it restarts. Its own pages renew them every hour, and so do we, 5 minutes before each backup check is due, so that both need only one visit (`Prefs.renewEvery`).

**Does it work?** In Brave yes, as far as four real messages can tell. On 26 December 2026 the site sent a push for each of them, with a link to `/messenger/`, and the alert was there about 6 seconds later. Before 0.1.87 three real messages had brought nothing, which fits an address that the site forgot after a 410 as described above, but nobody can prove that afterwards. On a real phone with the same account none of the four arrived, nor did a later one. The site's test and its greeting did, within about a second, but those go to the address in the request, so they don't show that the site kept it. What can be changed from here has been tried: the phone was not just asleep (it failed with the screen on too), no other device takes its place (it failed with Brave signed off and the phone alone), and it did not look online (it failed after the app had been closed for 20 minutes, while the site's email about the same message did come). The form of the sign-up is not it either: test versions on 27 December 2026 wrote the address exactly like a browser, without the `\/` that Android's `JSONObject` writes for every `/`, and sent it from inside a page of the site, as the extension does. So what is left is on the site's side. One guess: its push server runs as more than one process, each with its own sign-ups in memory, and a real message only reaches the devices of the one that handles it. Nothing is known about orders. [The log](#the-log) is there to tell. `Prefs.pushes` counts what arrived, the alerts it brought, and those only the backup check found. A push that comes late moves one from the second to the first: `open` is how many alerts a push may still be on its way for, so it stays quiet for those and for nothing else. This is shown in the settings, and it decides whether this should be on from the start one day.

### The log

[Logbook.kt](app/src/main/java/app/bazaarshell/Logbook.kt) in the app (`log.txt` in its own folder, up to 800 KB), [log.js](extension/log.js) in the extension (`state_log`, up to 5000 lines). Off at first (`keep_log`), and not in a backup. When it is full, the older half goes.

It is made to be shown to strangers. So a line says what kind of thing happened, never who, what about or with which login: `page()` keeps only the first part of an address, `clean()` cuts everything of 16 letters or more without a space out of what the site's server said. If you add a line, keep to that. The tests search the whole log for the names, texts and keys of the pretend site.

**Errors** go through `Logbook.wrong` or `prefs.wrong` in the app and `Shell.problem` in the extension, never straight into `add`. They put ERROR in front, cut out what is in quotes (`Faults.words`, `Shell.why`) and add the first place in our own code. Nobody has to call them for an error that nobody caught: [App.kt](app/src/main/java/app/bazaarshell/App.kt) writes a crash, `log.js` listens in the background, in the settings and on pages, and [problems.js](app/src/main/assets/problems.js) does in the app's pages. All of our page code is one script there, called `bazaar-shell.js`, so the line number is turned back into that of the file (`Faults.place`). In the extension each file is one of its own, with the same lines as here. The site's own errors stay out. `problems.js` also has a short list of parts of the site's pages that our code needs, and says which are missing. If a feature hangs on a new one, add it there.

The same error again is not a new line. The extension counts up in the line that is there. The app would have to write its whole file again for that, so it only writes at 10, 100 and so on, and puts the counts on top when the log is taken out. An alert that is held back says why through `held`.

### What an alert says

[News.kt](app/src/main/java/app/bazaarshell/News.kt) turns the site's sentence and the details into a title and a text. All words of alerts are in this file. The lock screen gets a version without names and content.

### Showing it

- **Channels**, so Android's own settings can silence one kind: messages, orders, forum, listings and prices, posts by people you follow, new forum threads, everything else, the fast checking status, the forum download. Channels are made again before each alert, because after an update an alert can come before the app was ever opened.
- **Numbers.** Fixed ones: 1 messages without a sender, 2 logged out, 3 test, 4 new version, 5 alerts that stopped, 100 permanent notification, 101 forum download. The others are made from the link or the name, so news about the same thing replaces the old alert.
- **Stacks.** Android puts several alerts of one app into a stack. A tap on a stack made by Android opens the start page, so the app makes its own (`stack:` and the channel). They open the messenger, the notifications, What's new or the forum.
- **Buttons** ([AlertButtons.kt](app/src/main/java/app/bazaarshell/AlertButtons.kt)): Mark as read, and Remind me in an hour. The reminder only comes if it is still unread by then.

### When nothing comes

[Watchdog.kt](app/src/main/java/app/bazaarshell/Watchdog.kt) looks every two hours whether checks really happened. Many phones stop apps in the background to save power. If nothing was checked for four hours, or eight times the chosen speed, it says so, at most once a day.

## 9. Who wrote, and what: the unseen messenger

Messages are encrypted between people. The key sits in the site's storage on your device and only the site's own scripts use it. So the app opens **the site's own messenger page** in a WebView nobody sees, on the list of chats with no chat open, and adds [listen.js](app/src/main/assets/listen.js). [InstantListener.kt](app/src/main/java/app/bazaarshell/InstantListener.kt) owns that WebView. In the extension it is a hidden frame ([messenger.js](extension/messenger.js)).

**It is used in two ways.** With Instant messages it stays open, and the site pushes each message. Otherwise it opens for a few seconds to answer one question and closes again. It steps aside while you have the messenger open yourself.

**What `listen.js` can be asked**

| Function | What it does | Answer |
|---|---|---|
| `__bazaarShellLook(id, texts, check)` | who has unread messages, with `texts` also the last five of each. `check` looks whether reading counted as read | `answer:{id, state, chats, marks}` |
| `__bazaarShellAutoReply(chat, text)` | sends one message the way the site's send button does | `replied:CHAT` or `notreplied:CHAT` |
| `__bazaarShellMarkRead(id, chat)` | tells the site you have seen a chat | `answer:{id, ok}` |
| `__bazaarShellAlive()` | whether the connection still lives | true or false, directly |
| `__bazaarShellPing(number)` | sends the site's own ping right now | `pong:NUMBER` once the site answered, after every message that came before |

It also says `here` once it is ready, and `message:{name, chat, text}` for each message that comes in. `state` is `yes`, `setup` when the site asks for the recovery code because this device has no key yet, or `no`.

**Why it does not mark anything as read:** only opening a chat does that, with a separate `mark_as_read` command. `listen.js` sends that one only for the Mark as read button.

**Decrypting** happens in that page, with the site's `pgp_decrypt_private_message`, on a copy of the message. The text goes to the alert and nowhere else. The key itself is never read, copied or stored by our code.

**Staying connected.** The site pings every 50 seconds and drops who does not answer. So with Instant the service wakes the phone once a minute, or every 5 minutes in JavaScript-free mode, where nothing is connected. This is what costs battery, and the settings say so. A dead connection is opened again, waiting longer after each failure, up to 30 minutes. The page also claims to be visible, because the site hangs up on hidden pages.

**Does the minute hold while the phone sleeps?** That depends on Android's rules for its deep sleep (Doze), here as they stand in the code of Android 11, 12 and 15:

- **Android 12 and newer:** yes. An app that may set exact alarms gets 72 of them in an hour, and this needs 60. Without that permission, which can be taken away on Android 12, it is about one in 9 minutes.
- **Android 11 and older:** only with **Allow background use**. Without it Android gives one alarm in 9 minutes, in both ways, and the site may have hung up by then.

The service with its permanent notification keeps the network and may hold the phone awake in deep sleep. The phone test `alerts asleep` tries all this on Android 15, and the log says how far apart the wakings really were.

What happens at a waking between two checks comes in two ways, see `stayConnected()` in [FastCheckService.kt](app/src/main/java/app/bazaarshell/FastCheckService.kt):

- **The new way** asks the page to send the site's ping right away, with `InstantListener.ping()`. Once the answer is there, the phone may sleep again. Without an answer, or when a message came in meanwhile, it stays awake for 5 seconds.
- **The old way**, with `instant_old` on, only looks whether the connection is open, with `InstantListener.verify()`, and always keeps the phone awake for 5 seconds.

**Why the new one:** the site's 50 seconds are counted by a timer of the page, and those most likely stand still while the phone sleeps. Then 5 waking seconds a minute mean one ping in 10 minutes, and the site may have hung up long before. So the new way should save battery and lose fewer connections. Both is reasoned, not measured, which is why the old one is still there. When a connection counts as lost, and how long the app waits before it connects again, is the same in both. The ping is the only thing that is sent.

**To compare them**, the log has one line at every check, made by [Wakings.kt](app/src/main/java/app/bazaarshell/Wakings.kt): which way, how often the phone woke up, how often of that in deep sleep, the longest time in between, how long it was kept awake, how often the site answered (or, the old way, the connection was open), how long the phone slept in between, and the battery. Each lost connection has a line of its own. One night with each way is enough to see the difference.

**Auto reply** ([AutoReply.kt](app/src/main/java/app/bazaarshell/AutoReply.kt)): once per person in 12 hours, never within 30 minutes after you used the messenger yourself, never to someone whose messages you hide, and never after restoring a backup until you turn it on again.

## 10. Themes and scenes

### Colors

The site has no variables for its colors, only hundreds of fixed values. Listing them all would break with every small change. So [theme.js](app/src/main/assets/theme.js) **reads the site's own style sheets**, works out what each color is used for (page, card, text, border, accent) and writes the same rules again in the theme's colors. They go into a style sheet of their own that comes last, so they win without tricks. Red, green, blue and gold that mean something stay as they are.

- **A theme is four colors:** page, card, text, accent. Everything else is worked out from these.
- **Fast from the second page on.** The result is kept in `localStorage` under `__bazaarShellCss` with a stamp. **Raise the number at the end of the stamp when you change how colors are worked out**, or people keep the old result.
- **Light or dark** comes from the site's own `dark_mode` cookie, which the app sets to match, so icons match too.
- **Site dark and Site light** leave the colors alone. Then `theme` is `null`, but a scene, a font or a picture of yours can still be on (`theme.busy`).
- **Without a script, in the extension's JavaScript-free mode.** [colors.js](extension/colors.js) runs the same `theme.js` in the unseen page, on the site's stylesheets, and the background part puts the result on each page with `scripting.insertCSS`: `colors()` and `dress()` in `background.js`. So nothing of the site's CSS is kept in this project, and there is nothing to make again by hand when the site changes. The stylesheets are read once a day, as a guest, and the colors are made again from the new ones. To see it sooner, turn the mode off and on. Every rule gets `:not(#_)`, which makes it stronger than the site's, because a browser puts such a stylesheet before the page's own. Until it is there, `wait-dark.css` or `wait-light.css` keeps the page empty, for half a second at most. What it can't reach: colors written right on an element, in a `<style>` inside a page, or in a stylesheet that neither the homepage, the forum nor the messenger has.
- **Not in the app.** A WebView has nothing like `insertCSS`. The app could hand out the site's stylesheet itself, with the colors added. But then every page would depend on the app answering for the site, and a mistake there means pages without any style.
- Style elements added by us get recolored like the site's. Rules that already have the right colors belong in an adopted style sheet.

[ShellTheme.kt](app/src/main/java/app/bazaarshell/ShellTheme.kt) lists all themes. [Look.kt](app/src/main/java/app/bazaarshell/Look.kt) has the options you get when you hold one. In the settings both kinds share one page, which opens on the half your theme is from. Whatever you pick, text is moved toward black or white until its contrast is at least 4.5. `build.py` reads both files with regular expressions, so keep the shape of these lines, and it stops with an error if one doesn't fit.

### Fonts

The site brings its own font, Helvetica, and loads it for everyone. So the option with that name (`site`) adds nothing, it just leaves the site alone. It is the usual value, except in themes with a font of their own. Helvetica must not come with the app, because its license does not allow that.

Another font must not change the layout. A page is made for the site's font, and others have wider letters or higher lines. So [font.js](app/src/main/assets/font.js) measures the site's own font on this system, and gives each font a `size-adjust` with which the average letter is exactly as wide, for ordinary and for bold text, and an ascent, descent and line gap that make its lines as high. How wide the fonts themselves are stands in the line `WIDE`, which [tools/fonts.py](tools/fonts.py) writes.

Fonts whose letters all have the same width would get very small that way. So `fonts.py` makes their letters sit closer together, and makes the widest pixel fonts narrower. It also leaves out letters nobody needs, and gives changed fonts another name, because some licenses ask for that.

A theme that comes in a font of its own stands in `FONTS` in `ShellTheme.kt`, as the usual value of that option. So a font that someone picked always wins. Only fonts that read well in long text belong there.

**A new font:** its original in `SOURCES` in `tools/fonts.py`, a line in `FONTS` in `settings/themes.js` and in `FONT` in `font.js`, its title in `Look.kt`, and its license in `fonts/LICENSE.txt`. Then run `python tools/fonts.py`, and the layout check: `additions.py fonts`, and `fonts …` on emulated phones with the real site.

### Scenes

A theme whose id begins with one of the names in `ShellTheme.season` gets a scene from [season.js](app/src/main/assets/season.js).

There are two kinds. The older ones (`christmas`, `halloween`, `matrix`, `anonymous`, `robot`, `silkroad`, `onion`, `lich`) each have a function there. The newer ones (`dandelion`, `bazaar`, `rings`, `cypherpunk`, `localmonero`, `manifesto`, `sovereign`, `zone`, `cryptonote`, `solarpunk`, `lunarpunk`, `citizenfour`, `cats`) are one drawing each in their `art-*.js`: `ART = {strength, still, move, over, says, pace, solid, font, clear, dress}`. `season.js` gives them two canvases behind the page, draws `still` once per size and `move` about 30 times a second, or `pace` times, and passes along where the page and its header are (`T`), so that a drawing can keep to the free space beside them. `says` is text for a small box at the bottom when there is no such space, `solid` how strong the picture is at Normal, `font` a file in `fonts` to write with, `clear` whether the picture keeps off text, and `dress` a style for the page itself.

- **Where:** everywhere, but toned down behind chats, and not on orders, forms, login and account pages (`calm`).
- **Animations turned off in Android don't stop them.** Pages can see that switch as `prefers-reduced-motion`, and the scenes leave it unread on purpose. Many people turn it off to make a phone feel faster, and then wondered why no snow fell. Whoever picks a Christmas theme wants snow. Someone who can't stand movement has all the color schemes, and most scenes can be toned down.
- **In the site's List view** the rows leave no gaps, so the scene shows at the sides and snow settles on the first row, or thinly on each (`Choice` for it in `Look.kt`).
- **Solarpunk and Lunarpunk look made by hand**, after a film made of paper cut-outs, and that decides how they are drawn. Each thing exists as three to six drawings with other edges, made once (`T.stamp`), and `move` only copies the next one (`T.pick`), 7 times a second. Nothing glides: a piece holds its pose for two or three pictures and then jumps. Edges are torn (`T.torn`), lines are thick and thin (`T.ink`), pieces have a hard shadow and a light rim (`T.cut`), and grays go through a printer's screen (`T.press`). `T.press` reads every pixel, so what goes into it is a stamp with `raw`, which stays in memory. Without that, reading it back took seconds. Drawing everything once takes about 0.2 to 0.3 seconds on a computer, and a step about a thousandth of one.
- **Nothing crosses text.** The four newest scenes have `clear`. `looseLines` in `season.js` looks up every 2.5 seconds which lines of text stand right on the picture, and not on a card or a button. Behind those, what moves is taken away with a soft edge, and what stands still is covered with the color of the page (`wipe`). Small pieces like a cloud, an eye or a plant go away altogether while text is in their place (`T.shy`), so that nothing looks cut off. It was measured by script: 14 sets of options, three sizes of window, at the top and scrolled.
- **One color.** Solarpunk in orange or gold, and Lunarpunk with lights in another color, take the accent along (`TINTS` in `ShellTheme.kt`), unless someone picked an accent.
- **Behind text it stays quiet.** With free space on both sides Solarpunk puts the page on a torn sheet and keeps black for the sides. In a narrow window everything is lighter.
- **Their options** mostly change one number each: `T.torn`, `T.press` and `T.dust` read `edges`, `dots` and `specks` themselves, `pace` comes from `tempo`, `T.slipped` lays the red and blue edges under a print, and `tone` is a CSS filter on both canvases. What is added for Many lies where the site has no text. In the settings they stand under more than one heading (`MORE` in `settings.js`).
- **Taking turns at dusk** (`Choice.DUSK`): `ShellTheme.turnsInto(hour)` says which of the two belongs to an hour, and `Prefs.theme` is the one you see, not always the one you picked. The switch counts for the theme you picked. The app looks at each full hour and when you come back to it (`MainActivity.turn`), and only swaps the scripts and the light or dark cookie, so the open page stays as it is. In the extension, `page.js` keeps the time a page was opened. The first page after the change opens through a hole torn in paper of the theme's own color (`iris`), behind the page, so all text can be read meanwhile.
- **Citizenfour** keeps its black bars on the papers in the margins (`ART.bar`), never on anything of the site, so nobody takes one for a hidden price. The red line at the top and bottom is a `::before` and `::after` of `.main`, so it scrolls along with the page like a real one. Buttons are red and not black, because the site writes nearly black text on some of them. The blanket is closed: three pictures of the cloth, which differ a little over the hands, and one of the light that shines through it. The flicker is only how much of that one shows.
- **What the papers say** is real (`ART.RECORD`), so it has rules. Only works of the US government that are officially public: no leaked papers, no press, no book. Word for word, read in the document itself, with the page, and the addresses at the top of the file. Three dots where a sentence was cut. What speaks for the program and the charges against Snowden stand beside what speaks against it. No private person is named, which is why one ruling goes by its number. A paper stays for 45 seconds, one is changed at a time, and never while a finger or the mouse is on it. All of them come up once before one comes again.
- **Cats** stand in two places. Those beside the page are drawn on the canvas that moves, and stay where they are on the screen. Those on the page lie in small canvases of their own (`ART.pad`), which scroll along without being drawn again. `taken` measures every word, picture and field, `settle` looks for free places between them, and does it again when the page changes its size. A size that finds no place gets smaller, and then stays away, except for the paper cat, which picks first. Only those who walk, and the giant one, go behind something, and there the canvas is cut out: under words with a little room around them, and under cards and buttons. The tails under a top bar that stays go up behind it (`lift`) where a word or picture scrolls to them.
- **The cats and the mouse:** `T.finger` is all they know. Petting counts while it moves inside the outline of the paper cat, 20 drawings in a row are too much, and nothing of this takes a click. A cat on the line ducks when the dot has held still for 0.3 seconds and jumps about half a second later. Heads turn in steps like everything else (`neck`): five drawings of each head, from one side to the other, with the face shifted along, tilted on the chin so that it stays on its neck. The head of the paper cat is a piece of its own in front of its body. They look away when a mouse rested for 12 seconds, or 1.6 seconds after a tap.
- **The paper cat has to be there** (`nest`). It looks for its place before all others: the largest size that fits into what you see when the page opens (`grid` adds up the taken fields, so thousands of words cost a few milliseconds), then the cardboard beside the page, where it is larger there or nothing is free. Else `makeRoom` moves one row of the page down, right above the first listing if it can, and never in the middle of a listing. Its hole lies beside it, or below it where it is narrow. Small sizes only count in the upper part of a phone's screen, since they are meant for the free end of a heading. `above` finds what stands over the page, like the trollbox, and `cover` asks the browser whether something you can't see through lies there. It keeps its place until something gets in the way, and goes back to the first one when that is free again.
- **What it says** (`talk`, `bubble`) goes into a small canvas of its own, on the lower end of the cat's sheet, with a tail that goes up to its chin. Where there is room, the sheet is that much longer (`longer`), so the bubble lies below the feet and covers neither the cat nor the hole. Beside a heading on a phone it lies over the legs for that moment and reaches a little past the sheet, where that is free. The place is kept all the time, so nothing moves when the bubble comes and goes. It shows for 6 seconds of every 90 by the clock, not by the page, so that somebody who opens many pages doesn't get it on each of them, and while the mouse is on the hole, or for 3 seconds after a tap there. In between it isn't drawn at all. It is not said without movement, with reduced motion or while they sleep. The handwriting is Patrick Hand, which comes along anyway.
- **Stays or follows** (`Choice.ROAM`). It stays by default, since things that come along while you scroll feel in the way. When it follows, nothing is measured while you scroll. 0.45 seconds after you stopped and let go, it looks once, and only if it is out of sight. Room is then made as low in the window as it fits, the old gap closes, and the page scrolls by just as much, so that what you read stays where it is. It doesn't do that while you write. On a phone, under 800 pixels of width, listings fill the page from side to side. There it always stays, and the option isn't shown. On the cardboard it stands still in any case, like the others there.
- **The laser dot** is red only. The cursor can't move by itself, so it is the dot alone, and its light (`ART.shine`) is a small canvas that follows the mouse: two rough waves that add up like laser light on a wall (`beam`). The grains lie on the page, so they change where the dot goes. It is drawn 25 times a second while the mouse was used in the last 12 seconds, and not at all in boxes to write in and over links, where the hand has the dot on its fingertip. The three sizes stay in a cursor of 32 pixels, since browsers hide larger ones at the edge of the window. The shimmer and the turning heads do stop for `prefers-reduced-motion`, unlike the scenes, since a flicker right at the cursor is hard to look away from.
- **The moon** in `art-lunarpunk.js` is worked out from the date with the first terms of its path, good to about an hour. Nothing is asked for it.
- **Cursors** are SVG files in [cursors](app/src/main/assets/cursors), one per scene, or a picture of yours. A CSS rule sets them for the page, and boxes to write in keep the browser's own. **The hand over links** is one drawing in `season.js` (`handOf`) with three colors per theme (`HANDS`), and a fourth puts a dot of light on the fingertip. A theme that isn't in that list gets its own accent. Which elements get it is what the page itself calls a `pointer`: `hand` asks when the mouse arrives and marks that one element with `data-bz-hand`, so switched off buttons, maps and things to drag keep theirs. Our closed boxes can't be marked from outside, so they write `cursor:var(--bz-hand,pointer)`.
- **The camels** in `art-silkroad.js` are the original logo, cut into body, head, legs and shins. They walk in the pace, both legs of a side together, like real ones. The speed across the page comes from the length of a step (`--step`), so the feet don't slide.
- **Clicks go through.** Nothing in a scene catches a tap, except presents.
- **Nothing runs while the page is hidden**, and slow phones get fewer flakes until there is room again.
- **One clock for all of them, with a brake** (`paced`). A scene says how often it draws, and between two drawings nothing runs, not even an empty frame: without a graphics chip, each of those costs as much as the page is large. That took up to half off the heavy ones. After each drawing it waits for a message to itself, which arrives when the page is done painting, and so knows what a drawing really costs. A scene, together with snow or rain in it, gets a quarter of the page's time at most. Where that isn't enough it draws less often, down to once in two seconds, and if it has to go below half its speed, specks of dust stay out (`T.weary`). The laser's shimmer goes by the same cost (`T.cost`). When the computer has time again, so does the scene. New scenes that move by script have to use `paced` and never call `requestAnimationFrame` in a loop of their own.
- **Snow** is kept as heights in columns three pixels wide, one list for each thing it settles on (`ledge`). Pushing moves height sideways and rolls it into a ball. What lies on the ground is remembered for half an hour, so it doesn't start over on each page.
- **Rain** (`storm`) is a canvas in front of the page. The drops know the same edges as the snow (`ledge`), splash there and leave water that gathers into hanging drops. The glow of the lightning is drawn once onto a small canvas and only stretched later, because drawing it at full size held up the page for half a second.
- **Snow and rain on any theme** are options like the others (`Choice.SNOW`, `Choice.STORM`, season `weather`), off by default. `usual` turns them on for Christmas and Lich Witch. They also work with the site's own colors, where `theme` is `null`.
- **The Zone** has three pictures, and `place` puts one behind the page. `SMALL` holds each of them 32 pixels wide as text in the code. That one is there at once, blurred, until the file is, so no page begins empty.
  - **Upright screens** (`innerHeight >= innerWidth * 1.25`) get `zone/all.avif`: a part of each picture, 1290 pixels wide, below each other in heights of 235 : 215 : 235. From the left 85 % of the spare width is cut off the wheel, 62 % off the truck and 32 % off the forest. `stacked` draws them on a canvas as wide as the screen, from the top bar to the bottom one, each with an uneven edge (`edges`) that lets a little fog through. A short screen cuts some of their height, a very tall one some of their sides, and the fog stays as thin.
  - **Wide screens** get one of the three, and only that file loads. `visit` picks it: another one when the site is opened or a page loads again, the same one from page to page. The tab remembers it. The app opens each page in a web view of its own, so there the last one counts if the page was opened from the site.
  - Their strength is fixed and not worked out like for your own picture, because the contrast of text on them was measured together with the dark edge that `overPicture` puts around it. Where there is a lot to read, they stay back like any other.
- **Your own background** works with every theme and stays on the device. The app answers `/__bazaar-shell/picture_…` itself, so the request never leaves the phone. The picture is made fainter until text on it reads well.
- **Codes to share a theme** hold its name, what it is based on, colors and options, as text. `themes.js` checks every value against the options there are and leaves out the rest, so a code can't bring in an address, a style or a script.

Drawings that are not ours say where they are from and under which license, in their file and in [FEATURES.md](FEATURES.md). Don't add artwork that may not be shared. Three things in the app have no such license and are there anyway, FEATURES.md says so for each: the camel of Silk Road, the text of the Hacker Manifesto, and the game art of The Zone.

## 11. People: hide, follow, notes

### Hiding

**Places** ([Place.kt](app/src/main/java/app/bazaarshell/Place.kt)): trollbox, forum, comments and reviews, listings, private messages.

**How it is stored.** One list `hidden` with names, and for each place a list of hidden people who *still show there*: `trollbox_shown`, `forum_shown`, `comments_shown`, `listings_shown`, `messages_shown`. Exceptions instead of places, for two reasons:

- Someone hidden everywhere is on `hidden` and on no other list. If a new place comes along, they are hidden there too, without converting anything.
- Versions before 0.1.71 had only `hidden` and `listings_shown`. Their lists and backups mean the same as before.

**On the page** everything that belongs to someone you hide gets a mark, and one rule hides what is marked (`PLACES` in `browse.js`). While a page comes in, new links are looked at once before each frame is drawn. After that a `MutationObserver` looks at what arrives, which also happens before the next frame. So nobody shows up first. It used to be a rule per person and place, with `:has()`. That was slow with many names, and it wrote them down for the site to read. Two exceptions: a person's own profile stays readable, with a bar on top, and nothing about an order is ever hidden, since you could miss an address. Their trollbox messages stay hidden on those pages too.

**In alerts** the lists are asked again, for each kind.

**Following per person** works the same way: `followed` has the names, and `follow_not_listings` and `follow_not_forum` are the exceptions. The trollbox came later and is the other way around: `follow_trollbox` has the names you ticked it for (`picked` in `FOLLOWS` and `Prefs.Follow`). So nobody hears more about people they followed before, and neither an update nor an old backup changes that. Anything that comes next should do the same. How those messages are found stands [with the words](#words).

**Following and hiding** can go together: you can follow someone's listings and hide them in the trollbox. If everything they post was hidden, following brings that back, and hiding both their forum posts and listings ends following, unless you follow them in the trollbox too and still see them there (`Prefs.setFollowed`, `Prefs.setHidden`).

**What the site could find out.** It isn't told about any of this. Its code on the page can see what is hidden there, so it could tell that you hide someone whose posts are on the page you look at. It could also add a post by any name and see whether it goes away. It can't read the list: up to 0.1.106 the rules had all the names in them, and the unseen messenger was told whose texts to leave alone. Now that one is asked who wrote, and then only for the texts of the others. Other lists:

- **Flagged people, old listings, words in titles and the trollbox** never stood in a rule. What is hidden on the page shows, the words don't.
- **Notes:** the site could see whose name has an icon and which one, never the text or who else has a note.
- **People you follow** only matter for look-alike names. A warning on the page names the person it compares with, and that can be one you follow or noted.
- **In the app** our code runs among the site's, so its code could swap the functions of the browser that ours calls, and listen. Hiding is written so that the names never go through one of those. The names and words in `names.js`, `people.js`, `browse.js` and `repeats.js` are not. **The wall** (section 4) closes that: our code has browser functions of its own then, and nothing the site changes reaches it. In the extension it has always been like that.
- **What no wall can keep in** is the page itself. Both worlds see the same one, with our buttons, marks, colors and style rules in it, and what is stored on the site's address (section 16). So nothing of yours may stand there, with or without a wall.

### Words

**The list** is `searches`, one line for each row, as it was when it was only about listings. `words_not_listings`, `words_forum` and `words_trollbox` say which lines are also, or not, about what. So old settings and backups keep their meaning. In listings a word counts anywhere in the text, on the forum and in the trollbox only as a whole word.

**The trollbox in a check** ([TrollboxFeed.kt](app/src/main/java/app/bazaarshell/TrollboxFeed.kt), `trollbox()` in `background.js`). The site has no page with it, only its socket at `/ws/tb/`. A check connects, asks `fetch_messages 30 0` as `guest`, like a page does when nobody is logged in, and hangs up. When the newest message it knows is not among those, it asks on with 90 each, five times at most. The first look only learns the newest number. Android has no WebSocket client and we add no library for this, so the app has the small part of one that it needs. It checks the site's certificate, sends the same user agent as every other request, and no cookie. In the extension the browser decides about cookies. It sent none in our test, where the login cookie was `SameSite=Lax` like most are. The question itself says guest either way.

**With a page open** `repeats.js` sees messages as they come. It compares them itself and only reports hits. Both ways end in the same function, which remembers the last 60 messages it told you about (`chat_told`), so nothing alerts twice.

**People you follow in the trollbox** use that same check and that same function. There is no connection and no wake-up of their own: one look in each check serves the words, the people and the saved chat, never more often than `chat_every`.

- **The reason** for each message comes from `Trollbox.why()`, `whyTold()` in the extension: the person, then a word, or none. The names never go to a page. It only learns that there is somebody (`chat.follows`), and then hands on every new message instead of only its hits.
- **Since when:** `chat_since` holds the second you ticked it for each person. So what came before is no news, and what comes between the tick and the first check is not lost. A page only knows the minute of a message. What falls into the same minute waits for the next check, which knows the second.
- **One alert for each person** (`trollbox:by:NAME`). While it is still there, the next messages go below the ones in it, five at most.
- **Ticking it doesn't load the page again**, unlike other settings that change what a page does (`print` in `page.js`). Until the next page, the checks look there.

**The bell knows better.** A forum post that the site's own notifications list gives no alert for a word, see "One post, one alert" in section 8.

### Repeats and the saved chat

**A fingerprint** is a 53 bit number made from the lower case name and the bare letters and digits of the text (`print` in `words.js`, `WordList.print`). Both sides must give the same number, and `WordListTest.kt` checks that with numbers from the other side. Texts with fewer than 12 letters have none. Two different texts with the same number are possible in theory. With 100,000 texts the chance that it happens anywhere is about 1 in 1.8 million.

**Two tables**, in `trollbox.db` and in the IndexedDB `trollbox` of the extension: `prints` with the number as its key, the message that showed first and when that was, and `said` with the messages, only if you turned that on. Nothing else would be as cheap to ask: a lookup by key takes the same few steps in a large table as in a small one. In the extension 200 numbers of messages share one entry of `said` ([chat.js](extension/chat.js)). A browser takes about as long to read a small entry as a large one, and a search for a word nobody wrote reads them all. With an entry for each message that took over three seconds for 100,000 on the computers of GitHub.

**What keeps it light:** messages that arrive together are asked about together. While the box is closed nothing is asked, unless you save the chat or watch for words. After a page loads, only the numbers of its messages go out first, and then the few that are missing. Everything new is written in one go. What is over doesn't count from that moment on, but is only taken out once a day.

**The page waits for the answer.** New messages stay invisible until it is there, 0.8 seconds at most, or a repeat would flash up. If no answer comes they show.

### Look-alike names

[names.js](app/src/main/assets/names.js) has the list of Top Sellers from a day that is written there, and two admins who never drop off. What a page shows comes on top: `learned` are names that had a badge, `gone` are those from the list that showed without one, `met` are people from your lists of sales and purchases. It goes by the image of the badge (`badge_verified_seller.png`, `badge_verified.png`, `badge_admin…`), since the admins said that its name will change. How the admin's badge is called was guessed, which is why the two are in the code.

`bones()` turns a name into what the eye sees, `apart()` counts the letters that differ, and `like()` decides. Both the list and its limits were tried against 535 names from the forum, and one real name was marked. Before you loosen a limit, try that again.

A page can show hundreds of names, and each is compared with every name on the list. Counting letters is the slow part, so `letters()` first rules out names that have too many different ones. That changes no answer: [tests/names.mjs](tests/names.mjs) compares it with the same rules written the long way.

**Why a list at all.** Someone who installs the app today has seen no badge yet, and that is when a copied name works best. The list covers that time. After it, the app learns by itself: each page that shows a badge adds the name, each page that shows a name of the list without one takes it off. That happens on one device, for one person. Nothing is asked of the site for it, and nothing is sent, so what one app learns never reaches another. Only a new release does that. A download of the list would be quicker, but it would be one more request that says who uses the app.

**How the 126 names were found** on January 1, 2027. Everything was read as a guest, and only the image of the badge counted.

1. All 93 pages of live listings, 9,265 listings by 2,857 sellers. That gave two new names.
2. The profiles of names from the list before that had no live listing. All 115 still had the badge.
3. 286 profiles of people without a live listing. The names came from forum authors and from the Internet Archive's index of saved `/user/` pages, those saved on three or more days first. That gave nine more.

Not looked up: about 2,100 names that the archive saved on only one or two days, and 111 reviewers from a sample of profiles. The site has no list of members and no sitemap, so nobody can prove the list complete from outside.

**With each release** bring it up to date, on your own computer:

1. `python tools/top_sellers.py`. It reads the public listing pages and then the profiles in question, as a guest, one at a time with pauses, so it takes several minutes. When the site is slow or says no it stops and never tries to get around that. The same command goes on from there within a day.
2. Read `build/top-sellers/summary.md`. It says who is new, who dropped off and who could not be looked up. A name only drops off when its profile opened and showed no badge.
3. Put `build/top-sellers/sellers.txt` in place of `SELLERS` in `names.js`, and the names, their number and the date into [FEATURES.md](FEATURES.md#look-alike-names). `python tests/same.py` says when the two differ.

Top Sellers without a live listing who are not on the list yet only turn up when you name them: `python tools/top_sellers.py MORE.txt`, with a name on each line, for example the forum authors that are new since the last time.

Tested on made up pages in [its test](tests/top_sellers_test.py), which runs in every build, and once on the real site, from Windows on January 1, 2027: 93 pages with all 9,265 listings and two profiles in one go, with the same result as the look by hand.

### Judging a deal

[safety.js](app/src/main/assets/safety.js) warns in chats, counts reviews and starts a scam report. The sprout for new sellers and the switch for only Top Sellers are in [browse.js](app/src/main/assets/browse.js). All of them follow the same rules:

- **They tell, and the person decides.** No score, no verdict, no automatic block and no automatic report. A count of reviews is a number, and the text under it says that honest sellers can have such numbers too. Calling someone a scammer by mistake hurts a real person.
- **Only what the site already shows** in the open chat, on the order or on the public profile. Nothing is looked up at other services, because that would tell them who you talk to.
- **A link is judged by where it really leads,** not by how it starts: what stands before an `@` is cut off, and only the host counts.
- **Words about money for a trip** are English and have to stand close to each other (`TRAVEL`). It misses some and is wrong about others, so the bar says what people reported and not what this person does.
- **The scam report** waits in the tab's `sessionStorage` until the topic is open, goes into the box, and is posted by you or not at all.

**New sellers.** A profile only says the month someone joined. So "new" is this month and the one before. That month never changes, so it is asked once for each seller and shares that look with the one for sellers who are gone (`__bazaarShellGone`). Nobody is asked about Top Sellers and mediators.

**Photos that fit** ([listing.js](app/src/main/assets/listing.js)) changes a picked photo only when the site would refuse it. First with less quality, then smaller, until it is under 2 MB. A photo that fits stays byte for byte the same.

### Notes

Stored by the name in lower case: the text, a kind (just a note, good, careful, avoid, AI account) and the date. The kind is also an icon beside the name. The shapes differ, not only the colors, so they can be told apart without seeing color.

## 12. Forum search

The site has no forum search, so the app loads the public forum once, as a guest, and searches that copy. The words you type never leave the device.

- **Loading:** [ForumIndex.kt](app/src/main/java/app/bazaarshell/ForumIndex.kt) and [ForumWorker.kt](app/src/main/java/app/bazaarshell/ForumWorker.kt), or [copy.js](extension/copy.js). One page at a time with a pause of 350 ms. The first time takes a while and starts only when you press the button.
- **It can stop anywhere.** Titles are saved first, so they can be found at once. Then topics one by one, each marked with the number of posts that were read. The next run goes on from there, and later runs only open topics that grew.
- **Finding:** in the app a full text table of SQLite (FTS4) narrows it down to the posts that have all words, which stays quick however large the forum gets. The extension keeps the text in memory, which does the same for a few megabytes. Accents don't matter, and the start of a word is enough.
- **Ranking:** the same in both, in [ForumQuery.kt](app/src/main/java/app/bazaarshell/ForumQuery.kt) and [search.js](extension/search.js). BM25 with the usual numbers (rare words count more, repeating a word helps less and less, long posts have to try harder), plus something for words in the title and for words close together. Android's own SQLite has no FTS5 on many phones and therefore no `bm25()`, and shipping another SQLite would add megabytes, so it is done here for the posts that were found.
- **Typos:** a word that nobody wrote is replaced by the closest one that somebody did, one letter away, or two in long words, and the page says so. The app gets the list of all words from SQLite (`words`, an `fts4aux` table, added in version 2 of the database without a new download).
- **Both have to agree:** [tests/search.json](tests/search.json) has posts, questions and the expected answers. A unit test and a browser test go through the same file. Change both files together.
- **Why no search by meaning:** it needs a language model on the device or a server that sees what you type.
- **Deleted topics** go when their page says so.

## 13. Updates and the app icon

### Updates

[Updates.kt](app/src/main/java/app/bazaarshell/Updates.kt) asks GitHub once a day, unless you turn it off, and when you press the button. It opens `releases/latest` and reads the version from the address it is sent on to. GitHub's API would be cleaner, but allows only 60 questions an hour for one internet address, which people share on a VPN or Tor.

Pressing Update loads the APK from the same place straight into Android's installer. **Android only accepts it if it is signed with the same key**, which is what makes this safe. On Android 12 and newer it installs without another question once you have allowed it.

The extension in Brave can't replace its own files. Its About page has three steps for that, and it restarts by itself once the files are new. Firefox updates by itself from [firefox-updates.json](extension/firefox-updates.json).

### The app icon

The icon on your home screen is easy: 31 `activity-alias` entries in the manifest, one of them on ([AppIcon.kt](app/src/main/java/app/bazaarshell/AppIcon.kt)).

**The big coin took over an entry.** It is the icon a new install starts with, but its entry is still called `IconPirate`, because the pirate logo was the first one before it. An entry that goes away takes the icon off the home screen with it, so whoever never picked one keeps its place there and sees the new picture. The pirate logo in orange has an entry of its own now, and whoever had picked it themselves is moved there once after the update (`AppIcon.keepPicked`).

The icon on **alerts** is not. Up to about Android 15, alerts show an outline the app draws itself. Newer phones (seen on 16.1 and 17) show the icon of the installed app there, and an app can't change that while it is installed. But an app may add parts to itself, the way the Play Store delivers an app in pieces. So the app carries 31 tiny parts in `assets/icons`, each with one line in it, "app_icon is now this one", and installs the one you pick ([BuiltInIcon.kt](app/src/main/java/app/bazaarshell/BuiltInIcon.kt)). They are made and signed during the build by [IconPieces.java](buildSrc/src/main/java/IconPieces.java) and contain no code.

## 14. The browser extension

In [extension](extension), Manifest V3, for Brave, Chrome and Firefox 140 or newer.

| File | Runs where | What |
|---|---|---|
| `background.js` | background | checks, alerts, the unread count, new versions, starting the forum copy |
| `parser.js` | unseen page and site pages | reads the site's HTML |
| `reader.js`, `parser.html` | unseen page, Chromium only | takes questions from the background |
| `messenger.js` | unseen page | opens the hidden messenger |
| `frame.js` | in that messenger, Firefox only | makes sure only we get answers |
| `copy.js`, `store.js` | unseen page | copies the forum into IndexedDB |
| `page.js`, `dialogs.js` | site pages, own world | runs the page scripts, menus, windows |
| `parts.js` | background and site pages | which page scripts a page needs |
| `colors.js` | unseen page | the colors as a plain stylesheet, for JavaScript-free mode |
| `wait-dark.css`, `wait-light.css` | site pages | in that mode a page waits for its colors |
| `note.html`, `note.js` | frame in a site page | where you type a note |
| `host.js` and the files in `app/src/main/assets/settings`, `forum.*` | their own tabs | settings and forum search |
| `prefs.js`, `schedule.js`, `ui.js` (from the same folder), `news.js` | everywhere | shared rules |
| `music.js`, `sound.js` | background and unseen page | your own music |
| `push.js` | background | native notifications, section 8. Not in Firefox |
| `log.js` | everywhere, but only the background part writes | the log, section 8 |
| `signup.js` | unseen page, and `/about/` in a frame there | signs up for them. Not in Firefox |

**Made by `build.py`, not in the folder:** `data.js` (themes and options from Kotlin), the folder `page` (the page scripts), `reconnect.js`, `quiet.js`, `map.js`, `read.js`, `listen.js`, the settings page, fonts, cursors and drawings, and the final `manifest.json`.

**The unseen page.** In Chromium the background part has no `DOMParser`, so it opens `parser.html` as an *offscreen document* while there is work. In Firefox the background part is a page itself and does this alone. `Shell.firefox` tells the two apart.

**Firefox sleeps.** Its background part stops after half a minute. A call to the browser every ten seconds keeps it awake during long work, and `alarms` wake it for checks. Anything that must survive is in `chrome.storage.local` under `state_…`, never only in a variable. The same is true for Brave.

**Who may talk to the hidden messenger.** `listen.js` answers in a frame, so another page must not be able to put the messenger in a frame and ask. In Chromium the extension's address is known in advance from the key in the manifest, so `listen.js` only runs under that parent. In Firefox each installation has another address, so `frame.js`, in the extension's own world, checks it.

**The icon.** A click brings you to the site: to a tab that has it, or a new one, and if you are looking at the site already, it opens the coin menu there (`openSite`). It also looks at the account again, because the number can be old, for example after you read a message on the phone. "Clear the number" in its right click menu hides what is counted now (`state_cleared`) until there is more. It says nothing to the site.

**Typing a note** happens in a page of the extension (`note.html`) inside the site's page, so the site's code can't listen to the keys. It is the only file web pages may load.

**Not in the extension:** instant messages, auto reply, the Mark as read button, pulling down, keeping pages, the widget.

**Firefox has no** native notifications, because it gives extensions no service worker to sign up with, no buttons on alerts and no silent alerts. In quiet hours alerts wait until those are over.

## 15. What is stored, and where

**The app, in `SharedPreferences` "shell"** ([Prefs.kt](app/src/main/java/app/bazaarshell/Prefs.kt)). The extension uses the same names in `chrome.storage.local`, so one backup file fits both.

| Group | Keys |
|---|---|
| Look | `theme`, `theme_changes`, `theme_copies`, `no_photo` |
| When | `check_every`, `instant`, `by_schedule`, `schedule`, `quiet_from`, `quiet_to`, `remind_every`, `listings_every`, `forum_every`, `prices_every`, `chat_every`, `native_push`, `backup_every`, `check_after`, `keep_log` |
| Alerts | `message_detail` (0 that, 1 who, 2 what), `full_alerts`, `watchdog`, `follow_forum`, `thread_alerts`, `watch_prices`, `new_version`, `icon_on_alerts`, `show_count` (extension) |
| People | `hidden`, `trollbox_shown`, `forum_shown`, `comments_shown`, `listings_shown`, `messages_shown`, `followed`, `follow_not_listings`, `follow_not_forum`, `follow_trollbox`, `notes` |
| Watching | `searches`, `words_not_listings`, `words_forum`, `words_trollbox`, `forum_sections` |
| Safety | `look_alikes`, `chat_warnings`, `review_check`, `scam_report` |
| Trollbox | `hide_repeats`, `trollbox_words`, `chat_plain` (save the messages themselves), `chat_keep` (days, 0 is forever) |
| Pages | `hide_gone`, `hide_old`, `hide_no_photo`, `top_only`, `new_sellers`, `listing_words`, `hide_flagged`, `hide_new_listing`, `hide_stats`, `hide_banner`, `hide_featured`, `hide_categories`, `hide_buttons`, `hide_ad`, `hide_subtitles`, `hide_browse`, `heading_links`, `wide`, `tall_box`, `link_mentions`, `link_addresses`, `clear_button`, `partial_copy`, `keep_photos`, `fit_photos`, `keep_drafts`, `keep_pages`, `pull_refresh`, `reconnect`, `access`, `read_now`, `quiet_votes`, `post_links`, `forum_search`, `forum_newest`, `forum_daily`, `show_notes`, `show_people`, `show_replies`, `trollbox_full`, `trollbox_place`, `trollbox_clear`, `forum_icon`, `forum_dots`, `forum_follow`, `forum_link`, `bb_buttons`, `report_cards`, `report_page`, `report_wait`, `report_black`, `map_fix` |
| Messages | `replies`, `auto_reply`, `auto_reply_text` |
| Dev | `account_off`, `js_free`, `simple_orders`, `instant_old`, `wall` (only on this phone, not in a backup), `settings_look`, `help_clear` (how faint the question marks are), `quiet_socket`, a `tell_…` for each kind in `Prefs.TELLS`, and `keep_log` from above |
| What checks remember | `seen`, `messages_unread`, `only_hidden`, `told_chats`, `seen_listings`, `wish_prices`, `forum_seen`, `forum_new`, `forum_opened`, `forum_from`, `forum_told`, `forum_read`, `unplugged`, `chats_since`, `chat_newest`, `chat_told`, `chat_since`, `music_off`, `last_…`, `text_marks_read`, `order_marks_read` and a few more. For native notifications `push` (the address, and the keys that only fit what is sent there) and `pushes` (the counts). In the extension these begin with `state_`, `state_dot` passes the red dot on to other tabs, `state_quiet` is `only_hidden`, and `state_cleared` is what you cleared from the icon |

Keys in `Prefs.FLAGS` are on until you turn them off, all other switches are off until you turn them on. `Prefs.YOURS` is what a backup holds. `native_push` and `backup_every` are not in it, because each device has to sign up by itself. Neither are `keep_log` and `auto_reply`, so a restore never starts the log or sends replies by itself.

**A backup** ([Backup.kt](app/src/main/java/app/bazaarshell/Backup.kt)) is a readable JSON file: `{app, format: 1, settings, icon}`. Never in it: your login, the messenger's keys, or what the checks remember. Reading one tries every value first and changes nothing if one is wrong.

**Only in the extension, and only in JavaScript-free mode:** `state_sheets` holds the site's stylesheets and `state_colors` what was made of them. Both go when the mode is off.

**On the site's address in the WebView or browser**, where the site's code could read it too:

| Name | What |
|---|---|
| `__bazaarShellCss` | the finished theme colors |
| `__bazaarShellAges`, `__bazaarShellGone` | which listings are old, which sellers were not online and the month each one joined |
| `__bazaarShellNames` | who had a badge, who has none anymore, and the names on your lists of sales and purchases, which the site knows anyway |
| `__bazaarShellScam` | the first lines of a scam report, only for that tab and only until the topic is open |
| `__bazaarShellDraft:PATH`, `__bazaarShellDraftSent` | drafts |
| `__bazaarShellDraft`, `__bazaarShellReload` | what you were typing when a dropped chat loads the page again, only for that tab |
| `__bazaarShellSnow`, `__bazaarShellRain` | snow on the ground, for half an hour, and how wet the page is, for 20 minutes |
| `bazaarShellListingSent` | that a listing was just sent, only for that tab |
| `__bazaarShellGiant` | when the giant cat came last, because rarely means once an hour at most |
| `__bazaarShellTurn` | which of Solarpunk and Lunarpunk was on last, while they take turns |
| `__bazaarShellMode` | extension: that the page was loaded again to switch between light and dark, only for that tab |
| IndexedDB `bazaar-shell` | photos of a listing you are writing |

They are there because page scripts can use nothing else directly, and because it is all either public or typed into the site anyway. **Notes, people you follow, searches and replies must never go there.**

**Files of the app:** `forum.db` with the forum copy, `trollbox.db` with the [saved chat](#repeats-and-the-saved-chat), and the folder `own` with your pictures, cursors and music, like `picture_lich` or `music_matrix`. In the extension the music is in its own IndexedDB, and pictures and cursors are in `chrome.storage.local` under the same names. Pictures lose their place and date when they are saved.

## 16. For auditors: what to check

The app opens your account, so here is the short way to check the claims.

**Which addresses are contacted?** Search for `http` in `app/src/main` and `extension`. Two hosts: `xmrbazaar.com`, and `github.com` (in the extension also `api.github.com` and `raw.githubusercontent.com`) for new versions. The rest are links in comments, names of XML formats, and the address at `fcm.googleapis.com` that is given to the site for native notifications. We send nothing there ourselves. One more thing can load from elsewhere: `write.js` shows the pictures of a forum post in its preview, from the addresses you put in, and without saying which page you are on. The manifest of the extension only asks for `https://xmrbazaar.com/*`.

**Where does the login cookie go?** Only `Alerts.fetch()`, `Alerts.post()` and `MainActivity.download()` add it to a request, all only for `xmrbazaar.com`. `fetch()` follows redirects by hand and refuses any other host, `post()` follows none.

**Where do the messenger keys go?** Nowhere. Search for `prepared_private_key`: it is handed to the site's own encryption functions inside the page. `indexedDB` is only opened by us for `bazaar-shell`, `forum`, `trollbox` and `music`.

**What does the app send in your name?**

| What | When | Where in the code |
|---|---|---|
| an auto reply | only if you wrote one and turned it on | `__bazaarShellAutoReply` |
| `mark_as_read` for a chat | when you press Mark as read, and when a new message is on your screen in the open chat, unless `read_now` is off | `__bazaarShellMarkRead`, `read.js` |
| your vote or subscription | when you press the site's button for it | `press` in `browse.js` |
| turning the pages of someone's reviews | only when you press Count the reviews. It is the site's own form, so it goes out with your login | `turn` in `safety.js` |
| a report of a listing | only when you press the flag or the button for it, and after the seconds to undo. Both are off at first | `send` in `report.js` |
| the site's own "mark as read" form | only when you press Clear | `clearNotifications` in `browse.js` |
| your sign-up for its push notifications | only while native notifications are on: once, then with every backup check, or every 3 hours without one, and when you turn them off | `NativePush`, `signup.js` |
| opening the page of a notification, which the site counts as reading it | when you press Mark as read. For full details also once by itself, to find out whether it counts, unless Simple order alerts is on, see section 8 | `ReadWorker`, `Alerts.words` |

Everything else is loading pages.

**Can the site's code reach the app?** The line is deleted before the site's code runs, and only the top page may use it (`isMainFrame`). What comes in is compared with fixed words, and names with a pattern. What the site's code *can* see: that this app is in use, the storage names from section 15, which things on the page are hidden and so whose, and which names have an icon. Not the list of people you hide, see section 11.

**Can other apps reach it?** Exported are the start screen and the 31 icons that lead to it. It only opens links to `https://xmrbazaar.com`, or the app's own settings. Android's own messages, like a restart, go to receivers that are not exported. `PushReceiver` is, but only for Google Play services: it asks for a permission that nothing else can get.

**What does Google learn?** Nothing, until you turn on native notifications. Then Google Play services on the phone, or the browser's push service, knows that this app gets push, and when something is sent. What is sent is encrypted for a key that never leaves your device.

**What does each Android permission do?** Each one that isn't obvious has a comment in [AndroidManifest.xml](app/src/main/AndroidManifest.xml).

| Extension permission | Why |
|---|---|
| `storage` | your settings |
| `alarms` | the next check |
| `notifications` | alerts |
| `scripting` | our scripts on the site's pages: only those your settings need, and none in JavaScript-free mode, where it only adds a stylesheet with your colors |
| `offscreen` | reading pages (Chromium) |
| `contextMenus` | the line in the right click menu on names, and "Clear the number" on the icon |

**Is the download made from this code?** `python tools/compare.py` compares your own build with it, see section 21.

**Limits of all this.** The code was written by an AI, and nobody has reviewed it independently. Whoever holds the signing key can publish an update. The site's own code runs with full access to your account, with or without this app.

## 17. What we rely on from the site

None of this is promised by the site. When something here breaks after a change of the site, look here first.

| What | Used for |
|---|---|
| `.header`, `.header-nav-link-messages`, `.header-nav-link-notifications`, `.header-nav-link-login`, `.icon-unread`, `.unread-badge`, `.header-notifications li a` | every alert, the unread count |
| the site's sentences in the notifications, like `New order #… for …` | the words of alerts (`News.kt`). An unknown sentence is shown as it is |
| `.order-page-…`, `.view-order-status-…`, `/my-sales/`, `/my-purchases/`, `.review` | full details in alerts |
| `/rss`, `/wishlist/NAME/`, `.listings-product`, `.listings-boosted` | watching listings and prices |
| `/search/?action=search_listings&sort_by_form=new…`, `Published on:`, `Last online:`, `Member since` | old listings, sellers who are gone, new sellers |
| the images `badge_verified_seller`, `badge_verified`, `badge_warning` | look-alike names, only Top Sellers, flagged people |
| `.review-header`, `(Member since …)` in `.review-date`, the form with the page numbers under the reviews | counting reviews |
| `#messages_container`, `.msg-mine`, `#messages_convo_username`, `#messages_convo_badges` | warnings in chats |
| `.order-page-header`, `/forum/topic/51/` and its `#content` | the scam report |
| `/forum/`, `.forum-category`, `.forum-topic`, `.forum-post[id^=post_]`, `.forum-mention` | forum search, followed people, links on names |
| `.trollbox-…`, `.comment`, `.msg-convo`, links to `/user/NAME/` | hiding, notes |
| `.forum-post-rating`, `.forum-post-id`, `.view-listing-upvotes`, forms with an `action` field | votes, subscriptions, links on post numbers |
| functions and variables of the messenger: `messenger_globals`, `message_store`, `websocket_connect`, `websocket_send_message`, `action_…`, `pgp_…`, `trollbox_…` | reconnecting, who wrote, auto reply, the red dot |
| `#trollbox_messages`, `.trollbox-message` with `data-msg-id`, `.trollbox-mine` | repeats, words and the saved chat |
| sockets at `/ws/msg/` and `/ws/tb/`, commands `fetch_convos_list`, `fetch_messages`, `mark_as_read` | the same |
| the cookie `dark_mode` | light or dark |
| `/css/messenger.css`, and the stylesheets that the homepage and the forum link to | colors in JavaScript-free mode |
| `pwa_globals` on `/about/`, `POST /api/push`, the key in `/service-worker.js` | native notifications. If the site gets a new key, `SITE_KEY` has to change in `NativePush.kt` and `push.js` |
| `.forum-group`, `.forum-category-title a`, `.forum-topics`, topic numbers that only grow | Follow buttons, red dots, new threads |
| `a.forum-new-topic-button`, `.button` | the Follow button of a section stands before it and has its classes, so it always looks like it. So do Search the forum and Count the reviews. Follow and Hide are in a closed root that the site's rules don't reach, so `asOnTheSite()` in `people.js` reads the values off a button that is never shown |
| `/report-listing/ID/`, its reasons and its form | reporting a listing |
| `/img/listings/default_thumb.jpeg`, `.listings-product-label` | listings without a photo |
| `JSON.parse('` in the script of `/map/` | the map |
| `.homepage-listings-group-cats`, `.listings-gallery-title`, `.listings-gallery-subtitle`, `.homepage-subcategories-icons` | parts of the homepage |

**How it fails:** quietly, and without guessing. An unknown header stops alerts and says so. A page that can't be read is skipped. Hiding old listings stops when the search page looks different.

## 18. Being gentle with the site

It is a small site, and it is not ours.

- No check more often than every 5 minutes. Watching things starts at 15, wishlists at 60, and following is set to once a day at first.
- Forum pages one at a time with a pause of 350 ms. The full copy is loaded once, and only if you ask for it.
- Sellers are looked up at most four at a time, only for listings close to the screen, and the answer counts for 5 to 14 days. The month someone joined is asked once.
- Reviews are read one page after the other with a pause, at most ten, and only when you press the button.
- The trollbox is asked for 30 messages every hour at first, in one short connection.
- Listing ages take a few search pages once. After that the RSS feed is enough, at most once a minute.
- With native notifications the account is looked at once an hour instead of every few minutes, and once after each visit.
- In JavaScript-free mode, two pages and the site's stylesheets once a day, for the colors.
- After an error it waits longer each time instead of trying again at once.
- Pages that need no login are read as a guest.

**The tests too.** Every build runs on a pretend site and asks xmrbazaar.com nothing, except for the site's own messenger scripts, which are fetched once and then kept. Only the button **the real site** goes there, and only when somebody presses it. It reads as a guest, one test at a time on one phone at a time, with pauses of 20 to 60 seconds between tests and 1 to 5 before each page, and keeps the pages' pictures and scripts between tests. There is a limit of 260 pages and 5,000 requests for each phone. The first refusal (403, 429), error of the site, question for a human or answer over 15 seconds ends it for all phones, and nothing tries again.

Please keep it that way. If the site ever says no, respect it.

## 19. Traps that cost us time

**Android**

- **A foreground service that is stopped while its start is still on the way crashes the app.** `FastCheckService` stops itself by the number of the start instead (`unwanted`, `held`).
- **An app can get an alarm or a check after an update without having been opened.** Nothing may rely on `MainActivity` having run, like notification channels.
- **A tap goes to the nearest thing that listens for one.** The site listens on the whole bar of the trollbox, not on its X, so taps on the X went to our button beside it. Buttons next to the site's need room and a listener of their own.
- **Messages from the app reach a page as a plain object**, not as a real `MessageEvent`. Only read `data`.
- **The icon part for alerts** has to be marked by Android version. Marked by screen size it is ignored. Android takes one silent change every 30 seconds, and alerts must be gone for about four seconds or they keep the old icon.
- **A button row in a dialog** lines up by text and pushes buttons with a margin out of view. `Sheet.kt` turns that off.
- **A grid with an odd number of theme cards** once hid the last one.

**Speed**

- **Reading `offsetParent`, a size or a position while a page is being set up** makes the browser lay out all of it at once, and again after the next change. Use `checkVisibility()` to see whether something shows, and read places together, as `addFlags()` in `report.js` does.
- **Watching a page for changes costs next to nothing, looking through all of it each time does.** One shared watcher for all features was measured and would save nothing.

**The site**

- **Mentions come in two kinds:** typed `@name`, and the site's own `<span class="forum-mention">name</span>`, whose @ is drawn by CSS. Searching the text for @ finds only the first.
- **Some people show no time when they were last online.** They stay visible.
- **A deleted post moves all later ones up**, so places in a topic shift. The number of a post only ever grows. Compare numbers.
- **Its links in a box may not be wider than the box, padding included.** With room around them for a finger, post numbers from #1000 on broke into two lines.
- **When you are logged out, `/wishlist/NAME/` answers with all listings.** `Wishlist.parse` looks for the heading first.
- **Boosted listings are out of order** in the newest first search, so their age is unknown.

**Browsers**

- **After an update, old page scripts live on in open tabs** and can't reach the new extension. `page.js` tells you to reload, or does it if you typed nothing.
- **Brave refuses push until you allow it.** `subscribe` fails with "push service error" while "Use Google services for push messaging" is off in its privacy settings, and it needs a restart after that.
- **`userVisibleOnly: false`** lets a push stay silent when there is nothing to show. Not every browser takes it, so there is a second try with `true`.
- **Firefox starts the new version in open tabs as well**, on pages the old one has already changed.
- **Mozilla writes `manifest.json` anew without the last line break.** `build.py` does the same, so the files can be compared.
- **A zip comes out differently** with each version of the compression library. `build.py` stores files uncompressed, with a fixed date and order.
- **An update by a click only works** if GitHub serves the xpi as `application/x-xpinstall`, which has to be said when it is uploaded.

**Tests**

- Test browsers show real notifications on your computer. The tests mute them.
- Emulated phones run most scenes at a few frames a second, since they have no graphics chip. That says nothing about a real one.
- Reading the screen with `uiautomator` hangs while a snow storm is on the page.

## 20. How to add something

**Everything new comes with its test, in the same commit.** Which kind of test fits, and how to write it, is in [tests/README.md](tests/README.md#a-test-for-something-new). Then break the new thing on purpose and see the test fail. `tests/same.py` runs in every build and fails when a switch has no test, when the app and the extension start a switch differently, or when a feature has no row in the table of tests.

**A setting**

1. `Prefs.kt`: a property with its key. On by default means adding the key to `FLAGS`. Add it to `YOURS` so backups have it.
2. `settings/prefs.js`: the same key in `FLAGS`, `SWITCHES`, `NUMBERS` or `TEXTS`.
3. `settings/list.js`: one line on the page it belongs to, with a title, a short line and the full text. Say what it does, where you see it, and what it costs. The app, both browsers, the search and all looks get it from there.
4. If a page script needs it: `pageScripts()` in `MainActivity.kt`, `made()` in `parts.js`, and the list at the top of that script. If the script only works with the setting on, also its line in `Shell.PARTS` and in the list of files in `pageScripts()`.
5. If nobody has tried it for real: `untested: true` on that line.
6. If it does something with the account: add it to `ACCOUNT` in `prefs.js` and make it ask for `account_off` in the app, see section 8.
7. Its test: one line in `ON_PAGES` in `tests/brave/switches.py` if it changes a page.
8. `FEATURES.md`: why, how, what was tested. This document, if it changes how things work. A row in the table in `tests/README.md`.

**A color scheme:** one line in `ShellTheme.kt`. `tests/brave/themes.py` opens every scheme on each kind of page, in the colors it should have and with enough contrast. Look at a listing, the forum and a chat yourself as well.

**A scene:** the prefix in `ShellTheme.season`, an `art-NAME.js` like the newer ones, its options in `Look.kt` with the season's name, a cursor in `assets/cursors`, and its hand in `HANDS` in `season.js`. Try it with animations turned off in Android, behind a chat with the keyboard open, and on a slow phone. Artwork needs a license that allows sharing. The tests open it with every option. Whether it is beautiful, and light enough for an old computer, is for a person.

**A place to hide people in:** an entry in `Place.kt` and `PLACES` in `settings/prefs.js`, its CSS in `browse.js`, and every alert that shows something from there. Nothing needs converting, see section 11. Its test goes into `tests/brave/hiding.py`, for the page and the alert.

**A kind of alert:** read it in a parser with a unit test, add it to `Alerts.check()` and to `look()` in `background.js`, its words to both News files. The first check may only learn. Hidden people must not alert. Its test in `tests/brave/alerts.py` and `tests/phone/alerts.py` has to show four things: it comes once, it does not come for a hidden person, nothing comes on the first check, and the tap opens the right page.

**An app icon:** the picture as `mipmap/ic_launcher_NAME`, an `activity-alias`, an entry in `AppIcon.kt`. Its part for alerts is made by the build. `tests/same.py` checks that the picture and the entry are there.

**Things to leave alone:** the names of storage keys, the application id, the extension's key in the manifest, the Firefox id, the `__bazaarShell` names. Existing installs depend on them.

**Style.** Comments say *why*, and what would go wrong otherwise. What a line does should be clear from the code. Texts for people are plain English, with "hide" rather than block or mute, and without promises.

## 21. Build, test, release

### Build

```
python extension/build.py 0.1.106                                   # Brave, Chrome and Firefox, into build/
GITHUB_RUN_NUMBER=106 gradle testReleaseUnitTest assembleRelease    # the app, JDK 17, Gradle 8.11
```

The number of the GitHub build is the last part of the version, and the version code. Without the signing secrets the app gets a throwaway key.

**The same code gives the same files.** That is why nothing may depend on the time, the commit or chance. In `build.gradle.kts` Google's encrypted list of libraries (`dependenciesInfo`) and the commit id (`vcsInfo`) are off.

### Test

The idea: **a person should only have to try what a machine can't judge.** So every feature has a test that says right or wrong by itself, and all of them run in every build. [tests/README.md](tests/README.md#every-feature-and-its-test) has the list, with what is left for a hand.

**One run builds and tests.** [build.yml](.github/workflows/build.yml) runs on every push to `main`, for every pull request, and by hand for a branch:

```
apk             unit tests, then the signed app
extension       both packages, tests/same.py, tests/top_sellers_test.py
browser         the extension in Chrome for Testing, in five parts side by side
scripts         the site's own messenger scripts, for the pretend site
phones          test versions of the app on emulated Android phones
everything is green     green only if all of the above are
```

A pull request from someone else gets no secrets: its app has a throwaway key. Some choices behind it:

- **A pretend site** ([tests/standin.py](tests/standin.py), [tests/brave/made_up.py](tests/brave/made_up.py)) instead of the real one. It has orders, chats and alerts without an account, it is the same every time, and no build bothers the site. Its weakness is that it doesn't change when xmrbazaar.com does. That is what the button for the real site is for.
- **The phone tests first only wrote down what they saw,** and a person read it. [judge.py](tests/phone/judge.py) reads it now, with what has to be there and what must not in [expected.txt](tests/phone/expected.txt). The newer ones check as they go.
- **No test tries again when it fails.** A test that only sometimes works hides real mistakes. It gets repaired or thrown out.
- **Waiting for something, with a limit,** and never just sleeping and hoping. Test machines are slow.

| What | How | Covers |
|---|---|---|
| unit tests | in every build | reading the site, hours, words of alerts, places, versions |
| [tests/same.py](tests/same.py) | in every build | that app, extension, backup, documents and tests know the same things |
| [tests/brave](tests/brave) | in every build in Chrome for Testing, on your PC in Brave or Firefox with an empty profile | the extension and all page scripts |
| [tests/phone](tests/phone) | in every build on the pretend site, more with **phone tests by hand** | the app on emulated Android phones |
| [tests/phone/real.py](tests/phone/real.py) | the button **the real site** | whether xmrbazaar.com is still built the way the code expects |
| [tests/standin.py](tests/standin.py), [tests/webpush.py](tests/webpush.py) | used by both | a pretend site with made up people that runs the real messenger scripts |

No test logs in to the real site or sends anything there. That means nothing here proves that a feature works with a real account. The README says what was tried by hand.

### Release

While you work, a small change only needs the tests it touches, which the [table of tests](tests/README.md#every-feature-and-its-test) names for each feature. The full round runs once before a release, in the build of step 1. When something in it fails, fix it and try those tests by hand first.

1. Put the change on a branch and run **build** there, once everything that belongs to it is finished. Its number becomes the version. **All of it has to be green.** When something is red, find every cause before the next run.
2. Run **the real site** on that branch, once, and look at its overview.
3. Install the files of that build, not another one, and try what the last column of the [table of tests](tests/README.md#every-feature-and-its-test) says about the things that changed.
4. Run **sign for Firefox** with the same version. Mozilla signs each version number once, which took a few minutes so far. Compare the result with your own build (`tools/compare.py`).
5. Move the branch to `main`. Only documents and tests may change between the build and the tag.
6. Make a release `v0.1.NN-alpha` as a draft with `xmrbazaar-shell.apk`, `xmrbazaar-shell-brave.zip` and `xmrbazaar-shell-firefox.xpi`, the last one uploaded as `application/x-xpinstall`. The names are fixed, because the app looks for them. Publish it as the latest release. **Installed copies notice it within a day.**
7. Add version, link and hash to `extension/firefox-updates.json` on `main`. Without that, Firefox updates nobody.
8. Run **verify a release**. It builds the version again on other systems and compares it with what people download.

Commits that only change documents have `[skip ci]` in their message.

### Secrets of the repository

`SIGNING_KEY` (a PKCS12 file in base64) and `SIGNING_PASSWORD` for the app, `MOZILLA_KEY` and `MOZILLA_SECRET` for Firefox. **Without the signing key nobody can update an installed app**, so keep a copy of it somewhere safe.

## 22. Taking it over

The code is under the [MIT license](LICENSE). The site's logo and the drawings listed in FEATURES.md have their own terms.

**In a fork with your own keys** Android sees another app. People have to uninstall the old one and install yours, and need their messenger recovery code. Or give yours its own id, so both can be installed. Change these:

| What | Where |
|---|---|
| application id | `applicationId` and the icon task in `app/build.gradle.kts`, `AppIcon.kt`, `shortcuts.xml` |
| where new versions come from | `RELEASES` in `Updates.kt` and in `background.js`, the links in `settings/list.js` and `extension/host.js` |
| the extension in Brave and Chrome | `key` and `homepage_url` in `manifest.json` |
| the extension in Firefox | `id` and `update_url` in `build.py`, `ADDON` in `tools/signed.py`, `firefox-updates.json` |
| the repository in the checks | `.github/workflows/verify.yml` |

A search for `SoulReaver-SS`, `soulreaver-ss` and `"app.bazaarshell` finds all of them, those in the tests included.

**Where to begin reading:** `MainActivity.pageScripts()` and `heard()`, then `browse.js`, then `Alerts.check()`, then `listen.js`. That is most of what matters.

## 23. Known problems and open points

- **The first typo costs a moment.** The extension has to go through all words of the forum once for that.
- **Never tried with a real account:** what the settings mark with "Automated tests only". Whoever sees one of these work for real can take the mark away (`untested` in `settings/list.js`, FEATURES.md, README.md).
- **Native notifications are an experiment.** Pushes about real messages have arrived in Brave, but only four so far, and none on a real phone. Why not is the main open question, see section 8. Also open are orders, and whether it stays reliable for days. The greeting that the site sends at every sign-up is not counted since 0.1.98. If the counts in the settings stay good without it, native notifications could be on from the start. If the site repairs its service worker, a browser with both shows two notifications.
- **Staying connected for instant messages** has a new way that was never tried on a phone that really sleeps, see [section 9](#9-who-wrote-and-what-the-unseen-messenger). If the log of a few nights says it is the better one, `instant_old` and the old way can go.
- **The wall** in the app has only run on an emulated phone, and its API is from 2026. It is on from the start, and `WALL` in `Prefs.kt` turns that around if it makes trouble. Once web views up to 145 are gone, the other way can go.
- **Colors in JavaScript-free mode** were only compared on made up pages, with a small part of the site's rules. On the real site look for spots that keep their old color, above all in the messenger, on orders and on the map.
- **JavaScript.** There could be less of it, see [section 6](#how-much-javascript-and-what-could-go).
- **Comments on listings by people you follow** don't alert, only listings, forum posts and trollbox messages. The site has no page with someone's comments.
- **The app's own connection to the trollbox** has been tried with a pretend server in unit tests, and not yet with the real one.
- **The camel** of Silk Road is that marketplace's logo. Nobody knows who holds the rights to it.
- **Android 11 and older:** updating asks each time, and the app can't change the icon Android has for it.
- **From 2027 on** Google wants developers of apps outside its store to register. The README says what that means for installing this one. The app is not registered.
- **The names in the code** are still from an earlier name of the project, Bazaar Shell.
- **Not reviewed** by anyone independent so far.
