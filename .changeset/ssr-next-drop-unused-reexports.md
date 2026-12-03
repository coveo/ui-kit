---
'@coveo/headless-ssr': minor
'@coveo/headless-react': minor
---

Compared with the experimental SSR sub-packages of `@coveo/headless`, `@coveo/headless-ssr` doesn't export `NavigatorContextProvider` or `ExternalEngineOptions`, and its commerce entry doesn't export `BrowserNavigatorContextProvider` or `CoreSearchBox`. Its engine definitions refuse a navigator context provider: build the navigator context with `buildNavigatorContext()` and pass it to `fetchStaticState()` instead. For the search box, use the `SearchBox` type, and for the options of an engine definition, use `SearchEngineDefinitionOptions` or `CommerceEngineDefinitionOptions`.
