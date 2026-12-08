---
'@coveo/atomic': minor
'@coveo/atomic-angular': minor
'@coveo/atomic-hosted-page': minor
'@coveo/auth': minor
'@coveo/bueno': minor
'@coveo/create-atomic-rollup-plugin': minor
'@coveo/headless-react': minor
'@coveo/headless-ssr': minor
'@coveo/relay': minor
'@coveo/shopify': minor
'@coveo/thermidor': minor
'coveo.analytics': minor
---

Every package now declares which of its files have side effects in the `sideEffects` field of its `package.json`, so a bundler drops the modules your code doesn't import. Atomic lists only its custom element registrations, the module that connects the bindings context to the page, the module that extends Day.js and its theme stylesheets, so importing one component no longer keeps helper modules that nothing uses. Atomic Hosted Page, and the `coveoua` browser scripts of `coveo.analytics`, still register their element and their global when imported. Nothing changes in how your page behaves.
