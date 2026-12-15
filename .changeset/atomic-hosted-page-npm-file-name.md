---
'@coveo/atomic-hosted-page': major
---

The ES module that defines the custom elements moves from `dist/atomic-hosted-page.esm.js` to `dist/atomic-hosted-page.js` in the npm package. `defineCustomElements()` from `@coveo/atomic-hosted-page/loader` needs no change; only code that imports `@coveo/atomic-hosted-page/dist/atomic-hosted-page.esm.js` or loads that file through a jsDelivr or unpkg URL to the npm package does. The CDN files keep their names. See the upgrade guide, "npm file name of `@coveo/atomic-hosted-page`".
