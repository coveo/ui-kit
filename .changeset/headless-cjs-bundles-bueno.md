---
'@coveo/headless': patch
---

The CommonJS build of `@coveo/headless` now bundles `@coveo/bueno`, which ships only ES modules, so `require('@coveo/headless')` does not load an ES module for Bueno.
