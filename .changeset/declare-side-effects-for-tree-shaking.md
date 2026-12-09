---
'@coveo/atomic-angular': minor
'@coveo/auth': minor
'@coveo/bueno': minor
'@coveo/create-atomic-rollup-plugin': minor
'@coveo/headless-react': minor
'@coveo/headless-ssr': minor
'@coveo/relay': minor
'@coveo/shopify': minor
---

The package now declares which of its files have side effects in the `sideEffects` field of its `package.json`, so a bundler drops the modules your code doesn't import. Nothing changes in how your page behaves.
