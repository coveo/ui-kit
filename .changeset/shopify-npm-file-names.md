---
'@coveo/shopify': major
---

The ES modules of the npm package drop their `.esm.js` suffix, such as `dist/headless.esm.js`, which becomes `dist/headless.js`, the unbundled files that TypeScript emitted next to them are no longer published, and the `module` field is removed. Imports of `@coveo/shopify` and its subpaths need no change, and the CDN files keep their names. See the upgrade guide, "npm file names of `@coveo/shopify`".
