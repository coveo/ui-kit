---
'coveo.analytics': major
---

The package sends its requests through the runtime's global `fetch` and no longer depends on `cross-fetch`, which bundled `node-fetch` and the Node.js `http`, `https`, `stream`, `url` and `zlib` modules into `dist/library.cjs` and `dist/library.mjs`. In Node.js, requests now go through the built-in `fetch` of Node.js 24; browsers and React Native keep using their own `fetch`. No code change is needed, but Node.js code that relied on `node-fetch` specifics, such as its error messages, should be checked against the built-in `fetch`, or set `globalThis.fetch` to another implementation before importing the package.

See the [v3 to v4 upgrade notes for the other UI-Kit packages](https://github.com/coveo/ui-kit/blob/main/docs/upgrade-from-v3-to-v4.md), "HTTP requests in Node.js".
