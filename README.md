# Bazaar Shell

An **unofficial** Android app for [xmrbazaar.com](https://xmrbazaar.com). It opens the real site and adds what the site lacks on a phone: notifications that arrive, chats that reconnect, 44 themes, hiding people, forum search and more.

It is not made by, affiliated with or endorsed by XmrBazaar.

**[Every feature: what it does, why, which forum post it came from, and how it works](FEATURES.md)**

It has no server and no tracking. The app itself talks to xmrbazaar.com and to nobody else. The site's own encrypted messenger runs inside it unchanged.

## Install

Every push to `main` builds an APK: Actions > build > latest run > Artifacts (GitHub asks you to log in for that). Needs Android 8 or newer. New builds install over old ones and keep your login.

Your messenger keys stay on each device. Have your recovery code from the site's messenger ready before you switch to the app or uninstall it.

## Build it yourself

`gradle testReleaseUnitTest assembleRelease` with JDK 17 and Gradle 8.11, or fork the repository and let its workflow run. Without the signing secrets the build is signed with a throwaway key, so it cannot update an app from here.

The key for builds from here is in the repository's secrets `SIGNING_KEY` and `SIGNING_PASSWORD`. The keystore in versions before December 23, 2026 is retired. Do not install anything signed with it.

## If something breaks

- *Page layout not recognized* under Check now: the site changed its header. Fix the selectors in `SiteHeader.kt`.
- Someone hidden still shows somewhere: add the place to `PLACES` in `browse.js`.
- A part of the site keeps its old color: adjust `map()` in `theme.js`.
- A new theme is one line in `ShellTheme.kt`.
