---
'@coveo/headless-ssr': minor
---

`@coveo/headless-ssr` exports the analytics configuration types of `@coveo/headless`, which are now unions on `analyticsMode`: `analyticsClientMiddleware`, `anonymous` and `disableBrowserPrivacySignals` compile only with `analyticsMode: 'legacy'`. It also exports their new members, `EventProtocolAnalytics`, `LegacyAnalytics` and `SharedAnalytics`, and the matching `updateAnalyticsConfiguration` payload types. Engine definitions that set these options without `analyticsMode: 'legacy'` must set it or remove the options.
