---
'@coveo/headless': patch
---

Import `coveo.analytics` through its named subpaths (`coveo.analytics/headless`, `coveo.analytics/history` and `coveo.analytics/storage`), which replace the `dist/` files that the ES-modules-only `coveo.analytics` no longer exports. Headless's API and behavior don't change.
