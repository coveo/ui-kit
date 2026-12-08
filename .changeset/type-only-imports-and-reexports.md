---
'@coveo/atomic-react': patch
'@coveo/headless': patch
'@coveo/headless-react': patch
'@coveo/headless-ssr': patch
'@coveo/relay': patch
'coveo.analytics': patch
---

Imports used only as types now use `import type`, and type-only re-exports use `export type` or inline `type` specifiers. The public API is unchanged. Headless's ESM build no longer loads two modules it only needed for types.
