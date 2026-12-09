---
'@coveo/shopify': major
---

The npm package changes how its files are named and declared. Imports of `@coveo/shopify` and its subpaths need no change, and the CDN files keep their names. See the upgrade guide, "npm file names of `@coveo/shopify`".

- The ES modules drop their `.esm.js` suffix: `dist/headless.esm.js`, for instance, becomes `dist/headless.js`.
- The unbundled files that TypeScript emitted next to them are no longer published.
- The `module` field is removed.
- The type declarations import each other with `.js` extensions, so TypeScript with `moduleResolution` set to `node16` or `nodenext` now sees every export of `@coveo/shopify/utilities`, `@coveo/shopify/headless` and the other subpaths.
