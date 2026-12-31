---
'@coveo/atomic': major
'@coveo/atomic-angular': major
---

Importing a class from `@coveo/atomic/components` no longer bundles and registers many components that your app doesn't use:

- With esbuild, which Angular CLI's default builder runs, for any import, such as those of Atomic Angular. When it splits the code, as Angular CLI does, an app that also imports a value from `@coveo/atomic`, such as `initializeBindings`, can still register many of the others.
- With webpack and Rspack, for a dynamic import that reads a class, such as `const {AtomicSearchInterface} = await import('@coveo/atomic/components')`.

A tag that no Atomic Angular component or imported class renders is no longer registered unless you import its entry point, `@coveo/atomic/components/<tag>`: one that your app or its page writes as HTML, such as through `innerHTML`, or one that an Angular template accepts only because of `CUSTOM_ELEMENTS_SCHEMA`.

See the upgrade guide, "Classes imported from `@coveo/atomic/components`".
