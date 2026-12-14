---
'@coveo/headless': major
---

When an option passes the engine's own validation but its configuration action rejects it, Headless now ignores only the invalid options of that block and applies the valid ones, as long as every required option is valid, and the logged error names each ignored option. Options that the engine validates itself still make the engine builder throw, as before. This covers the analytics configuration of every engine, the search configuration of the search, recommendation and insight engines, and the Case Assist configuration. Configurations that had an invalid option now run with the options beside it: for example, `analytics: {enabled: false, analyticsMode: 'legacy', userDisplayName: ''}` used to build an engine with analytics enabled in Event Protocol mode, and now disables analytics and uses Coveo UA. Fix the options that the v3 error log names before you upgrade.

See the upgrade guide, "Invalid configuration options".
