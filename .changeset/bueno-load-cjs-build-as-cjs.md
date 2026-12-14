---
'@coveo/bueno': patch
'@coveo/headless': patch
---

Fix `require('@coveo/bueno')` and `require('@coveo/headless')` in Node.js. The CommonJS build of Bueno had a `.js` extension in a `"type": "module"` package, so Node.js loaded it as ESM and `require` returned no exports, which made the CommonJS build of Headless throw `StringValue is not a constructor`. Bueno now ships its CommonJS build as `dist/bueno.cjs`.
