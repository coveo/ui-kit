---
'@coveo/atomic': major
'@coveo/atomic-angular': major
---

`@coveo/atomic` now also exports `defineCustomElements`, `atomicVersion` and `headlessVersion`, which `@coveo/atomic/loader` still exports. When esbuild splits the code, as Angular CLI's default builder does, an app that imports a value from `@coveo/atomic` now gets a file for every Atomic component, and with Atomic Angular, or with classes imported from `@coveo/atomic/components`, the page loads and registers components it doesn't use. Build an Atomic Angular app with Nx's Angular Rspack builder, and any other app with Vite or Rsbuild: an app that stays on esbuild and needs a value such as `initializeBindings` keeps the larger bundle. With any bundler, a bundle written as one file that keeps everything the package exports, as `export * from '@coveo/atomic'` does, now holds every component: export only the names you use.

See the upgrade guide, "`defineCustomElements` and esbuild" and "`export * from '@coveo/atomic'` in a one-file bundle".
