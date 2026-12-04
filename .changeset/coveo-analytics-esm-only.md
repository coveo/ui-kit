---
'coveo.analytics': major
---

The package ships only ES modules. The CommonJS build `dist/library.cjs` is removed, `package.json` declares `"type": "module"` and an `exports` map with `main: dist/library.js`, and the `module` and `browser` fields are removed. On Node.js 24, `import` and `require('coveo.analytics')` both load `dist/library.js` and return the same exports, and browser bundlers load the same file. The package has no default export: replace `import analytics from 'coveo.analytics'` with `import * as analytics from 'coveo.analytics'` or named imports.

The ES module files end in `.js`: `dist/browser.mjs` becomes `dist/browser.js`, `dist/esm/*.mjs` becomes `dist/esm/*.js`, and `dist/library.mjs`, `dist/library.js` and `dist/library.es.js` are reached through the package root. Only the paths the `exports` map lists resolve: the package root, `coveo.analytics/modules`, `coveo.analytics/react-native` (now `dist/react-native.js`), `dist/browser.js`, `dist/esm/*.js`, the `coveoua` bundles, `dist/definitions/*` and `package.json`. These paths resolve only through `exports`: the `modules/` and `react-native/` folders are removed, so TypeScript projects need `moduleResolution` set to `node16`, `nodenext` or `bundler`, and React Native apps need Metro to read `exports`, as it does by default from React Native 0.79. A bare `import 'coveo.analytics'` in a browser bundle no longer defines `window.coveoua`: import `coveo.analytics/dist/coveoua.browser.js` or load the CDN snippet for that. The CDN files don't change.

See the [v3 to v4 upgrade notes for the other UI-Kit packages](https://github.com/coveo/ui-kit/blob/main/docs/upgrade-from-v3-to-v4.md), "CommonJS build of `coveo.analytics`".
