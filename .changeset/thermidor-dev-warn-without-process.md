---
'@coveo/thermidor': patch
---

Stop `session.dispatchAction` from rejecting when Thermidor runs without a bundler, such as native ESM in a browser or from a CDN. A withheld or failed action, or a dropped A2-UI message, logged a development warning that read `process.env.NODE_ENV` and threw when `process` was undefined. Without `process`, that warning is now silent. Bundlers still remove it from production builds.
