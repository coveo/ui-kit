---
'@coveo/quantic': patch
---

In `docs/out/quantic-docs.json`, deprecated component properties are no longer marked as required, and each property now has a `deprecated` field that holds its deprecation message, or `false`. The deprecated `title` property of `quantic-refine-toggle` and `result` property of `quantic-result-action` were listed as required, so the reference told readers to set properties that log a deprecation warning.
