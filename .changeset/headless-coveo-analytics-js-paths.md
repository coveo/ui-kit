---
'@coveo/headless': patch
---

Import `coveo.analytics` through its new `.js` paths (`dist/browser.js` and `dist/esm/history.js`), which replace the `.mjs` files that the ES-modules-only `coveo.analytics` no longer publishes. Headless's API and behavior don't change.
