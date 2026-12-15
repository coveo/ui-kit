---
'@coveo/bueno': major
---

The ES module of the npm package moves from `dist/bueno.esm.js` to `dist/bueno.js`. Imports of `@coveo/bueno` need no change; only code that loads the file by its path, such as a jsDelivr or unpkg URL to the npm package, does. The CDN files keep their names. See the upgrade guide, "npm file name of `@coveo/bueno`".
