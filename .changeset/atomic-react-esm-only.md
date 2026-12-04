---
'@coveo/atomic-react': major
---

Atomic React ships only ES modules. Its CommonJS build (`dist/cjs`), which included a copy of every Atomic component, is removed, along with the `require` conditions of its `exports`, and `main` points to the ES module build. Use `import`, or `require()` on Node.js 24, which loads the ES module build.

See the upgrade guide, "CommonJS build".
