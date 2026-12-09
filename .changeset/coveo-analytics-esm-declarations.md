---
'coveo.analytics': patch
---

Type the package as ES modules, like its code: the type declarations import each other with `.js` extensions, and `dist/definitions` no longer has a `package.json` that marked them as CommonJS. This fixes a regression in the unreleased move to ES modules only, where TypeScript with `node16` or `nodenext` resolution typed the package root, `coveo.analytics/headless` and `coveo.analytics/react-native` as CommonJS. Version 2.33.1 and earlier are not affected.
