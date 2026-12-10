---
'@coveo/headless': patch
---

The search, recommendation, Insight and Case Assist engines now log a warning when the analytics configuration sets `analyticsClientMiddleware` or `anonymous` without `analyticsMode: 'legacy'`. Only Coveo UA uses these options, so Event Protocol, the default analytics mode, ignores them. If you use Coveo UA, set `analyticsMode: 'legacy'`; otherwise, remove the options. The reference documentation of each analytics option now says which protocol it applies to.
