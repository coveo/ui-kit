---
'@coveo/auth': major
---

`@coveo/auth` ships only ES modules. The CommonJS build, `dist/auth.js`, is removed: use `import`, or `require()` on Node.js 24, which loads the ES module. The package now declares `"type": "module"` and an `exports` field, so deep imports such as `@coveo/auth/dist/auth.esm.js` no longer resolve: import from `@coveo/auth`. See the upgrade guide, "CommonJS build of `@coveo/auth`".
