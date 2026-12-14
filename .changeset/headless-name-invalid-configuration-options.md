---
'@coveo/headless': minor
---

When an engine configuration option is invalid, the logged error now names each invalid option and its reason. Until Headless v4, an invalid option still discards every option of its block (the analytics configuration, the search configuration of the search, recommendation and insight engines, or the Case Assist configuration), which then keep their defaults; the error says so. From Headless v4, when every required option is valid, only the invalid options will be ignored and the valid ones will apply, so fix the options this error names before you upgrade.
