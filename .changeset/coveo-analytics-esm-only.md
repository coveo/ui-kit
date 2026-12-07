---
'coveo.analytics': major
---

The package ships only ES modules: the CommonJS build `dist/library.cjs` is removed, and `package.json` declares `"type": "module"` and an `exports` map, so only the paths that map lists resolve. On Node.js 24, `import` and `require('coveo.analytics')` both load `dist/library.js` and return the same exports; replace a default import with a namespace import or named imports. Deep `dist/` paths give way to named subpaths such as `coveo.analytics/history` or are removed, `coveo.analytics/modules` is removed in favor of the package root, and a bare `import 'coveo.analytics'` in a browser bundle no longer defines `window.coveoua`; the CDN files don't change.

See the [v3 to v4 upgrade notes for the other UI-Kit packages](https://github.com/coveo/ui-kit/blob/main/docs/upgrade-from-v3-to-v4.md), "CommonJS build of `coveo.analytics`".
