---
'@coveo/create-atomic': patch
'@coveo/create-atomic-component': patch
'@coveo/create-atomic-component-project': patch
'@coveo/create-atomic-result-component': patch
---

The `package.json` no longer declares a `main` field. These packages are run as commands, through `npm init`, and the `bin` field still points to the same script.
