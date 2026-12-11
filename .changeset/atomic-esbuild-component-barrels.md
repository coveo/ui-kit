---
'@coveo/atomic': major
---

With esbuild, which Angular CLI's default builder runs, importing a class from `@coveo/atomic/components`, as Atomic Angular does, no longer bundles and registers many components that your app doesn't use. esbuild now keeps only the components your app uses, as webpack, Rspack and Vite already did, unless your app also imports a value from `@coveo/atomic`, such as `initializeBindings`. A component that your app inserts only as HTML, such as through `innerHTML`, is no longer registered unless you import its entry point, `@coveo/atomic/components/<tag>`.

See the upgrade guide, "Classes imported from `@coveo/atomic/components` with esbuild".
