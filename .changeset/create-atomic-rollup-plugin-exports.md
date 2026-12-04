---
'@coveo/create-atomic-rollup-plugin': major
---

`@coveo/create-atomic-rollup-plugin` now declares an `exports` field, so deep imports such as `@coveo/create-atomic-rollup-plugin/dist/index.js` no longer resolve: import from `@coveo/create-atomic-rollup-plugin`. See the upgrade guide, "`exports` field of `@coveo/create-atomic-rollup-plugin`".
