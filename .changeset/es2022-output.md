---
'@coveo/headless': major
'@coveo/atomic': major
---

Headless and Atomic are now compiled to ECMAScript 2022. The Headless CDN bundles and CommonJS build move from ES2020, and the Atomic npm build moves from ES2021, so they now contain syntax such as class fields and class static blocks. The Headless npm ES modules and the Atomic CDN bundles were already ES2022. Make sure the tools that parse or re-bundle these packages accept ES2022: for example, webpack 4 can't parse class fields, so upgrade to webpack 5.

See the upgrade guide, "ECMAScript 2022 output".
