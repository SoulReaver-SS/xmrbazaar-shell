# Tests

These are the scripts behind [What was tested, and how](../README.md#what-was-tested-and-how). How the code they test fits together is in [DESIGN.md](../DESIGN.md). They were made to find mistakes quickly, not to be pretty.

None of them logs in to XmrBazaar or sends anything there. Accounts, messages and orders come from a pretend site on your own machine, [standin.py](standin.py), which runs the real site's messenger scripts against made up people. The scripts and styles of the site are fetched from it once and kept in a `cache` folder.

## The rules behind alerts and lists

In [app/src/test](../app/src/test/java/app/bazaarshell). They run in every build, or by hand:

    gradle testReleaseUnitTest

## The extension, in Brave and Firefox

You need Brave, Python 3.10 or newer, `openssl` and `pip install websockets`. The tests start their own Brave without a window and with an empty profile, so yours is left alone.

    python extension/build.py
    python tests/brave/pages.py
    cd tests/brave
    python alerts.py

`pages.py` fetches a few public pages once. They are not in this repository, because other people wrote what is on them. Each test says at its top what it looks at, and ends with a line like `33 ok 0 bad`. Pictures go to `tests/brave/out`.

- `page.py` is long. `HALF=1` and `HALF=2` run one half each, so both can go at the same time.
- `search.py` goes through [search.json](search.json), the same questions and answers that the app's unit test uses.
- `push.py` and `native_log.py` are about native notifications, the second one above all about the log, only in Brave. They share [push_server.py](brave/push_server.py). `PUSH=off` is a browser that does not allow them. No real push is sent, the test plays the part of the push service.
- `who.py` is about messages from people you hide and the number on the icon, `dev.py` about the settings page Dev, drawings for listings without a photo, and snow and rain. Both run in pieces: `ONLY=people` or `number`, and `ONLY=account`, `page` or `themes`.
- `settings.py` opens every settings page in every look, finds each setting by its name and presses each switch. `everyday.py PART` is about what people meet on the pages: `forum`, `write`, `report`, `chat`, `follow`, `look`, `map`, or `old` for a copy of the real pages. The report goes to the pretend site, never to the real one.
- `additions.py PART` is about what came with the release after 0.1.108, on pages with made up people from [made_up.py](brave/made_up.py), so it needs nothing from `pages.py`. Its first lines name the parts.
- `parts.py` can run in pieces: `ONLY=home`, `ONLY=write`, `ONLY=camel`.
- On a slow machine or the first time, give a test longer: `LIMIT=120 python alerts.py`.
- Two at once need different ports: `PORT=8444 python drafts.py`. More than two at once can fail for no other reason than that.
- `BROWSER` is the program file of the browser, if it is not found by itself.

The same tests run in Firefox 140 or newer, also with an empty profile of their own: `BROWSER=firefox python alerts.py`, with `FIREFOX` for its program file. `version.py`, `update.py`, `push.py` and `native_log.py` are only for Brave. `version_firefox.py`, `sleep.py forum` and `sleep.py alarm` are only for Firefox. `signed.py FILE` installs a file that Mozilla signed, the way people do, and looks for it again after a restart. `live.py FILE PART` tries that file on the real site as a guest, where PART is `look`, `people`, `old`, `troll` or `forum`. `update_firefox.py OLD.xpi NEW` installs an older signed file and lets Firefox update it from GitHub.

## The app, on emulated phones

The easiest way is GitHub: fork the repository, open **Actions**, **phone tests**, **Run workflow**, and pick what to test.

- **alerts:** what alerts say, instant messages, tapping an alert or a stack of them, and the scenes behind a chat, on the pretend site
  With it run `native push` and `native log`: native notifications with real pushes, and the log. They go through Google to the emulated phone, with a key made for that one run ([webpush.py](webpush.py))
- **update:** an old version that installs a newer one
- **live:** the app as it is on the real site, as a guest and at the pace of a person. `live chat` reads the real trollbox with the app's own connection, writes nothing there, and times the saved chat with 100,000 made up messages. `fonts home`, `fonts lists`, `fonts listing`, `fonts forum` and `fonts chats` put every font on those pages at every text size, on a phone and as wide as a PC, and say what wraps, sticks out, is cut off or moves. `fonts themes` shows the themes that come in a font of their own. `live safe` counts new sellers, badges, look-alike names and someone's public reviews. `live added` is: the forum icon, the trollbox on the left, drawings and a font, your own music, a page without internet, and the settings in all looks
- **everything:** the three above at once
- **Or only these:** single tests by name, like `"live search 35 app", "chats read 35 test"`. The number is the Android version
- **pictures:** no test, but the phone pictures on the GitHub page, taken from the latest release

They do not say right or wrong. They write what they see into `log.txt` and take pictures, which you find at the bottom of the finished run. You have to read them yourself.

On your own machine: [build.sh](phone/build.sh) makes the test versions (it changes the code in place, so use a copy). Then start an emulator without the Play Store, run `python tests/standin.py`, copy `apks/test.apk` to `app-release.apk` and run `python tests/phone/alerts.py alerts`.
