---
'@coveo/atomic': major
---

`@coveo/atomic` now also exports `defineCustomElements`, `atomicVersion` and `headlessVersion`, which `@coveo/atomic/loader` still exports. An app built with esbuild, such as Angular CLI's default builder, that imports a value from `@coveo/atomic` now gets a file for every Atomic component, and with Atomic Angular, or with classes imported from `@coveo/atomic/components`, the page loads and registers components it doesn't use. Build such an app with Vite, Rsbuild or Nx's Angular Rspack builder: an app that stays on esbuild and needs a value such as `initializeBindings` keeps the larger bundle.

See the upgrade guide, "`defineCustomElements` and esbuild".
