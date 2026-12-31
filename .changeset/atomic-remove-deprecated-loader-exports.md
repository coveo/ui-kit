---
'@coveo/atomic': major
---

`applyPolyfills` and `setNonce` are removed from `@coveo/atomic/loader` and from the CDN `index.esm.js`. Neither did anything in v3, so delete the imports and the calls. The CDN `index.js` address has no v4 counterpart: import from `index.esm.js` in the same folder, which exports `defineCustomElements`, `atomicVersion` and `headlessVersion` as `index.js` did. `resultContext` and `productContext` are removed from `@coveo/atomic` and the CDN `index.esm.js`: use `fetchResultContext` and `fetchProductContext`, which take the same element and return the same promise.

See the upgrade guide, "Custom components" and "Loader".
