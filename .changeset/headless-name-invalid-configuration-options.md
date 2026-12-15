---
'@coveo/headless': patch
---

When an engine configuration option is invalid, the logged error now names each invalid option and its reason, and says that none of the options of its block (the analytics configuration, the search configuration of the search, recommendation and insight engines, or the Case Assist configuration) apply: they keep their defaults or current values. Fix the options this error names so that the block applies.
