---
'@coveo/bueno': major
---

`@coveo/bueno` ships only ES modules. The `require` export and the CommonJS build are removed: use `import`, or `require()` on Node.js 24, which loads the ES module. The browser bundle on the CDN, `bueno.js`, is now a plain script that sets the `Bueno` global, without the CommonJS and AMD branches of its former UMD wrapper. See the upgrade guide, "CommonJS builds of `@coveo/bueno`".
