---
'@coveo/thermidor': patch
---

Stop `session.dispatchAction` from rejecting when Thermidor runs without a bundler, such as native ESM in a browser or from a CDN. A withheld or failed action, or a dropped A2-UI message, logged a development warning that read `process.env.NODE_ENV` and threw when `process` was undefined or reading `process.env` threw. Without a bundler, that warning is now silent. Development bundles still log it, and production bundles from esbuild and Vite still leave it out.
