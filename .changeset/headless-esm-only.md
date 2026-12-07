---
'@coveo/headless': major
---

Headless ships only ES modules. Its CommonJS build (`dist/cjs`) is removed, along with the `require` conditions of its `exports` and the `module` field, and `main` points to the ES module build. Use `import`, or `require()` on Node.js 24, which loads the ES module build with the same exports. The CDN bundles don't change.

See the upgrade guide, "CommonJS build".
