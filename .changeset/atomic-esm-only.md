---
'@coveo/atomic': major
---

Atomic ships only ES modules: the CommonJS build (`dist/cjs`) and the `require` conditions of its `exports` are removed, and `main` points to the ES module build. Use `import`, or `require()` on Node.js 24, which loads the ES module build.

See the upgrade guide, "CommonJS build".
