---
'@coveo/atomic': minor
---

The CDN `index.js` is deprecated, and each page that loads it now logs one warning in the browser console. Import `defineCustomElements` and the other loader exports from `index.esm.js` in the same folder instead, for example `https://static.cloud.coveo.com/atomic/v3/index.esm.js`: it exports everything `index.js` exports. Atomic v4 doesn't publish the `index.js` address. The npm entry `@coveo/atomic/loader` doesn't change.
