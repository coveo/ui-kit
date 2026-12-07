---
'@coveo/headless-ssr': patch
---

The search controller definitions re-export Headless types with `export type {…} from '@coveo/headless'` instead of inline `type` specifiers. The emitted JavaScript and the public API are unchanged.
