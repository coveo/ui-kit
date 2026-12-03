---
'@coveo/create-atomic': patch
'@coveo/create-atomic-result-component': patch
---

The sample result component reads its result with `fetchResultContext` instead of `resultContext`, which Atomic v4 removes.
