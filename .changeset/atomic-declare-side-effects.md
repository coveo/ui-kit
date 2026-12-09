---
'@coveo/atomic': minor
---

The `sideEffects` field of Atomic's `package.json` now lists only the files that have side effects: the components, which register their custom elements, the module that connects the bindings context to the page, the module that extends Day.js, and the theme stylesheets. Importing one component no longer keeps helper modules that nothing uses, and `import '@coveo/atomic/themes/coveo.css'` is kept by every bundler. Nothing changes in how your page behaves.
