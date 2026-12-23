# XmrBazaar Shell++

An **unofficial** Android app for [xmrbazaar.com](https://xmrbazaar.com). It opens the real site and adds what the site lacks on a phone: notifications that arrive, chats that reconnect, 44 themes, hiding people, forum search and more.

It is not made by, affiliated with or endorsed by XmrBazaar.

> [!WARNING]
> **This is an alpha. It is very experimental.** Many features have never been tested on a real phone. So far only the basic alerts are confirmed to work on one. Things may break, alerts may be late or missing, and features may do nothing. Do not rely on this app alone for orders or messages that matter, keep the site's own alerts on, and keep a backup of your messenger's recovery code. [What was tested, feature by feature](FEATURES.md#what-has-been-tested).

> [!CAUTION]
> **Use it at your own risk.** Check the code yourself before you install it, and DYOR. The app opens your XmrBazaar account and holds your messenger keys, so do not take our word for any of this. We accept no responsibility for anything that goes wrong, including lost messages, orders, keys, accounts or money. Using it is entirely your own responsibility.

**Made by AI.** All of the code, tests and documentation here was written by Claude Opus 5.6, an AI model by Anthropic, at extra effort. The owner of this repository had the idea, chose the features and directed the work. Nobody has independently reviewed the code.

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
