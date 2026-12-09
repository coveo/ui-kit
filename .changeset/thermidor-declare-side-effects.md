---
'@coveo/thermidor': minor
---

Thermidor now declares `"sideEffects": false` in its `package.json`, so a bundler drops the modules your code doesn't import. Nothing changes in how your page behaves.
