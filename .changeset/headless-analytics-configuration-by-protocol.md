---
'@coveo/headless': major
---

The analytics configuration is now typed by protocol: `AnalyticsConfiguration` and the payload of `updateAnalyticsConfiguration` are unions on `analyticsMode`. `analyticsClientMiddleware`, `anonymous` and `disableBrowserPrivacySignals`, which only Coveo UA uses, are TypeScript errors unless `analyticsMode` is `'legacy'`. Only the types change: Event Protocol stays the default, every other option works in both modes, and Headless behaves as in v3 at runtime. If you use Coveo UA, set `analyticsMode: 'legacy'`; otherwise, remove these options.

See the upgrade guide, "Coveo UA-only analytics options".
