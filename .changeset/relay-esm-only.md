---
'@coveo/relay': major
---

Relay ships only ES modules. Its CommonJS file (`lib/npm/relay.cjs`) is removed, along with the `require` condition of its `exports`. Use `import`, or `require()` on Node.js 24, which loads the ES module file with the same exports. The CDN file doesn't change.

See the upgrade guide, "CommonJS build of `@coveo/relay`".
