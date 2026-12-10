---
'@coveo/headless': minor
---

The search, recommendation, Insight and Case Assist engines now log a warning when the analytics configuration sets `analyticsClientMiddleware`, `anonymous` or `disableBrowserPrivacySignals` without `analyticsMode: 'legacy'`. Only Coveo UA uses these options, so Event Protocol, the default analytics mode, ignores them. Without `analyticsMode`, `disableBrowserPrivacySignals: true` doesn't stop a Do Not Track or Global Privacy Control signal from disabling analytics. If you use Coveo UA, set `analyticsMode: 'legacy'`; otherwise, remove the options. The warning is logged once per engine, and once per engine definition in server-side rendering.
