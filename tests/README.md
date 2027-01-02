# Tests

These are the scripts behind [What was tested, and how](../README.md#what-was-tested-and-how). Why they are built like this, and what has to be green before a release, is in [DESIGN.md](../DESIGN.md#21-build-test-release).

None of them logs in to XmrBazaar or sends anything there. Accounts, messages, orders and listings are made up. They come from a pretend site on the same machine, built like the real one.

- [What runs when](#what-runs-when)
- [In a browser](#in-a-browser)
- [On emulated phones](#on-emulated-phones)
- [On the real site](#on-the-real-site)
- [A test for something new](#a-test-for-something-new)
- [Every feature and its test](#every-feature-and-its-test)

## What runs when

| When | What | Right or wrong |
|---|---|---|
| in every [build](../.github/workflows/build.yml) | unit tests, [same.py](same.py), [top_sellers_test.py](top_sellers_test.py), [the browser tests](brave/all.py), and the phone tests on the pretend site | says so by itself, and the run is red when anything is wrong |
| by hand, **phone tests by hand** | real pushes through Google, pictures for the docs, and what somebody has to look at | partly |
| by hand, **the real site** | whether the pages of xmrbazaar.com are still built the way the code expects | says so, with an overview of pictures |
| on your own PC | the same browser tests, also in Firefox | says so by itself |

**After a small change** run only the tests it touches. [The table below](#every-feature-and-its-test) names them for each feature, and `all.py` takes those names, like `python tests/brave/all.py everyday,chat`. The full round is for once before a release.

You can run all of it in your own copy: fork the repository and open **Actions**.

- [same.py](same.py) compares the app with the extension: every switch starts the same way in both and is part of a backup, all icons are there, the list in FEATURES is the one in the code, and every feature stands in [the table below](#every-feature-and-its-test).
- [loading.mjs](loading.mjs) looks which scripts a page of the site gets: for every theme, every switch by itself, every kind of page, JavaScript-free mode, and after an update, a restart and a browser that forgot everything. It runs the extension's background part with a stand-in for the browser, and has a limit for the size. By hand: `python extension/build.py`, then `node tests/loading.mjs`.
- [names.mjs](names.mjs) gives [names.js](../app/src/main/assets/names.js) 3,000 made up names and checks who gets the warning about look-alikes. By hand: `node tests/names.mjs`.
- [links.mjs](links.mjs) gives [links.js](../app/src/main/assets/links.js) texts with and without web addresses, nasty ones among them, and checks what becomes a link and where it leads. By hand: `node tests/links.mjs`.
- [instant.mjs](instant.mjs) runs [listen.js](../app/src/main/assets/listen.js) with a made up connection and checks that it asks the site for a sign of life, tells the app about the answer only after every message, and sends nothing else. By hand: `node tests/instant.mjs`.
- [messenger.mjs](messenger.mjs) plays the site's messenger that the alerts ask unseen: who wrote and what, and that nobody you hide is named to it. By hand: `node tests/messenger.mjs`.
- The unit tests are in [app/src/test](../app/src/test/java/app/bazaarshell). By hand: `gradle testReleaseUnitTest`.

## In a browser

You need Python 3.10 or newer, `openssl`, `pip install websockets`, and Brave or [Chrome for Testing](https://googlechromelabs.github.io/chrome-for-testing/). The Chrome that people install no longer loads an extension from a folder. The tests start a browser of their own without a window and with an empty profile, so yours is left alone.

    python extension/build.py
    python tests/brave/all.py

That runs all of them, three at a time, and ends with the number of checks and what failed. `python tests/brave/all.py words bell` runs those with a word in their name, `python tests/brave/all.py 1/4` the first quarter, and `BROWSER` is the program file of the browser if it is not found by itself. What each test wrote is in `tests/brave/out/log`.

One alone, for looking closer:

    cd tests/brave
    PAGES=made_up python chat.py words

- Each test says at its top what it looks at, and which parts it has. Lines start with `ok` or `FAIL`. The exit code is 1 when something failed, and also when the extension had an error that nothing caught.
- `PAGES=made_up` takes the pages of [site_pages.py](brave/site_pages.py), which need nothing from the site. Without it, `python tests/brave/pages.py` first fetches a few public pages once. They are not in this repository, because other people wrote them.
- `LIMIT=300` gives a slow machine more time. Two at once need different ports: `PORT=8444`.
- `all.py messenger` are the ones about chats. They run the site's own messenger scripts against a made up server. `python tests/standin.py fetch` gets those scripts from the site once, with pauses, into `tests/cache`.
- `push.py` and `native_log.py` are about native notifications. No real push is sent, the test plays the part of the push service. `PUSH=off` is a browser that doesn't allow them.
- Not part of `all.py`: `presents.py` and `additions.py speed`, which measure or take pictures, and `update.py`, which replaces the extension's own files while it runs.

**In Firefox** 140 or newer: `BROWSER=firefox python alerts.py`, with `FIREFOX` for its program file. `version.py`, `update.py`, `push.py` and `native_log.py` are not for Firefox. `version_firefox.py`, `sleep.py forum` and `sleep.py alarm` are only for it. `signed.py FILE` installs a file that Mozilla signed, the way people do, and looks for it again after a restart. `live.py FILE PART` tries that file on the real site as a guest, where PART is `look`, `people`, `old`, `troll` or `forum`. `update_firefox.py OLD.xpi NEW` installs an older signed file and lets Firefox update it from GitHub.

## On emulated phones

Each test has a phone of its own, an emulator that GitHub starts for it. [build.sh](phone/build.sh) makes versions of the app that only know the pretend site, [standin.py](standin.py).

- The tests write what they see into `shots/log.txt` and take pictures. You find both at the bottom of the finished run.
- [judge.py](phone/judge.py) compares that with [expected.txt](phone/expected.txt): `+` has to be there, `-` must not be, for each step of the test. A crash, an error, or a button that was not found is always wrong.
- Newer tests like [features.py](phone/features.py) judge by themselves with `ok()`.
- The list of every build is in [build.yml](../.github/workflows/build.yml). An entry like `alerts taps 35 test` is the file, the part, the Android version and the version of the app. `test` only knows the pretend site, `published` starts with the latest release and puts the app of the same run over it, `app` is for the real site.
- **phone tests by hand** has three sets, `pushes`, `looks` and `pictures`, or you name single ones: `"alerts taps 31 test", "features chat 36.1 test"`.

On your own machine: `build.sh` changes the code in place, so use a copy. Start an emulator without the Play Store, run `python tests/standin.py`, copy `apks/test.apk` to `app-release.apk`, run `python tests/phone/alerts.py taps`, and then `python tests/phone/judge.py alerts taps`.

## On the real site

The workflow **the real site** is one button for all of it, started only by hand. [real.py](phone/real.py) runs the `live` and `fonts` tests with the app as people get it, as a guest who only reads:

- one test at a time on one phone at a time, with pauses of varying length between tests and pages,
- pictures and scripts that one test loaded stay on that phone for the next ones,
- every page counts with all it loads, and there is a limit for each phone: 260 pages and 5,000 requests,
- the first page that is refused, fails on the site's side, takes over 15 seconds or asks for proof that a person is there ends the run for all phones. Nothing tries again or looks for a way around.

What a check of the app asks by itself, like the forum search or the trollbox, comes at the app's own slow pace and is not in that count. At the end is an overview with every test, what went wrong, and all pictures on one page. It says whether the site or the app was the reason.

`live chat` reads the real trollbox with the app's own connection and writes nothing there. `fonts` puts every font on each kind of page at every text size, on a phone and as wide as a PC, and says what wraps, sticks out, is cut off or moves.

## A test for something new

A new feature comes with its test, in the same commit.

1. A switch that changes a page: one line in `ON_PAGES` in [switches.py](brave/switches.py), with its key, a page, and some JavaScript that is true while it is on. It gets tried on, off, and on again. `same.py` fails when a switch has no line.
2. Anything else in the browser: a part in the file it belongs to, or a new file with a line in `TESTS` in [all.py](brave/all.py). Print `ok   what it is` or `FAIL what it is`. Make pages with [made_up.py](brave/made_up.py).
3. Anything only the app has: a step in [features.py](phone/features.py), or a step in another file with its lines in `expected.txt`.
4. Rules without a page, like which alert comes when: a unit test.
5. Break the feature on purpose and run the test. If it stays green, it tests nothing.
6. Wait for a thing to happen, with a limit, instead of sleeping for a fixed time. A test that only sometimes fails is worse than none.
7. A row in the table below. `same.py` fails without one.

## Every feature and its test

Names with a part are in [brave](brave) for the browser and in [phone](phone) for phones. Where it says "real site", only that button tries it on a phone. The last column is what no test can judge, or what never ran by itself.

| Feature | In a browser | On a phone | Left for a hand |
|---|---|---|---|
| [Notifications that arrive](../FEATURES.md#notifications-that-arrive) | `alerts.py` | `alerts alerts`, `alerts taps`, `alerts stacks` | how soon they come on your own phone, asleep for hours |
| [Native notifications](../FEATURES.md#native-notifications) | `push.py` | `native push`, by hand | on a real account, over days |
| [The log](../FEATURES.md#the-log) | `additions.py log`, `native_log.py` | `features` ends each part with a look at it, `native log` by hand |  |
| [Alerts that say who and what](../FEATURES.md#alerts-that-say-who-and-what) | `details.py` | `alerts alerts`, `alerts modes`, `alerts say` | with a real account |
| [Alert speed by the hour](../FEATURES.md#alert-speed-by-the-hour) | `alerts.py`, `settings.py save` | unit tests |  |
| [Buttons on alerts](../FEATURES.md#buttons-on-alerts) |  | `alerts alerts`, `alerts modes` |  |
| [Tell me when alerts stop](../FEATURES.md#tell-me-when-alerts-stop) | `alerts.py`, when you are logged out | unit tests for the timing | the alert about a phone that stopped the checks |
| [Check for updates](../FEATURES.md#check-for-updates) | `version.py` | `update silent`, `update ask`, and `update published`: this build over the version people have now, with all its settings |  |
| [Instant messages](../FEATURES.md#instant-messages) | `../instant.mjs` | `alerts instant`, and `alerts asleep` in Android's deep sleep, both with each way of staying connected | battery use, and whether the connection holds while a real phone sleeps for hours, once with each way |
| [Auto reply](../FEATURES.md#auto-reply) |  | unit tests for its rules | everything else, because it writes to real people |
| [Words you watch for](../FEATURES.md#words-you-watch-for) | `chat.py alerts`, `additions.py words` | `features chat` |  |
| [Follow people](../FEATURES.md#follow-people) | `alerts.py`, `everyday.py follow`, `chat.py people`, `additions.py small` | `features chat`, real site: `live follow` |  |
| [New forum threads](../FEATURES.md#new-forum-threads) | `alerts.py`, `everyday.py forum` | unit tests |  |
| [Price drops on your wishlist](../FEATURES.md#price-drops-on-your-wishlist) | `alerts.py` | unit tests | with a real account |
| [Home screen widget](../FEATURES.md#home-screen-widget) |  |  | all of it |
| [Reconnect](../FEATURES.md#reconnect) | `reconnect.py`, `messenger.py` |  | a phone that loses its network |
| [The red dot](../FEATURES.md#the-red-dot) | `who.py`, `read.py`, `additions.py bell` | `alerts who`, `chats read` |  |
| [Fullscreen trollbox](../FEATURES.md#fullscreen-trollbox) | `trollbox.py` | real site: `live tabs`, `live troll` |  |
| [Trollbox where you want it](../FEATURES.md#trollbox-where-you-want-it) | `chat.py box`, `additions.py trollbox` | `features pages` |  |
| [Hide repeats and words in the trollbox](../FEATURES.md#hide-repeats-and-words-in-the-trollbox) | `chat.py words`, `chat.py repeats` | `features pages` |  |
| [The saved trollbox chat](../FEATURES.md#the-saved-trollbox-chat) | `chat.py saved` | `features chat`, with 100,000 messages |  |
| [Names for screen readers](../FEATURES.md#names-for-screen-readers) | `switches.py` |  | with TalkBack |
| [Saved replies](../FEATURES.md#saved-replies) | `messenger.py`, `switches.py` |  |  |
| [Save the key backup](../FEATURES.md#save-the-key-backup) |  | `features pages` | with your real keys |
| [Hide people](../FEATURES.md#hide-people) | `hiding.py`, `who.py`, `../messenger.mjs` | `alerts who`. Real site: `live hide` |  |
| [Buttons on profiles](../FEATURES.md#buttons-on-profiles) | `page.py`, `everyday.py follow` | real site: `live people` |  |
| [Private notes](../FEATURES.md#private-notes) | `notes.py` | real site: `live people` |  |
| [Look-alike names](../FEATURES.md#look-alike-names) | `additions.py sellers`, `../names.mjs` | `features pages`. Real site: `live safe` |  |
| [Warnings in chats](../FEATURES.md#warnings-in-chats) | `additions.py deals` | `features pages` |  |
| [Count the reviews](../FEATURES.md#count-the-reviews) | `additions.py sellers`, `switches.py` | real site: `live safe` |  |
| [Report a scam](../FEATURES.md#report-a-scam) | `additions.py deals` | `features pages` |  |
| [Hide comments from flagged people](../FEATURES.md#hide-comments-from-flagged-people) | `switches.py` |  |  |
| [Hide sellers gone for 30 days](../FEATURES.md#hide-sellers-gone-for-30-days) | `switches.py` |  |  |
| [Hide listings older than 30 days](../FEATURES.md#hide-listings-older-than-30-days) | `switches.py` | real site: `live hide` |  |
| [Hide listings without a photo](../FEATURES.md#hide-listings-without-a-photo) | `switches.py` |  |  |
| [Hide listings by words](../FEATURES.md#hide-listings-by-words) | `chat.py words`, `additions.py words` | `features pages` |  |
| [New sellers](../FEATURES.md#new-sellers) | `additions.py sellers` | `features pages`. Real site: `live safe` |  |
| [Only Top Sellers](../FEATURES.md#only-top-sellers) | `additions.py sellers` | `features pages`. Real site: `live safe` |  |
| [Forum icon and red dots](../FEATURES.md#forum-icon-and-red-dots) | `everyday.py forum` | `features pages`, `features wall` |  |
| [Forum search](../FEATURES.md#forum-search) | `search.py` | unit tests. Real site: `live forum`, `live search` |  |
| [Linked @mentions](../FEATURES.md#linked-mentions) | `page.py`, `chat.py links` | `features pages`, real site: `live people` |  |
| [Links for web addresses](../FEATURES.md#links-for-web-addresses) | `chat.py links`, `../links.mjs` | `features pages` |  |
| [Votes and subscriptions in place](../FEATURES.md#votes-and-subscriptions-in-place) | `votes.py` |  | with a real account |
| [Links on post numbers](../FEATURES.md#links-on-post-numbers) | `votes.py`, `parts.py` | real site: `live extras` |  |
| [Clear notifications](../FEATURES.md#clear-notifications) | `switches.py` |  | with a real account |
| [Copy part of an order note](../FEATURES.md#copy-part-of-an-order-note) | `switches.py` |  |  |
| [Hide parts of the homepage](../FEATURES.md#hide-parts-of-the-homepage) | `switches.py`, `parts.py`, `additions.py small` | real site: `live dev` |  |
| [Drawings for listings without a photo](../FEATURES.md#drawings-for-listings-without-a-photo) | `dev.py` | real site: `live dev` |  |
| [Report a listing with one click](../FEATURES.md#report-a-listing-with-one-click) | `everyday.py report` |  | never on the real site |
| [The Monero Map](../FEATURES.md#the-monero-map) | `everyday.py map` |  |  |
| [Instant back](../FEATURES.md#instant-back) |  | real site: `live tabs` |  |
| [Pull down to refresh](../FEATURES.md#pull-down-to-refresh) |  | real site: `live tabs` |  |
| [When a page does not load](../FEATURES.md#when-a-page-does-not-load) |  | real site: `live added` |  |
| [Keep listing photos](../FEATURES.md#keep-listing-photos) | `switches.py` |  | a real listing |
| [Photos that fit](../FEATURES.md#photos-that-fit) | `additions.py deals`, `switches.py` |  | a photo from your phone |
| [Drafts](../FEATURES.md#drafts) | `drafts.py`, `switches.py` |  |  |
| [Bigger writing box](../FEATURES.md#bigger-writing-box) | `parts.py`, `switches.py` |  |  |
| [Buttons for BBCode](../FEATURES.md#buttons-for-bbcode) | `everyday.py write` |  |  |
| [Themes](../FEATURES.md#themes) | `themes.py`: every theme on ten kinds of page, every option, and `themes.py paper`, whether the paper cat is in view with nothing over it on the homepage, searches, listings, profiles and the forum, and says its line when the mouse is on its hole. `additions.py rest`: the pictures of The Zone | `features looks`. Real site: `live new`, `live scenes` | whether it looks good |
| [Your own picture, fonts and music](../FEATURES.md#your-own-picture-fonts-and-music) | `picture.py`, `additions.py fonts`, `switches.py` | real site: `live picture`, `live added`, `fonts` | the sound |
| [Share a theme](../FEATURES.md#share-a-theme) | `everyday.py look` |  |  |
| [Snow and rain](../FEATURES.md#snow-and-rain) | `dev.py` | real site: `live snow`, `live weather` | whether it runs smoothly on your phone |
| [App icons](../FEATURES.md#app-icons) | `tests/same.py` | `features looks`. Real site: `live icons` | how your launcher shows them |
| [Backup](../FEATURES.md#backup) | `dev.py`, `additions.py rest`, `tests/same.py` | `features before` |  |
| [The settings](../FEATURES.md#the-settings) | `settings.py`: every page in every look | `features before` |  |
| [Keep every feature that touches my account off](../FEATURES.md#keep-every-feature-that-touches-my-account-off) | `dev.py`, `additions.py unplug` | `alerts who` |  |
| [JavaScript-free mode](../FEATURES.md#javascript-free-mode) | `additions.py jsfree` and `colors`, `../loading.mjs` | `features pages` |  |
| [A wall between our code and the site's](../FEATURES.md#a-wall-between-our-code-and-the-sites) | `../loading.mjs`: which files stay out there, and with what | `features wall` on Android 15 without the wall and on 17 with it, `features pages`, `looks` and `chat`, `alerts who` and `chats read` on 17. Real site: `live troll` | whether it holds for days on your phone |
| [See what the app does](../FEATURES.md#see-what-the-app-does) | `additions.py tells` | `features pages` |  |
| [Browser extension](../FEATURES.md#browser-extension) | all of it |  |  |
| [Full width](../FEATURES.md#full-width) | `everyday.py look` |  |  |
| [Cursors](../FEATURES.md#cursors) | `themes.py` |  | how they feel |
| [In Firefox](../FEATURES.md#in-firefox) | by hand, see [In a browser](#in-a-browser) |  |  |
