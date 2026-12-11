---
'@coveo/headless': minor
---

Headless now declares `"sideEffects": false` in its `package.json`, so a bundler drops the Headless modules your code doesn't use. For example, an app that builds a search engine and a search box, or that imports from `@coveo/headless-ssr`, gets a smaller bundle. Headless also adds its Day.js plugins (`utc`, `timezone`, `quarterOfYear` and `customParseFormat`) when it first needs them rather than when it loads. If your own code uses one of those plugins without adding it, call `dayjs.extend` for it yourself.
