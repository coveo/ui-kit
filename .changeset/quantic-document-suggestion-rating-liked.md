---
'@coveo/quantic': major
---

`c-quantic-document-suggestion` now records whether the user liked a document suggestion instead of the exact `score` of the `quantic__rating` event: `0` is recorded as disliked and any other number as liked. With `analyticsMode: 'legacy'`, the rating sent is always `0` or `1`. If your own rating component sends other scores, send `1` for liked and `0` for disliked.

See the upgrade guide, "Document suggestion rating".
