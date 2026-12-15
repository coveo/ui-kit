---
'@coveo/headless': major
---

The did-you-mean state and the Insight `DidYouMean` controller now default to the `next` query correction mode, like the search `DidYouMean` controller. `next` needs a query suggestion model in your Coveo organization. To keep the index-based corrections, set `queryCorrectionMode: 'legacy'`. Under `next`, `queryCorrection.wordCorrections` now holds the corrected words of the first correction, as under `legacy`, instead of being undefined.

See the upgrade guide, "`next` is the default query correction mode".
