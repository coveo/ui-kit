---
'@coveo/atomic': minor
---

`atomic-search-interface`, `atomic-recs-interface` and `atomic-insight-interface` now add their Coveo UA analytics middleware only when `analyticsMode` is `'legacy'`. Without `'legacy'`, Headless sends Event Protocol events, which ignore the middleware, so analytics behave as before, and a default Atomic page no longer triggers the Headless warning about Coveo UA-only analytics options (`analyticsClientMiddleware`, `anonymous` and `disableBrowserPrivacySignals`). A custom `analyticsClientMiddleware` set without `analyticsMode: 'legacy'` is passed to Headless as is, so Headless warns about it.
