---
'@coveo/headless': patch
---

An invalid engine configuration option no longer discards the other options of its block. The analytics configuration of every engine, the search configuration of the search, recommendation and insight engines, and the Case Assist configuration now apply their valid options and ignore only the invalid ones, and the logged error names each invalid option. For example, `analytics: {enabled: false, analyticsMode: 'legacy', userDisplayName: ''}` used to build an engine with analytics enabled in Event Protocol mode; it now disables analytics and uses Coveo UA. Check your engine configuration: options that were silently discarded, such as `enabled: false`, `analyticsMode: 'legacy'`, a `proxyBaseUrl` or a `locale`, now apply.
