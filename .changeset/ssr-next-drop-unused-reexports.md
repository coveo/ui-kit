---
'@coveo/headless': minor
'@coveo/headless-react': minor
---

The experimental SSR sub-packages no longer export `NavigatorContextProvider`, and the experimental commerce SSR sub-packages no longer export `BrowserNavigatorContextProvider` or `CoreSearchBox`. Their engine definitions refuse a navigator context provider: build the navigator context with `buildNavigatorContext()` and pass it to `fetchStaticState()` instead. For the search box, use the `SearchBox` type that the same sub-package exports.
