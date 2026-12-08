---
'coveo.analytics': major
---

The package sends its requests through the runtime's global `fetch`, read each time it sends a request, and no longer depends on `cross-fetch`, which bundled `node-fetch` and the Node.js `http`, `https`, `stream`, `url` and `zlib` modules into `dist/library.cjs` and `dist/library.mjs`. In Node.js, requests now go through the built-in `fetch` of Node.js 24; browsers and React Native keep using their own `fetch`. No code change is needed on Node.js 24, in browsers or in React Native. A runtime without a global `fetch` must provide one, for example with a polyfill, before the first request. To use another implementation, such as a request mock, set `globalThis.fetch`: the package picks it up on the next request. Node.js code that relied on `node-fetch` specifics, such as its error messages or the `agent`, `timeout` or `compress` options returned by `preprocessRequest`, should be checked against the built-in `fetch`, which ignores those options.

See the [v3 to v4 upgrade notes for the other UI-Kit packages](https://github.com/coveo/ui-kit/blob/main/docs/upgrade-from-v3-to-v4.md), "HTTP requests in Node.js".
