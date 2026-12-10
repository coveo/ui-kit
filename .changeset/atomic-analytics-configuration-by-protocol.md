---
'@coveo/atomic': major
'@coveo/atomic-angular': major
---

The `initialize` method of `atomic-search-interface`, `atomic-recs-interface` and `atomic-insight-interface`, and of their Angular wrappers, takes the Headless engine configuration, whose `analytics` option is now typed by protocol: `analyticsClientMiddleware`, `anonymous` and `disableBrowserPrivacySignals` are TypeScript errors unless `analyticsMode` is `'legacy'`. Without `analyticsMode`, these interfaces no longer add their Coveo UA analytics client middleware; the requests that Atomic's components send don't change. If you use Coveo UA, set `analyticsMode: 'legacy'`; otherwise, remove these options.

See the upgrade guide, "Coveo UA-only analytics options".
