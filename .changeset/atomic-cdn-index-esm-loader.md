---
'@coveo/atomic': minor
---

The CDN `index.esm.js` now also exports `defineCustomElements`, `atomicVersion` and `headlessVersion`, plus the deprecated `applyPolyfills` and `setNonce`. They are the same functions as the CDN `index.js`'s, so a page gets one loader whichever file it imports. `index.esm.js` no longer waits for Headless before it runs: on the CDN, `bindLogDocumentOpenOnResult` loads Headless when it is called. The npm entries don't change.
