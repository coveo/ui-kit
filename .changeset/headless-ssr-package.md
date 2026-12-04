---
'@coveo/headless-ssr': minor
'@coveo/headless': minor
---

Server-side rendering for Headless moves into the new `@coveo/headless-ssr` package, released with the same version number as `@coveo/headless`: import search from `@coveo/headless-ssr` and commerce from `@coveo/headless-ssr/commerce`. They export the same names as the experimental SSR sub-packages of `@coveo/headless`, which this release removes, except `NavigatorContextProvider` and `ExternalEngineOptions`, and for commerce `BrowserNavigatorContextProvider` and `CoreSearchBox`. Build the navigator context with `buildNavigatorContext()` and pass it to `fetchStaticState()`, use `SearchBox` for the search box, and use `SearchEngineDefinitionOptions` or `CommerceEngineDefinitionOptions` for the options of an engine definition.
