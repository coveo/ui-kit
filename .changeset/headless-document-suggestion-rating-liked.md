---
'@coveo/headless': major
---

`logDocumentSuggestionRating` of `loadCaseAssistAnalyticsActions` now takes a boolean that tells whether the user liked the document suggestion, instead of a number. Pass `true` or `false`. With `analyticsMode: 'legacy'`, `true` is sent as a rating of `1` and `false` as a rating of `0`.

See the upgrade guide, "`logDocumentSuggestionRating`".
