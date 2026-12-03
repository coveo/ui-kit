---
'@coveo/atomic': major
---

`applyPolyfills` and `setNonce` are removed from `@coveo/atomic/loader` and the CDN `index.js`. Neither did anything in v3, so delete the calls. `resultContext` and `productContext` are removed from `@coveo/atomic` and the CDN `index.esm.js`: use `fetchResultContext` and `fetchProductContext`, which take the same element and return the same promise.

See the upgrade guide, "Custom components" and "Loader".
