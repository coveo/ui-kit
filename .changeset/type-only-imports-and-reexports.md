---
'@coveo/headless': patch
'@coveo/headless-ssr': patch
'@coveo/relay': patch
'coveo.analytics': patch
---

Imports used only as types now use `import type`, and the type-only re-exports of `@coveo/headless-ssr` use `export type {…} from`. The public API is unchanged. Headless's ESM build no longer loads two modules it only needed for types.
