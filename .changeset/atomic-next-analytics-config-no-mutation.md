---
'@coveo/atomic': patch
---

Fix `atomic-search-interface`, `atomic-recs-interface` and `atomic-insight-interface` changing the `analytics` options passed to `initialize` when `analyticsMode` is `'next'`. The interface wrote the Atomic `source` into that object, so a frozen options object threw an error and an options object reused for another engine carried that `source` along. The interface now builds its own analytics configuration and leaves the options unchanged.
