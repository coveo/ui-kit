---
'@coveo/shopify': patch
---

`package.json` declares a top-level `types` field next to `main`, so tools that ignore the `exports` field, such as TypeScript with `node10` resolution, find the types of the package root.
