---
'@coveo/atomic': major
'@coveo/atomic-angular': major
---

The `initialize` method of `atomic-search-interface`, `atomic-recs-interface` and `atomic-insight-interface`, and of their Angular wrappers, takes the Headless engine configuration, whose `analytics` option is now typed by protocol: `analyticsClientMiddleware`, `anonymous` and `disableBrowserPrivacySignals` are TypeScript errors unless `analyticsMode` is `'legacy'`. Without `analyticsMode`, these interfaces now build the same analytics configuration as with `analyticsMode: 'next'`, the Headless default: they no longer add their Coveo UA analytics client middleware, and `atomic-insight-interface` now reports the `@coveo/atomic` version in the analytics `source` of its Insight API requests and Event Protocol events, as it already did with `'next'`. Apart from that, the requests that Atomic's components send don't change. Atomic adds its Coveo UA augmentation (the Atomic version and, in `atomic-search-interface`, the facet titles) only when `initialize` gets `analyticsMode: 'legacy'`, so an engine that starts on Event Protocol and switches to Coveo UA later with `updateAnalyticsConfiguration` sends Coveo UA events without it. If you use Coveo UA, set `analyticsMode: 'legacy'` in `initialize`; otherwise, remove these options.

See the upgrade guide, "Coveo UA-only analytics options".
