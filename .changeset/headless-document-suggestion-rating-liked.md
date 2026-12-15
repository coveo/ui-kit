---
'@coveo/headless': minor
---

`logDocumentSuggestionRating` of `loadCaseAssistAnalyticsActions` now accepts a boolean that tells whether the user liked the document suggestion. Passing a number is deprecated, logs a warning once per engine, and will be removed in v4: pass `true` or `false` instead. With `analyticsMode: 'legacy'`, `true` is sent as a rating of `1` and `false` as a rating of `0`.
