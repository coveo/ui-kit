---
'@coveo/atomic': minor
---

The deprecated `resultContext` and `productContext` now log a warning in the browser console, once per page each, when a custom component calls them. Atomic v4 removes both, and a script that still imports them from the CDN stops at its import. Use `fetchResultContext` and `fetchProductContext` instead: they take the same element and return the same promise, so you only need to rename the import and the call.
