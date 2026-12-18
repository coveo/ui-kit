---
'@coveo/create-ui': minor
---

`@coveo/create-ui` is now compiled to ECMAScript 2024, the baseline that Headless and Atomic already use. It moves from ES2022, so its code doesn't change: ES2024's only new syntax over ES2022 is hashbang (`#!`) lines (ES2023) and the RegExp `v` flag (ES2024), and `@coveo/create-ui` uses neither. Make sure the tools that parse, re-bundle or transpile it accept ES2024.

See the upgrade guide, "ECMAScript 2024 output".
