---
'@coveo/headless': major
'@coveo/headless-react': major
'@coveo/atomic': major
'@coveo/atomic-react': major
'@coveo/atomic-angular': major
---

Headless, Headless React, Atomic, Atomic React and Atomic Angular are now compiled to ECMAScript 2024. The Headless CDN bundles and CommonJS build move from ES2020, and the Atomic npm build moves from ES2021, so they now contain syntax such as class fields and class static blocks. The other outputs move from ES2022, so their code doesn't change: ES2024's only new syntax over ES2022 is hashbang (`#!`) lines (ES2023) and the RegExp `v` flag (ES2024), and these packages use neither. Make sure the tools that parse or re-bundle these packages accept ES2024: for example, webpack 4 can't parse class fields, so upgrade to webpack 5.

See the upgrade guide, "ECMAScript 2024 output".
