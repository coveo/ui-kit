---
'@coveo/headless': major
---

An invalid engine configuration option no longer discards the other options of its block: Headless ignores only the invalid options and applies the valid ones, and the logged error names each ignored option. This covers the analytics configuration of every engine, the search configuration of the search, recommendation and insight engines, and the Case Assist configuration. Configurations that had an invalid option now run with the options beside it: for example, `analytics: {enabled: false, analyticsMode: 'legacy', userDisplayName: ''}` used to build an engine with analytics enabled in Event Protocol mode, and now disables analytics and uses Coveo UA. Fix the options that the v3 error log names before you upgrade.

See the upgrade guide, "Invalid configuration options".
