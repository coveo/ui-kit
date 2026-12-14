---
'@coveo/shopify': major
---

`@coveo/shopify` is now compiled to ECMAScript 2024, the baseline that Headless and Atomic already use. It moves from ES2022, so its code doesn't change: ES2024's only new syntax over ES2022 is hashbang (`#!`) lines (ES2023) and the RegExp `v` flag (ES2024), and `@coveo/shopify` uses neither. Make sure the tools that parse, re-bundle or transpile it accept ES2024.

See the upgrade guide, "ECMAScript 2024 output".
