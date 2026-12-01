---
'@coveo/headless': major
'@coveo/headless-react': major
'@coveo/atomic': major
'@coveo/atomic-react': major
'@coveo/atomic-angular': major
---

Headless, Headless React, Atomic, Atomic React and Atomic Angular are now compiled to ECMAScript 2023. The Headless CDN bundles and CommonJS build move from ES2020, and the Atomic npm build moves from ES2021, so they now contain syntax such as class fields and class static blocks. The other outputs move from ES2022, which differs from ES2023 only by hashbang (`#!`) lines. Make sure the tools that parse or re-bundle these packages accept ES2023: for example, webpack 4 can't parse class fields, so upgrade to webpack 5.

See the upgrade guide, "ECMAScript 2023 output".
