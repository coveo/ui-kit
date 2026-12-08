---
'coveo.analytics': major
---

The type declarations are ES modules, like the code they describe: `dist/definitions/package.json`, which made TypeScript read them as CommonJS, is removed, and the declarations import each other with `.js` extensions. With `node16` or `nodenext` resolution, TypeScript now types the package root, `coveo.analytics/headless` and `coveo.analytics/react-native` as ES modules instead of reporting CommonJS types for ES module code. A CommonJS file that imports `coveo.analytics` with `"module": "node16"`, `"node18"`, or `"nodenext"` before TypeScript 5.8 now fails type-checking with TS1479: use `"nodenext"` (TypeScript 5.8 or later), `"node20"` (TypeScript 5.9 or later) or a dynamic `import()`.

See the [v3 to v4 upgrade notes for the other UI-Kit packages](https://github.com/coveo/ui-kit/blob/main/docs/upgrade-from-v3-to-v4.md), "CommonJS build of `coveo.analytics`".
