---
'@coveo/quantic': patch
---

`c-quantic-document-suggestion` now passes a `score` of `0` or `1` from the `quantic__rating` event to Headless as a boolean, so that it doesn't log the new Headless deprecation warning. The analytics events are unchanged. Send only `0` (disliked) or `1` (liked) as the `score`: v4 no longer keeps other values.
