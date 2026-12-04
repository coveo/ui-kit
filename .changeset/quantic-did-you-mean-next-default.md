---
'@coveo/quantic': major
---

`QuanticDidYouMean` now uses `next` as the default `queryCorrectionMode` instead of `legacy`, in search pages and in Insight Panels. The `next` system computes query corrections with machine learning and needs a Query Suggestion model in your Coveo organization: without one, a `c-quantic-did-you-mean` that doesn't set the mode no longer suggests corrections. To keep the previous behavior, set `query-correction-mode="legacy"` on `c-quantic-did-you-mean`.

See the upgrade guide, "Quantic query correction default".
