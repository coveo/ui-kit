---
'coveo.analytics': major
---

`coveo.analytics` is now compiled to ECMAScript 2024. The CDN scripts and the package root move from ES5, `coveo.analytics/headless` and `coveo.analytics/react-native` from ES2015, and `coveo.analytics/history` and `coveo.analytics/storage` from ES2020, so they now contain syntax such as `async` functions, optional chaining and class fields, which Internet Explorer 11 can't run. Make sure the tools that parse or re-bundle the package accept ES2024: for example, webpack 4 can't parse class fields, so upgrade to webpack 5. React Native apps need no change, since Metro's Babel preset transpiles the package for Hermes.

See the [v3 to v4 upgrade notes for the other UI-Kit packages](https://github.com/coveo/ui-kit/blob/main/docs/upgrade-from-v3-to-v4.md), "ECMAScript 2024 output of `coveo.analytics`".
