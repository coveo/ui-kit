---
'@coveo/atomic-hosted-page': patch
---

The `package.json` no longer declares the `module` field, which pointed to the same file as `exports`, nor the `es2015` and `es2017` fields, which pointed to a file the package no longer ships. The `@coveo/atomic-hosted-page` and `@coveo/atomic-hosted-page/loader` entry points now resolve for `require()` on Node.js 24 as well as for `import`, and the `loader` entry point now has types.
