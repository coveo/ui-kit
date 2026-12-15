## 3.62.1

### Patch Changes

- [#9424](https://github.com/coveo/ui-kit/pull/9424) [`594caf6`](https://github.com/coveo/ui-kit/commit/594caf6880cd03370e41a8a01fb8431c5e57a5b3) - Fix the search and commerce engines switching their `environment` to `prod` when their access token is renewed or updated. Renewing the token through `renewAccessToken`, dispatching `updateBasicConfiguration` without an `environment`, or calling `setAccessToken` on an SSR engine definition reset the environment, so an engine configured with `hipaa` sent its later requests to the production host. `updateBasicConfiguration` now changes the environment only when its payload sets one.

- [#9431](https://github.com/coveo/ui-kit/pull/9431) [`12c351e`](https://github.com/coveo/ui-kit/commit/12c351e9e311c261e8c4b15b73e00eedf576ede0) - When an engine configuration option is invalid, the logged error now names each invalid option and its reason, and says that none of the options of its block (the analytics configuration, the search configuration of the search, recommendation and insight engines, or the Case Assist configuration) apply: they keep their defaults or current values. Fix the options this error names so that the block applies.

## 3.62.0

### Minor Changes

- [#9352](https://github.com/coveo/ui-kit/pull/9352) [`e33a469`](https://github.com/coveo/ui-kit/commit/e33a469bd2427282e0a93c211bcb35dac568e22a) - The `loading` property of the insight attached results is deprecated, in the `AttachedResults` controller state, the `attachedResults` engine state and the `setAttachedResults` action payload. Headless never uses it, and the next major version removes it with no replacement. Stop reading it, omit it from the `setAttachedResults` payload, and track the loading of your attached results in your own code. Passing it to `setAttachedResults` now logs a deprecation warning once per engine.

- [#9324](https://github.com/coveo/ui-kit/pull/9324) [`28e4828`](https://github.com/coveo/ui-kit/commit/28e4828d861daf139f39a2ab6146565e7d38905d) - The `isFieldExpanded` property of commerce facet requests and responses is deprecated, with no replacement: the Commerce API only copies it from the request to the response, and removes it from both in June 2027. Headless keeps sending it until the next major version, which stops sending it and removes the property. Remove any code that reads or sets `isFieldExpanded` on commerce facets, including in a `preprocessRequest` hook.

- [#9398](https://github.com/coveo/ui-kit/pull/9398) [`984c2b4`](https://github.com/coveo/ui-kit/commit/984c2b435613ae3b3186e0026421eac0882648a9) - Search Agent requests now honor the existing `search.proxyBaseUrl` configuration, like Answer API requests. When a generated answer uses an `agentId` (as `atomic-generated-answer` does with `agent-id`), the `POST /api/v1/organizations/{org}/agents/{agentId}/answer` and `POST /api/v1/organizations/{org}/agents/{agentId}/follow-up` requests now go to `proxyBaseUrl` when it is set, instead of `{org}.org.coveo.com`. If your engine already sets `proxyBaseUrl`, your proxy must relay both endpoints, including their streamed `text/event-stream` responses, before you upgrade.

- [#9374](https://github.com/coveo/ui-kit/pull/9374) [`04ccc7a`](https://github.com/coveo/ui-kit/commit/04ccc7a28252c76ebcc9ff21eb2541e7f38db083) - The search, recommendation, Insight and Case Assist engines now log a warning when the analytics configuration sets `analyticsClientMiddleware`, `anonymous` or `disableBrowserPrivacySignals` without `analyticsMode: 'legacy'`. Only Coveo UA uses these options, so Event Protocol, the default analytics mode, ignores them. Without `analyticsMode`, `disableBrowserPrivacySignals: true` doesn't stop a Do Not Track or Global Privacy Control signal from disabling analytics. If you use Coveo UA, set `analyticsMode: 'legacy'`; otherwise, remove the options. The warning is logged once per engine, and once per engine definition in server-side rendering.

### Patch Changes

- [#9319](https://github.com/coveo/ui-kit/pull/9319) [`f885121`](https://github.com/coveo/ui-kit/commit/f8851219348c2a03bc6cdab3c49ea2a59c5a22af) - A commerce regular facet's value search no longer fails before sending its request when the latest search or listing response stopped returning the facet. It now sends the facet ID as `field`, like a category facet's value search in the same case. Filter suggestions for a regular facet, which failed the same way, now send their request too.

- [#9270](https://github.com/coveo/ui-kit/pull/9270) [`3dfacb5`](https://github.com/coveo/ui-kit/commit/3dfacb5bbdb6a01a195dc1ed3d63a2f79957cbeb) - A commerce parameter manager or URL manager built with `excludeDefaultParameters: true` now stays in sync with the engine in three cases. A context change, such as `setCurrency` on the `Context` controller, now clears the page, sort and facet parameters, as the engine does. It keeps the query, the page size and the manual numeric ranges, which the engine also keeps. Before, the manager kept returning the cleared parameters, so a URL could restore facet values the engine no longer applied. The SSR parameter managers always exclude default parameters, so SSR storefronts were affected. `updateNumericFacetValues` now replaces the facet's selected and excluded numeric range parameters with the values it receives. A selected query suggestion now reaches the URL: `selectQuerySuggestion` sets the query parameter to the suggestion's expression, so a search from a suggestion no longer keeps the previous query in the URL. In the experimental commerce SSR sub-package, `fetchStaticState()` and `hydrateStaticState()` now keep the facets and the page of `searchParams`, in the request they send and in the parameter manager, because the context is built before the parameter manager.

- [#9237](https://github.com/coveo/ui-kit/pull/9237) [`c30901d`](https://github.com/coveo/ui-kit/commit/c30901d5db5c4f6c91620ecfc9c3bb873ee28fb1) - Recommendation requests sent in `next` analytics mode now take the client ID, `capture`, referrer and page URL from the engine's navigator context, as search requests do. They previously sent the visitor ID stored by coveo.analytics, `capture: true` and `originLevel3` as the referrer, so with a custom `navigatorContextProvider`, a recommendation request and the click on one of its results carried different client IDs. Requests in `legacy` analytics mode are unchanged.

- [#9400](https://github.com/coveo/ui-kit/pull/9400) [`e9d3046`](https://github.com/coveo/ui-kit/commit/e9d3046e1a5f8a46d184c5619da23fe97167bbd1) - Search Agent follow-up questions, asked from a generated answer with an `agentId` (as `atomic-generated-answer` does with `agent-id`), now send the access token the engine holds when the question is asked, so they keep working after Headless renews the token or the application sets a new one. They previously sent the token the engine held when the generated answer controller was built. Follow-up questions also use the organization, environment and `search.proxyBaseUrl` that the engine holds at that time.

- [#9402](https://github.com/coveo/ui-kit/pull/9402) [`874534b`](https://github.com/coveo/ui-kit/commit/874534b42670da6a7029befa68062252e856eff4) - Search Agent requests of a generated answer with an `agentId` (as `atomic-generated-answer` does with `agent-id`) now renew an expired access token with `renewAccessToken`, as search requests do. Before it sends a follow-up question or retries the answer, Headless renews a token that expires within a minute. When the Search Agent API rejects the token of an answer or follow-up request (HTTP 401 or 419), Headless renews it and sends the request once more. These requests previously sent the expired token, so follow-up questions failed until the next query.

## 3.61.0

### Minor Changes

- [#9271](https://github.com/coveo/ui-kit/pull/9271) [`6761240`](https://github.com/coveo/ui-kit/commit/6761240bd3006be22014b73f4528d2635fb67ae7) - The `excludeDefaultParameters` prop of the commerce parameter and URL managers is deprecated. The next major version removes it and always excludes default parameters, so the state of these managers only holds the parameters that were set explicitly. This also changes the behavior when you omit the prop, which defaults to `false` today. Set the prop to `true` to get the version 4 behavior now, and read the effective sort and page size from the `Sort` and `Pagination` sub-controllers. Setting it to `false` now logs a deprecation warning once per engine.

- [#9265](https://github.com/coveo/ui-kit/pull/9265) [`22a9b1a`](https://github.com/coveo/ui-kit/commit/22a9b1a97f1e2a6cc13a38acada4c2ac4a47824d) - Commerce facet value exclusion is deprecated, with no replacement. The Commerce API doesn't support facet value exclusion: it ignores an excluded value, so excluding has no effect. This covers the `toggleExclude`, `toggleSingleExclude` and `isValueExcluded` methods of regular and numeric commerce facets, the `exclude` and `singleExclude` methods of the regular commerce facet's `facetSearch`, the `toggleExcludeFacetValue` and `toggleExcludeNumericFacetValue` action creators of `loadRegularFacetActions` and `loadNumericFacetActions` with their payload types, and the `fExcluded`, `nfExcluded` and `mnfExcluded` keys of `Parameters`. Calling one of these methods or action creators now logs a deprecation warning once per engine. Remove facet value exclusion from your commerce interface before you upgrade to the next major version, which removes these members.

- [#9159](https://github.com/coveo/ui-kit/pull/9159) [`0943bd8`](https://github.com/coveo/ui-kit/commit/0943bd859a320b4ae2a664275e37c5eb99bce6f5) - The commerce engine now logs a deprecation warning when a `preprocessRequest` hook changes a commerce request in a way that returns different results once the Commerce API removes its legacy facet request properties: a hierarchical facet whose `retrieveCount` differs from its `numberOfValues` under a selected value, or a facet value search without `field`. Each warning is logged once per hook, even when server-side rendering builds an engine for each request, and says what to do instead. Any other change a hook makes logs nothing.

- [#9228](https://github.com/coveo/ui-kit/pull/9228) [`0e47f35`](https://github.com/coveo/ui-kit/commit/0e47f35f251337b2eef8d9684822297713203bbc) - Deprecate the `show()` and `hide()` methods, the `isVisible` state property and the `isVisible` option of `initialState` of the `GeneratedAnswer` controller, in the search and insight sub-packages. Version 4 removes them, and the generated answer is always shown. Calling `show()` or `hide()`, or setting `initialState.isVisible` to `false`, now logs a warning through the engine logger, once per engine. To save space, use `collapse()` and `expand()` instead.

### Patch Changes

- [#9199](https://github.com/coveo/ui-kit/pull/9199) [`95498be`](https://github.com/coveo/ui-kit/commit/95498bea75ff6df146f8cc5987c5f9ebbd496129) - Selecting a commerce category facet value now works when the Commerce API returns `null` as the value's `moreValuesAvailable`, which it may do once it simplifies its facet responses in June 2027. Before, the selection failed validation, Headless logged an "Action dispatch error", and the facet stayed unchanged.

- [#9201](https://github.com/coveo/ui-kit/pull/9201) [`a324016`](https://github.com/coveo/ui-kit/commit/a32401682eaaf334e7e62c4f9ec27be504ba8eeb) - Commerce facet value searches now always send `field`. When the facet was no longer in the latest response, for example while a visitor kept typing in a category facet's search box or in a field suggestion, the request sent `facetId` alone, and the Commerce API plans to require `field` from June 2027. The request now sends the facet ID as `field` too. The Commerce API already uses the facet ID as the field to search, so the same values come back.

- [#9200](https://github.com/coveo/ui-kit/pull/9200) [`9f3e6a0`](https://github.com/coveo/ui-kit/commit/9f3e6a0a4be54eaef755285c7cfbac3bc06a5f37) - Commerce numeric facets now always report `canShowLessValues` as `false`. The Commerce API ignores the number of values requested for a numeric facet, so showing fewer values can't shorten its list of ranges. Without this fix, once the Commerce API stops returning `numberOfValues` on numeric facets, planned for June 2027, a numeric facet with two or more ranges and one of them unselected would report `true`, and an interface that reads it would show a "Show less" option that has no effect.

- [#9157](https://github.com/coveo/ui-kit/pull/9157) [`639430d`](https://github.com/coveo/ui-kit/commit/639430d13edc08ed3869954f1ace3d41b1a9be9e) - Under a selected category, commerce facet requests now send the number of child values to return in `numberOfValues` as well as in `retrieveCount`, so results stay the same once the Commerce API stops reading `retrieveCount`.

- [#9275](https://github.com/coveo/ui-kit/pull/9275) [`bd38c21`](https://github.com/coveo/ui-kit/commit/bd38c21b9b22f881300cf165d5e6713564320c6c) - The commerce URL manager now notifies its subscribers when the sort keeps the same fields in a different priority, or when a category facet selects the same values in a different order. It used to treat these fragments as equivalent, so the URL kept the previous sort or category path.
  
  The commerce and search parameter serializers now tolerate a `%` that doesn't start a valid escape in the query or a facet value. They keep that `%` as typed and still decode the valid escapes around it, so a hash such as `#q=100%` no longer throws `URIError: URI malformed` when a URL manager is built, and `#f-brand=caf%C3%A9%` restores `café%`. A value that isn't valid UTF-8 is kept as typed.

- [#9132](https://github.com/coveo/ui-kit/pull/9132) [`1a61e27`](https://github.com/coveo/ui-kit/commit/1a61e27fd0bf7d2659a7bab3aab5ef006fc0b489) - Search, insight, case assist and recommendation analytics events sent in `next` analytics mode now use the engine's `navigatorContextProvider`. In the browser, these events previously carried the visitor ID that the event protocol client stored itself, along with the browser's location, referrer and user agent, instead of the values the provider returns.

## 3.60.0

### Minor Changes

- [#9015](https://github.com/coveo/ui-kit/pull/9015) [`1de3ea5`](https://github.com/coveo/ui-kit/commit/1de3ea5428b33aaafe50f7b1e304e1f9319292f6) - The commerce date facet is deprecated: `DateFacet`, `DateFacetState`, `DateFacetValue`, `DateFilterRange`, `DateRangeRequest`, `buildDateRange`, `loadDateFacetActions` with its action creators and payload types, the `'dateRange'` facet type, and the `df` and `dfExcluded` keys of `Parameters`. The Commerce API removes date range facets in June 2027, with no replacement, and the next major version of Headless removes these members. The action creators of `loadDateFacetActions` now log a deprecation warning, once per engine, and the date facet members of the search entry point stay as they are. Remove the commerce date facet code from your interface before you upgrade to the next major version.

- [#9035](https://github.com/coveo/ui-kit/pull/9035) [`91ae6ef`](https://github.com/coveo/ui-kit/commit/91ae6efefe8e770932a8b69fa6fc9280c23e6a99) - The `isAutoSelected` and `isSuggested` properties of commerce facet values are deprecated, with no replacement: the Commerce API stops returning them in June 2027. The `updateCoreFacetIsFieldExpanded` and `updateAutoSelectionForAllCoreFacets` action creators of `loadCoreFacetActions` are deprecated too, because the Commerce API ignores the request properties they set, and calling either one now logs a deprecation warning once per engine. To show more or fewer facet values, use the `showMoreValues` and `showLessValues` methods of the facet controller, and remove any call to `updateAutoSelectionForAllCoreFacets`. The next major version removes these members.

- [#8898](https://github.com/coveo/ui-kit/pull/8898) [`2df76b7`](https://github.com/coveo/ui-kit/commit/2df76b78414dd09b2d183f6984b60ae474c14403) - In the experimental commerce SSR sub-package, `enableResults` is set once on the engine definition, as `true` or as `{search, listing}`, and applies to the listing and search requests that the controllers of the definition send: product list, pagination, sort, facets, summary, breadcrumbs, parameter manager, search box, recent queries list, did-you-mean, query trigger and filter suggestions all build their requests with the flag of the definition, as does the first request of `fetchStaticState()`. Requests dispatched through action loaders take their own `enableResults`. The flag leaves `defineProductList()`, `defineSearchBox()`, `defineRecentQueriesList()`, `defineDidYouMean()` and `defineQueryTrigger()`, and `ProductListOptions` and `DidYouMeanOptions` leave the sub-package. `buildFilterSuggestionsGenerator()` takes an `enableResults` option, like `buildSearch()`, so the search that a selected filter suggestion triggers can fill `results`. See the upgrade guide, "`enableResults`".

- [#8932](https://github.com/coveo/ui-kit/pull/8932) [`4cec1cc`](https://github.com/coveo/ui-kit/commit/4cec1ccc2d764829899a13754c6eade9b2f64b26) - In the experimental commerce SSR sub-package, the new `CommerceStaticState` and `CommerceHydratedState` types take the controllers of the definition and its solution type, so editor tooltips and compiler errors list the controllers of the page by name, the baked-in ones included. The `HydratedState`, `FetchStaticState`, `HydrateStaticState`, `HydrateStaticStateOptions` and `CommerceEngineDefinitionBuildResult` types are removed: use `InferStaticState<typeof definition>` and `InferHydratedState<typeof definition>` instead. In the React wrapper, the `StateProvider` is typed with the controllers of its page, and `buildProviderWithDefinition()` infers its type parameters from the definition, so remove explicit type arguments. Both experimental SSR sub-packages now export `ControllerStaticState`, the type of each controller snapshot, so code that emits declarations can name it. The React wrapper exports `StateProviderProps`, and its controller hooks keep their subscription and their `methods` object for as long as the controller is the same, so a re-render of the provider no longer subscribes again or creates new `methods`.

- [`aa09802`](https://github.com/coveo/ui-kit/commit/aa09802b7d02be159c28231d3c94aed863e68f2d) - In the experimental commerce SSR sub-package, recommendation slots are requested from any engine definition: `fetchStaticState()` of the listing, search and standalone definitions takes `recommendations` (the names of the slots to request, typed from the definition) and `productId` (the product to seed them with), and the slot requests run alongside the listing or search request with the same engine. A page with recommendations needs one fetch, one engine and one provider instead of a second engine with its own copy of the cart and context. `recommendationEngineDefinition` and the `recommendation` solution type are removed: `standaloneEngineDefinition.fetchStaticState({recommendations})` covers pages that only show recommendations. `RecommendationNames` is exported.

- [#8889](https://github.com/coveo/ui-kit/pull/8889) [`138eca7`](https://github.com/coveo/ui-kit/commit/138eca753b29e98c36effe77e274b880381f3031) - In the experimental commerce SSR sub-package, `context.view.url` is optional in `fetchStaticState()`: it defaults to `navigatorContext.location`, so the Commerce API and the analytics report the same page without repeating the URL. When neither is set, the error says so.

- [#8887](https://github.com/coveo/ui-kit/pull/8887) [`b026655`](https://github.com/coveo/ui-kit/commit/b026655a036537eb71ba1d25b546a6923b3e47bc) - In the experimental SSR sub-packages, mistakes now fail with a named error instead of unexpected behavior: hydrating a static state with another engine definition than the one that fetched it throws a `SolutionTypeMismatchError` (the static state carries its `solutionType`), two recommendation controllers targeting the same slot throw at definition time, a search controller named `parameterManager` throws at definition time like the reserved commerce names, and invalid `fetchStaticState()` options say so (on commerce, naming the engine definition). `MultipleRecommendationError` and `SolutionTypeMismatchError` are exported, together with the `BuildConfig`, `EngineStaticState`, `AugmentedControllerDefinition` and `TabManagerDefinition` types. The visitor's IP address (`forwardedFor`) is no longer serialized into the static state sent to the browser.

- [#8996](https://github.com/coveo/ui-kit/pull/8996) [`3c850c7`](https://github.com/coveo/ui-kit/commit/3c850c7387bdae33e9a332b22103842be3b1f6fa) - On the experimental SSR sub-packages, the client ID now decides whether a visitor is tracked: when the navigator context has an empty client ID, the engine built for the request sends no analytics and captures nothing, even with `capture: true`, on the server and in the browser after hydration; `capture: false` does the same for a visitor who has a client ID. Pass a client ID only for visitors who agreed to analytics where the law requires it. `CLIENT_ID_COOKIE_NAME` names the cookie in which to persist the client ID so the browser and the next requests report the same visitor.

- [#8934](https://github.com/coveo/ui-kit/pull/8934) [`02514bb`](https://github.com/coveo/ui-kit/commit/02514bb55ae943a7b648d4adb768a9d6bccf3cf6) - In the experimental SSR sub-packages, every engine definition fulfils one plain contract, the new `EngineDefinition<TStaticState, THydratedState, TFetchOptions>` type: `fetchStaticState()` returns the static state and `hydrateStaticState()` takes it as is. Use it to type code that works with any definition, such as a provider: constrain `TStaticState` to `{controllers: object}` and `THydratedState` to `{engine: unknown; controllers: object}` when the code reads them, and add `TFetchOptions` when it fetches. The type parameters are inferred from the definition passed in, so the controllers stay typed. See the upgrade guide, "Engine definition types".

- [#8930](https://github.com/coveo/ui-kit/pull/8930) [`e0ff680`](https://github.com/coveo/ui-kit/commit/e0ff680f7079713bf91b8ce0b3f6328a80c22c13) - In the experimental SSR sub-packages, `hydrateStaticState()` takes exactly what `fetchStaticState()` returns: pass the static state as is. An object built by hand, such as `{searchActions, navigatorContext, context}`, no longer compiles.

- [#8890](https://github.com/coveo/ui-kit/pull/8890) [`b50ca02`](https://github.com/coveo/ui-kit/commit/b50ca02cf4d77e08207aec10a57d1655e210b42e) - In the experimental SSR sub-packages, the inference helper types that only the React wrappers used are removed: `InferControllersMapFromDefinition`, `InferControllerStaticStateMapFromDefinitions`, `InferControllerStaticStateMapFromDefinitionsWithSolutionType`, `InferControllerStaticStateFromController` and `InferControllerStaticStateMapFromControllers`. Read the controllers of a page from `InferStaticState<typeof definition>['controllers']` and `InferHydratedState<typeof definition>['controllers']`.

- [#8888](https://github.com/coveo/ui-kit/pull/8888) [`987a91c`](https://github.com/coveo/ui-kit/commit/987a91c03b37cf78954ce957cb51364c8783099a) - The experimental SSR sub-packages export `buildNavigatorContext()`, which builds the navigator context of a server-side request from its headers (a `Headers` instance or a plain object), the page URL and the visitor's client ID. When no valid client ID is provided, the client ID is left empty and the requests are sent without analytics capture.

- [#8890](https://github.com/coveo/ui-kit/pull/8890) [`b50ca02`](https://github.com/coveo/ui-kit/commit/b50ca02cf4d77e08207aec10a57d1655e210b42e) - In the experimental SSR sub-packages, definers take static options only and `fetchStaticState()` takes page facts only: `navigatorContext`, `accessToken`, `context`, `cart`, `searchParams`, `productId` and `recommendations` for commerce, and `navigatorContext`, `accessToken`, `searchParams` and `context` (the custom context values) for search. The per-request `controllers` option, `buildWithProps()` on controller definitions, `InferControllerPropsMapFromDefinitions`, `EngineDefinitionControllersPropsOption`, `MissingControllerProps`, `CartBuildProps`, `SSRParameterManagerProps`, `SearchParameterManagerBuildProps` and `controllerProps` in the static state are removed, and the static state carries `state` only per controller. A hand-written controller definition implements `build(engine, context)`, where `context` is a `ControllerBuildContext` holding the page facts and, on commerce, the solution type; the search sub-package exports `ControllerDefinition` to type one. `defineProductEnrichment()` takes its placements as static options and seeds the badges with `productId`; `defineRecommendations()` seeds its slot the same way. The search `context` controller is included in every search definition, like `parameterManager`, so `defineContext()`, `defineSearchParameterManager()`, `defineUrlManager()` and the `UrlManager` types leave the search sub-package, and `defineCart()`, `defineContext()` and `defineParameterManager()` leave the commerce sub-package. See the upgrade guide, "Controller props" and "Search context".

- [`51082a0`](https://github.com/coveo/ui-kit/commit/51082a0f4df6f187872743529e7c7d6eb57fb758) - In the experimental search SSR sub-package, the new `SearchStaticState<typeof controllers>` and `SearchHydratedState<typeof controllers>` types name the states after the controllers of the definition, so editor tooltips and compiler errors list them. The `HydratedState`, `FetchStaticState` and `HydrateStaticState` types are removed: use `InferStaticState<typeof definition>` and `InferHydratedState<typeof definition>`, and `typeof definition.fetchStaticState` or `typeof definition.hydrateStaticState` for the functions. Write `SearchEngineDefinition<typeof controllers>`, without the engine type argument. In the experimental commerce SSR sub-package, `EngineStaticState<UnknownAction, TStates>` becomes `EngineStaticState<TStates>`.

- [`72a1fec`](https://github.com/coveo/ui-kit/commit/72a1fecdd3fc3394e6452ddfc0f04c80ba9431f1) - In the experimental SSR sub-packages, the static state types every controller as a `{state}` snapshot, the ones the definitions add on their own (`parameterManager`, and the commerce `cart` and `context`) included: read `state` from the static state, and call controller methods on the controllers that `hydrateStaticState()` returns. The hydrated controllers of search definitions now include the `parameterManager` they always built, and those of the commerce standalone definition no longer include one, since it never built it: use the listing or search definition on pages that need a parameter manager. The engine definition options no longer accept `navigatorContextProvider`, which was ignored: pass `navigatorContext` to `fetchStaticState()`, and the `SearchEngineOptions` type of the experimental search SSR sub-package leaves it out. The commerce search `searchParams` option is now optional, as it already was at runtime.

- [#8954](https://github.com/coveo/ui-kit/pull/8954) [`bdf7784`](https://github.com/coveo/ui-kit/commit/bdf778431f7c678219304a63b2bda8f4991dbee8) - Headless now logs a warning through the engine logger the first time an engine uses `restoreTab`, the `activeTab` option of the facet, category facet, date facet and numeric facet register actions, `buildFieldSuggestionsGenerator`, or calls the generated answer `logCitationClick` without an `answerId`. Version 4 removes these APIs. Use `loadTabSetActions(engine).updateActiveTab` instead of `restoreTab`, omit the `activeTab` option, use `buildFilterSuggestionsGenerator` instead of `buildFieldSuggestionsGenerator`, and pass the answer ID to `logCitationClick`. Unlike `restoreTab`, `updateActiveTab` also resets pagination and deselects the facets hidden on that tab, so dispatch it before restoring them. The warnings follow the configured log level.

- [#8955](https://github.com/coveo/ui-kit/pull/8955) [`50c4560`](https://github.com/coveo/ui-kit/commit/50c4560969adfd792172775421762bd2a872ff15) - The legacy server-side rendering APIs now log a warning the first time a deprecated member is used, once per engine definition so that a server doesn't log it on every request. This covers `build`, `fetchStaticState.fromBuildResult`, `hydrateStaticState.fromBuildResult`, `setNavigatorContextProvider`, `getAccessToken`, `setAccessToken` and the `extend` build option of the search and commerce definitions. It also covers the `listing` and `search` options of the commerce definers. Each warning says what to use instead, and the warnings follow the configured log level.

### Patch Changes

- [#9032](https://github.com/coveo/ui-kit/pull/9032) [`685012b`](https://github.com/coveo/ui-kit/commit/685012baad423ce18217fbadc642283314c7d4b7) - Commerce facet value searches and field suggestions now send the facet `field` along with its `facetId`. When a commerce facet response has no `facetId`, Headless uses the facet `field` as its ID. Show more and show less on commerce regular and category facets now use the initial number of values that the Commerce API returns, when it returns one. These changes keep commerce facets working as the Commerce API moves to a simpler facet contract. No code change is needed.

- [#9088](https://github.com/coveo/ui-kit/pull/9088) [`af6bdf7`](https://github.com/coveo/ui-kit/commit/af6bdf7723c1d128d15b34b639fa926f73e2096a) - Facets now accept up to 50 `allowedValues` (was 25), matching the Search API. Using more than 25 values requires the Search API to accept it for your organization.

- [#9129](https://github.com/coveo/ui-kit/pull/9129) [`d15c508`](https://github.com/coveo/ui-kit/commit/d15c5088298a6e1555851d912d561d9adb5afcb8) - Commerce and search requests no longer send `capture: true` without a client ID. A navigator context that returned `capture: true` with an empty or blank `clientId`, or, for commerce, with analytics disabled, made the Commerce API reject every request with `CLIENT_ID_REQUIRED`. Headless now sends `capture: false` in those cases, and Search API requests that carry analytics parameters follow the same rule. The engine logs a warning, once, when analytics are enabled and the navigator context sets `capture: true` without a `clientId`.

- [#9121](https://github.com/coveo/ui-kit/pull/9121) [`d6c0252`](https://github.com/coveo/ui-kit/commit/d6c02526763dcc3f766b40670c6038ad136fb7cd) - Fix a stale `clientId` in requests when a custom `navigatorContextProvider` returns a new value after the engine starts. Commerce requests could send an empty `clientId` with `capture: true`, which the Commerce API rejects with `CLIENT_ID_REQUIRED`. Search requests with `analyticsMode: 'next'` had the same stale `clientId`. Headless now calls the provider each time it needs a value, which can be several times per request.

- [#8483](https://github.com/coveo/ui-kit/pull/8483) [`d334a4b`](https://github.com/coveo/ui-kit/commit/d334a4be4b33d24e08d37b5b192aa83315ab994a) - Removing sunsetted experimental feature: commerce location facets
  
  Commerce location facets were an experimental feature behind a platform feature flag, and the feature is now retired. The `FacetGenerator` no longer creates location facet controllers, `lf-*` URL parameters are no longer restored, and facets of an unsupported type such as `location` are dropped from commerce responses.
  
  `loadLocationFacetActions`, `LocationFacetActionCreators`, `ToggleSelectLocationFacetValuePayload`, `LocationFacet`, `LocationFacetState`, `LocationFacetValue` and `LocationFacetValueRequest` are still exported, so code that imports them keeps compiling. They are deprecated, have no effect, and will be removed in the next major version. Remove them from your code.
  
  **Semantically Breaking changes in `@coveo/headless`:**
  
  - Removed `'location'` from the `FacetType` union. Code that compares a facet type with `'location'` no longer compiles.
  - Removed the `lf` key from the `Parameters` type. Code that builds `Parameters` with an `lf` key no longer compiles.
  
  The user location context API is **not** removed. `Context.setLocation`, `UserLocation`, and `SetLocationPayload` are unchanged, and `context.user.latitude` and `context.user.longitude` are still sent on commerce requests.
  
  > [!NOTE]
  > While the change is semantically breaking from a pure JavaScript/TypeScript API perspective, we decided that the removal of the API of a defunct *experimental* feature falls within the realm of acceptable breaking changes within a major.

- [#9054](https://github.com/coveo/ui-kit/pull/9054) [`883b598`](https://github.com/coveo/ui-kit/commit/883b598ebf4fddb9e6b0506b8f88261576e17c62) - In the experimental commerce SSR sub-package, `ControllerDefinition` keeps the `search`, `listing` and `standalone` flags that tell the engine definitions which kinds of page build a hand-written controller definition: check the definition with `satisfies ControllerDefinition<YourController>` and set the flag of each kind of page it serves, such as `listing: true`.

- [#8946](https://github.com/coveo/ui-kit/pull/8946) [`c7a446a`](https://github.com/coveo/ui-kit/commit/c7a446abcb67553e1200c2043f620a03c18c8746) - In the experimental commerce SSR sub-package, an alias of the static state, such as `type ListingStaticState = InferStaticState<typeof listingEngineDefinition>`, now shows as `CommerceStaticState<…>` in editor tooltips, like a variable of that type, instead of an intersection of internal types. Its members are unchanged.

- [#8924](https://github.com/coveo/ui-kit/pull/8924) [`f2e9c0a`](https://github.com/coveo/ui-kit/commit/f2e9c0afcdf121fdb3ecf72be7cc575e3cd2ce53) - In the experimental search SSR sub-package, `SearchEngineDefinitionOptions` checks the controllers of a configuration without a type argument, so `satisfies SearchEngineDefinitionOptions` is enough for a configuration kept in its own file.

- [#8884](https://github.com/coveo/ui-kit/pull/8884) [`a5648ad`](https://github.com/coveo/ui-kit/commit/a5648ad6113759e46c697f305405dba007eeb1a2) - Correct the TSDoc examples of the experimental SSR sub-packages: the `hydrateStaticState()` example uses controllers that the definition builds, and the `defineCommerceEngine()`, `InferStaticState` and `InferHydratedState` examples destructure the engine definitions and name their types after the page.

## 3.59.0

### Minor Changes

- [#8912](https://github.com/coveo/ui-kit/pull/8912) [`aea49cd`](https://github.com/coveo/ui-kit/commit/aea49cdaef393bf7d6d7b4b519fff9e6f0c23730) - In the experimental commerce SSR sub-package, the engine definition configuration no longer accepts a `cart`. A definition is shared by every request, so the cart comes from `fetchStaticState()` only.

### Patch Changes

- [#8938](https://github.com/coveo/ui-kit/pull/8938) [`2472f58`](https://github.com/coveo/ui-kit/commit/2472f5888fcf47b0055b59a69a09bdb310fbb22f) - Make `enableAnalytics()` and `disableAnalytics()` work on the commerce engine. Before, they had no effect: the engine kept the analytics state it was built with, so events were still sent after `disableAnalytics()`.

- [#8909](https://github.com/coveo/ui-kit/pull/8909) [`e7a84e1`](https://github.com/coveo/ui-kit/commit/e7a84e1272991e411bff60adb003a4a0b3ba9efb) - In the experimental commerce SSR sub-package, `hydrateStaticState()` now awaits the replayed actions with `Promise.all()` instead of awaiting an array of promises. The replayed actions already settle while they are dispatched, so the hydration timing does not change.

- [`0fc1e71`](https://github.com/coveo/ui-kit/commit/0fc1e714a1dc481bf3b3963f994015bf068ca6de) - In the experimental commerce SSR sub-package, a recommendation slot listed twice in `fetchStaticState()` is requested once instead of making the call wait forever.

- [#8911](https://github.com/coveo/ui-kit/pull/8911) [`ecdf14b`](https://github.com/coveo/ui-kit/commit/ecdf14b11720a71736a0393fd06024d6c96d2b20) - In the experimental SSR sub-packages, a missing navigator context no longer makes the platform client skip the configured `preprocessRequest`, and the warning about a missing `forwardedFor` names `fetchStaticState()`.

- [#8907](https://github.com/coveo/ui-kit/pull/8907) [`95d6e97`](https://github.com/coveo/ui-kit/commit/95d6e97e9c6b471425ad1a6b82fd0eea5547b8f9) - In the experimental commerce SSR sub-package, recommendation slots are now seeded with the `productId` passed to `fetchStaticState()`.

- [`a925e7f`](https://github.com/coveo/ui-kit/commit/a925e7f253283cd88734c6d045bf27c2dcecf769) - In the experimental search SSR sub-package, hydration replays the search actions of the static state once instead of twice.

- [#8913](https://github.com/coveo/ui-kit/pull/8913) [`350dd35`](https://github.com/coveo/ui-kit/commit/350dd35c0b5678edcae305058bc9a86cadfc10f6) - In the experimental SSR sub-packages, the static state passed to `hydrateStaticState()` is no longer mutated.

## 3.58.1

### Patch Changes

- [#8614](https://github.com/coveo/ui-kit/pull/8614) [`8a12041`](https://github.com/coveo/ui-kit/commit/8a12041619d0ebbabfc9f017a7e959291d5911a1) - Exclude spotlight content from the commerce search and product listing summary product counts (`totalNumberOfProducts` and `lastProduct`).

## 3.58.0

### Minor Changes

- [#8704](https://github.com/coveo/ui-kit/pull/8704) [`a873e42`](https://github.com/coveo/ui-kit/commit/a873e42c94519da6e7545b4f63b8c1973b30b2ec) - Add an optional per-request `navigatorContext` to `fetchStaticState()`, `hydrateStaticState()` and `build()` in `@coveo/headless/ssr`. It applies to that call only, without mutating the shared engine definition, so concurrent requests no longer risk sending each other's client ID, user agent or `x-forwarded-for` address. When it is omitted, the provider set with `setNavigatorContextProvider()` is still used. The "Missing navigator context" warning and the `setNavigatorContextProvider()` deprecation notice now point to this option.

### Patch Changes

- [#8669](https://github.com/coveo/ui-kit/pull/8669) [`5d3b308`](https://github.com/coveo/ui-kit/commit/5d3b308072ac7b92324e50acb68e34088ce05f18) - Remove a controller's listener from the engine when its last subscriber unsubscribes, whatever the order in which its subscribers unsubscribe. Before, the listener was only removed when the first subscriber was also the last to unsubscribe. Otherwise it stayed registered, and the controller kept comparing its state on every state change for the rest of the session.

- [#8693](https://github.com/coveo/ui-kit/pull/8693) [`8af7566`](https://github.com/coveo/ui-kit/commit/8af7566cac333724f18d96d4a7d27ac09f415d5f) - Fix `@coveo/headless/ssr` sending the first request's `x-forwarded-for` header on every later request. `fetchStaticState()` stored its forwarded-for wrapper on the shared engine definition, and that wrapper kept reading the navigator context of the request that created it, so later `setNavigatorContextProvider()` calls no longer changed the header. Each engine now gets its own wrapper, on a copy of the definition options, so each request forwards its own address.

- [#8698](https://github.com/coveo/ui-kit/pull/8698) [`0a95379`](https://github.com/coveo/ui-kit/commit/0a953790155e0411965e315e6232d1a46e8e5084) - Deprecate `getAccessToken()` and `setAccessToken()` on the `@coveo/headless/ssr` engine definition, as on `@coveo/headless/ssr-commerce`. To renew an expiring token, configure `renewAccessToken`; to change the token of an engine you already have, dispatch `updateBasicConfiguration({accessToken})` from `loadConfigurationActions(engine)`.

- [#8695](https://github.com/coveo/ui-kit/pull/8695) [`480c745`](https://github.com/coveo/ui-kit/commit/480c745440f52308eaf97f139d0220939d809525) - Correct the deprecation notice of `ControllerDefinitionOption`, which types the `listing` and `search` options of seven `@coveo/headless/ssr-commerce` definers such as `definePagination`. It said the interface was no longer used; it now says these options will be removed in the next major version, and to omit them so the controller is built for both search and product listing pages. The documentation of the seven definers now says the same, because editors don't show the interface's notice where these options are passed.

- [#8702](https://github.com/coveo/ui-kit/pull/8702) [`a292905`](https://github.com/coveo/ui-kit/commit/a2929053c49aa386ad4a2b0a8399ea1796bfefe8) - Fix three misleading deprecation notices on the SSR commerce sub-packages. `FetchStaticStateOptions` no longer points to `BuildConfig`, which `@coveo/headless/ssr-commerce` doesn't export. `defineCart` now names the cart controller. The `navigatorContext` prop of the `@coveo/headless-react/ssr-commerce` providers no longer says to set the navigator context when fetching the static state.

- [#8694](https://github.com/coveo/ui-kit/pull/8694) [`2f1cde8`](https://github.com/coveo/ui-kit/commit/2f1cde8075b46addfa1d9ae4489227022829920f) - Stop the SSR "Missing navigator context" warning from recommending the deprecated `setNavigatorContextProvider`. On `@coveo/headless/ssr-commerce`, it now says to pass `navigatorContext` to `fetchStaticState()` and `hydrateStaticState()`. On `@coveo/headless/ssr`, it says to pass a `navigatorContextProvider` to `defineSearchEngine()`, which the `setNavigatorContextProvider` deprecation notice now recommends too, instead of a `navigatorContext` option that `fetchStaticState()` doesn't accept.

## 3.57.3

### Patch Changes

- [#8627](https://github.com/coveo/ui-kit/pull/8627) [`ef62433`](https://github.com/coveo/ui-kit/commit/ef62433af99d60c4aac4edf94c273ceba9108e96) - Exclude the selected value from commerce category facet search results by sending its path in `ignorePaths`.

## 3.57.2

### Patch Changes

- Updated dependencies [[`2535634`](https://github.com/coveo/ui-kit/commit/25356348d331a6e123735a73df411589b2bc2a7f)]:
  - coveo.analytics@2.33.1

## 3.57.1

### Patch Changes

- [#8500](https://github.com/coveo/ui-kit/pull/8500) [`cf041b2`](https://github.com/coveo/ui-kit/commit/cf041b24270e676226781613a705d98042b4d728) - Clarify in the `setNavigatorContextProvider` deprecation notice that it mutates the shared engine definition and is therefore unsafe under server concurrency, and point to passing `navigatorContext` per request when fetching the static state.

- [#8516](https://github.com/coveo/ui-kit/pull/8516) [`3c4e3d2`](https://github.com/coveo/ui-kit/commit/3c4e3d2567eb327d3a79caf2e10b915a5a2a6a46) - Fix an issue in commerce where a manually set numeric facet range persisted and was still sent in subsequent queries after clearing filters (e.g. via a search box submission), even though it had been removed from the URL parameters.

## 3.57.0

### Minor Changes

- [#8494](https://github.com/coveo/ui-kit/pull/8494) [`3ed8932`](https://github.com/coveo/ui-kit/commit/3ed89324378ac78465eccd7c377dc304e5fd8dcf) - feat(headless): support a per-request access token in SSR commerce `fetchStaticState()` and `hydrateStaticState()`

  The `@coveo/headless/ssr-commerce` engine definition now accepts an optional `accessToken` when
  fetching the static state, hydrating it, or calling `build()`. It overrides the definition's
  configured token for that call only, without mutating the shared definition — the supported way to
  use per-user search tokens in a multi-tenant server process. When omitted, the definition's
  configured token is used.

  Pass the same token to `hydrateStaticState()` that was used for `fetchStaticState()` so the hydrated
  engine keeps querying with the same permissions. The hydrated engine outlives the call, so it stays
  subscribed to `setAccessToken()` updates; the request-scoped engine built by `fetchStaticState()`
  does not, which keeps a per-request token safe from concurrent updates on the shared definition.

- [#8495](https://github.com/coveo/ui-kit/pull/8495) [`a01e1f3`](https://github.com/coveo/ui-kit/commit/a01e1f3e38255bbc42ebaf0604977f5576d6bb74) - feat(headless): support a per-request navigator context in SSR commerce `fetchStaticState()` and `hydrateStaticState()`

  The `@coveo/headless/ssr-commerce` engine definition now accepts an optional `navigatorContext` when
  fetching the static state, hydrating it, or calling `build()`. It is applied to that call only,
  without mutating the shared definition. When omitted, the provider set with
  `setNavigatorContextProvider` is used.

  This also removes the shared-options mutation on the static-state path, which caused a more serious
  problem than a race. `fetchStaticState()` used to assign the forwarded-for wrapper onto the shared
  `configuration.preprocessRequest`, and that wrapper resolves its navigator context from the options
  object it captured. Because the augmentation short-circuits on an already-wrapped function, the
  wrapper created by the first request was reused for the lifetime of the process — so every subsequent
  request sent the **first** request's `x-forwarded-for` value, regardless of any later
  `setNavigatorContextProvider()` call. The augmentation now happens per request, on a copy, so each
  request forwards its own address.

- [#8504](https://github.com/coveo/ui-kit/pull/8504) [`9e88f88`](https://github.com/coveo/ui-kit/commit/9e88f885cf4f126f405d4248073544cedbd0f404) - **BREAKING (open alpha)** `@coveo/headless/ssr-commerce-next`: removed `getAccessToken()` and
  `setAccessToken()` from the commerce engine definitions, along with the shared access-token manager
  behind them.

  The access token is now configured the same way as `navigatorContext`: per request, through the build
  config, with no setter on the shared definition. This removes a class of concurrency bug — the shared
  token manager pushed updates into engines that had already been built with their own per-request
  token, so a queued or concurrent `setAccessToken()` could silently replace one request's token.

  Migrate as follows:

  - To choose the token for a request, pass `accessToken` to `fetchStaticState()`. It is returned with
    the static state, so passing that static state to `hydrateStaticState()` carries the token to the
    client automatically.
  - To rotate an expiring token on an engine that is already running, configure `renewAccessToken` on
    the engine configuration. The engine renews proactively before a request and reactively on an
    unauthorized response.

  `@coveo/headless/ssr-commerce` is unchanged: `getAccessToken()` and `setAccessToken()` still work
  there but are now deprecated, with the same migration path.

- [#8505](https://github.com/coveo/ui-kit/pull/8505) [`c3d3669`](https://github.com/coveo/ui-kit/commit/c3d36693a342c9467b4e65e3f1773b894821f7a8) - `@coveo/headless/ssr-next`: added an optional per-request `accessToken` to the search `BuildConfig`,
  so `fetchStaticState()` and `hydrateStaticState()` can use a per-user search token without mutating
  the shared engine definition. When omitted, the definition's configured token is used.

  **BREAKING (open alpha)** removed `getAccessToken()` and `setAccessToken()` from the search engine
  definitions, along with the shared access-token manager behind them.

  The access token is now configured like `navigatorContext`: per request, through the build config,
  with no setter on the shared definition. `setAccessToken()` wrote to the module-level definition that
  every request reads, so two overlapping requests could cross tokens and one user could issue requests
  under another user's permissions.

  Migrate as follows:

  - To choose the token for a request, pass `accessToken` to `fetchStaticState()`. It is returned with
    the static state, so passing that static state to `hydrateStaticState()` carries the token to the
    client automatically.
  - To rotate an expiring token on an engine that is already running, configure `renewAccessToken` on
    the engine configuration. The engine renews proactively before a request and reactively on an
    unauthorized response.

  This brings the search engine definition in line with the commerce one.

## 3.56.0

### Minor Changes

- [#8481](https://github.com/coveo/ui-kit/pull/8481) [`01434bc`](https://github.com/coveo/ui-kit/commit/01434bcbd3ee4e6545fa874bb0f0f5e4d0b46ef8) - feat(headless): support a per-request access token in SSR commerce `fetchStaticState()`

  `fetchStaticState()` (and `hydrateStaticState()`) in `/ssr-commerce-next` now accept an optional
  `accessToken` in their build config. When provided, it overrides the engine definition's configured
  access token for that request only, without mutating the shared definition — the supported way to
  use per-user Coveo search tokens in a multi-tenant server process. When omitted, the definition's
  configured token is used, so the change is fully backward compatible.

### Patch Changes

- [#8480](https://github.com/coveo/ui-kit/pull/8480) [`818bdf0`](https://github.com/coveo/ui-kit/commit/818bdf001edfdafa887ea49c0880f3cb2ce7e9ce) - fix(headless): bound the memoized relay-instance selector to prevent unbounded growth

  `getRelayInstanceFromState` used reselect's default `weakMapMemoize`, which never evicts
  primitive cache keys. Because the selector is keyed by `accessToken` (a string), servers using
  per-user search tokens accumulated one cache entry per distinct token for the lifetime of the
  process. The selector now uses a bounded `lruMemoize` cache, keeping the memoization benefit while
  capping retention. The change is internal — no public API changes.

- [#8464](https://github.com/coveo/ui-kit/pull/8464) [`e8c6ee4`](https://github.com/coveo/ui-kit/commit/e8c6ee4a5080953a2497664acf807dcf02102620) - Fixed an issue in the insight panel where calling `fetchMoreResults` more than once re-fetched the same batch of results instead of fetching the next one.

  Fixed the insight panel's fetchMoreResults analytics logging, which was silently dropped because an action factory was passed instead of a dispatchable analytics action.

- [#8479](https://github.com/coveo/ui-kit/pull/8479) [`fa2e9de`](https://github.com/coveo/ui-kit/commit/fa2e9de00d868bb4c10215fffcfa09c4acf7d2af) - Fix a memory leak in the SSR access-token manager. The manager held token-update callbacks in a
  plain `Set`, and because the manager lives at module scope for the whole process, every engine
  built through `buildFactory` (`fetchStaticState`, `hydrateStaticState`, and `build()`) was retained
  for the process lifetime — an unbounded, per-request leak of the Redux store, logger, relay
  instance, and API client.

  The registry is now weak: callbacks are held through `WeakRef` and anchored to their owner engine
  via a `WeakMap`, and a `FinalizationRegistry` prunes dead entries. The garbage collector now
  releases a subscription once its engine is unreachable, which fixes every path in both the commerce
  and search trees, with no behavior change for engines that are still alive (a hydrated browser
  engine keeps receiving token updates).

## 3.55.4

### Patch Changes

- [#8387](https://github.com/coveo/ui-kit/pull/8387) [`463927f`](https://github.com/coveo/ui-kit/commit/463927fd7fe3b41ed55879a0643267d0b2008595) - Stop warning consumers about peer dependencies they do not need.

  `pino-pretty` is now marked optional. It is only needed by consumers who opt into pretty-printed logs; nothing in Headless configures a `pino-pretty` transport.

  `encoding` is removed from `peerDependencies`. It was the optional charset peer of `node-fetch`, which is now a development-only dependency used in tests. Consumers of Headless never need it.

  Neither change affects what Headless does at runtime.

## 3.55.3

### Patch Changes

- [#8289](https://github.com/coveo/ui-kit/pull/8289) [`b48aa94`](https://github.com/coveo/ui-kit/commit/b48aa94f676580bf1530c5455c296e25fe4b252f) - Preserve synchronous Redux thunk execution during access token checks to prevent buffered generated answer chunks from overwriting one another.

- [#8248](https://github.com/coveo/ui-kit/pull/8248) [`2901b89`](https://github.com/coveo/ui-kit/commit/2901b893b763b9636a9be2639346663e929ca09d) - FetchEventSource call was missing openWhenHidden: true, causing the CRGA-with-Answer-API stream to abort and reopen a brand-new /generate request whenever the tab/app lost visibility mid-stream and with the previous partial answer never reset, it produced duplicated content.

## 3.55.2

### Patch Changes

- [#8169](https://github.com/coveo/ui-kit/pull/8169) [`3d91eec`](https://github.com/coveo/ui-kit/commit/3d91eecae945b274ef9a3b8f9d714fabd05e9970) - Import `HistoryStore` from `coveo.analytics` instead of keeping a vendored copy of the history store (and its supporting helpers), removing a source of drift between the two packages. No public API change.

## 3.55.1

### Patch Changes

- Updated dependencies [[`13d3dd7`](https://github.com/coveo/ui-kit/commit/13d3dd79e7830713da507a297a301d54dba1e0a9), [`73d36e2`](https://github.com/coveo/ui-kit/commit/73d36e25d157834023f865e08e5bf07b562488ec), [`7373b67`](https://github.com/coveo/ui-kit/commit/7373b67f8f2747021e718525c1501c0804e07dfd)]:
  - coveo.analytics@2.33.0

## 3.55.0

### Minor Changes

- [#8160](https://github.com/coveo/ui-kit/pull/8160) [`7fd1533`](https://github.com/coveo/ui-kit/commit/7fd15334c494ef03d11016fbf673d97cd9108e8e) - Added `numberOfSuggestions` option to the Commerce SearchBox and StandaloneSearchBox controllers, allowing configuration of how many query suggestions are requested from the API.

  Additionally, the `count` property passed to `registerQuerySuggest` is now sent in the commerce query-suggest API request. Previously it was stored in state but ignored when building the request.

### Patch Changes

- Updated dependencies [[`a1b2af5`](https://github.com/coveo/ui-kit/commit/a1b2af5c56bacd9a3756f55322295da8c13a5217)]:
  - coveo.analytics@2.32.0

## 3.54.0

### Minor Changes

- [#8076](https://github.com/coveo/ui-kit/pull/8076) [`1dcb32f`](https://github.com/coveo/ui-kit/commit/1dcb32f02bc848b115a6016a083242cce9200cb2) - Add `analytics.disableBrowserPrivacySignals` engine configuration option. For legacy analytics (`analyticsMode: 'legacy'`), setting it to `true` stops honoring browser privacy signals (Do Not Track and Global Privacy Control) so analytics events are sent even when those signals are present. It defaults to `false` (privacy-friendly), has no effect with `analyticsMode: 'next'`, and does not override an explicit `enabled: false`. Enabling it means your integration takes ownership of privacy compliance. The option is intentionally introduced as `@deprecated` to signal that it is transitional and will be removed with legacy analytics.

### Patch Changes

- [#8085](https://github.com/coveo/ui-kit/pull/8085) [`e463261`](https://github.com/coveo/ui-kit/commit/e463261abb4edb95a009cf416c484f09af0e010f) - Fixed `logGeneratedAnswerStreamEnd` always logging the Search analytics event, even when the `GeneratedAnswer` controller is built on an Insight engine. The Insight-specific `logGeneratedAnswerStreamEnd` action is now correctly invoked for Insight use cases, and its signature was aligned with the Search version (`answerGenerated`, `answerId?`, `answerTextIsEmpty?`).

- Updated dependencies [[`b69393a`](https://github.com/coveo/ui-kit/commit/b69393a3663b8b295964fbf6f75c8c3c5acd9bc5), [`f1ee3a9`](https://github.com/coveo/ui-kit/commit/f1ee3a9e6c1d281e437733fda9cc0d8b02beba2c), [`333a834`](https://github.com/coveo/ui-kit/commit/333a83499f3accd3ecaed83f2634dcd4bdd6b595), [`c2ebb1b`](https://github.com/coveo/ui-kit/commit/c2ebb1b490e2dd0ac8710c017825376c2ee94fe0), [`30abbfb`](https://github.com/coveo/ui-kit/commit/30abbfb43f4e0c303bcba6619768c93dec4a0e71), [`0047895`](https://github.com/coveo/ui-kit/commit/00478950dddf7005a1f8079c99f7a0edee9b5278), [`1dcb32f`](https://github.com/coveo/ui-kit/commit/1dcb32f02bc848b115a6016a083242cce9200cb2), [`0047895`](https://github.com/coveo/ui-kit/commit/00478950dddf7005a1f8079c99f7a0edee9b5278), [`13709a3`](https://github.com/coveo/ui-kit/commit/13709a3bce5e1a92810032395ea6447f7a1bec1a)]:
  - coveo.analytics@2.31.0
  - @coveo/relay@2.1.3

## 3.53.2

### Patch Changes

- [#8043](https://github.com/coveo/ui-kit/pull/8043) [`42f1e58`](https://github.com/coveo/ui-kit/commit/42f1e58bfbb5aeeee832d7da07b3bc77ededeff7) - fixed the issue with the no answer message not displaying after triggering the generated answer manually

- [#8071](https://github.com/coveo/ui-kit/pull/8071) [`51e15d1`](https://github.com/coveo/ui-kit/commit/51e15d1435d7435a0701754d9e418d6d87d376c3) - Repair stale TypeDoc sample links.

- Updated dependencies [[`484bacf`](https://github.com/coveo/ui-kit/commit/484bacf5ef1a89c3b712744c0489fecede73e03d)]:
  - @coveo/relay@2.1.2

## 3.53.1

### Patch Changes

- [#7937](https://github.com/coveo/ui-kit/pull/7937) [`6580723`](https://github.com/coveo/ui-kit/commit/65807231404d5f3357be02f91ff8dfadae694904) - fix(headless): restore memoization of commerce facet selectors

  Rewrote the commerce facet selectors so their reselect input selectors return stable references (or primitives) instead of freshly allocated wrapper objects. This restores effective memoization and removes the dev-mode `inputStabilityCheck` and `identityFunctionCheck` warnings that were previously logged on every selector access. Selector outputs are unchanged.

- [#7911](https://github.com/coveo/ui-kit/pull/7911) [`6bd6624`](https://github.com/coveo/ui-kit/commit/6bd662476610fbe9815919551b6c40d2b0060c52) - Fix `atomic-generated-answer` not respecting `tabs-included`/`tabs-excluded` when generating answers. The component no longer sends answer-generation queries when it is hidden on the current tab, including on the initial load. The Answer API and Agent API generation paths now honor the generated answer `isEnabled` state, and `buildGeneratedAnswer`'s `initialState.isEnabled` is now applied.

## 3.53.0

### Minor Changes

- [#7885](https://github.com/coveo/ui-kit/pull/7885) [`87bd287`](https://github.com/coveo/ui-kit/commit/87bd2875ae3fbfc2377e10d6a95f5a8b3c68516f) - Point the agent answer and follow-up endpoints to the `v1` API instead of `preview` for the GA release.

### Patch Changes

- [#7871](https://github.com/coveo/ui-kit/pull/7871) [`50a5c0a`](https://github.com/coveo/ui-kit/commit/50a5c0aa676f602ac3419f03042c4fc4ad8aa8f1) - chore(SFINT-6808): create visible debug header when debug mode is enabled for agent in atomic-generated-answer
  chore(SFINT-6808): fix the check if the debug mode is enabled for search agent

## 3.52.0

### Minor Changes

- [#7817](https://github.com/coveo/ui-kit/pull/7817) [`2da911b`](https://github.com/coveo/ui-kit/commit/2da911b4ef71004d9d78b73d0797f1357bad333a) - feat(headless): added support for toolCallStart, End and Args in generated-answer implementation of AG-UI protocol

### Patch Changes

- [#7810](https://github.com/coveo/ui-kit/pull/7810) [`e870314`](https://github.com/coveo/ui-kit/commit/e8703145ba2a9b6fb10b3d3e00720e5cd37d376f) - fix(headless): pass enableResults option through RecentQueriesList and DidYouMean

- [#7828](https://github.com/coveo/ui-kit/pull/7828) [`ddaf248`](https://github.com/coveo/ui-kit/commit/ddaf2489a8899ffb97516429007a7b1f0318683d) - Acknowledge server-side query correction when `automaticallyCorrectQuery` is disabled.

  When a search pipeline overrides `automaticallyCorrect` to `whenNoResults` but the client sets `automaticallyCorrectQuery: false`, headless now correctly updates `state.query.q` to the corrected query returned by the server. This ensures subsequent requests (e.g., facet "Show More") use the corrected query instead of the original uncorrected one, which previously caused facet values to disappear.

- [#7836](https://github.com/coveo/ui-kit/pull/7836) [`b5730e5`](https://github.com/coveo/ui-kit/commit/b5730e5415e424d1926533ba08cadbeb4b137781) - added guard to prevent reacting to events from aborted agents

## 3.51.5

### Patch Changes

- [#7794](https://github.com/coveo/ui-kit/pull/7794) [`a25786a`](https://github.com/coveo/ui-kit/commit/a25786abf99c9cd1168e193bd0c6ef5b296f22e9) - feat(headless): change search agent follow-up citations clicks events to custom event

- [#7788](https://github.com/coveo/ui-kit/pull/7788) [`fe7ee7d`](https://github.com/coveo/ui-kit/commit/fe7ee7db35b0cb8f36f08a6e0660a43940f402aa) - fix(headless): correct totalSpotlightContent field name in pagination response COMHUB2-2093

## 3.51.4

### Patch Changes

- [#7719](https://github.com/coveo/ui-kit/pull/7719) [`9bd57e7`](https://github.com/coveo/ui-kit/commit/9bd57e7de3b5e388d52192b3f4e47009a4e7cd81) - Fixed issue with the referrer fallback on generated answer

## 3.51.3

### Patch Changes

- [#7717](https://github.com/coveo/ui-kit/pull/7717) [`380ad1b`](https://github.com/coveo/ui-kit/commit/380ad1bf0a79ab7dc92077af4c959d9cfa167356) Thanks [@alexprudhomme](https://github.com/alexprudhomme)! - CDN artifacts now resolve cross-package dependencies using commit-based paths, making each artifact self-contained and independent of version pointer availability.

## 3.51.2

### Patch Changes

- [#7654](https://github.com/coveo/ui-kit/pull/7654) [`2abc0a0`](https://github.com/coveo/ui-kit/commit/2abc0a0cf854db560cf56e9337314c3736c45d88) Thanks [@Tooni](https://github.com/Tooni)! - Fix `numberOfProductsSelector` in commerce search to account for `results` when `enableResults` is true

## 3.51.1

### Patch Changes

- [#7637](https://github.com/coveo/ui-kit/pull/7637) [`d5d4d75`](https://github.com/coveo/ui-kit/commit/d5d4d75a882074bbeb5875ed95504a30ff84df91) Thanks [@renovate-coveo](https://github.com/apps/renovate-coveo)! - Update production dependencies

- [#7598](https://github.com/coveo/ui-kit/pull/7598) [`821d429`](https://github.com/coveo/ui-kit/commit/821d429d3cc247e387cfb3e5834ddc8b65443142) Thanks [@SimonMilord](https://github.com/SimonMilord)! - Forward `aq`, `cq`, `referrer`, and `tab` to Search Agent head answer requests.

## 3.51.0

### Minor Changes

- [#7593](https://github.com/coveo/ui-kit/pull/7593) [`d12be29`](https://github.com/coveo/ui-kit/commit/d12be299fa235fe6810c268f2c89be296063ee60) Thanks [@alexprudhomme](https://github.com/alexprudhomme)! - Added `proxyBaseUrl` support for GenAI streaming endpoints:
  - **Answer API**: Answer API requests (`/rest/organizations/{org}/answer/v1/configs/{id}/generate`) now honor the existing `search.proxyBaseUrl` configuration, routing them through the same proxy server as search requests.
  - **Search API CRGA**: The `/rest/organizations/{org}/machinelearning/streaming/{streamId}` endpoint now correctly honors the existing `search.proxyBaseUrl` configuration, which was previously ignored.

### Patch Changes

- [#7500](https://github.com/coveo/ui-kit/pull/7500) [`41fdd60`](https://github.com/coveo/ui-kit/commit/41fdd609cb0b8b0d4b821f9818189fc49f727417) Thanks [@fbeaudoincoveo](https://github.com/fbeaudoincoveo)! - fix range facet URL restoration so browser back/forward clears stale range selections while preserving initial filter selections

- [#7583](https://github.com/coveo/ui-kit/pull/7583) [`8445bf2`](https://github.com/coveo/ui-kit/commit/8445bf241db3aab5f0cd148c43ac3f4425f22cb1) Thanks [@mmitiche](https://github.com/mmitiche)! - fix(headless): guard follow-up requests when capability is disabled

- [#7581](https://github.com/coveo/ui-kit/pull/7581) [`bd4bb98`](https://github.com/coveo/ui-kit/commit/bd4bb98837c2eb0acb7f38848c0d792f8bf1efa9) Thanks [@erocheleau](https://github.com/erocheleau)! - SFINT-6796 fix(headless): fix answer api sendFeedback logs error messages about non-serializable values

## 3.50.1

### Patch Changes

- [#7519](https://github.com/coveo/ui-kit/pull/7519) [`a191d11`](https://github.com/coveo/ui-kit/commit/a191d119ea1913c76aacb266c1345be6e4eecbe0) Thanks [@erocheleau](https://github.com/erocheleau)! - Include the follow-up conversation ID in generated answer analytics.

- [#7454](https://github.com/coveo/ui-kit/pull/7454) [`cc116bf`](https://github.com/coveo/ui-kit/commit/cc116bf10f4708d9636eb3e0279af57a1e43e050) Thanks [@SimonMilord](https://github.com/SimonMilord)! - Treat blank streamed original generated-answer prefixes as empty in Headless state and prevent Atomic from rendering an empty answer card.

- [#7464](https://github.com/coveo/ui-kit/pull/7464) [`925acd8`](https://github.com/coveo/ui-kit/commit/925acd8912103422c19ae02fff22972634e14a28) Thanks [@mmitiche](https://github.com/mmitiche)! - Added generated answer inline link analytics support in Headless and Atomic, including a dedicated interactive inline-link controller and Atomic markdown link tracking/styling.

## 3.50.0

### Minor Changes

- [#7443](https://github.com/coveo/ui-kit/pull/7443) [`2453994`](https://github.com/coveo/ui-kit/commit/245399483d93d17cfc0d01f2f7b9eebcf2859089) Thanks [@SimonMilord](https://github.com/SimonMilord)! - added search context to the head answer call

### Patch Changes

- [#7446](https://github.com/coveo/ui-kit/pull/7446) [`861d8ca`](https://github.com/coveo/ui-kit/commit/861d8cae4cb73fee10c9fd753e5874baebf539bf) Thanks [@louis-bompart](https://github.com/louis-bompart)! - Ensure enableQuerySyntax is **always** sent with /plan request (including when enableQuerySyntax=false)

## 3.49.4

### Patch Changes

- [#7423](https://github.com/coveo/ui-kit/pull/7423) [`f76c16f`](https://github.com/coveo/ui-kit/commit/f76c16f6f3dcde4e83563cebaf80c067901e5b34) Thanks [@renovate-coveo](https://github.com/apps/renovate-coveo)! - Bump production dependencies

- [#7473](https://github.com/coveo/ui-kit/pull/7473) [`bd26438`](https://github.com/coveo/ui-kit/commit/bd264389ad421e622ab3a4ac3d324bd8e1fce60a) Thanks [@vdunlop-coveo](https://github.com/vdunlop-coveo)! - Fix default commerce sort being appended to the URL on page load.

  The `getSortCriteria` selector was using reference equality (`!==`) to compare the current sort against the initial state. Because commerce sort criteria are objects, two equal-valued instances were never `===`, causing `sortCriteria=relevance` to always be serialized into the URL fragment even when the user had not changed the sort. The fix uses deep equality so the default sort is correctly omitted from the URL.

- [#7462](https://github.com/coveo/ui-kit/pull/7462) [`2dd45bc`](https://github.com/coveo/ui-kit/commit/2dd45bcdabd1ec7683cc1f341a9ba4747671e222) Thanks [@jfcere-coveo](https://github.com/jfcere-coveo)! - Add `Secure` attribute on cookie when using HTTPS session

- [#7411](https://github.com/coveo/ui-kit/pull/7411) [`6db3fdb`](https://github.com/coveo/ui-kit/commit/6db3fdbc9e669dd4f3d4a0f900401700d86f7505) Thanks [@mmitiche](https://github.com/mmitiche)! - Map result `raw.objecttype` to the `documentCategory` analytics dimension on Headless click events sent through UA.

- [#7458](https://github.com/coveo/ui-kit/pull/7458) [`39c2c10`](https://github.com/coveo/ui-kit/commit/39c2c102e585df4861a65d6b6350c5ff35774e35) Thanks [@fbeaudoincoveo](https://github.com/fbeaudoincoveo)! - Fix search and insight engine initialization so `updateSearchConfiguration` only receives serializable supported fields.

  This prevents Redux Toolkit dev warnings caused by function-valued configuration properties being forwarded in action payloads.

## 3.49.3

### Patch Changes

- [#7365](https://github.com/coveo/ui-kit/pull/7365) [`f1924b8`](https://github.com/coveo/ui-kit/commit/f1924b800f40b0ed2f857ed18323ae85585854d3) Thanks [@SimonMilord](https://github.com/SimonMilord)! - fixed issue where the turn limit on a conversation would not show the error message properly in atomic component

## 3.49.2

### Patch Changes

- [#7390](https://github.com/coveo/ui-kit/pull/7390) [`7b7de89`](https://github.com/coveo/ui-kit/commit/7b7de897f4c06e35e9c87189c2bc56cc078e6291) Thanks [@SimonMilord](https://github.com/SimonMilord)! - fixed issue where using the agent api was breaking the citation anchoring

## 3.49.1

### Patch Changes

- [#7270](https://github.com/coveo/ui-kit/pull/7270) [`5148ad6`](https://github.com/coveo/ui-kit/commit/5148ad665cdaf50a8118a45a03a48d4dbd8b456a) Thanks [@SimonMilord](https://github.com/SimonMilord)! - added params for analytics for the follow up call in search agent

## 3.49.0

- feat(headless): add support for enableQuerySyntax for SSB (#7346) ([44492ef](https://github.com/coveo/ui-kit/commits/44492ef)), closes [#7346](https://github.com/coveo/ui-kit/issues/7346)
- fix(headless): citations UA events not sent on followups (#7305) ([89d79ac](https://github.com/coveo/ui-kit/commits/89d79ac)), closes [#7305](https://github.com/coveo/ui-kit/issues/7305)
- fix(headless): like and dislike logic refactored to fix state problems (#7318) ([fc3cc73](https://github.com/coveo/ui-kit/commits/fc3cc73)), closes [#7318](https://github.com/coveo/ui-kit/issues/7318)
- chore: replace biome with oxlint / oxfmt (#7328) ([3b8d688](https://github.com/coveo/ui-kit/commits/3b8d688)), closes [#7328](https://github.com/coveo/ui-kit/issues/7328)

## 3.48.1

- fix(headless): handle edge cases in renew-access-token middleware (#7299) ([0c8f855](https://github.com/coveo/ui-kit/commits/0c8f855)), closes [#7299](https://github.com/coveo/ui-kit/issues/7299)
- chore: update relay+move to catalog (#7287) ([e7a79a1](https://github.com/coveo/ui-kit/commits/e7a79a1)), closes [#7287](https://github.com/coveo/ui-kit/issues/7287)

## 3.48.0

- feat(headless): add conversationId to generatedStreamEnd events (#7304) ([f346d1e](https://github.com/coveo/ui-kit/commits/f346d1e)), closes [#7304](https://github.com/coveo/ui-kit/issues/7304)
- feat(headless): add conversationToken to follow-ups (#7281) ([7f4be25](https://github.com/coveo/ui-kit/commits/7f4be25)), closes [#7281](https://github.com/coveo/ui-kit/issues/7281)
- feat(headless): change the agent answer api params to respect new backend changes (#7284) ([2fc89e8](https://github.com/coveo/ui-kit/commits/2fc89e8)), closes [#7284](https://github.com/coveo/ui-kit/issues/7284)
- feat(headless): start sending stream end and response linked when generating follow-up answers with ([55cb8ac](https://github.com/coveo/ui-kit/commits/55cb8ac)), closes [#7268](https://github.com/coveo/ui-kit/issues/7268)
- feat(SFINT-6700): added a magic cookie to debug search agents (#7293) ([d57a042](https://github.com/coveo/ui-kit/commits/d57a042)), closes [#7293](https://github.com/coveo/ui-kit/issues/7293)
- Feat/doc 18810 headless getting started (#7249) ([3126d91](https://github.com/coveo/ui-kit/commits/3126d91)), closes [#7249](https://github.com/coveo/ui-kit/issues/7249)
- fix(deps): update dependency @reduxjs/toolkit to v2.11.2 j:kit-282 (#6215) ([269df62](https://github.com/coveo/ui-kit/commits/269df62)), closes [#6215](https://github.com/coveo/ui-kit/issues/6215)
- fix(headless): fix Accept header value for agents (#7298) ([75c481d](https://github.com/coveo/ui-kit/commits/75c481d)), closes [#7298](https://github.com/coveo/ui-kit/issues/7298)

## 3.47.2

- fix(deps): update all dependencies j:kit-282 (major) (#6195) ([a5df20c](https://github.com/coveo/ui-kit/commits/a5df20c)), closes [#6195](https://github.com/coveo/ui-kit/issues/6195)

## 3.47.1

- fix(atomic): Ensure first tab is used when no active tab exists (#7252) ([c960e4b](https://github.com/coveo/ui-kit/commits/c960e4b)), closes [#7252](https://github.com/coveo/ui-kit/issues/7252)
- fix(deps): update all dependencies j:kit-282 (#6191) ([9ec6cc5](https://github.com/coveo/ui-kit/commits/9ec6cc5)), closes [#6191](https://github.com/coveo/ui-kit/issues/6191)
- fix(deps): update dependency @coveo/relay to v2 j:kit-282 (#7136) ([0e49e7c](https://github.com/coveo/ui-kit/commits/0e49e7c)), closes [#7136](https://github.com/coveo/ui-kit/issues/7136)
- fix(headless): adapted strategies to latest backend changes (#7237) ([b2b4638](https://github.com/coveo/ui-kit/commits/b2b4638)), closes [#7237](https://github.com/coveo/ui-kit/issues/7237)
- chore: remove isCDN variable (#7231) ([9d7a65a](https://github.com/coveo/ui-kit/commits/9d7a65a)), closes [#7231](https://github.com/coveo/ui-kit/issues/7231)
- chore(deps): update dependency @biomejs/biome to v2.4.7 j:kit-282 (#6193) ([a72f939](https://github.com/coveo/ui-kit/commits/a72f939)), closes [#6193](https://github.com/coveo/ui-kit/issues/6193)
- ci: migrate npm publishing to OIDC trusted publishers (#7198) ([c97eff5](https://github.com/coveo/ui-kit/commits/c97eff5)), closes [#7198](https://github.com/coveo/ui-kit/issues/7198)
- feat(atomic, headless): added support for new error code turn limit reached from KGAS (#7262) ([ad46f6d](https://github.com/coveo/ui-kit/commits/ad46f6d)), closes [#7262](https://github.com/coveo/ui-kit/issues/7262)

## 3.47.0

- fix(headless, atomic): log correct answer ID in analytics for citations in follow-up answers. (#7226 ([b112e7f](https://github.com/coveo/ui-kit/commits/b112e7f)), closes [#7226](https://github.com/coveo/ui-kit/issues/7226)
- fix: compare totalNumberofChildResults to returned results, not 0 (offset by 1) (#7201) ([3332ec6](https://github.com/coveo/ui-kit/commits/3332ec6)), closes [#7201](https://github.com/coveo/ui-kit/issues/7201)
- feat(headless): add `enableResults` option to SSR commerce controllers COMHUB2-1472 (#7204) ([fd29c19](https://github.com/coveo/ui-kit/commits/fd29c19)), closes [#7204](https://github.com/coveo/ui-kit/issues/7204)
- feat(headless): start sending stream end and response linked when generating initial answer with age ([567e311](https://github.com/coveo/ui-kit/commits/567e311)), closes [#7214](https://github.com/coveo/ui-kit/issues/7214)
- chore(headless): cleaned up rtk q implementation for agent api (#7195) ([5c8d8fd](https://github.com/coveo/ui-kit/commits/5c8d8fd)), closes [#7195](https://github.com/coveo/ui-kit/issues/7195)

## 3.46.1

- feat(atomic) creation of agent generation steps component (#7165) ([901ed24](https://github.com/coveo/ui-kit/commits/901ed24)), closes [#7165](https://github.com/coveo/ui-kit/issues/7165)
- feat(headless) Extend internal Generated Answer With Follow Ups controller analytics methods to supp ([e6c79f2](https://github.com/coveo/ui-kit/commits/e6c79f2)), closes [#7182](https://github.com/coveo/ui-kit/issues/7182)
- fix(headless): properly reset isEnabled property representing follow up capability (#7209) ([1701efe](https://github.com/coveo/ui-kit/commits/1701efe)), closes [#7209](https://github.com/coveo/ui-kit/issues/7209)

## 3.46.0

- feat(headless): added logic to support agent steps in the state (#7155) ([fe4a57e](https://github.com/coveo/ui-kit/commits/fe4a57e)), closes [#7155](https://github.com/coveo/ui-kit/issues/7155)
- feat(headless): integration of ag-ui client to generate head and follow up answers (#7153) ([c8b6d3c](https://github.com/coveo/ui-kit/commits/c8b6d3c)), closes [#7153](https://github.com/coveo/ui-kit/issues/7153)

## 3.45.1

- fix(headless): clear tab-restricted facet values synchronously on tab switch (#7092) ([8adad48](https://github.com/coveo/ui-kit/commits/8adad48)), closes [#7092](https://github.com/coveo/ui-kit/issues/7092)
- fix(headless): eliminate commerce subpackage imports from search subpackage (#7166) ([19bbdd5](https://github.com/coveo/ui-kit/commits/19bbdd5)), closes [#7166](https://github.com/coveo/ui-kit/issues/7166)
- fix(headless): renew access token middleware calls renewToken 2x in parallel & skips error handling ([bbac7dd](https://github.com/coveo/ui-kit/commits/bbac7dd)), closes [#7109](https://github.com/coveo/ui-kit/issues/7109)

## 3.45.0

- feat(headless): added askFollowUp method to generated answer with follow ups controller (kepler) (#7 ([441238f](https://github.com/coveo/ui-kit/commits/441238f)), closes [#7127](https://github.com/coveo/ui-kit/issues/7127)
- feat(headless): introduced like, dislike and logCopyToClipboard methods to generated answer with fol ([f3fac36](https://github.com/coveo/ui-kit/commits/f3fac36)), closes [#7120](https://github.com/coveo/ui-kit/issues/7120)

## 3.44.0

- feat(headless): answer generation endpoints updated to target the kgas service (#7075) ([9682fef](https://github.com/coveo/ui-kit/commits/9682fef)), closes [#7075](https://github.com/coveo/ui-kit/issues/7075)
- feat(headless): Update messages handler in strategies to support new events from Kepler (#7118) ([512e9d4](https://github.com/coveo/ui-kit/commits/512e9d4)), closes [#7118](https://github.com/coveo/ui-kit/issues/7118)
- feat(headless): wired generatedAnswerWithFollowUps controller with the main generated answer control ([1087fb5](https://github.com/coveo/ui-kit/commits/1087fb5)), closes [#7094](https://github.com/coveo/ui-kit/issues/7094)
- fix(headless): apply enableQuerySyntax option at search box construction (#7089) ([05dcd8c](https://github.com/coveo/ui-kit/commits/05dcd8c)), closes [#7089](https://github.com/coveo/ui-kit/issues/7089)

## 3.43.0

- fix(deps): update dependency @coveo/relay to v1.2.15 j:kit-282 (#7052) ([a614dca](https://github.com/coveo/ui-kit/commits/a614dca)), closes [#7052](https://github.com/coveo/ui-kit/issues/7052)
- feat(atomic): made renderAnswerContent responsible of only displaying a single answer (#7077) ([4787a57](https://github.com/coveo/ui-kit/commits/4787a57)), closes [#7077](https://github.com/coveo/ui-kit/issues/7077)
- feat(headless): added redux analytics actions for attach citations feature (#6805) ([1e19331](https://github.com/coveo/ui-kit/commits/1e19331)), closes [#6805](https://github.com/coveo/ui-kit/issues/6805)
- feat(headless): creation of Generate Answer Listener Middleware (#7038) ([e2fa794](https://github.com/coveo/ui-kit/commits/e2fa794)), closes [#7038](https://github.com/coveo/ui-kit/issues/7038)
- feat(headless): generated answer with follow ups controller created (#7037) ([3c4ef70](https://github.com/coveo/ui-kit/commits/3c4ef70)), closes [#7037](https://github.com/coveo/ui-kit/issues/7037)
- feat(headless): implement Commerce Redirect endpoint for standalone search box COMHUB2-1211 (#7071) ([d0485ee](https://github.com/coveo/ui-kit/commits/d0485ee)), closes [#7071](https://github.com/coveo/ui-kit/issues/7071)

## 3.42.1

- feat(headless commerce): implement events for Spotlight Content for Search COMHUB2-1374 (#7039) ([bcc6137](https://github.com/coveo/ui-kit/commits/bcc6137)), closes [#7039](https://github.com/coveo/ui-kit/issues/7039)
- feat(headless): follow up endpoint created in the api client (#7043) ([0219414](https://github.com/coveo/ui-kit/commits/0219414)), closes [#7043](https://github.com/coveo/ui-kit/issues/7043)
- feat(headless): follow up reducer created (#7020) ([1ffce62](https://github.com/coveo/ui-kit/commits/1ffce62)), closes [#7020](https://github.com/coveo/ui-kit/issues/7020)
- feat(headless): generateHeadAnswer action introduced (#7022) ([7d139e4](https://github.com/coveo/ui-kit/commits/7d139e4)), closes [#7022](https://github.com/coveo/ui-kit/issues/7022)
- feat(headless): support spotlight content for commerce's Search feature COMHUB2-1373 (#7003) ([ea325a7](https://github.com/coveo/ui-kit/commits/ea325a7)), closes [#7003](https://github.com/coveo/ui-kit/issues/7003)

## 3.41.1

- feat(headless): follow up answers state created (#6970) ([2bcd422](https://github.com/coveo/ui-kit/commits/2bcd422)), closes [#6970](https://github.com/coveo/ui-kit/issues/6970)
- feat(headless): new answer generation api client created (#6984) ([e63ede3](https://github.com/coveo/ui-kit/commits/e63ede3)), closes [#6984](https://github.com/coveo/ui-kit/issues/6984)
- feat(headless-commerce) Update Context controller to allow users to set custom context (CSR & SSR) ( ([891ace5](https://github.com/coveo/ui-kit/commits/891ace5)), closes [#7000](https://github.com/coveo/ui-kit/issues/7000)
- chore: fix user defined controllers in SSR Hydration Fix (commerce-nextjs-v4) (#6993) ([e8a9423](https://github.com/coveo/ui-kit/commits/e8a9423)), closes [#6993](https://github.com/coveo/ui-kit/issues/6993)
- chore: remove outdated samples (Pages Router and Stencil) (#6958) ([76529fe](https://github.com/coveo/ui-kit/commits/76529fe)), closes [#6958](https://github.com/coveo/ui-kit/issues/6958)

## 3.40.0

- feat: add ProductEnrichment Controller in Commerce SSR (#6819) ([850047e](https://github.com/coveo/ui-kit/commits/850047e)), closes [#6819](https://github.com/coveo/ui-kit/issues/6819)
- feat(headless): migrate headless rga document from docs site to typedoc (#6838) ([3a6ec1c](https://github.com/coveo/ui-kit/commits/3a6ec1c)), closes [#6838](https://github.com/coveo/ui-kit/issues/6838)
- fix(atomic): export VERSION from @coveo/headless/insight for atomic-insight-interface (#6901) ([7ee0c8a](https://github.com/coveo/ui-kit/commits/7ee0c8a)), closes [#6901](https://github.com/coveo/ui-kit/issues/6901)
- fix(pagination): add fetchPage.fulfilled case to update totalCountFiltered (#6935) ([f67cf63](https://github.com/coveo/ui-kit/commits/f67cf63)), closes [#6935](https://github.com/coveo/ui-kit/issues/6935)

## 3.39.0

- [Version Bump][skip ci]: ui-kit publish ([b2a83c4](https://github.com/coveo/ui-kit/commits/b2a83c4))
- Add Node.js 24 (Krypton LTS) support and update CI (#6756) ([1ee69fa](https://github.com/coveo/ui-kit/commits/1ee69fa)), closes [#6756](https://github.com/coveo/ui-kit/issues/6756)
- DOC-18329: typedoc indexing improvements (#6817) ([14213f1](https://github.com/coveo/ui-kit/commits/14213f1)), closes [#6817](https://github.com/coveo/ui-kit/issues/6817)
- feat(headless): implement events for spotlight content for commerce COMHUB2-1314 (#6791) ([83bc395](https://github.com/coveo/ui-kit/commits/83bc395)), closes [#6791](https://github.com/coveo/ui-kit/issues/6791)
- fix(atomic): revert dayjs custom imports (#6804) ([f3ac1ab](https://github.com/coveo/ui-kit/commits/f3ac1ab)), closes [#6804](https://github.com/coveo/ui-kit/issues/6804)

## 3.38.0

- feat(headless): implement events for spotlight content for commerce COMHUB2-1314 (#6791) ([83bc395](https://github.com/coveo/ui-kit/commits/83bc395)), closes [#6791](https://github.com/coveo/ui-kit/issues/6791)
- Add Node.js 24 (Krypton LTS) support and update CI (#6756) ([1ee69fa](https://github.com/coveo/ui-kit/commits/1ee69fa)), closes [#6756](https://github.com/coveo/ui-kit/issues/6756)
- DOC-18329: typedoc indexing improvements (#6817) ([14213f1](https://github.com/coveo/ui-kit/commits/14213f1)), closes [#6817](https://github.com/coveo/ui-kit/issues/6817)
- fix(atomic): revert dayjs custom imports (#6804) ([f3ac1ab](https://github.com/coveo/ui-kit/commits/f3ac1ab)), closes [#6804](https://github.com/coveo/ui-kit/issues/6804)

## 3.37.0

- feat: migrating content from docs.coveo.com to typedoc (#6624) ([8a85527](https://github.com/coveo/ui-kit/commits/8a85527)), closes [#6624](https://github.com/coveo/ui-kit/issues/6624)
- feat(headless-commerce) Create ProductEnrichment Controller in Headless Commerce to retrieve badgesP ([43325b7](https://github.com/coveo/ui-kit/commits/43325b7)), closes [#6745](https://github.com/coveo/ui-kit/issues/6745)

## 3.36.0

- chore(headless): remember to export types for spotlight content results COMHUB2-1318 (#6735) ([f92f202](https://github.com/coveo/ui-kit/commits/f92f202)), closes [#6735](https://github.com/coveo/ui-kit/issues/6735)
- feat(headless): support spotlight content for commerce COMHUB2-1228 (#6646) ([ba8c990](https://github.com/coveo/ui-kit/commits/ba8c990)), closes [#6646](https://github.com/coveo/ui-kit/issues/6646)

## 3.35.4

- [Version Bump][skip ci]: ui-kit publish ([cfc527e](https://github.com/coveo/ui-kit/commits/cfc527e))
- Add standalone engine definition to SSR-Next search (#6613) ([04a7205](https://github.com/coveo/ui-kit/commits/04a7205)), closes [#6613](https://github.com/coveo/ui-kit/issues/6613)
- docs(headless): remove a broken handwritten link (#6659) ([d312e18](https://github.com/coveo/ui-kit/commits/d312e18)), closes [#6659](https://github.com/coveo/ui-kit/issues/6659)
- fix(headless): ensure capture depends on `clientId` value (#6608) ([58d12a2](https://github.com/coveo/ui-kit/commits/58d12a2)), closes [#6608](https://github.com/coveo/ui-kit/issues/6608)
- chore(headless-ssr): apply token fix to search (#6422) ([98f2577](https://github.com/coveo/ui-kit/commits/98f2577)), closes [#6422](https://github.com/coveo/ui-kit/issues/6422)

## 3.35.3

- Add standalone engine definition to SSR-Next search (#6613) ([04a7205](https://github.com/coveo/ui-kit/commits/04a7205)), closes [#6613](https://github.com/coveo/ui-kit/issues/6613)
- docs(headless): remove a broken handwritten link (#6659) ([d312e18](https://github.com/coveo/ui-kit/commits/d312e18)), closes [#6659](https://github.com/coveo/ui-kit/issues/6659)
- fix(headless): ensure capture depends on `clientId` value (#6608) ([58d12a2](https://github.com/coveo/ui-kit/commits/58d12a2)), closes [#6608](https://github.com/coveo/ui-kit/issues/6608)
- chore(headless-ssr): apply token fix to search (#6422) ([98f2577](https://github.com/coveo/ui-kit/commits/98f2577)), closes [#6422](https://github.com/coveo/ui-kit/issues/6422)

## 3.35.2

- chore(headless): fix pnpm `pnpm run dev` in Headless (#6335) ([a5e4e95](https://github.com/coveo/ui-kit/commits/a5e4e95)), closes [#6335](https://github.com/coveo/ui-kit/issues/6335)
- doc(headless-ssr): document config and ssr methods (#6319) ([b493d98](https://github.com/coveo/ui-kit/commits/b493d98)), closes [#6319](https://github.com/coveo/ui-kit/issues/6319)

## 3.35.1

- docs: correct JSDoc grammar and terminology across packages (#6531) ([356975a](https://github.com/coveo/ui-kit/commits/356975a)), closes [#6531](https://github.com/coveo/ui-kit/issues/6531)
- fix(docs): address broken sample links for Typedoc (#6483) ([e4b05b3](https://github.com/coveo/ui-kit/commits/e4b05b3)), closes [#6483](https://github.com/coveo/ui-kit/issues/6483)
- fix(headless): added missing action cause for ep (#6317) ([4f7340d](https://github.com/coveo/ui-kit/commits/4f7340d)), closes [#6317](https://github.com/coveo/ui-kit/issues/6317)
- fix(headless): reset answer logic added before generating a new answer (#6433) ([6062a76](https://github.com/coveo/ui-kit/commits/6062a76)), closes [#6433](https://github.com/coveo/ui-kit/issues/6433)
- chore: address security vulnerability by updating pino to version 10 (#6315) ([df9a0de](https://github.com/coveo/ui-kit/commits/df9a0de)), closes [#6315](https://github.com/coveo/ui-kit/issues/6315)
- chore: update to Vitest 4 (#6327) ([344847a](https://github.com/coveo/ui-kit/commits/344847a)), closes [#6327](https://github.com/coveo/ui-kit/issues/6327)
- chore(headless): improved coverage of generated answer request unit tests (#6488) ([afce16f](https://github.com/coveo/ui-kit/commits/afce16f)), closes [#6488](https://github.com/coveo/ui-kit/issues/6488)
- Fix all identity selector warnings by removing unnecessary memoization (#6478) ([9c2902c](https://github.com/coveo/ui-kit/commits/9c2902c)), closes [#6478](https://github.com/coveo/ui-kit/issues/6478)

## 3.35.0

- Optimize retry strategy for Search API with guaranteed 1s minimum delay plus exponential backoff (#6 ([5e8c454](https://github.com/coveo/ui-kit/commits/5e8c454)), closes [#6439](https://github.com/coveo/ui-kit/issues/6439)
- chore(headless-ssr): refactor Search Engine SSR (#6212) ([c51b571](https://github.com/coveo/ui-kit/commits/c51b571)), closes [#6212](https://github.com/coveo/ui-kit/issues/6212)
- feat(headless): started sending response linked event for CRGA with EP (#6211) ([ca919b7](https://github.com/coveo/ui-kit/commits/ca919b7)), closes [#6211](https://github.com/coveo/ui-kit/issues/6211)

## 3.34.2

- fix(headless-ssr): fix `setAccessToken` for ssr commerce (#6181) ([acfc6c5](https://github.com/coveo/ui-kit/commits/acfc6c5)), closes [#6181](https://github.com/coveo/ui-kit/issues/6181)
- [Version Bump][skip ci]: ui-kit publish ([b33d02f](https://github.com/coveo/ui-kit/commits/b33d02f))
- ci: migrate to pnpm (#6135) ([00e44cd](https://github.com/coveo/ui-kit/commits/00e44cd)), closes [#6135](https://github.com/coveo/ui-kit/issues/6135)

## 3.34.1

- ci: migrate to pnpm (#6135) ([00e44cd](https://github.com/coveo/ui-kit/commits/00e44cd)), closes [#6135](https://github.com/coveo/ui-kit/issues/6135)

## 3.34.0

- feat(headless, quantic): recent queries feature made available for the insight use case (#6114) ([3f66527](https://github.com/coveo/ui-kit/commits/3f66527)), closes [#6114](https://github.com/coveo/ui-kit/issues/6114)
- fix(headless-ssr): avoid `preprocessRequest` function chaining (#6210) ([d56074a](https://github.com/coveo/ui-kit/commits/d56074a)), closes [#6210](https://github.com/coveo/ui-kit/issues/6210)
- fix(headless-ssr): correctly consume navigator context (#6207) ([39bd231](https://github.com/coveo/ui-kit/commits/39bd231)), closes [#6207](https://github.com/coveo/ui-kit/issues/6207)
- feat(headless): added logic to send feedback analytics when using crga with answer api (#6179) ([05d7609](https://github.com/coveo/ui-kit/commits/05d7609)), closes [#6179](https://github.com/coveo/ui-kit/issues/6179)
- feat(headless): creation of the HeadlessAttachedResults controller (#6129) ([96148be](https://github.com/coveo/ui-kit/commits/96148be)), closes [#6129](https://github.com/coveo/ui-kit/issues/6129)
- chore(headless-ssr): deprecate `FromBuildResult` method (#6147) ([a1bc072](https://github.com/coveo/ui-kit/commits/a1bc072)), closes [#6147](https://github.com/coveo/ui-kit/issues/6147)

## 3.33.0

- feat(quantic): ux improvements for quantic generated answer (#6186) ([a417c3f](https://github.com/coveo/ui-kit/commits/a417c3f)), closes [#6186](https://github.com/coveo/ui-kit/issues/6186)

## 3.32.0

- feat(headless): Include caseContext parameter in CRGA AnswerAPI to match SAPI behavior (#6145) ([13a3e28](https://github.com/coveo/ui-kit/commits/13a3e28)), closes [#6145](https://github.com/coveo/ui-kit/issues/6145)

## 3.31.6

- fix(headless): fix analytics not logged after submitting a feedback (#6091) ([836ecb8](https://github.com/coveo/ui-kit/commits/836ecb8)), closes [#6091](https://github.com/coveo/ui-kit/issues/6091)

## 3.31.2

- chore(deps) update typedoc (#6124) ([657371a](https://github.com/coveo/ui-kit/commits/657371a)), closes [#6124](https://github.com/coveo/ui-kit/issues/6124)
- chore: more cleanup of dependencies in multiples packages (#6119) ([ff6c837](https://github.com/coveo/ui-kit/commits/ff6c837)), closes [#6119](https://github.com/coveo/ui-kit/issues/6119)

## 3.31.1

- chore(deps): update dependency typedoc to v0.28.8 j:kit-282 (#5819) ([fb042f4](https://github.com/coveo/ui-kit/commits/fb042f4)), closes [#5819](https://github.com/coveo/ui-kit/issues/5819)
- chore(headless-react): add sample for headless SSR next (#6078) ([a238fc7](https://github.com/coveo/ui-kit/commits/a238fc7)), closes [#6078](https://github.com/coveo/ui-kit/issues/6078)
- chore(headless-ssr): add deprecation warning for navigator context provider (#6079) ([716a797](https://github.com/coveo/ui-kit/commits/716a797)), closes [#6079](https://github.com/coveo/ui-kit/issues/6079)
- chore(headless-ssr): add missing warnings (#6088) ([6bef844](https://github.com/coveo/ui-kit/commits/6bef844)), closes [#6088](https://github.com/coveo/ui-kit/issues/6088)
- chore(headless-ssr): remove OptionsTuple type (#6022) ([c44c9ff](https://github.com/coveo/ui-kit/commits/c44c9ff)), closes [#6022](https://github.com/coveo/ui-kit/issues/6022)
- chore(headless-ssr): replace `navigatorContextProvider` with `navigatorContext` in SSR implementatio ([51f6eca](https://github.com/coveo/ui-kit/commits/51f6eca)), closes [#6076](https://github.com/coveo/ui-kit/issues/6076)
- chore(headless-ssr): replace mandatory`searchParams.query` to with optional`q` (#6081) ([51352c4](https://github.com/coveo/ui-kit/commits/51352c4)), closes [#6081](https://github.com/coveo/ui-kit/issues/6081)
- chore(headless): refactor and improvements of the answer api related logic v2 (#6053) ([32c5af7](https://github.com/coveo/ui-kit/commits/32c5af7)), closes [#6053](https://github.com/coveo/ui-kit/issues/6053)

## 3.31.0

- feat(headless-ssr): add per-call navigator context support (#5878) ([76f135a](https://github.com/coveo/ui-kit/commits/76f135a)), closes [#5878](https://github.com/coveo/ui-kit/issues/5878)
- chore: cleanup dependencies in atomic package (#6070) ([0ac5bd8](https://github.com/coveo/ui-kit/commits/0ac5bd8)), closes [#6070](https://github.com/coveo/ui-kit/issues/6070)
- chore: cleanup some dependencies from headless (#6067) ([97e0711](https://github.com/coveo/ui-kit/commits/97e0711)), closes [#6067](https://github.com/coveo/ui-kit/issues/6067)
- chore(ssr): fix static error in tests (#6056) ([362fc58](https://github.com/coveo/ui-kit/commits/362fc58)), closes [#6056](https://github.com/coveo/ui-kit/issues/6056)
- fix(headless): fixed and simplified state reset logic generated answer with answer api (#6064) ([3cd6b2e](https://github.com/coveo/ui-kit/commits/3cd6b2e)), closes [#6064](https://github.com/coveo/ui-kit/issues/6064)
- fix(headless): missing answer API params (#6062) ([6c2da39](https://github.com/coveo/ui-kit/commits/6c2da39)), closes [#6062](https://github.com/coveo/ui-kit/issues/6062)

## 3.30.2

- chore(headless-react-ssr): create a folder for commerce next API (#5994) ([aaf190e](https://github.com/coveo/ui-kit/commits/aaf190e)), closes [#5994](https://github.com/coveo/ui-kit/issues/5994)
- fix(headless): ensure relay receive complete environment (#5962) ([78f93dd](https://github.com/coveo/ui-kit/commits/78f93dd)), closes [#5962](https://github.com/coveo/ui-kit/issues/5962)
- fix(headless): fixed payload of the generate call (#6055) ([4e873fc](https://github.com/coveo/ui-kit/commits/4e873fc)), closes [#6055](https://github.com/coveo/ui-kit/issues/6055)
- [Version Bump][skip ci]: ui-kit publish ([a3fb13e](https://github.com/coveo/ui-kit/commits/a3fb13e))

## 3.30.1

- fix(headless): ensure relay receive complete environment (#5962) ([78f93dd](https://github.com/coveo/ui-kit/commits/78f93dd)), closes [#5962](https://github.com/coveo/ui-kit/issues/5962)

## 3.30.0

- fix(headless): ensure updateBasicConfiguration is called only once when token is expired (#6010) ([0e2233a](https://github.com/coveo/ui-kit/commits/0e2233a)), closes [#6010](https://github.com/coveo/ui-kit/issues/6010)
- fix(quantic): issue with answer api caching state in redux RTK (#5887) ([8c9d1c5](https://github.com/coveo/ui-kit/commits/8c9d1c5)), closes [#5887](https://github.com/coveo/ui-kit/issues/5887)
- feat(headless): exposed generateAnswer action to be able to programmatically generate an answer (#60 ([88d87d6](https://github.com/coveo/ui-kit/commits/88d87d6)), closes [#6031](https://github.com/coveo/ui-kit/issues/6031)
- feat(headless): exposed new attach to case action creators (#6035) ([97f405e](https://github.com/coveo/ui-kit/commits/97f405e)), closes [#6035](https://github.com/coveo/ui-kit/issues/6035)
- chore(headless-ssr): deprecate `BuildOption` (#5927) ([8c7822d](https://github.com/coveo/ui-kit/commits/8c7822d)), closes [#5927](https://github.com/coveo/ui-kit/issues/5927)
- chore(headless-ssr): deprecate `ControllerDefinitionOption` and export missing controller definition ([fa7d95d](https://github.com/coveo/ui-kit/commits/fa7d95d)), closes [#5933](https://github.com/coveo/ui-kit/issues/5933)
- chore(headless-ssr): remove unnecessary casts (#5965) ([1274d03](https://github.com/coveo/ui-kit/commits/1274d03)), closes [#5965](https://github.com/coveo/ui-kit/issues/5965)
- chore(headless-ssr): replace single search action to search action array (#6026) ([166ffdf](https://github.com/coveo/ui-kit/commits/166ffdf)), closes [#6026](https://github.com/coveo/ui-kit/issues/6026)
- ci(tests): run tests only for affected headless endpoints in the CI (#6027) ([ea0fa3a](https://github.com/coveo/ui-kit/commits/ea0fa3a)), closes [#6027](https://github.com/coveo/ui-kit/issues/6027)
- docs: Fixed broken links (#5957) ([6c63261](https://github.com/coveo/ui-kit/commits/6c63261)), closes [#5957](https://github.com/coveo/ui-kit/issues/5957)

## 3.29.2

- chore(headless-ssr): organize commerce and search code (#5924) ([5654e8d](https://github.com/coveo/ui-kit/commits/5654e8d)), closes [#5924](https://github.com/coveo/ui-kit/issues/5924)
- chore(headless-ssr): remove unnecessary `Kind` type (#5930) ([7126d9e](https://github.com/coveo/ui-kit/commits/7126d9e)), closes [#5930](https://github.com/coveo/ui-kit/issues/5930) [#5866](https://github.com/coveo/ui-kit/issues/5866)
- chore(headless-ssr): simplify recommendation interface (#5880) ([d237324](https://github.com/coveo/ui-kit/commits/d237324)), closes [#5880](https://github.com/coveo/ui-kit/issues/5880)
- chore(headless-ssr): wire controller states (#5866) ([b82d3ad](https://github.com/coveo/ui-kit/commits/b82d3ad)), closes [#5866](https://github.com/coveo/ui-kit/issues/5866)

## 3.29.1

- fix(headless): use deepest selected children when increasing `numberOfValues` in category facet `sho ([10f9dec](https://github.com/coveo/ui-kit/commits/10f9dec)), closes [#5955](https://github.com/coveo/ui-kit/issues/5955)

## 3.29.0

- chore(headless-ssr): auto-include Essential OOTB Controllers in Commerce Engine Definition (#5865) ([846210d](https://github.com/coveo/ui-kit/commits/846210d)), closes [#5865](https://github.com/coveo/ui-kit/issues/5865)
- feat(headless-commerce): Add _showMoreResults_ function to Facet Search controller Headless Commerce ([0af1506](https://github.com/coveo/ui-kit/commits/0af1506)), closes [#5931](https://github.com/coveo/ui-kit/issues/5931) [docs.coveo.com/en/headless/latest/reference/interfaces/Search.FacetSearch.html#showmoreresults-1](https://docs.coveo.com/en/headless/latest/reference/interfaces/Search.FacetSearch.html#showmoreresults-1)

## 3.28.4

- fix(headless commerce): keep reference to original response ID in product & send correct response ID ([a80458f](https://github.com/coveo/ui-kit/commits/a80458f)), closes [#5879](https://github.com/coveo/ui-kit/issues/5879)
- fix(headless): analytics with crga (#5857) ([4d1d43d](https://github.com/coveo/ui-kit/commits/4d1d43d)), closes [#5857](https://github.com/coveo/ui-kit/issues/5857) [#5811](https://github.com/coveo/ui-kit/issues/5811)
- docs: broken links (#5825) ([6976ef9](https://github.com/coveo/ui-kit/commits/6976ef9)), closes [#5825](https://github.com/coveo/ui-kit/issues/5825)
- docs(headless): sortCriteria combination for Headless (#5841) ([78f8888](https://github.com/coveo/ui-kit/commits/78f8888)), closes [#5841](https://github.com/coveo/ui-kit/issues/5841)
- chore(headless-ssr): add builder classes for SSR controller management (#5818) ([9ebd799](https://github.com/coveo/ui-kit/commits/9ebd799)), closes [#5818](https://github.com/coveo/ui-kit/issues/5818) [#5804](https://github.com/coveo/ui-kit/issues/5804)
- chore(headless-ssr): ensure `fetchStaticState` works seamlessly with `hydrateStaticState` without ma ([1d430e8](https://github.com/coveo/ui-kit/commits/1d430e8)), closes [#5804](https://github.com/coveo/ui-kit/issues/5804)

## 3.28.3

- fix(headless): renew expired access token before emitting event through Relay (#5828) ([c4fc3e9](https://github.com/coveo/ui-kit/commits/c4fc3e9)), closes [#5828](https://github.com/coveo/ui-kit/issues/5828)

## 3.28.2

- fix(atomic): use commerce headless version instead of search version (#5827) ([eb91994](https://github.com/coveo/ui-kit/commits/eb91994)), closes [#5827](https://github.com/coveo/ui-kit/issues/5827)

## 3.28.1

- fix(headless): reset numberOfValue when deselecting a manual numeric facet range (#5845) ([450bb60](https://github.com/coveo/ui-kit/commits/450bb60)), closes [#5845](https://github.com/coveo/ui-kit/issues/5845)

## 3.28.0

- refactor(headless-ssr): remove build() method (#5785) ([a56afa5](https://github.com/coveo/ui-kit/commits/a56afa5)), closes [#5785](https://github.com/coveo/ui-kit/issues/5785)
- chore: migrate from master to main (#5822) ([5372fa4](https://github.com/coveo/ui-kit/commits/5372fa4)), closes [#5822](https://github.com/coveo/ui-kit/issues/5822)
- chore: update dependencies (major) (#5793) ([8cbf5bc](https://github.com/coveo/ui-kit/commits/8cbf5bc)), closes [#5793](https://github.com/coveo/ui-kit/issues/5793)
- chore(headless-ssr): create ssr-next endpoints (#5779) ([4dd12f4](https://github.com/coveo/ui-kit/commits/4dd12f4)), closes [#5779](https://github.com/coveo/ui-kit/issues/5779)
- chore(headless): centralize SSR code under `src/ssr` (#5771) ([6f24bae](https://github.com/coveo/ui-kit/commits/6f24bae)), closes [#5771](https://github.com/coveo/ui-kit/issues/5771)
- docs(headless): enhance documentation for SSR state inference utilities (#5764) ([d3f009c](https://github.com/coveo/ui-kit/commits/d3f009c)), closes [#5764](https://github.com/coveo/ui-kit/issues/5764)
- fix: include enableQuerySyntax in stream-api (#5780) ([84548b8](https://github.com/coveo/ui-kit/commits/84548b8)), closes [#5780](https://github.com/coveo/ui-kit/issues/5780)
- fix: Revert "fix(analytics): generativeQuestionAnsweringId (#5787)" (#5811) ([b3a9f93](https://github.com/coveo/ui-kit/commits/b3a9f93)), closes [#5787](https://github.com/coveo/ui-kit/issues/5787) [#5811](https://github.com/coveo/ui-kit/issues/5811)
- fix(analytics): generativeQuestionAnsweringId (#5787) ([d50bade](https://github.com/coveo/ui-kit/commits/d50bade)), closes [#5787](https://github.com/coveo/ui-kit/issues/5787)
- fix(atomic): ensure CoveoAtomic.version is defined (#5777) ([c512b81](https://github.com/coveo/ui-kit/commits/c512b81)), closes [#5777](https://github.com/coveo/ui-kit/issues/5777)
- fix(headless): bubble api error to the state after renew access token fails (#5589) ([8348a39](https://github.com/coveo/ui-kit/commits/8348a39)), closes [#5589](https://github.com/coveo/ui-kit/issues/5589)
- feat: Migrate monorepo build system from NX to Turborepo (#5733) ([e7e1237](https://github.com/coveo/ui-kit/commits/e7e1237)), closes [#5733](https://github.com/coveo/ui-kit/issues/5733)

## 3.27.7

- chore: allow prerelease on CI (#5756) ([de2c411](https://github.com/coveo/ui-kit/commits/de2c411)), closes [#5756](https://github.com/coveo/ui-kit/issues/5756)
- chore: enable noUnusedVariables rule (#5670) ([6809d57](https://github.com/coveo/ui-kit/commits/6809d57)), closes [#5670](https://github.com/coveo/ui-kit/issues/5670)
- fix(headless): align logic for setting category facet previousState with expectations from RFC (#573 ([227ba19](https://github.com/coveo/ui-kit/commits/227ba19)), closes [#5738](https://github.com/coveo/ui-kit/issues/5738)
- fix(headless): populate browser navigator context using relay (#5680) ([76e8d6f](https://github.com/coveo/ui-kit/commits/76e8d6f)), closes [#5680](https://github.com/coveo/ui-kit/issues/5680)

## 3.27.5

- fix: do not inject forwardedFor header in when in browser (#5640) ([5626f3a](https://github.com/coveo/ui-kit/commits/5626f3a)), closes [#5640](https://github.com/coveo/ui-kit/issues/5640)
- fix(deps): update all dependencies j:kit-282 (#5723) ([6c032c9](https://github.com/coveo/ui-kit/commits/6c032c9)), closes [#5723](https://github.com/coveo/ui-kit/issues/5723)
- fix(headless commerce): canShowLessValues should be false when fewer values are shown than the initi ([45e1413](https://github.com/coveo/ui-kit/commits/45e1413)), closes [#5610](https://github.com/coveo/ui-kit/issues/5610)
- fix(headless): fix ua events not firing with answer-api (#5719) ([81509e0](https://github.com/coveo/ui-kit/commits/81509e0)), closes [#5719](https://github.com/coveo/ui-kit/issues/5719) [github.com/coveo/ui-kit/blob/65c2238aff401a813cff3ec5c116938c1dc1c716/packages/headless/src/features/generated-answer/generated-answer-analytics-actions.ts#L353](https://github.com/coveo/ui-kit/blob/65c2238aff401a813cff3ec5c116938c1dc1c716/packages/headless/src/features/generated-answer/generated-answer-analytics-actions.ts#L353) [github.com/coveo/ui-kit/blob/65c2238aff401a813cff3ec5c116938c1dc1c716/packages/headless/src/controllers/knowledge/generated-answer/headless-answerapi-generated-answer.ts#L167](https://github.com/coveo/ui-kit/blob/65c2238aff401a813cff3ec5c116938c1dc1c716/packages/headless/src/controllers/knowledge/generated-answer/headless-answerapi-generated-answer.ts#L167) [github.com/coveo/ui-kit/blob/65c2238aff401a813cff3ec5c116938c1dc1c716/packages/headless/src/features/generated-answer/generated-answer-selectors.ts#L19](https://github.com/coveo/ui-kit/blob/65c2238aff401a813cff3ec5c116938c1dc1c716/packages/headless/src/features/generated-answer/generated-answer-selectors.ts#L19) [github.com/coveo/ui-kit/blob/65c2238aff401a813cff3ec5c116938c1dc1c716/packages/headless/src/features/generated-answer/generated-answer-analytics-actions.ts#L352](https://github.com/coveo/ui-kit/blob/65c2238aff401a813cff3ec5c116938c1dc1c716/packages/headless/src/features/generated-answer/generated-answer-analytics-actions.ts#L352) [github.com/coveo/ui-kit/blob/65c2238aff401a813cff3ec5c116938c1dc1c716/packages/headless/src/api/knowledge/stream-answer-api.ts#L201](https://github.com/coveo/ui-kit/blob/65c2238aff401a813cff3ec5c116938c1dc1c716/packages/headless/src/api/knowledge/stream-answer-api.ts#L201)
- chore: enable recommended biome rules for entire repo (#5662) ([015a764](https://github.com/coveo/ui-kit/commits/015a764)), closes [#5662](https://github.com/coveo/ui-kit/issues/5662)
- chore(headless): remove unused exports, code and deps (#5689) ([245ea22](https://github.com/coveo/ui-kit/commits/245ea22)), closes [#5689](https://github.com/coveo/ui-kit/issues/5689)

## 3.27.4

- chore: remove all traces of eslint-plugin-canonical (#5663) ([2d3a8a3](https://github.com/coveo/ui-kit/commits/2d3a8a3)), closes [#5663](https://github.com/coveo/ui-kit/issues/5663)
- chore(deps): update vite to v3.2.4 j:kit-282 (#5604) ([8e8dd6a](https://github.com/coveo/ui-kit/commits/8e8dd6a)), closes [#5604](https://github.com/coveo/ui-kit/issues/5604)
- chore(headless): enable biome recommended rules (#5617) ([af474bd](https://github.com/coveo/ui-kit/commits/af474bd)), closes [#5617](https://github.com/coveo/ui-kit/issues/5617)
- docs(headless): Updates the docstring according to the style guide (#5612) ([1b7a157](https://github.com/coveo/ui-kit/commits/1b7a157)), closes [#5612](https://github.com/coveo/ui-kit/issues/5612)
- fix(deps): update dependency @coveo/relay to v1.2.5 j:kit-282 (#5606) ([1ff9835](https://github.com/coveo/ui-kit/commits/1ff9835)), closes [#5606](https://github.com/coveo/ui-kit/issues/5606)

## 3.27.2

- chore(deps): update dependency typedoc to v0.28.7 j:kit-282 (#5591) ([f769419](https://github.com/coveo/ui-kit/commits/f769419)), closes [#5591](https://github.com/coveo/ui-kit/issues/5591)
- fix(headless commerce): ensure headless uses the same relay reference between engine and thunk (#557 ([915daea](https://github.com/coveo/ui-kit/commits/915daea)), closes [#5578](https://github.com/coveo/ui-kit/issues/5578) [github.com/coveo/ui-kit/blob/9e01022db1d190ed5f8c13fd720b83886a32a3f9/packages/headless/src/app/commerce-engine/commerce-engine.ts#L138](https://github.com/coveo/ui-kit/blob/9e01022db1d190ed5f8c13fd720b83886a32a3f9/packages/headless/src/app/commerce-engine/commerce-engine.ts#L138)
- fix(headless): add previous selection state to facet state object. (#5544) ([c05dd1a](https://github.com/coveo/ui-kit/commits/c05dd1a)), closes [#5544](https://github.com/coveo/ui-kit/issues/5544)
- fix(headless): send action cause in legacy analytics mode (#5566) ([9e01022](https://github.com/coveo/ui-kit/commits/9e01022)), closes [#5566](https://github.com/coveo/ui-kit/issues/5566) [github.com/coveo/ui-kit/blob/9e01022db1d190ed5f8c13fd720b83886a32a3f9/packages/headless/src/features/search/search-actions.ts#L118](https://github.com/coveo/ui-kit/blob/9e01022db1d190ed5f8c13fd720b83886a32a3f9/packages/headless/src/features/search/search-actions.ts#L118) [github.com/coveo/ui-kit/blob/9e01022db1d190ed5f8c13fd720b83886a32a3f9/packages/headless/src/features/search/search-actions.ts#L126](https://github.com/coveo/ui-kit/blob/9e01022db1d190ed5f8c13fd720b83886a32a3f9/packages/headless/src/features/search/search-actions.ts#L126)

## 3.27.1

- chore(headless): deprecate restoreTab action (KIT-4398) (#5527) ([e5f54e7](https://github.com/coveo/ui-kit/commits/e5f54e7)), closes [#5527](https://github.com/coveo/ui-kit/issues/5527)
- chore(lint): integrate biome (#5507) ([53bcada](https://github.com/coveo/ui-kit/commits/53bcada)), closes [#5507](https://github.com/coveo/ui-kit/issues/5507)

## 3.27.0

- fix(deps): update all dependencies j:kit-282 (#5522) ([ee7a9ab](https://github.com/coveo/ui-kit/commits/ee7a9ab)), closes [#5522](https://github.com/coveo/ui-kit/issues/5522)
- fix(headless commerce): support show more / show less on root category facet values (#5466) ([90229d6](https://github.com/coveo/ui-kit/commits/90229d6)), closes [#5466](https://github.com/coveo/ui-kit/issues/5466)
- feat(headless): support domain property on date / numeric range facet controller states (#5497) ([4f26dec](https://github.com/coveo/ui-kit/commits/4f26dec)), closes [#5497](https://github.com/coveo/ui-kit/issues/5497)

## 3.26.1

- chore(deps): update vite to v3.2.3 j:kit-282 (#5475) ([32f2b2e](https://github.com/coveo/ui-kit/commits/32f2b2e)), closes [#5475](https://github.com/coveo/ui-kit/issues/5475)
- fix(headless): missing actionCause analytics (#5436) ([b646ba0](https://github.com/coveo/ui-kit/commits/b646ba0)), closes [#5436](https://github.com/coveo/ui-kit/issues/5436)
- fix(headless): move facet display reg. tabs to the facet condition manager (#5441) ([c761925](https://github.com/coveo/ui-kit/commits/c761925)), closes [#5441](https://github.com/coveo/ui-kit/issues/5441)

## 3.26.0

- chore: map package.json into the exports (#5414) ([357dfa8](https://github.com/coveo/ui-kit/commits/357dfa8)), closes [#5414](https://github.com/coveo/ui-kit/issues/5414)
- chore(deps): update vite to v3.2.1 j:kit-282 (#5410) ([02b0045](https://github.com/coveo/ui-kit/commits/02b0045)), closes [#5410](https://github.com/coveo/ui-kit/issues/5410)
- chore(headless): deprecate unused `activeTab` facet state value (#5415) ([b0e33ec](https://github.com/coveo/ui-kit/commits/b0e33ec)), closes [#5415](https://github.com/coveo/ui-kit/issues/5415)
- chore(headless): stop bundling ESM headless for NPM (#5346) ([7de844f](https://github.com/coveo/ui-kit/commits/7de844f)), closes [#5346](https://github.com/coveo/ui-kit/issues/5346)
- fix(answer): add context to /generate payload (#5426) ([8b77654](https://github.com/coveo/ui-kit/commits/8b77654)), closes [#5426](https://github.com/coveo/ui-kit/issues/5426)
- fix(deps): update all dependencies j:kit-282 (#5068) ([2a0d833](https://github.com/coveo/ui-kit/commits/2a0d833)), closes [#5068](https://github.com/coveo/ui-kit/issues/5068)
- fix(deps): update all dependencies j:kit-282 (#5437) ([0c87df0](https://github.com/coveo/ui-kit/commits/0c87df0)), closes [#5437](https://github.com/coveo/ui-kit/issues/5437)
- fix(headless): respect query param tab on page refresh (#5412) ([47413dd](https://github.com/coveo/ui-kit/commits/47413dd)), closes [#5412](https://github.com/coveo/ui-kit/issues/5412)
- feat(headless SSR): augment request with x-forwarded-for header (#5422) ([77b96b7](https://github.com/coveo/ui-kit/commits/77b96b7)), closes [#5422](https://github.com/coveo/ui-kit/issues/5422)

## 3.25.2

- [Version Bump][skip ci]: ui-kit publish ([4c36602](https://github.com/coveo/ui-kit/commits/4c36602))
- chore(headless,bueno): externalize all packages on node outputs (#4921) ([bc46996](https://github.com/coveo/ui-kit/commits/bc46996)), closes [#4921](https://github.com/coveo/ui-kit/issues/4921)
- docs(headless,headless-react): refactor typedoc to central location (#5265) ([3af380a](https://github.com/coveo/ui-kit/commits/3af380a)), closes [#5265](https://github.com/coveo/ui-kit/issues/5265)
- fix(deps): update dependency @coveo/relay to v1.2.1 j:kit-282 (#5396) ([3d9ebf9](https://github.com/coveo/ui-kit/commits/3d9ebf9)), closes [#5396](https://github.com/coveo/ui-kit/issues/5396)
- fix(headless commerce): remove facets from state when executing query from search box and clearFilte ([a2ecf0a](https://github.com/coveo/ui-kit/commits/a2ecf0a)), closes [#5369](https://github.com/coveo/ui-kit/issues/5369)
- fix(headless): ensure cq is defined before appending it to expressions (#5401) ([2f1be68](https://github.com/coveo/ui-kit/commits/2f1be68)), closes [#5401](https://github.com/coveo/ui-kit/issues/5401)
- fix(headless): preserve selected state for filter ranges after restore (#5366) ([6bc8c2a](https://github.com/coveo/ui-kit/commits/6bc8c2a)), closes [#5366](https://github.com/coveo/ui-kit/issues/5366) [#5234](https://github.com/coveo/ui-kit/issues/5234)
- fix(headless): set 'tab' / 'originLevel2' when restoring tab from url parameters (#5338) ([8d26336](https://github.com/coveo/ui-kit/commits/8d26336)), closes [#5338](https://github.com/coveo/ui-kit/issues/5338)
- chore(deps): update dependency typedoc to v0.28.5 j:kit-282 (#5395) ([56d50ab](https://github.com/coveo/ui-kit/commits/56d50ab)), closes [#5395](https://github.com/coveo/ui-kit/issues/5395)
- chore(deps): update vite j:kit-282 (#5363) ([eb41b2c](https://github.com/coveo/ui-kit/commits/eb41b2c)), closes [#5363](https://github.com/coveo/ui-kit/issues/5363)

## 3.25.1

- fix(deps): update dependency @coveo/relay to v1.2.1 j:kit-282 (#5396) ([3d9ebf9](https://github.com/coveo/ui-kit/commits/3d9ebf9)), closes [#5396](https://github.com/coveo/ui-kit/issues/5396)
- fix(headless commerce): remove facets from state when executing query from search box and clearFilte ([a2ecf0a](https://github.com/coveo/ui-kit/commits/a2ecf0a)), closes [#5369](https://github.com/coveo/ui-kit/issues/5369)
- fix(headless): ensure cq is defined before appending it to expressions (#5401) ([2f1be68](https://github.com/coveo/ui-kit/commits/2f1be68)), closes [#5401](https://github.com/coveo/ui-kit/issues/5401)
- fix(headless): preserve selected state for filter ranges after restore (#5366) ([6bc8c2a](https://github.com/coveo/ui-kit/commits/6bc8c2a)), closes [#5366](https://github.com/coveo/ui-kit/issues/5366) [#5234](https://github.com/coveo/ui-kit/issues/5234)
- fix(headless): set 'tab' / 'originLevel2' when restoring tab from url parameters (#5338) ([8d26336](https://github.com/coveo/ui-kit/commits/8d26336)), closes [#5338](https://github.com/coveo/ui-kit/issues/5338)
- chore(deps): update dependency typedoc to v0.28.5 j:kit-282 (#5395) ([56d50ab](https://github.com/coveo/ui-kit/commits/56d50ab)), closes [#5395](https://github.com/coveo/ui-kit/issues/5395)
- chore(deps): update vite j:kit-282 (#5363) ([eb41b2c](https://github.com/coveo/ui-kit/commits/eb41b2c)), closes [#5363](https://github.com/coveo/ui-kit/issues/5363)
- chore(headless,bueno): externalize all packages on node outputs (#4921) ([bc46996](https://github.com/coveo/ui-kit/commits/bc46996)), closes [#4921](https://github.com/coveo/ui-kit/issues/4921)
- docs(headless,headless-react): refactor typedoc to central location (#5265) ([3af380a](https://github.com/coveo/ui-kit/commits/3af380a)), closes [#5265](https://github.com/coveo/ui-kit/issues/5265)

## 3.25.0

- chore(deps): update dependency typedoc to v0.28.4 j:kit-282 (#5362) ([fcb8490](https://github.com/coveo/ui-kit/commits/fcb8490)), closes [#5362](https://github.com/coveo/ui-kit/issues/5362)
- feat(headless): explicit null trackingId if not specified (#5316) ([b04a573](https://github.com/coveo/ui-kit/commits/b04a573)), closes [#5316](https://github.com/coveo/ui-kit/issues/5316)
- fix: support static filters search params (#5321) ([8a791ae](https://github.com/coveo/ui-kit/commits/8a791ae)), closes [#5321](https://github.com/coveo/ui-kit/issues/5321)
- fix(headless): analytics body param not forwarded (#5337) ([6321b51](https://github.com/coveo/ui-kit/commits/6321b51)), closes [#5337](https://github.com/coveo/ui-kit/issues/5337)

## 3.24.1

- fix(headless commerce): prioritize mnf if there is an equivalent nf when serializing query params (# ([4f6c0e4](https://github.com/coveo/ui-kit/commits/4f6c0e4)), closes [#5294](https://github.com/coveo/ui-kit/issues/5294)

## 3.24.0

- fix(answerAPI): post feedback (#5244) ([d35ebef](https://github.com/coveo/ui-kit/commits/d35ebef)), closes [#5244](https://github.com/coveo/ui-kit/issues/5244)
- fix(atomic): fix legacy analytics mode in hosted search pages (#5314) ([4a5533b](https://github.com/coveo/ui-kit/commits/4a5533b)), closes [#5314](https://github.com/coveo/ui-kit/issues/5314)
- fix(headless): advanced search queries parameters are not handled correctly when using AnswerApi (#5 ([f69de41](https://github.com/coveo/ui-kit/commits/f69de41)), closes [#5236](https://github.com/coveo/ui-kit/issues/5236)
- feat(headless): add support for custom relay environments (#5308) ([fc6c0cb](https://github.com/coveo/ui-kit/commits/fc6c0cb)), closes [#5308](https://github.com/coveo/ui-kit/issues/5308)

## 3.23.1

- docs(headless,atomic): link updates (#5200) ([27c24d2](https://github.com/coveo/ui-kit/commits/27c24d2)), closes [#5200](https://github.com/coveo/ui-kit/issues/5200)
- fix(headless, quantic): rga evaluation issue in firefox fixed (#5239) ([98e03b8](https://github.com/coveo/ui-kit/commits/98e03b8)), closes [#5239](https://github.com/coveo/ui-kit/issues/5239) esbuild.mjs#L162-L187 [github.com/coveo/ui-kit/blob/7d5d9ac6c4dec46a8d7737dabde340b8237724e8/packages/headless/esbuild.mjs#L162-L187](https://github.com/coveo/ui-kit/blob/7d5d9ac6c4dec46a8d7737dabde340b8237724e8/packages/headless/esbuild.mjs#L162-L187)
- chore(deps): update dependency typedoc to v0.28.3 j:kit-282 (#5144) ([c3c313d](https://github.com/coveo/ui-kit/commits/c3c313d)), closes [#5144](https://github.com/coveo/ui-kit/issues/5144)
- chore(deps): update vite j:kit-282 (#5031) ([532ea61](https://github.com/coveo/ui-kit/commits/532ea61)), closes [#5031](https://github.com/coveo/ui-kit/issues/5031)
- chore(headless): update relay (#5198) ([8f879cb](https://github.com/coveo/ui-kit/commits/8f879cb)), closes [#5198](https://github.com/coveo/ui-kit/issues/5198)

## 3.23.0

- [Version Bump][skip ci]: ui-kit publish ([084ad17](https://github.com/coveo/ui-kit/commits/084ad17))
- [Version Bump][skip ci]: ui-kit publish ([dd9325e](https://github.com/coveo/ui-kit/commits/dd9325e))
- [Version Bump][skip ci]: ui-kit publish ([4c08d65](https://github.com/coveo/ui-kit/commits/4c08d65))
- [Version Bump][skip ci]: ui-kit publish ([d9abb20](https://github.com/coveo/ui-kit/commits/d9abb20))
- [Version Bump][skip ci]: ui-kit publish ([ea556e6](https://github.com/coveo/ui-kit/commits/ea556e6))
- [Version Bump][skip ci]: ui-kit publish ([e8b1c6a](https://github.com/coveo/ui-kit/commits/e8b1c6a))
- [Version Bump][skip ci]: ui-kit publish ([05f5f59](https://github.com/coveo/ui-kit/commits/05f5f59))
- chore(atomic, headless): make typescript 5 an optional peer dependency (#5126) ([17ed3a2](https://github.com/coveo/ui-kit/commits/17ed3a2)), closes [#5126](https://github.com/coveo/ui-kit/issues/5126)
- docs(headless, headless-react): typedoc styling update and nav cookies as functional (#5195) ([7e8c7bf](https://github.com/coveo/ui-kit/commits/7e8c7bf)), closes [#5195](https://github.com/coveo/ui-kit/issues/5195)
- feat(headless, quantic): added logic to automatically fetch insight interface when building an insig ([f34191b](https://github.com/coveo/ui-kit/commits/f34191b)), closes [#5187](https://github.com/coveo/ui-kit/issues/5187)
- Fix the tables dark theme issue for Headless Typedoc (#5077) ([cc7d962](https://github.com/coveo/ui-kit/commits/cc7d962)), closes [#5077](https://github.com/coveo/ui-kit/issues/5077)
- fix(headless, atomic): ensure components are enabled/disabled correctly when an invalid tab id is pr ([1a6fc46](https://github.com/coveo/ui-kit/commits/1a6fc46)), closes [#4944](https://github.com/coveo/ui-kit/issues/4944)
- fix(generated answer): fix citations not being reset correctly when clearing the query (#5135) ([dae399f](https://github.com/coveo/ui-kit/commits/dae399f)), closes [#5135](https://github.com/coveo/ui-kit/issues/5135)
- fix(headless): advanced search queries parameters are not passed along (#5173) ([d373646](https://github.com/coveo/ui-kit/commits/d373646)), closes [#5173](https://github.com/coveo/ui-kit/issues/5173)
- fix(headless): prevent selected facet search values from replacing idle values (#5194) ([5b797e9](https://github.com/coveo/ui-kit/commits/5b797e9)), closes [#5194](https://github.com/coveo/ui-kit/issues/5194)
- fix(headless): reverts PR to fix Advanced Search Queries Parameters (#5209) ([a3d7140](https://github.com/coveo/ui-kit/commits/a3d7140)), closes [#5209](https://github.com/coveo/ui-kit/issues/5209)
- chore: author & sign generated ci commit (#5149) ([1c22fb1](https://github.com/coveo/ui-kit/commits/1c22fb1)), closes [#5149](https://github.com/coveo/ui-kit/issues/5149)
- chore(deps): update vitest (#5188) ([749ab46](https://github.com/coveo/ui-kit/commits/749ab46)), closes [#5188](https://github.com/coveo/ui-kit/issues/5188)
- chore(headless): rename navigator context provider file (#5191) ([e6666c9](https://github.com/coveo/ui-kit/commits/e6666c9)), closes [#5191](https://github.com/coveo/ui-kit/issues/5191)
- feat(headless commerce): support triggers in product listing pages (#5117) ([d23dbe9](https://github.com/coveo/ui-kit/commits/d23dbe9)), closes [#5117](https://github.com/coveo/ui-kit/issues/5117)
- feat(headless): add method to update recent queries (#5097) ([7da4f1a](https://github.com/coveo/ui-kit/commits/7da4f1a)), closes [#5097](https://github.com/coveo/ui-kit/issues/5097)
- ci: more explicit nx build cache (#5051) ([8170c8b](https://github.com/coveo/ui-kit/commits/8170c8b)), closes [#5051](https://github.com/coveo/ui-kit/issues/5051) [github.com/coveo/ui-kit/blob/0bb6ae688ed45139dc67cdb21e2691d6ea741e96/nx.json#L48](https://github.com/coveo/ui-kit/blob/0bb6ae688ed45139dc67cdb21e2691d6ea741e96/nx.json#L48)

## 3.22.5

- [Version Bump][skip ci]: ui-kit publish ([dd9325e](https://github.com/coveo/ui-kit/commits/dd9325e))
- docs(headless, headless-react): typedoc styling update and nav cookies as functional (#5195) ([7e8c7bf](https://github.com/coveo/ui-kit/commits/7e8c7bf)), closes [#5195](https://github.com/coveo/ui-kit/issues/5195)
- feat(headless, quantic): added logic to automatically fetch insight interface when building an insig ([f34191b](https://github.com/coveo/ui-kit/commits/f34191b)), closes [#5187](https://github.com/coveo/ui-kit/issues/5187)
- fix(headless): prevent selected facet search values from replacing idle values (#5194) ([5b797e9](https://github.com/coveo/ui-kit/commits/5b797e9)), closes [#5194](https://github.com/coveo/ui-kit/issues/5194)
- fix(headless): reverts PR to fix Advanced Search Queries Parameters (#5209) ([a3d7140](https://github.com/coveo/ui-kit/commits/a3d7140)), closes [#5209](https://github.com/coveo/ui-kit/issues/5209)

## 3.22.4

- fix(headless): prevent selected facet search values from replacing idle values (#5194) ([5b797e9](https://github.com/coveo/ui-kit/commits/5b797e9)), closes [#5194](https://github.com/coveo/ui-kit/issues/5194)
- fix(headless): reverts PR to fix Advanced Search Queries Parameters (#5209) ([a3d7140](https://github.com/coveo/ui-kit/commits/a3d7140)), closes [#5209](https://github.com/coveo/ui-kit/issues/5209)
- docs(headless, headless-react): typedoc styling update and nav cookies as functional (#5195) ([7e8c7bf](https://github.com/coveo/ui-kit/commits/7e8c7bf)), closes [#5195](https://github.com/coveo/ui-kit/issues/5195)
- feat(headless, quantic): added logic to automatically fetch insight interface when building an insig ([f34191b](https://github.com/coveo/ui-kit/commits/f34191b)), closes [#5187](https://github.com/coveo/ui-kit/issues/5187)

## 3.22.3

- chore(deps): update vitest (#5188) ([749ab46](https://github.com/coveo/ui-kit/commits/749ab46)), closes [#5188](https://github.com/coveo/ui-kit/issues/5188)
- chore(headless): rename navigator context provider file (#5191) ([e6666c9](https://github.com/coveo/ui-kit/commits/e6666c9)), closes [#5191](https://github.com/coveo/ui-kit/issues/5191)
- fix(headless): advanced search queries parameters are not passed along (#5173) ([d373646](https://github.com/coveo/ui-kit/commits/d373646)), closes [#5173](https://github.com/coveo/ui-kit/issues/5173)

## 3.22.2

- chore: author & sign generated ci commit (#5149) ([1c22fb1](https://github.com/coveo/ui-kit/commits/1c22fb1)), closes [#5149](https://github.com/coveo/ui-kit/issues/5149)

## 3.22.1

- fix(generated answer): fix citations not being reset correctly when clearing the query (#5135) ([dae399f](https://github.com/coveo/ui-kit/commits/dae399f)), closes [#5135](https://github.com/coveo/ui-kit/issues/5135)

## 3.22.0

- feat(headless commerce): support triggers in product listing pages (#5117) ([d23dbe9](https://github.com/coveo/ui-kit/commits/d23dbe9)), closes [#5117](https://github.com/coveo/ui-kit/issues/5117)

## 3.21.0

- chore(atomic, headless): make typescript 5 an optional peer dependency (#5126) ([17ed3a2](https://github.com/coveo/ui-kit/commits/17ed3a2)), closes [#5126](https://github.com/coveo/ui-kit/issues/5126)
- Fix the tables dark theme issue for Headless Typedoc (#5077) ([cc7d962](https://github.com/coveo/ui-kit/commits/cc7d962)), closes [#5077](https://github.com/coveo/ui-kit/issues/5077)
- fix(headless, atomic): ensure components are enabled/disabled correctly when an invalid tab id is pr ([1a6fc46](https://github.com/coveo/ui-kit/commits/1a6fc46)), closes [#4944](https://github.com/coveo/ui-kit/issues/4944)
- ci: more explicit nx build cache (#5051) ([8170c8b](https://github.com/coveo/ui-kit/commits/8170c8b)), closes [#5051](https://github.com/coveo/ui-kit/issues/5051) [github.com/coveo/ui-kit/blob/0bb6ae688ed45139dc67cdb21e2691d6ea741e96/nx.json#L48](https://github.com/coveo/ui-kit/blob/0bb6ae688ed45139dc67cdb21e2691d6ea741e96/nx.json#L48)
- feat(headless): add method to update recent queries (#5097) ([7da4f1a](https://github.com/coveo/ui-kit/commits/7da4f1a)), closes [#5097](https://github.com/coveo/ui-kit/issues/5097)

## 3.20.0

- feat(headless): Augment the parameter used to call logSelectDocumentSuggestion to allow it to proper ([00dce09](https://github.com/coveo/ui-kit/commits/00dce09)), closes [#5034](https://github.com/coveo/ui-kit/issues/5034)
- feat(headless): replaced searchUid by responseId and adapted to latest genqa analytics schemas (#501 ([2f2c123](https://github.com/coveo/ui-kit/commits/2f2c123)), closes [#5018](https://github.com/coveo/ui-kit/issues/5018)
- fix(headless): started logging a warning message when event protocol is used for coveo for service f ([a563c24](https://github.com/coveo/ui-kit/commits/a563c24)), closes [#5086](https://github.com/coveo/ui-kit/issues/5086)
- chore: bunch o' updates (#5082) ([e036cab](https://github.com/coveo/ui-kit/commits/e036cab)), closes [#5082](https://github.com/coveo/ui-kit/issues/5082)

## 3.19.3

- fix(generated answer): fix citation duplication issue in generated answer (#5053) ([09ca081](https://github.com/coveo/ui-kit/commits/09ca081)), closes [#5053](https://github.com/coveo/ui-kit/issues/5053)
- chore: split release:phase1 & release:phase3 in two phases (#5042) ([e00bd41](https://github.com/coveo/ui-kit/commits/e00bd41)), closes [#5042](https://github.com/coveo/ui-kit/issues/5042)

## 3.19.2

- fix(headless): fix recommendation documentOpen event triggering an error for EP (#5050) ([0bb6ae6](https://github.com/coveo/ui-kit/commits/0bb6ae6)), closes [#5050](https://github.com/coveo/ui-kit/issues/5050)
- chore: build working again on windows (#4954) ([d406941](https://github.com/coveo/ui-kit/commits/d406941)), closes [#4954](https://github.com/coveo/ui-kit/issues/4954)

## 3.19.1

- fix(deps): update all dependencies j:kit-282 (#5032) ([38b18f5](https://github.com/coveo/ui-kit/commits/38b18f5)), closes [#5032](https://github.com/coveo/ui-kit/issues/5032)
- fix(deps): update dependency @reduxjs/toolkit to v2.6.0 j:kit-282 (#5033) ([30fb327](https://github.com/coveo/ui-kit/commits/30fb327)), closes [#5033](https://github.com/coveo/ui-kit/issues/5033)
- chore(deps): update dependency typedoc to v0.27.9 j:kit-282 (#5030) ([f8d3d0e](https://github.com/coveo/ui-kit/commits/f8d3d0e)), closes [#5030](https://github.com/coveo/ui-kit/issues/5030)
- feat(headless SSR commerce): Allow setting analytics 'capture' property through navigator provider ( ([25495db](https://github.com/coveo/ui-kit/commits/25495db)), closes [#4995](https://github.com/coveo/ui-kit/issues/4995)
- feat(headless): added analytics section to fetch document suggestion call (#5011) ([6c07d5f](https://github.com/coveo/ui-kit/commits/6c07d5f)), closes [#5011](https://github.com/coveo/ui-kit/issues/5011)

## 3.18.0

- feat(headless commerce): re-implement field suggestions as faceted search (#5005) ([dec06a7](https://github.com/coveo/ui-kit/commits/dec06a7)), closes [#5005](https://github.com/coveo/ui-kit/issues/5005)

## 3.17.0

- chore: update vite dependencies (#5010) ([b1f8764](https://github.com/coveo/ui-kit/commits/b1f8764)), closes [#5010](https://github.com/coveo/ui-kit/issues/5010)
- chore(deps): update dependency typedoc to v0.27.7 j:kit-282 (#4973) ([a8ed5e9](https://github.com/coveo/ui-kit/commits/a8ed5e9)), closes [#4973](https://github.com/coveo/ui-kit/issues/4973)
- chore(headless): internalize fetch-event-source (#4986) ([12eeb66](https://github.com/coveo/ui-kit/commits/12eeb66)), closes [#4986](https://github.com/coveo/ui-kit/issues/4986) [#4921](https://github.com/coveo/ui-kit/issues/4921)
- chore(headless): remove old documentation generation setup (#4964) ([12079f9](https://github.com/coveo/ui-kit/commits/12079f9)), closes [#4964](https://github.com/coveo/ui-kit/issues/4964)
- fix(deps): update all dependencies j:kit-282 (#4974) ([0181892](https://github.com/coveo/ui-kit/commits/0181892)), closes [#4974](https://github.com/coveo/ui-kit/issues/4974)
- fix(headless commerce): add product.excerptHighlights property and deprecate misspelled one (#4991) ([4c261c0](https://github.com/coveo/ui-kit/commits/4c261c0)), closes [#4991](https://github.com/coveo/ui-kit/issues/4991)
- fix(headless commerce): correctly set cf-facetId when selecting category facet search result (#4992) ([5d97e04](https://github.com/coveo/ui-kit/commits/5d97e04)), closes [#4992](https://github.com/coveo/ui-kit/issues/4992)
- feat(headless commerce SSR): allow setting / getting the access token on commerce SSR engine definit ([45f04bb](https://github.com/coveo/ui-kit/commits/45f04bb)), closes [#4993](https://github.com/coveo/ui-kit/issues/4993)
- docs(atomic,headless): update filter facet count documentation (#4980) ([a783022](https://github.com/coveo/ui-kit/commits/a783022)), closes [#4980](https://github.com/coveo/ui-kit/issues/4980)
- docs(headless): typedoc beta note for ssr-commerce (#4969) ([f082b83](https://github.com/coveo/ui-kit/commits/f082b83)), closes [#4969](https://github.com/coveo/ui-kit/issues/4969)

## 3.16.0

- feat(headless): add has no answer state to crga state (#4961) ([d1f0e7b](https://github.com/coveo/ui-kit/commits/d1f0e7b)), closes [#4961](https://github.com/coveo/ui-kit/issues/4961)
- docs(headless,headless-react): typedoc styling update and link fix (#4963) ([22a8bea](https://github.com/coveo/ui-kit/commits/22a8bea)), closes [#4963](https://github.com/coveo/ui-kit/issues/4963)

## 3.15.1

- fix(deps): update all dependencies j:kit-282 (#4957) ([8302720](https://github.com/coveo/ui-kit/commits/8302720)), closes [#4957](https://github.com/coveo/ui-kit/issues/4957)
- fix(headless commerce): handle action dispatched by renew access token middleware in commerce config ([e1e1f71](https://github.com/coveo/ui-kit/commits/e1e1f71)), closes [#4947](https://github.com/coveo/ui-kit/issues/4947)
- chore(deps): update vite to v2.1.9 j:kit-282 (#4956) ([ab2acbd](https://github.com/coveo/ui-kit/commits/ab2acbd)), closes [#4956](https://github.com/coveo/ui-kit/issues/4956)
- docs(headless-react): more facet docs (#4952) ([fa6a88d](https://github.com/coveo/ui-kit/commits/fa6a88d)), closes [#4952](https://github.com/coveo/ui-kit/issues/4952)
- docs(headless-react): pagination typedoc reference (#4949) ([c9cae30](https://github.com/coveo/ui-kit/commits/c9cae30)), closes [#4949](https://github.com/coveo/ui-kit/issues/4949)
- docs(headless,headless-react): support OneTrust preferences in typedoc sites (#4942) ([c353e4d](https://github.com/coveo/ui-kit/commits/c353e4d)), closes [#4942](https://github.com/coveo/ui-kit/issues/4942)

## 3.15.0

- chore(headless): make ssr-commerce definers public (#4929) ([a6add1d](https://github.com/coveo/ui-kit/commits/a6add1d)), closes [#4929](https://github.com/coveo/ui-kit/issues/4929)
- feat(headless): export the search/product-listing serializers (#4930) ([0d90c64](https://github.com/coveo/ui-kit/commits/0d90c64)), closes [#4930](https://github.com/coveo/ui-kit/issues/4930)
- fix: ensure we give auth query param to html-api-client (#4916) ([2955a0c](https://github.com/coveo/ui-kit/commits/2955a0c)), closes [#4916](https://github.com/coveo/ui-kit/issues/4916)
- fix(deps): update all dependencies j:kit-282 (#4903) ([192cf67](https://github.com/coveo/ui-kit/commits/192cf67)), closes [#4903](https://github.com/coveo/ui-kit/issues/4903)
- fix(deps): update dependency @coveo/relay to v1 j:kit-282 (#4915) ([bd4d888](https://github.com/coveo/ui-kit/commits/bd4d888)), closes [#4915](https://github.com/coveo/ui-kit/issues/4915)
- fix(deps): update dependency @reduxjs/toolkit to v2.5.1 j:kit-282 (#4934) ([4c0600a](https://github.com/coveo/ui-kit/commits/4c0600a)), closes [#4934](https://github.com/coveo/ui-kit/issues/4934)
- fix(headless): collapsible key added to insightGenQAOptions type (#4912) ([5bb7cd9](https://github.com/coveo/ui-kit/commits/5bb7cd9)), closes [#4912](https://github.com/coveo/ui-kit/issues/4912)
- fix(headless+atomic): make recent queries case insensitive + display recent query even if it fully m ([6ceebaa](https://github.com/coveo/ui-kit/commits/6ceebaa)), closes [#4854](https://github.com/coveo/ui-kit/issues/4854)

## 3.14.0

- feat(headless): Add answerConfigId to the InsightInterface to be supported in insight use case (#488 ([4678a59](https://github.com/coveo/ui-kit/commits/4678a59)), closes [#4887](https://github.com/coveo/ui-kit/issues/4887)
- docs(headless-react): more typedoc annotations (#4890) ([5e06b8b](https://github.com/coveo/ui-kit/commits/5e06b8b)), closes [#4890](https://github.com/coveo/ui-kit/issues/4890)

## 3.13.3

- fix(deps): update all dependencies j:kit-282 (#4881) ([9cac893](https://github.com/coveo/ui-kit/commits/9cac893)), closes [#4881](https://github.com/coveo/ui-kit/issues/4881)
- fix(headless commerce): do not set query to empty string when building non field suggestions facet s ([ddf5664](https://github.com/coveo/ui-kit/commits/ddf5664)), closes [#4860](https://github.com/coveo/ui-kit/issues/4860)
- fix(headless): add schema validation in engine configuration for analytics.trackingId (#4853) ([58a3119](https://github.com/coveo/ui-kit/commits/58a3119)), closes [#4853](https://github.com/coveo/ui-kit/issues/4853)
- fix(headless): don't leak pagination state to productSuggest call (#4667) ([b69cf0a](https://github.com/coveo/ui-kit/commits/b69cf0a)), closes [#4667](https://github.com/coveo/ui-kit/issues/4667)
- fix(quantic): headless quantic bundle updated to support sending RGA feedback when LWS is disabled ( ([e84d61b](https://github.com/coveo/ui-kit/commits/e84d61b)), closes [#4781](https://github.com/coveo/ui-kit/issues/4781) [github.com/coveo/ui-kit/blob/79433ed6fb33bee24e31c5d1bf2f75c63fb9f2ce/packages/headless/src/api/knowledge/answer-slice.ts#L41-L43](https://github.com/coveo/ui-kit/blob/79433ed6fb33bee24e31c5d1bf2f75c63fb9f2ce/packages/headless/src/api/knowledge/answer-slice.ts#L41-L43)

## 3.13.2

- fix(headless SSR): validate controller props (#4796) ([3e9f466](https://github.com/coveo/ui-kit/commits/3e9f466)), closes [#4796](https://github.com/coveo/ui-kit/issues/4796)

## 3.13.1

- docs(headless commerce SSR): copy common codes/sample between NextJS & Remix (#4778) ([4af4238](https://github.com/coveo/ui-kit/commits/4af4238)), closes [#4778](https://github.com/coveo/ui-kit/issues/4778)
- fix(deps): update all dependencies j:kit-282 (#4847) ([e42499f](https://github.com/coveo/ui-kit/commits/e42499f)), closes [#4847](https://github.com/coveo/ui-kit/issues/4847)
- fix(deps): update dependency @coveo/relay to v0.8.1 j:kit-282 (#4848) ([8ace010](https://github.com/coveo/ui-kit/commits/8ace010)), closes [#4848](https://github.com/coveo/ui-kit/issues/4848)
- chore: fix desynced package-lock (#4842) ([7ae9c0f](https://github.com/coveo/ui-kit/commits/7ae9c0f)), closes [#4842](https://github.com/coveo/ui-kit/issues/4842)
- chore: remove unused dependencies (#4825) ([5b3a877](https://github.com/coveo/ui-kit/commits/5b3a877)), closes [#4825](https://github.com/coveo/ui-kit/issues/4825)
- chore: setup lit cohabitation (#4834) ([ed66ba0](https://github.com/coveo/ui-kit/commits/ed66ba0)), closes [#4834](https://github.com/coveo/ui-kit/issues/4834) [#4787](https://github.com/coveo/ui-kit/issues/4787)

## 3.13.0

- fix(deps): update all dependencies j:kit-282 (#4753) ([8a2cae4](https://github.com/coveo/ui-kit/commits/8a2cae4)), closes [#4753](https://github.com/coveo/ui-kit/issues/4753)
- fix(deps): update all dependencies j:kit-282 (#4808) ([c1ad91c](https://github.com/coveo/ui-kit/commits/c1ad91c)), closes [#4808](https://github.com/coveo/ui-kit/issues/4808)
- fix(deps): update all dependencies j:kit-282 (#4810) ([fb2c7c6](https://github.com/coveo/ui-kit/commits/fb2c7c6)), closes [#4810](https://github.com/coveo/ui-kit/issues/4810)
- fix(deps): update all dependencies j:kit-282 (major) (#4754) ([0a3e0d5](https://github.com/coveo/ui-kit/commits/0a3e0d5)), closes [#4754](https://github.com/coveo/ui-kit/issues/4754)
- fix(deps): update all dependencies j:kit-282 (major) (#4813) ([4023170](https://github.com/coveo/ui-kit/commits/4023170)), closes [#4813](https://github.com/coveo/ui-kit/issues/4813)
- fix(deps): update dependency @coveo/relay to v0.8.1 j:kit-282 (#4809) ([f6516e9](https://github.com/coveo/ui-kit/commits/f6516e9)), closes [#4809](https://github.com/coveo/ui-kit/issues/4809)
- fix(deps): update dependency @reduxjs/toolkit to v2.5.0 j:kit-282 (#4811) ([ca85011](https://github.com/coveo/ui-kit/commits/ca85011)), closes [#4811](https://github.com/coveo/ui-kit/issues/4811)
- fix(headless commerce SSR): expose promoteChildToParent method on SSR ProductList type (#4798) ([7d02e19](https://github.com/coveo/ui-kit/commits/7d02e19)), closes [#4798](https://github.com/coveo/ui-kit/issues/4798)
- fix(headless-react): fix error when using keys other than their name for WithProps controllers (#478 ([56a5d92](https://github.com/coveo/ui-kit/commits/56a5d92)), closes [#4783](https://github.com/coveo/ui-kit/issues/4783)
- fix(headless-ssr-commerce): fix client side recommendation refresh with a productId (#4793) ([454178b](https://github.com/coveo/ui-kit/commits/454178b)), closes [#4793](https://github.com/coveo/ui-kit/issues/4793)
- fix(headless): handle end of stream message when answer can't be generated (#4800) ([7eed073](https://github.com/coveo/ui-kit/commits/7eed073)), closes [#4800](https://github.com/coveo/ui-kit/issues/4800)
- docs(headless commerce SSR): add parameter manager in SSR + nextjs sample (#4770) ([208e054](https://github.com/coveo/ui-kit/commits/208e054)), closes [#4770](https://github.com/coveo/ui-kit/issues/4770)
- docs(headless-react): create typedoc site & publish it as an artifact (#4747) ([3f2b6fa](https://github.com/coveo/ui-kit/commits/3f2b6fa)), closes [#4747](https://github.com/coveo/ui-kit/issues/4747)
- test(headless SSR): add unit tests for all solution type factories (#4790) ([84f933b](https://github.com/coveo/ui-kit/commits/84f933b)), closes [#4790](https://github.com/coveo/ui-kit/issues/4790)
- test(headless SSR): add unit tests for recommendation factories (#4786) ([f65d022](https://github.com/coveo/ui-kit/commits/f65d022)), closes [#4786](https://github.com/coveo/ui-kit/issues/4786)
- feat(headless commerce): add commerce parameters slice and excludeDefaultParameters controller optio ([e25890d](https://github.com/coveo/ui-kit/commits/e25890d)), closes [#4759](https://github.com/coveo/ui-kit/issues/4759) [github.com/coveo/ui-kit/pull/4759/files#diff-3418e45cea101e732b2ca21969a80f152654268fa3334c2e3a369f95e2d172a5](https://github.com/coveo/ui-kit/pull/4759/files#diff-3418e45cea101e732b2ca21969a80f152654268fa3334c2e3a369f95e2d172a5) [github.com/coveo/ui-kit/pull/4759/files#diff-ec6eb48af4ca0f0d2cac2569ba073a45015b0869fa1a5d9414f43d1472360812](https://github.com/coveo/ui-kit/pull/4759/files#diff-ec6eb48af4ca0f0d2cac2569ba073a45015b0869fa1a5d9414f43d1472360812)
- feat(headless SSR): improved error messaging for hook misuse (#4771) ([915daa1](https://github.com/coveo/ui-kit/commits/915daa1)), closes [#4771](https://github.com/coveo/ui-kit/issues/4771)

## 3.12.0

- feat(headless SSR): fetch recommendations with a productId (#4768) ([6d53c57](https://github.com/coveo/ui-kit/commits/6d53c57)), closes [#4768](https://github.com/coveo/ui-kit/issues/4768)
- feat(headless SSR): fetchStaticState should only accept solutiontype-specific controllers (#4769) ([f961cb2](https://github.com/coveo/ui-kit/commits/f961cb2)), closes [#4769](https://github.com/coveo/ui-kit/issues/4769)
- fix(headless commerce): make parameter manager prop.initialState optional (#4776) ([79433ed](https://github.com/coveo/ui-kit/commits/79433ed)), closes [#4776](https://github.com/coveo/ui-kit/issues/4776)
- fix(headless): update the rga events to send the searchId instead of the streamId as response id (#4 ([d95ed0a](https://github.com/coveo/ui-kit/commits/d95ed0a)), closes [#4766](https://github.com/coveo/ui-kit/issues/4766)
- fix(headless/ssr-commerce): standalone search box only for listing & standalone (#4735) ([605156c](https://github.com/coveo/ui-kit/commits/605156c)), closes [#4735](https://github.com/coveo/ui-kit/issues/4735)
- chore(headless): add sourcemaps for nodejs esm build (#4749) ([74cb96a](https://github.com/coveo/ui-kit/commits/74cb96a)), closes [#4749](https://github.com/coveo/ui-kit/issues/4749)

## 3.11.0

- chore(deps): update all dependencies j:kit-282 (#4705) ([34921b9](https://github.com/coveo/ui-kit/commits/34921b9)), closes [#4705](https://github.com/coveo/ui-kit/issues/4705) [#8203](https://github.com/coveo/ui-kit/issues/8203)
- chore(deps): update all dependencies j:kit-282 (major) (#4748) ([cc95ed7](https://github.com/coveo/ui-kit/commits/cc95ed7)), closes [#4748](https://github.com/coveo/ui-kit/issues/4748)
- chore(deps): update dependency typedoc to v0.26.11 j:kit-282 (#4717) ([0be153a](https://github.com/coveo/ui-kit/commits/0be153a)), closes [#4717](https://github.com/coveo/ui-kit/issues/4717)
- chore(headless): add commerce entry to quantic use case mappings (#4678) ([c808927](https://github.com/coveo/ui-kit/commits/c808927)), closes [#4678](https://github.com/coveo/ui-kit/issues/4678) [#4677](https://github.com/coveo/ui-kit/issues/4677)
- fix(Commerce SSR): export the appropriate sort criteria for commerce (#4687) ([faaf12d](https://github.com/coveo/ui-kit/commits/faaf12d)), closes [#4687](https://github.com/coveo/ui-kit/issues/4687)
- fix(deps): update dependency @reduxjs/toolkit to v2.3.0 j:kit-282 (#4722) ([e14a2e8](https://github.com/coveo/ui-kit/commits/e14a2e8)), closes [#4722](https://github.com/coveo/ui-kit/issues/4722)
- fix(headless): add globalThis shim to quanticUmd build to fix a bug with Locker Service (#4701) ([66d7ea8](https://github.com/coveo/ui-kit/commits/66d7ea8)), closes [#4701](https://github.com/coveo/ui-kit/issues/4701)
- fix(headless): capi 1587 facets are duplicated in capi request payload when using manual numeric fac ([bf5822f](https://github.com/coveo/ui-kit/commits/bf5822f)), closes [#4734](https://github.com/coveo/ui-kit/issues/4734)
- fix(headless): make `CommerceEngineDefinitionOptions` an optional generic type (#4703) ([0768ce7](https://github.com/coveo/ui-kit/commits/0768ce7)), closes [#4703](https://github.com/coveo/ui-kit/issues/4703)
- fix(headless): make props optional for instant products definition (#4700) ([505f138](https://github.com/coveo/ui-kit/commits/505f138)), closes [#4700](https://github.com/coveo/ui-kit/issues/4700)
- fix(headless): send null instead of noResultsBack & undoQuery (#4688) ([b1cea14](https://github.com/coveo/ui-kit/commits/b1cea14)), closes [#4688](https://github.com/coveo/ui-kit/issues/4688)
- fix(headless): stop sending invalid actionCause for event protocol (#4698) ([e5fef37](https://github.com/coveo/ui-kit/commits/e5fef37)), closes [#4698](https://github.com/coveo/ui-kit/issues/4698) github.com/coveo-platform/analytics_schema/blob/de502f0877eeaae8e523c78a08e92222f8b26eee/schemas/common/types.json#L267-L292
- fix(quantic): es build plugin added to allow rtk query to work inside salesforce (#4731) ([c80badf](https://github.com/coveo/ui-kit/commits/c80badf)), closes [#4731](https://github.com/coveo/ui-kit/issues/4731)
- feat(headless-react): create providers with definition (#4709) ([dfba10c](https://github.com/coveo/ui-kit/commits/dfba10c)), closes [#4709](https://github.com/coveo/ui-kit/issues/4709)
- feat(headless): refresh commerce recommendations server-side (#4617) ([51708a0](https://github.com/coveo/ui-kit/commits/51708a0)), closes [#4617](https://github.com/coveo/ui-kit/issues/4617)
- feat(quantic): Exposed the options to be be passed in Did You Mean controller in the QuanticDidYouMe ([4ccf316](https://github.com/coveo/ui-kit/commits/4ccf316)), closes [#4682](https://github.com/coveo/ui-kit/issues/4682)
- docs(headless): make analytics references solution-agnostic for interactive item (#4699) ([4700df2](https://github.com/coveo/ui-kit/commits/4700df2)), closes [#4699](https://github.com/coveo/ui-kit/issues/4699)
- feat(atomic, headless): add support for sort criteria alphanumericNatural (#4493) ([c5a50cf](https://github.com/coveo/ui-kit/commits/c5a50cf)), closes [#4493](https://github.com/coveo/ui-kit/issues/4493)

## 3.10.0

- chore: add build to deployment composante + nightly flag (#4655) ([587494d](https://github.com/coveo/ui-kit/commits/587494d)), closes [#4655](https://github.com/coveo/ui-kit/issues/4655)
- feat(headless): Support the automatic query correction feature for the insight use case (#4598) ([fbd4835](https://github.com/coveo/ui-kit/commits/fbd4835)), closes [#4598](https://github.com/coveo/ui-kit/issues/4598)
- fix(generatedAnswer): map state with answer api client (#4681) ([8344a9f](https://github.com/coveo/ui-kit/commits/8344a9f)), closes [#4681](https://github.com/coveo/ui-kit/issues/4681)
- docs(headless): cover a few missing types for reference documentation (#4679) ([5de23b7](https://github.com/coveo/ui-kit/commits/5de23b7)), closes [#4679](https://github.com/coveo/ui-kit/issues/4679)
- refactor(headless, headless-react): no more generic engine in ssr-commerce types (#4657) ([a60b308](https://github.com/coveo/ui-kit/commits/a60b308)), closes [#4657](https://github.com/coveo/ui-kit/issues/4657)

## 3.9.0

- docs(headless): add multiple listing pages in headless-ssr-commerce (#4635) ([0ebf951](https://github.com/coveo/ui-kit/commits/0ebf951)), closes [#4635](https://github.com/coveo/ui-kit/issues/4635)
- docs(headless): fix broken link in comment (#4663) ([c068cc6](https://github.com/coveo/ui-kit/commits/c068cc6)), closes [#4663](https://github.com/coveo/ui-kit/issues/4663)
- docs(headless): implement a better cart in headless-ssr-commerce sample (#4627) ([d9ca686](https://github.com/coveo/ui-kit/commits/d9ca686)), closes [#4627](https://github.com/coveo/ui-kit/issues/4627)
- chore(headless): add a wider range of types for the ssr-commerce summaryState (#4643) ([b52d936](https://github.com/coveo/ui-kit/commits/b52d936)), closes [#4643](https://github.com/coveo/ui-kit/issues/4643)
- test(headles-react): add test for ssr-commerce (#4616) ([cdedb88](https://github.com/coveo/ui-kit/commits/cdedb88)), closes [#4616](https://github.com/coveo/ui-kit/issues/4616)
- feat(headless ssr): Improve server-side error logging (#4639) ([ae95059](https://github.com/coveo/ui-kit/commits/ae95059)), closes [#4639](https://github.com/coveo/ui-kit/issues/4639)
- feat(headless): add applyCorrection function in didYouMean (#4609) ([ac505ad](https://github.com/coveo/ui-kit/commits/ac505ad)), closes [#4609](https://github.com/coveo/ui-kit/issues/4609)
- fix(headless): ensure each folded result keep a reference of its 'source' searchId (#4628) ([c8bb175](https://github.com/coveo/ui-kit/commits/c8bb175)), closes [#4628](https://github.com/coveo/ui-kit/issues/4628)

## 3.8.1

- chore(headless): move product-list ssr to its own directory (#4631) ([2eefb48](https://github.com/coveo/ui-kit/commits/2eefb48)), closes [#4631](https://github.com/coveo/ui-kit/issues/4631)

## 3.8.0

- [Version Bump][skip ci]: ui-kit publish ([afbd8fc](https://github.com/coveo/ui-kit/commits/afbd8fc))
- [Version Bump][skip ci]: ui-kit publish ([4e3d244](https://github.com/coveo/ui-kit/commits/4e3d244))
- feat(answerAPI): insight generate endpoint (#4602) ([16f2e56](https://github.com/coveo/ui-kit/commits/16f2e56)), closes [#4602](https://github.com/coveo/ui-kit/issues/4602)
- feat(commerce): exclude unused location facets properties (#4574) ([0b25980](https://github.com/coveo/ui-kit/commits/0b25980)), closes [#4574](https://github.com/coveo/ui-kit/issues/4574)
- fix(commerce): do not set `numberOfValues` when restoring from url (#4618) ([eb70faf](https://github.com/coveo/ui-kit/commits/eb70faf)), closes [#4618](https://github.com/coveo/ui-kit/issues/4618)
- chore: allow running on node 22 (#4605) ([573b7f3](https://github.com/coveo/ui-kit/commits/573b7f3)), closes [#4605](https://github.com/coveo/ui-kit/issues/4605)
- chore(headless SSR): add missing exports (#4613) ([3b77b65](https://github.com/coveo/ui-kit/commits/3b77b65)), closes [#4613](https://github.com/coveo/ui-kit/issues/4613)
- chore(headless ssr): add missing type export (#4607) ([9442b98](https://github.com/coveo/ui-kit/commits/9442b98)), closes [#4607](https://github.com/coveo/ui-kit/issues/4607)
- docs(headless): typedoc website and annotations (#4517) ([d32ac42](https://github.com/coveo/ui-kit/commits/d32ac42)), closes [#4517](https://github.com/coveo/ui-kit/issues/4517)

## 3.7.0

- [Version Bump][skip ci]: ui-kit publish ([4e3d244](https://github.com/coveo/ui-kit/commits/4e3d244))
- feat(answerAPI): insight generate endpoint (#4602) ([16f2e56](https://github.com/coveo/ui-kit/commits/16f2e56)), closes [#4602](https://github.com/coveo/ui-kit/issues/4602)
- feat(commerce): exclude unused location facets properties (#4574) ([0b25980](https://github.com/coveo/ui-kit/commits/0b25980)), closes [#4574](https://github.com/coveo/ui-kit/issues/4574)
- fix(commerce): do not set `numberOfValues` when restoring from url (#4618) ([eb70faf](https://github.com/coveo/ui-kit/commits/eb70faf)), closes [#4618](https://github.com/coveo/ui-kit/issues/4618)
- chore: allow running on node 22 (#4605) ([573b7f3](https://github.com/coveo/ui-kit/commits/573b7f3)), closes [#4605](https://github.com/coveo/ui-kit/issues/4605)
- chore(headless SSR): add missing exports (#4613) ([3b77b65](https://github.com/coveo/ui-kit/commits/3b77b65)), closes [#4613](https://github.com/coveo/ui-kit/issues/4613)
- chore(headless ssr): add missing type export (#4607) ([9442b98](https://github.com/coveo/ui-kit/commits/9442b98)), closes [#4607](https://github.com/coveo/ui-kit/issues/4607)
- docs(headless): typedoc website and annotations (#4517) ([d32ac42](https://github.com/coveo/ui-kit/commits/d32ac42)), closes [#4517](https://github.com/coveo/ui-kit/issues/4517)

## 3.6.0

- feat(answerAPI): insight generate endpoint (#4602) ([16f2e56](https://github.com/coveo/ui-kit/commits/16f2e56)), closes [#4602](https://github.com/coveo/ui-kit/issues/4602)
- feat(commerce): exclude unused location facets properties (#4574) ([0b25980](https://github.com/coveo/ui-kit/commits/0b25980)), closes [#4574](https://github.com/coveo/ui-kit/issues/4574)
- fix(commerce): do not set `numberOfValues` when restoring from url (#4618) ([eb70faf](https://github.com/coveo/ui-kit/commits/eb70faf)), closes [#4618](https://github.com/coveo/ui-kit/issues/4618)
- chore: allow running on node 22 (#4605) ([573b7f3](https://github.com/coveo/ui-kit/commits/573b7f3)), closes [#4605](https://github.com/coveo/ui-kit/issues/4605)
- chore(headless SSR): add missing exports (#4613) ([3b77b65](https://github.com/coveo/ui-kit/commits/3b77b65)), closes [#4613](https://github.com/coveo/ui-kit/issues/4613)
- chore(headless ssr): add missing type export (#4607) ([9442b98](https://github.com/coveo/ui-kit/commits/9442b98)), closes [#4607](https://github.com/coveo/ui-kit/issues/4607)
- docs(headless): typedoc website and annotations (#4517) ([d32ac42](https://github.com/coveo/ui-kit/commits/d32ac42)), closes [#4517](https://github.com/coveo/ui-kit/issues/4517)

## 3.5.0

- feat(commerce): add breadcrumbs and parameters support for location facets (#4571) ([47a9758](https://github.com/coveo/ui-kit/commits/47a9758)), closes [#4571](https://github.com/coveo/ui-kit/issues/4571)
- feat(commerce): add location facets (#4562) ([1dbd9a9](https://github.com/coveo/ui-kit/commits/1dbd9a9)), closes [#4562](https://github.com/coveo/ui-kit/issues/4562)
- feat(commerce): add location facets actions loader (#4569) ([05cb497](https://github.com/coveo/ui-kit/commits/05cb497)), closes [#4569](https://github.com/coveo/ui-kit/issues/4569)
- feat(commerce): support setting latitude and longitude on context controller (#4572) ([7a33a0b](https://github.com/coveo/ui-kit/commits/7a33a0b)), closes [#4572](https://github.com/coveo/ui-kit/issues/4572)
- feat(headless): add support for breadcrumb manager in commerce ssr (#4601) ([851257f](https://github.com/coveo/ui-kit/commits/851257f)), closes [#4601](https://github.com/coveo/ui-kit/issues/4601)
- feat(headless): restore range facet state after refresh (#4599) ([f304b63](https://github.com/coveo/ui-kit/commits/f304b63)), closes [#4599](https://github.com/coveo/ui-kit/issues/4599)
- fix(answerAPI): controller search listener (#4531) ([3b02591](https://github.com/coveo/ui-kit/commits/3b02591)), closes [#4531](https://github.com/coveo/ui-kit/issues/4531)
- fix(headless): do not require numberOfValues in commerce numeric facet action payloads (#4488) ([1143cae](https://github.com/coveo/ui-kit/commits/1143cae)), closes [#4488](https://github.com/coveo/ui-kit/issues/4488)
- fix(headless): export missing types for ssr facet generator (#4384) ([50dd308](https://github.com/coveo/ui-kit/commits/50dd308)), closes [#4384](https://github.com/coveo/ui-kit/issues/4384)
- fix(headless): export more types for ssr implementation (#4407) ([4721971](https://github.com/coveo/ui-kit/commits/4721971)), closes [#4407](https://github.com/coveo/ui-kit/issues/4407)
- fix(headless): include perPage when building commerce recommendations requests (#4577) ([2d95730](https://github.com/coveo/ui-kit/commits/2d95730)), closes [#4577](https://github.com/coveo/ui-kit/issues/4577)
- feat(atomic, headless): leverage totalNumberOfChildResults in folded results (#4513) ([9dc3af1](https://github.com/coveo/ui-kit/commits/9dc3af1)), closes [#4513](https://github.com/coveo/ui-kit/issues/4513)
- feat(atomic,headless): add Quickview Support for Insight (#4479) ([95ac6a8](https://github.com/coveo/ui-kit/commits/95ac6a8)), closes [#4479](https://github.com/coveo/ui-kit/issues/4479)
- fix(headless,commerce): clear manual ranges on clearAllCoreFacets (#4593) ([208cd63](https://github.com/coveo/ui-kit/commits/208cd63)), closes [#4593](https://github.com/coveo/ui-kit/issues/4593)
- docs(headless): link to proxy docs and remove long proxy comments (#4535) ([4dd0cf7](https://github.com/coveo/ui-kit/commits/4dd0cf7)), closes [#4535](https://github.com/coveo/ui-kit/issues/4535)
- chore: promote the v3 branch when publishing on v3 (#4585) ([7b9144d](https://github.com/coveo/ui-kit/commits/7b9144d)), closes [#4585](https://github.com/coveo/ui-kit/issues/4585) [#4584](https://github.com/coveo/ui-kit/issues/4584)

## 3.4.0

- fix(headless): set wasCorrectedTo to empty string unless query was automatically corrected (#4538) ([f44de0f](https://github.com/coveo/ui-kit/commits/f44de0f)), closes [#4538](https://github.com/coveo/ui-kit/issues/4538)
- test(quantic): ep analytics tests fixed in the e2e (#4529) ([435e2c2](https://github.com/coveo/ui-kit/commits/435e2c2)), closes [#4529](https://github.com/coveo/ui-kit/issues/4529)
- feat(didyoumean): allow shifting queryCorrectionMode on the fly (#4305) ([7b007a2](https://github.com/coveo/ui-kit/commits/7b007a2)), closes [#4305](https://github.com/coveo/ui-kit/issues/4305)
- feat(headless): remove visitorId (#4485) ([afe47a3](https://github.com/coveo/ui-kit/commits/afe47a3)), closes [#4485](https://github.com/coveo/ui-kit/issues/4485)

## 3.3.0

- fix(atomic, headless): use `next` as default value for queryCorrectionMode (#4495) ([ddce004](https://github.com/coveo/ui-kit/commits/ddce004)), closes [#4495](https://github.com/coveo/ui-kit/issues/4495)
- feat(headless): change citation from custom to click event (#4492) ([1cc5aee](https://github.com/coveo/ui-kit/commits/1cc5aee)), closes [#4492](https://github.com/coveo/ui-kit/issues/4492)
- feat(headless): Refactor the Headless Notify Trigger controller to make it compatible with the insig ([e8e81e1](https://github.com/coveo/ui-kit/commits/e8e81e1)), closes [#4362](https://github.com/coveo/ui-kit/issues/4362)
- fix(headless commerce): did you mean wasAutomaticallyCorrected should only be true when query was au ([ec06f49](https://github.com/coveo/ui-kit/commits/ec06f49)), closes [#4476](https://github.com/coveo/ui-kit/issues/4476)

## 3.2.0

- feat(headless): analytics actions updated to send valid ep events (#4450) ([0a60d40](https://github.com/coveo/ui-kit/commits/0a60d40)), closes [#4450](https://github.com/coveo/ui-kit/issues/4450)

## 3.1.3

- chore: eliminate network calls in npm test (#4453) ([c6393a9](https://github.com/coveo/ui-kit/commits/c6393a9)), closes [#4453](https://github.com/coveo/ui-kit/issues/4453)
- docs(headless): update adding-a-sub-package (#4456) ([92c5404](https://github.com/coveo/ui-kit/commits/92c5404)), closes [#4456](https://github.com/coveo/ui-kit/issues/4456)

## 3.1.2

- chore(headless): ensure Bueno is loaded from the CDN, not from NPM specifier (#4459) ([ba823e2](https://github.com/coveo/ui-kit/commits/ba823e2)), closes [#4459](https://github.com/coveo/ui-kit/issues/4459)

## 3.1.1

- docs: document headless, atomic, and atomic-react entry points (#4455) ([3853bdc](https://github.com/coveo/ui-kit/commits/3853bdc)), closes [#4455](https://github.com/coveo/ui-kit/issues/4455)

## 3.1.0

- chore(atomic, headless): make bueno external (#4433) ([e1f7f2d](https://github.com/coveo/ui-kit/commits/e1f7f2d)), closes [#4433](https://github.com/coveo/ui-kit/issues/4433)
- chore(headless,atomic): add type "module" to atomic, atomic-react and headless (#4442) ([21896c3](https://github.com/coveo/ui-kit/commits/21896c3)), closes [#4442](https://github.com/coveo/ui-kit/issues/4442) [github.com/coveo/ui-kit/pull/4449/files#diff-75f80b97846615f5b074710648b8191f74aa4f00fd1536c45bc344b284ca8e87](https://github.com/coveo/ui-kit/pull/4449/files#diff-75f80b97846615f5b074710648b8191f74aa4f00fd1536c45bc344b284ca8e87)
- fix(headless, commerce): schema validation error when switching between search page and plp (#4448) ([5808edb](https://github.com/coveo/ui-kit/commits/5808edb)), closes [#4448](https://github.com/coveo/ui-kit/issues/4448)
- fix(quantic, searchbox): Issue with searchbox suggestions list flashing after selecting recent query ([6f75ad6](https://github.com/coveo/ui-kit/commits/6f75ad6)), closes [#4401](https://github.com/coveo/ui-kit/issues/4401)
- feat: add answer configuration id to atomic-insight-generated-answer (#4451) ([6b7c2bd](https://github.com/coveo/ui-kit/commits/6b7c2bd)), closes #4451
- feat(headless): add a way to disable/enable the generated answer controller (#4288) ([a2f167b](https://github.com/coveo/ui-kit/commits/a2f167b)), closes [#4288](https://github.com/coveo/ui-kit/issues/4288)
- fix(atomic): enable/disable facet based on tab with updateActiveTab action (#4313) ([08fe92a](https://github.com/coveo/ui-kit/commits/08fe92a)), closes [#4313](https://github.com/coveo/ui-kit/issues/4313) [#4311](https://github.com/coveo/ui-kit/issues/4311)
- fix(headless): ensure each result keep a reference of its 'source' searchId (#4391) ([d0aa1fc](https://github.com/coveo/ui-kit/commits/d0aa1fc)), closes [#4391](https://github.com/coveo/ui-kit/issues/4391)

## 3.0.0

- chore!: remove abab (#3908) ([e7b5682](https://github.com/coveo/ui-kit/commits/e7b5682)), closes [#3908](https://github.com/coveo/ui-kit/issues/3908) [#3897](https://github.com/coveo/ui-kit/issues/3897)
- chore!: update node engine definition in all exported packages (#4330) ([d6d8a1a](https://github.com/coveo/ui-kit/commits/d6d8a1a)), closes [#4330](https://github.com/coveo/ui-kit/issues/4330)
- chore(atomic)!: externalize dependencies (#4393) ([b599477](https://github.com/coveo/ui-kit/commits/b599477)), closes [#4393](https://github.com/coveo/ui-kit/issues/4393)
- chore(headless, atomic, quantic)!: remove deprecated functions/properties (#4350) ([8de5406](https://github.com/coveo/ui-kit/commits/8de5406)), closes [#4350](https://github.com/coveo/ui-kit/issues/4350)
- chore(headless, atomic)!: remove deprecated product recommendations (#4349) ([475a217](https://github.com/coveo/ui-kit/commits/475a217)), closes [#4349](https://github.com/coveo/ui-kit/issues/4349)
- chore(headless)!: add export field in package.json (#4392) ([a834c2f](https://github.com/coveo/ui-kit/commits/a834c2f)), closes [#4392](https://github.com/coveo/ui-kit/issues/4392)
- chore(headless)!: remove abort controller polyfill (#4380) ([cd5b8fc](https://github.com/coveo/ui-kit/commits/cd5b8fc)), closes [#4380](https://github.com/coveo/ui-kit/issues/4380)
- chore(headless)!: remove deprecated product listing (#4347) ([df967ba](https://github.com/coveo/ui-kit/commits/df967ba)), closes [#4347](https://github.com/coveo/ui-kit/issues/4347)
- chore(headless)!: remove headless fetch & crypto polyfills (#4358) ([583e30a](https://github.com/coveo/ui-kit/commits/583e30a)), closes [#4358](https://github.com/coveo/ui-kit/issues/4358)
- chore(headless)!: Remove TestUtils export (#4329) ([310cf53](https://github.com/coveo/ui-kit/commits/310cf53)), closes [#4329](https://github.com/coveo/ui-kit/issues/4329)
- chore(headless)!: remove unnecessary exports from reduxjs/toolkit (#4369) ([c23fcd6](https://github.com/coveo/ui-kit/commits/c23fcd6)), closes [#4369](https://github.com/coveo/ui-kit/issues/4369)
- feat (headless SSR): support standalone solution type (#4314) ([4983313](https://github.com/coveo/ui-kit/commits/4983313)), closes [#4314](https://github.com/coveo/ui-kit/issues/4314)
- feat!: remove the organizationEndpoints configuration option (#4339) ([d3e1041](https://github.com/coveo/ui-kit/commits/d3e1041)), closes [#4339](https://github.com/coveo/ui-kit/issues/4339)
- feat(headless)!: rga rephrase logic removed from headless (#4413) ([79d3bc2](https://github.com/coveo/ui-kit/commits/79d3bc2)), closes [#4413](https://github.com/coveo/ui-kit/issues/4413)
- feat(headless)!: use next as default analyticsMode (#4394) ([3dd775e](https://github.com/coveo/ui-kit/commits/3dd775e)), closes [#4394](https://github.com/coveo/ui-kit/issues/4394)
- fix(headless)!: clean up deprecated feedback methods (#4404) ([45e9f2d](https://github.com/coveo/ui-kit/commits/45e9f2d)), closes [#4404](https://github.com/coveo/ui-kit/issues/4404)
- fix(headless)!: remove doubled export in case-assist (#4322) ([f3c4c6f](https://github.com/coveo/ui-kit/commits/f3c4c6f)), closes [#4322](https://github.com/coveo/ui-kit/issues/4322)
- fix(headless)!: removed unused parameters from logExpandToFullUI action (#4357) ([b9eb959](https://github.com/coveo/ui-kit/commits/b9eb959)), closes [#4357](https://github.com/coveo/ui-kit/issues/4357)
- fix(Headless): enable/disable facet based on tab with updateActiveTab action (#4311) ([0c37dcd](https://github.com/coveo/ui-kit/commits/0c37dcd)), closes [#4311](https://github.com/coveo/ui-kit/issues/4311)
- fix(headless): forward headless commerce category facet retrieve count (#4420) ([44b5871](https://github.com/coveo/ui-kit/commits/44b5871)), closes [#4420](https://github.com/coveo/ui-kit/issues/4420)
- fix(headless): splitting actions in user session logic fixed (#4377) ([7163f6a](https://github.com/coveo/ui-kit/commits/7163f6a)), closes [#4377](https://github.com/coveo/ui-kit/issues/4377)
- chore: update tsconfigs to match node version (#4402) ([e5bf6b8](https://github.com/coveo/ui-kit/commits/e5bf6b8)), closes [#4402](https://github.com/coveo/ui-kit/issues/4402)
- chore(headless): esm build for node will look for "module" files instead of "main" (#4400) ([f83b610](https://github.com/coveo/ui-kit/commits/f83b610)), closes [#4400](https://github.com/coveo/ui-kit/issues/4400)
- feat(atomic): user actions timeline component created (#4272) ([7c110bc](https://github.com/coveo/ui-kit/commits/7c110bc)), closes [#4272](https://github.com/coveo/ui-kit/issues/4272)
- feat(generatedAnswerAnalyticsAction): stream id (#4405) ([fa19b5f](https://github.com/coveo/ui-kit/commits/fa19b5f)), closes [#4405](https://github.com/coveo/ui-kit/issues/4405)
- feat(headless commerce ssr): merge controller props and ControllerDefinitionOption (#4316) ([951b1c7](https://github.com/coveo/ui-kit/commits/951b1c7)), closes [#4316](https://github.com/coveo/ui-kit/issues/4316)
- feat(headless): add the logic organize the user actions and link it with the user action controller ([85e9d0e](https://github.com/coveo/ui-kit/commits/85e9d0e)), closes [#4223](https://github.com/coveo/ui-kit/issues/4223)
- feat(headless): expose user action controller in insight bundle and add logOpenUser analytics action ([2299887](https://github.com/coveo/ui-kit/commits/2299887)), closes [#4296](https://github.com/coveo/ui-kit/issues/4296)

### BREAKING CHANGE

- add export field in package.json (#4392)
- clean up deprecated feedback methods (#4404)
- externalize dependencies (#4393)
- remove abab (#3908)
- remove abort controller polyfill (#4380)
- remove deprecated functions/properties (#4350)
- remove deprecated product listing (#4347)
- remove deprecated product recommendations (#4349)
- remove doubled export in case-assist (#4322)
- remove headless fetch & crypto polyfills (#4358)
- Remove TestUtils export (#4329)
- remove the organizationEndpoints configuration option (#4339)
- remove unnecessary exports from reduxjs/toolkit (#4369)
- removed unused parameters from logExpandToFullUI action (#4357)
- rga rephrase logic removed from headless (#4413)
- update node engine definition in all exported packages (#4330)
- use next as default analyticsMode (#4394)

## 2.80.0

### Bug Fixes

- **atomic:** search-box suggestions should be resilient to search-box redirection-url changes ([#4289](https://github.com/coveo/ui-kit/issues/4289)) ([19cabeb](https://github.com/coveo/ui-kit/commits/19cabeb2665a21a71f883c731ef4d5167cb1841d))
- **genqa:** ensure preloaded state can be used w/ rga ([#4299](https://github.com/coveo/ui-kit/issues/4299)) ([a88c5b3](https://github.com/coveo/ui-kit/commits/a88c5b34c05a3e75fcffae16f200561fb3e3d096))
- **headless:** typo fixed in the insight user actions state declaration ([#4295](https://github.com/coveo/ui-kit/issues/4295)) ([5b4b253](https://github.com/coveo/ui-kit/commits/5b4b253d3c27917ca52473fb7b8d1345d3fc9de3))
- **headless:** undefined error when query suggestions adds a new facet without values ([#4257](https://github.com/coveo/ui-kit/issues/4257)) ([8b5dd42](https://github.com/coveo/ui-kit/commits/8b5dd42592dc37ff3285bb2c0305c8de036e20b7)), closes [github.com/coveo/ui-kit/blob/87ef80c648225ce21b002282060958cef9556fc8/packages/headless/src/features/commerce/facets/facet-set/facet-set-slice.ts#L488](https://github.com/coveo/ui-kit/blob/87ef80c648225ce21b002282060958cef9556fc8/packages/headless/src/features/commerce/facets/facet-set/facet-set-slice.ts#L488) [github.com/coveo/ui-kit/blob/5730c4afa8eedca06ef4f83c019465d9264166c2/packages/headless/src/features/commerce/facets/facet-set/facet-set-slice.ts#L492](https://github.com/coveo/ui-kit/blob/5730c4afa8eedca06ef4f83c019465d9264166c2/packages/headless/src/features/commerce/facets/facet-set/facet-set-slice.ts#L492)

### Features

- **atomic:** allow user to customize grid card click behavior/links ([#4287](https://github.com/coveo/ui-kit/issues/4287)) ([e5961ca](https://github.com/coveo/ui-kit/commits/e5961ca33490499a2916bb9eb8818d360ff85c18)), closes [#4267](https://github.com/coveo/ui-kit/issues/4267)
- **commerce:** expose emitCartAction action and decouple purchase and emitPurchase ([#4227](https://github.com/coveo/ui-kit/issues/4227)) ([d1b5110](https://github.com/coveo/ui-kit/commits/d1b51101c91f6539ee80a7d0fe68449fd88532a6))
- **headless commerce ssr:** add SSR FacetGenerator ([#4290](https://github.com/coveo/ui-kit/issues/4290)) ([3f957f9](https://github.com/coveo/ui-kit/commits/3f957f9334708501a5fbaf73720e1646e6ea4611))
- **headless commerce:** add totalCount to InstantProducts controller state ([#4321](https://github.com/coveo/ui-kit/issues/4321)) ([d6570ac](https://github.com/coveo/ui-kit/commits/d6570ac9f850d1ab83c63ddd381db753de27f7b2))
- **headless SSR:** add define function for pagination, parameter manager, sort, summary, productView, and didYouMean ([#4266](https://github.com/coveo/ui-kit/issues/4266)) ([23b4d59](https://github.com/coveo/ui-kit/commits/23b4d59f66fa412151813ea4bac68439db19749b))
- **headless:** add define functions for ProductListing, Cart, Context, SearchBox,RecentQueriesList, FieldSuggestionsGenerator, Triggers, StandaloneSearchBox, InstantProducts in commerce SSR ([#4241](https://github.com/coveo/ui-kit/issues/4241)) ([7f4fcfe](https://github.com/coveo/ui-kit/commits/7f4fcfe0519a55c85bd5c36cb302e004dde64172))

## 2.79.0

### Features

- **headless:** Add locale to insight search ([#4302](https://github.com/coveo/ui-kit/issues/4302)) ([3bea5b6](https://github.com/coveo/ui-kit/commits/3bea5b6df981f514f158fc530ee2e4428421b3e6))

## 2.78.0

### Bug Fixes

- **answerApi:** search context trigger new request ([#4293](https://github.com/coveo/ui-kit/issues/4293)) ([49b33a6](https://github.com/coveo/ui-kit/commits/49b33a66d55f1823029e51c58ce72e696fb56f01))
- **rga:** state reset keep configid ([#4286](https://github.com/coveo/ui-kit/issues/4286)) ([a822cea](https://github.com/coveo/ui-kit/commits/a822ceab6f6fd9866a261c73248f0d580eb8b05d))

### Features

- **headless SSR:** support both search and listing solution types ([#4249](https://github.com/coveo/ui-kit/issues/4249)) ([dcd35d8](https://github.com/coveo/ui-kit/commits/dcd35d87e674a7d95e72800ae5b5dfc56d8ddcb8))

## 2.77.0

### Bug Fixes

- **answerStream:** handle end of stream ([#4270](https://github.com/coveo/ui-kit/issues/4270)) ([5e1b49a](https://github.com/coveo/ui-kit/commits/5e1b49aee5e77532a109dc1abeb3f6b0de421ca1))
- **headless:** fix answer state using the new pattern ([#4271](https://github.com/coveo/ui-kit/issues/4271)) ([d1bcc53](https://github.com/coveo/ui-kit/commits/d1bcc5373a54a413b58ceba54269fa0aa18125a8))

### Features

- **genqa:** filter citations that points to same document ([#4250](https://github.com/coveo/ui-kit/issues/4250)) ([7f04f73](https://github.com/coveo/ui-kit/commits/7f04f7349ad2f25a7100d7d537686a3a06a25188))
- **headless SSR:** add NavigatorContext in SSR sample ([#4238](https://github.com/coveo/ui-kit/issues/4238)) ([47d9624](https://github.com/coveo/ui-kit/commits/47d9624c7392b1bae3e3eee7580be2596e0b41bd))

## 2.76.0

### Bug Fixes

- **commerce:** fix field suggestions state update ([#4245](https://github.com/coveo/ui-kit/issues/4245)) ([e8ebb09](https://github.com/coveo/ui-kit/commits/e8ebb095978794b625caec8aed3e985646513469))
- **commerce:** namespace field suggestions to prevent clash with facet search ([#4247](https://github.com/coveo/ui-kit/issues/4247)) ([a26184e](https://github.com/coveo/ui-kit/commits/a26184e4a4c17015b20f6e9271cbb8faf960b06a))

### Features

- **answerApi:** evaluations ([#4239](https://github.com/coveo/ui-kit/issues/4239)) ([e680640](https://github.com/coveo/ui-kit/commits/e6806409501be9ea272f5781c834f69bcd4e5431))
- **headless SSR:** support navigator context in both Engine and fetch/hydrate functions ([#4231](https://github.com/coveo/ui-kit/issues/4231)) ([99bbef1](https://github.com/coveo/ui-kit/commits/99bbef1e52cde79e06b1b5f7815d2a6fba7d474b))

## 2.75.0

### Bug Fixes

- **deps:** update dependency @reduxjs/toolkit to v2.2.7 j:kit-282 ([#4232](https://github.com/coveo/ui-kit/issues/4232)) ([0d28438](https://github.com/coveo/ui-kit/commits/0d2843805abd8e0305b3349732554e63a3fdde64))
- **ep:** do not send actionCause w/ breadcrumbResetAll ([#4207](https://github.com/coveo/ui-kit/issues/4207)) ([bcecc55](https://github.com/coveo/ui-kit/commits/bcecc552b433b5da3b9940bae96c725ea731df90))
- **headless/commerce:** send clientId only when analytics are enabled ([#4217](https://github.com/coveo/ui-kit/issues/4217)) ([323cede](https://github.com/coveo/ui-kit/commits/323cedefc60292ec9193b01e500372ddde1ebcc6))

### Features

- **headless SSR:** define the SSR Commerce Engine ([#4198](https://github.com/coveo/ui-kit/issues/4198)) ([c474a8d](https://github.com/coveo/ui-kit/commits/c474a8d9cb77aeb5b88a992847e5a233adb55123))

## 2.74.0

### Bug Fixes

- **commerce:** properly memoize suggestions controllers ([#4184](https://github.com/coveo/ui-kit/issues/4184)) ([b5d226b](https://github.com/coveo/ui-kit/commits/b5d226b1c6ccd31053934f586964504d43a54ebd))
- **ep:** camelCase causes ([#4204](https://github.com/coveo/ui-kit/issues/4204)) ([ed89da4](https://github.com/coveo/ui-kit/commits/ed89da4b7081649b7ab048943e520b05b64085b4))
- **ep:** do not send actionCause w/ recentQueriesClick ([#4206](https://github.com/coveo/ui-kit/issues/4206)) ([a47697e](https://github.com/coveo/ui-kit/commits/a47697e50bfa5c943343f69f22b101de1e6f77ed))
- **ep:** remove actionCause for fetchFacetValues ([#4205](https://github.com/coveo/ui-kit/issues/4205)) ([2989ff7](https://github.com/coveo/ui-kit/commits/2989ff77bf63de949dcbaf4859c8d2b3a1c94d60))
- **headless:** ensure facet value from URL are always considered for auto-facets ([#4200](https://github.com/coveo/ui-kit/issues/4200)) ([40ebf94](https://github.com/coveo/ui-kit/commits/40ebf94bb6f189d17bb0d9a37e51d270907060ba))

### Features

- answerapi-generated-answer (#4157) ([aafe3fe](https://github.com/coveo/ui-kit/commits/aafe3fed4a9ba3962a3edd73288a59ed1ecb5b1e))
- **headless:** add tab manager controller ([#4195](https://github.com/coveo/ui-kit/issues/4195)) ([0eddd7f](https://github.com/coveo/ui-kit/commits/0eddd7fe48c63b2e96e3d035adf32c1af36decbc))
- **headless:** creation of the new headless insight user actions controller ([#4192](https://github.com/coveo/ui-kit/issues/4192)) ([b52953e](https://github.com/coveo/ui-kit/commits/b52953e2053ba7fd4b9fe4bec35000075fc95af5))

## 2.73.0

### Bug Fixes

- add atomic version in the analytics initial config for Headless ([#4171](https://github.com/coveo/ui-kit/issues/4171)) ([a72c3ac](https://github.com/coveo/ui-kit/commits/a72c3ac349f62e819c77aeef4ed2e85b97375a2c))
- **headless commerce:** correctly determine hasBreadcrumbs value for category facets ([#4175](https://github.com/coveo/ui-kit/issues/4175)) ([b004374](https://github.com/coveo/ui-kit/commits/b004374072deaa8d35cc4d4408f0259966c09ecf))
- **headless/commerce:** schema validation error when calling deselect method on hierarchical breadcrumb ([#4173](https://github.com/coveo/ui-kit/issues/4173)) ([e226898](https://github.com/coveo/ui-kit/commits/e226898af80e238801cf825397e3a41f3e256c7b))
- **headless:** bump relay version ([#4167](https://github.com/coveo/ui-kit/issues/4167)) ([184763d](https://github.com/coveo/ui-kit/commits/184763d317281cc2ceb3fbaae287b1cfc34adbd6))
- **headless:** separate manual numeric facet in a separate slice for commerce ([#4183](https://github.com/coveo/ui-kit/issues/4183)) ([3c58454](https://github.com/coveo/ui-kit/commits/3c58454d0b6776d0988ef61011db7930be819bba))
- remove pageId from analyticsPayload ([#4176](https://github.com/coveo/ui-kit/issues/4176)) ([473da7d](https://github.com/coveo/ui-kit/commits/473da7d3ccecc44fc8f10bbe31a22d6733b74e8e))
- use browseResults for results-per-page ([#4189](https://github.com/coveo/ui-kit/issues/4189)) ([183b257](https://github.com/coveo/ui-kit/commits/183b257e5977c9ee93bc1af8acc0800d9d2f1723))

### Features

- **answer:** error handling ([#4146](https://github.com/coveo/ui-kit/issues/4146)) ([cd679cc](https://github.com/coveo/ui-kit/commits/cd679ccf529011af79f7df1d14e823f9767f6af5))
- **answer:** knowledge answer controller ([#4135](https://github.com/coveo/ui-kit/issues/4135)) ([54d426e](https://github.com/coveo/ui-kit/commits/54d426e9a9472e500edab22aaf7136b68de6b50c))
- **answer:** knowledge controller preparation ([#4129](https://github.com/coveo/ui-kit/issues/4129)) ([3e1b7d1](https://github.com/coveo/ui-kit/commits/3e1b7d1e8df18d07949e2a51b54e63920eb37b3a))
- **genqa:** new feedback modal ([#4092](https://github.com/coveo/ui-kit/issues/4092)) ([7bf9bfe](https://github.com/coveo/ui-kit/commits/7bf9bfecfa2f01a250ebf13897d5322472873855))
- **headless commerce:** expose deselectAll method on facet generator controller ([#4141](https://github.com/coveo/ui-kit/issues/4141)) ([5ed478c](https://github.com/coveo/ui-kit/commits/5ed478ce85a5e0cd9df0bd4df5131f9c135cb0f4)), closes [#4067](https://github.com/coveo/ui-kit/issues/4067)
- **headless:** trigger request answer from search request ([#4148](https://github.com/coveo/ui-kit/issues/4148)) ([ebae5ee](https://github.com/coveo/ui-kit/commits/ebae5ee02ca1ec8e13a2760c3d84f3db2f224bf2))

## 2.72.0

### Bug Fixes

- **atomic/commerce:** fix url manager ([#4151](https://github.com/coveo/ui-kit/issues/4151)) ([d5991f5](https://github.com/coveo/ui-kit/commits/d5991f57581712eec670df3b23483cc3f1fc5382))
- **deps:** update dependency @reduxjs/toolkit to v2.2.6 j:kit-282 ([#3969](https://github.com/coveo/ui-kit/issues/3969)) ([ccb34a7](https://github.com/coveo/ui-kit/commits/ccb34a7124aa1f13814a78afdae8e77102f58554))
- **headless:** defensive code against clientID access from relay ([#4165](https://github.com/coveo/ui-kit/issues/4165)) ([26bf619](https://github.com/coveo/ui-kit/commits/26bf619777c4d9cb61c2288c7681b9decc2586c9))

### Features

- **atomic:** add middleware preprocessor for the recommendation engine ([#4164](https://github.com/coveo/ui-kit/issues/4164)) ([4e0803d](https://github.com/coveo/ui-kit/commits/4e0803d747077001c5ca836f570409c505375ada))
- **atomic:** add new atomic-commerce-refine-toggle component ([#4155](https://github.com/coveo/ui-kit/issues/4155)) ([71d81ba](https://github.com/coveo/ui-kit/commits/71d81ba6a60c8ab83a2d744cb56097d85f691383))
- **commerce:** distinguish facet search solution type ([#4156](https://github.com/coveo/ui-kit/issues/4156)) ([a1aba3e](https://github.com/coveo/ui-kit/commits/a1aba3e05763a123e7fdadf99318601887df9a0d))
- **headless:** quick view event for insight use case made an InsightPanel.ItemAction ([#4136](https://github.com/coveo/ui-kit/issues/4136)) ([eaef9fa](https://github.com/coveo/ui-kit/commits/eaef9fa3878e28ace749b78772491bc70fe3676d))

## 2.71.0

### Features

- **commerce:** add atomic-commerce-breadbox ([#4121](https://github.com/coveo/ui-kit/issues/4121)) ([d96287a](https://github.com/coveo/ui-kit/commits/d96287a7efb853f575700fe982b898ab6c1e7744))
- **headless commerce:** expose additional actions ([#4140](https://github.com/coveo/ui-kit/issues/4140)) ([1fec656](https://github.com/coveo/ui-kit/commits/1fec656409fd2dee85717670d14ecd389d202f17))

## 2.70.1

### Bug Fixes

- **commerce:** expose child product directly on `promoteChildToParent` ([#4128](https://github.com/coveo/ui-kit/issues/4128)) ([d333812](https://github.com/coveo/ui-kit/commits/d3338121f6e49477424faec1d520c9ac53e11af3))
- **commerce:** only expose breadcrumbs with values ([#4132](https://github.com/coveo/ui-kit/issues/4132)) ([d3d57e8](https://github.com/coveo/ui-kit/commits/d3d57e837f237eb1a915cb9d9555ec710818a138))
- **commerce:** populate `context.user.userAgent` with `navigatorContext` ([#4113](https://github.com/coveo/ui-kit/issues/4113)) ([0dc9434](https://github.com/coveo/ui-kit/commits/0dc9434ee910da0e37f9bac30edb145b42d51408))
- **commerce:** remove `executeFirstSearch` & friend from commerce engine ([#4095](https://github.com/coveo/ui-kit/issues/4095)) ([64cda10](https://github.com/coveo/ui-kit/commits/64cda1085a8be29e92e8965222962c0c90762d89))

### Features

- **commerce:** make commerce sub-package generally available ([#4088](https://github.com/coveo/ui-kit/issues/4088)) ([927c921](https://github.com/coveo/ui-kit/commits/927c9214d5068ed2114b50bd77f85f2e2fab74f1))
- **headless commerce:** create use & export commerce-specific actions & loaders ([#4124](https://github.com/coveo/ui-kit/issues/4124)) ([ce6fb7e](https://github.com/coveo/ui-kit/commits/ce6fb7ee5e23f10840b4cc654544e7dde05d80d2))
- **headless:** retrieve client ID from navigator context provider ([#4126](https://github.com/coveo/ui-kit/issues/4126)) ([60a384d](https://github.com/coveo/ui-kit/commits/60a384d0b90aa72b069386bd9f45a06f869f58c4))
- **headless:** update rga and smart snippets feedback events ([#4105](https://github.com/coveo/ui-kit/issues/4105)) ([5b8eab2](https://github.com/coveo/ui-kit/commits/5b8eab22499d695a89c5633a365569e7f039b3d9))
- **knowledgeAPI:** api slice ([#4014](https://github.com/coveo/ui-kit/issues/4014)) ([052fac3](https://github.com/coveo/ui-kit/commits/052fac339c621895c1c137b949ef4a0445300010))

## 2.69.0

### Bug Fixes

- **atomic:** fix atomic-commerce-search-box needlessly requesting suggestions when input is disabled ([#4096](https://github.com/coveo/ui-kit/issues/4096)) ([49e9415](https://github.com/coveo/ui-kit/commits/49e9415a601924996d87f1062ea87fed231dcb36))
- **headless:** update product interface to reflect how the commerce api behaves ([#4104](https://github.com/coveo/ui-kit/issues/4104)) ([5e514c5](https://github.com/coveo/ui-kit/commits/5e514c5bf642e709c6bd897f693ec42174026c24))

### Features

- **commerce:** make summary a sub-controller ([#4082](https://github.com/coveo/ui-kit/issues/4082)) ([cfcc9d9](https://github.com/coveo/ui-kit/commits/cfcc9d9b2557345a0a96e271a0dba9cb549812b4))
- **headless commerce:** retrieve clientId from Relay instead of coveoua when building commerce API requests ([#4111](https://github.com/coveo/ui-kit/issues/4111)) ([6c6b8e4](https://github.com/coveo/ui-kit/commits/6c6b8e49ccc3f6f2a91d18a42655588f5349e32e))
- **headless:** handle 401 like 419 ([#4103](https://github.com/coveo/ui-kit/issues/4103)) ([6623e03](https://github.com/coveo/ui-kit/commits/6623e031e92406df2b10b8455724161fa62cd00c))

## 2.68.0

### Features

- **headless/commerce:** add basic plp, search and recs use case examples ([#4079](https://github.com/coveo/ui-kit/issues/4079)) ([7dcb7ac](https://github.com/coveo/ui-kit/commits/7dcb7ac80523c64c125a208b1b99465a2bc33296))
- update search action cause to browseResults in insight-search and pagination ([#4068](https://github.com/coveo/ui-kit/issues/4068)) ([a5ee23a](https://github.com/coveo/ui-kit/commits/a5ee23a90cbecc2cde33a1482fbaed70285f3e53))

## 2.67.0

### Bug Fixes

- **commerce:** forward analytics source on `context.source` ([#4086](https://github.com/coveo/ui-kit/issues/4086)) ([c9822ed](https://github.com/coveo/ui-kit/commits/c9822ed0710644c0973546e8e2c2cdb3609554b9))

### Features

- **atomic:** add excerpt and product name highlights ([#4046](https://github.com/coveo/ui-kit/issues/4046)) ([fe412e0](https://github.com/coveo/ui-kit/commits/fe412e0077084e4ed4b5da8f7c7210e1f0dc8de8))
- **commerce:** mark v2 listings as non-v2 and non-v2 listings as old ([#4087](https://github.com/coveo/ui-kit/issues/4087)) ([19c6363](https://github.com/coveo/ui-kit/commits/19c6363614cfac3ba7b6880ec8e9c4ea40186606))

## 2.66.0

### Bug Fixes

- **commerce:** reset pagination on search box submit ([#4065](https://github.com/coveo/ui-kit/issues/4065)) ([35e1517](https://github.com/coveo/ui-kit/commits/35e151707c87fe36d0168d5d6d2d7b0f49bd12f7))

### Features

- **atomic commerce:** add interactive product controller support ([#4026](https://github.com/coveo/ui-kit/issues/4026)) ([a07f4b9](https://github.com/coveo/ui-kit/commits/a07f4b9eafd14931c917baf39ec10edaba5ec11c))
- **headless,atomic:** fix issues for commerce did you mean + handle query trigger for commerce ([#4053](https://github.com/coveo/ui-kit/issues/4053)) ([d1d098d](https://github.com/coveo/ui-kit/commits/d1d098dab142c8bada5767ea1a9a04f77b643e4b))
- **headless:** enforce organization endpoints usage for headless commerce ([#4060](https://github.com/coveo/ui-kit/issues/4060)) ([8bb77af](https://github.com/coveo/ui-kit/commits/8bb77af019e326380a424646b226055f36038d2e))
- **headless:** expose deselectAll method on automatic facet generator controller ([#4067](https://github.com/coveo/ui-kit/issues/4067)) ([893d7a6](https://github.com/coveo/ui-kit/commits/893d7a6c8b6fb8555ff25afed1f969789951e593))
- use navigator relay & context on search-actions ([#3820](https://github.com/coveo/ui-kit/issues/3820)) ([dba90d1](https://github.com/coveo/ui-kit/commits/dba90d19187271c21707601490b020c896fb6f6e)), closes [#3819](https://github.com/coveo/ui-kit/issues/3819)

## 2.65.0

### Features

- **commerce:** toggle `capture` from analytics configuration ([#4057](https://github.com/coveo/ui-kit/issues/4057)) ([9e16744](https://github.com/coveo/ui-kit/commits/9e16744338e67dd293b064da8387a3bfd21e6c4e))

## 2.64.0

### Bug Fixes

- **atomic:** handle category facet on new query ([#4050](https://github.com/coveo/ui-kit/issues/4050)) ([ef37005](https://github.com/coveo/ui-kit/commits/ef370059f64e161ab9241d418ca18ddf82301e14))
- **headless commerce:** dispatch fetchProductsActionCreator when calling core breadcrumb manager deselectAll ([#4049](https://github.com/coveo/ui-kit/issues/4049)) ([236e35c](https://github.com/coveo/ui-kit/commits/236e35ce02c613c312edc087fcf396c54debff73))
- **headless:** add commerce executeSearch to slice ([#4040](https://github.com/coveo/ui-kit/issues/4040)) ([fedded8](https://github.com/coveo/ui-kit/commits/fedded8aa9c50cd4bd036dc28576dceb25a97ff8))
- remove userId, email and ip properties ([#4021](https://github.com/coveo/ui-kit/issues/4021)) ([96dcd08](https://github.com/coveo/ui-kit/commits/96dcd080e47ea3dedaeac1f4ed888fec06008109))

### Features

- **atomic,headless:** support for atomic-commerce-did-you-mean ([#4029](https://github.com/coveo/ui-kit/issues/4029)) ([5e860a5](https://github.com/coveo/ui-kit/commits/5e860a52ea93a7fa7fa442a5c9612ba5febadaf1))
- **atomic:** add date facet ([#4024](https://github.com/coveo/ui-kit/issues/4024)) ([ea5c9b1](https://github.com/coveo/ui-kit/commits/ea5c9b1443311048d1f2cfb80a174c6f6023816d))
- **Commerce Headless:** change the way selectors are exposed ([#4016](https://github.com/coveo/ui-kit/issues/4016)) ([534e1c2](https://github.com/coveo/ui-kit/commits/534e1c2d402c740de0e5f824b7cf6854eeb1f1fd))
- **commerce:** provide restore parameters action loaders ([#4022](https://github.com/coveo/ui-kit/issues/4022)) ([91d4f8f](https://github.com/coveo/ui-kit/commits/91d4f8f838b28e36effdaa7a30853891a755b143)), closes [github.com/coveo/ui-kit/pull/3979#discussion_r1616296539](https://github.com/coveo/ui-kit/pull/3979#discussion_r1616296539)
- **headless:** add method to set range on Date Facet ([#4023](https://github.com/coveo/ui-kit/issues/4023)) ([f99453f](https://github.com/coveo/ui-kit/commits/f99453f681b72faa72efebdad9fce24c19b42bc6))
- simplify the arguments for the `setRanges()` method in numeric and date facets ([#4042](https://github.com/coveo/ui-kit/issues/4042)) ([20c0978](https://github.com/coveo/ui-kit/commits/20c0978a783122e55ebe4de975d34abc45817fce))

## 2.63.5

## 2.63.4

## 2.63.3

## 2.63.2

## 2.63.1

## 2.63.0

### Bug Fixes

- disable relay when headless analytics are disabled ([#3880](https://github.com/coveo/ui-kit/issues/3880)) ([029d5ed](https://github.com/coveo/ui-kit/commits/029d5edd85f8c8530af12d8c2b893ee25deab7f0))
- **headless/commerce:** subscribing to the facet generator controller state causes stack overflow ([#3863](https://github.com/coveo/ui-kit/issues/3863)) ([40a5178](https://github.com/coveo/ui-kit/commits/40a5178a901a3e8cf581cf6de53ed4c13f515b19))
- **headless/commerce:** use numberOfValues from response when setting initialNumberOfValues / numberOfValues in facet request ([#3856](https://github.com/coveo/ui-kit/issues/3856)) ([946d4e4](https://github.com/coveo/ui-kit/commits/946d4e46079cd8586389f7a2ff551db2e8d83ca2))
- **headless:** generated-answer-state expanded should be false ([#3848](https://github.com/coveo/ui-kit/issues/3848)) ([8c22beb](https://github.com/coveo/ui-kit/commits/8c22beba0c6a4fabad5bddd0d47af16d52c58242))
- remove double quote ([#3849](https://github.com/coveo/ui-kit/issues/3849)) ([6a4e14e](https://github.com/coveo/ui-kit/commits/6a4e14ea9478b7fde2a0eda2e568448b5098a310)), closes [#3832](https://github.com/coveo/ui-kit/issues/3832)

### Features

- **Commerce Atomic:** add atomic-commerce-interface ([#3868](https://github.com/coveo/ui-kit/issues/3868)) ([4527419](https://github.com/coveo/ui-kit/commits/45274198ea6af6e1d4a2acd6472dbf706b279588))
- **Commerce Atomic:** add atomic-commerce-result-list ([#3872](https://github.com/coveo/ui-kit/issues/3872)) ([8db0aee](https://github.com/coveo/ui-kit/commits/8db0aee7690a70f517e136c206c7c20d926086d0))
- **Commerce Atomic:** add standalone searchbox ([#3875](https://github.com/coveo/ui-kit/issues/3875)) ([e1f2b6f](https://github.com/coveo/ui-kit/commits/e1f2b6f23eb30be4972a7e46a7878515004cec46))
- **commerce:** structure pagination slices by solution types ([#3842](https://github.com/coveo/ui-kit/issues/3842)) ([178a08e](https://github.com/coveo/ui-kit/commits/178a08efd191a47cdeb3b3249555854f4bd2139d))
- **headless/commerce:** Export facet state types ([#3844](https://github.com/coveo/ui-kit/issues/3844)) ([96c9800](https://github.com/coveo/ui-kit/commits/96c9800e154067ae79cba0220e0b4447bf3a82ba))
- **headless/commerce:** support continuous ranges on numeric facets ([#3879](https://github.com/coveo/ui-kit/issues/3879)) ([618ea00](https://github.com/coveo/ui-kit/commits/618ea00e067850389abe96b42ccae27df9d6684f))

## 2.62.0

### Bug Fixes

- `enableQuerySyntax` is not passed to recent-query-list controller ([#3818](https://github.com/coveo/ui-kit/issues/3818)) ([e1bb701](https://github.com/coveo/ui-kit/commits/e1bb701eb8a9b150e2d23af794140c0a7b189e2a))
- do not kill unfocused streams ([#3799](https://github.com/coveo/ui-kit/issues/3799)) ([e1b2c3a](https://github.com/coveo/ui-kit/commits/e1b2c3ae56658da7ccc528231372716f28369d3c)), closes [github.com/Azure/fetch-event-source/blob/main/src/fetch.ts#L46-L50](https://github.com/Azure/fetch-event-source/blob/main/src/fetch.ts#L46-L50)

### Features

- **commerce:** allow multiple recommendations slots at once ([#3801](https://github.com/coveo/ui-kit/issues/3801)) ([7d9f4e0](https://github.com/coveo/ui-kit/commits/7d9f4e06ae62ceba59dc03e8c890c8b36baa169c))
- **commerce:** require context on engine initialization ([#3828](https://github.com/coveo/ui-kit/issues/3828)) ([564091d](https://github.com/coveo/ui-kit/commits/564091d8cb92a3e23ff1b68caa466a589874a1a1))
- **commerce:** use new product and pagination properties ([#3785](https://github.com/coveo/ui-kit/issues/3785)) ([2d991f8](https://github.com/coveo/ui-kit/commits/2d991f890ea8ed3c98f839da36d8dc1a7674647f))
- **commerce:** use slotId for Commerce recommendations requests ([#3839](https://github.com/coveo/ui-kit/issues/3839)) ([6867325](https://github.com/coveo/ui-kit/commits/68673255a8c6f5931a50b314c79c91211befad0f))
- **headless-cart:** allow both productid and SKU when updating a cart item with the cart controller ([#3809](https://github.com/coveo/ui-kit/issues/3809)) ([571553f](https://github.com/coveo/ui-kit/commits/571553f1939418ad3cfe7fa31207477cfef0f764))
- **headless/commerce:** commerce category facet search ([#3748](https://github.com/coveo/ui-kit/issues/3748)) ([db73ca5](https://github.com/coveo/ui-kit/commits/db73ca5850e8cdbb9d48c6dc870b377b9d494eab))
- **headless/commerce:** rework and test the buildCommerceAPIRequest function ([#3790](https://github.com/coveo/ui-kit/issues/3790)) ([7142c18](https://github.com/coveo/ui-kit/commits/7142c18c54be752545871dfa09e2e091674dcaa9))
- **headless:** adapting the analytics sent for the qna features to send the response id ([#3812](https://github.com/coveo/ui-kit/issues/3812)) ([3727e7a](https://github.com/coveo/ui-kit/commits/3727e7aff19b9838cdbe74356eae12cd4e77178c))
- **headless:** add core support of rich formatting for CRGA ([#3824](https://github.com/coveo/ui-kit/issues/3824)) ([e38b303](https://github.com/coveo/ui-kit/commits/e38b3036ef7535dfcb19ef0600b7b00bdb7f153c))
- **headless:** expand and collapse methods added to generated answer controller ([#3813](https://github.com/coveo/ui-kit/issues/3813)) ([6e7301a](https://github.com/coveo/ui-kit/commits/6e7301afa53e3fee37295af03d81b0322ebd6411))

## 2.61.0

### Bug Fixes

- **headless:** analytics payload of quick view and smart snippet feedback fixed ([#3797](https://github.com/coveo/ui-kit/issues/3797)) ([6eca769](https://github.com/coveo/ui-kit/commits/6eca7690e16905a5243d632411f90cf28650a4c9))
- **headless:** qna answer type for rga updated to be valid with new analytics schema ([#3780](https://github.com/coveo/ui-kit/issues/3780)) ([9b5eb13](https://github.com/coveo/ui-kit/commits/9b5eb13e38a923b3e9b8c37fb7c2d8060406cd4e))

### Features

- **commerce:** add pagination and sort sub-controllers ([#3800](https://github.com/coveo/ui-kit/issues/3800)) ([5f2d2a2](https://github.com/coveo/ui-kit/commits/5f2d2a2acf0b81409783a866753ab292af84c38d))
- **commerce:** remove unused controller state exports ([#3789](https://github.com/coveo/ui-kit/issues/3789)) ([cb39602](https://github.com/coveo/ui-kit/commits/cb3960285894eb8d757ffbe828f180a7a3695720)), closes [github.com/coveo/ui-kit/pull/3734#discussion_r1537951235](https://github.com/coveo/ui-kit/pull/3734#discussion_r1537951235)

## 2.60.0

### Bug Fixes

- **commerce:** Add back configuration reducer ([#3771](https://github.com/coveo/ui-kit/issues/3771)) ([265c4af](https://github.com/coveo/ui-kit/commits/265c4afd66271d726f35470412b20f927c8e8e40))
- **commerce:** bugfix missing recs request configuration ([#3774](https://github.com/coveo/ui-kit/issues/3774)) ([da0d89f](https://github.com/coveo/ui-kit/commits/da0d89f02b69041db6310ff90232e89f5967a859))
- **deps:** update dependency @reduxjs/toolkit to v2.2.3 j:kit-282 ([#3763](https://github.com/coveo/ui-kit/issues/3763)) ([eaeb74d](https://github.com/coveo/ui-kit/commits/eaeb74da59f634e71d61a50d5c4e1bf4475ee047))
- **deps:** update dependency undici to v5.28.4 j:kit-282 ([#3776](https://github.com/coveo/ui-kit/issues/3776)) ([792d23e](https://github.com/coveo/ui-kit/commits/792d23e417a4e7c3b07608d585c12bcfa7657cfe))
- **headless:** pass tab parameter in query suggest requests ([#3770](https://github.com/coveo/ui-kit/issues/3770)) ([bda1901](https://github.com/coveo/ui-kit/commits/bda1901450d690fe296f548a0a77dffcd7a392d2))

### Features

- **commerce:** allow setting custom page size ([#3773](https://github.com/coveo/ui-kit/issues/3773)) ([12d520f](https://github.com/coveo/ui-kit/commits/12d520f1dbee44ffc58cadd610e3d0800aa7f981))
- **commerce:** commerce api recommendations controller ([#3734](https://github.com/coveo/ui-kit/issues/3734)) ([b0ce0f5](https://github.com/coveo/ui-kit/commits/b0ce0f5f0e3bd2a0b56027ad0301e0c53d1a2d52))
- **commerce:** create breadcrumbs ([#3746](https://github.com/coveo/ui-kit/issues/3746)) ([195a07a](https://github.com/coveo/ui-kit/commits/195a07ab24de0a7c9b0365f03fcb92070ad08f8c))
- **commerce:** expose interactive result sub-controllers ([#3768](https://github.com/coveo/ui-kit/issues/3768)) ([2d249f2](https://github.com/coveo/ui-kit/commits/2d249f25442ff875a528e7a9ed6207ebb851e3e8))

## 2.59.0

### Features

- **headless:** add answerTextIsEmpty to genQA UA stream event ([#3722](https://github.com/coveo/ui-kit/issues/3722)) ([56e4318](https://github.com/coveo/ui-kit/commits/56e431886cdfc841cdf24885b50d21ade4c4295a))
- **headless:** case assist analytics migrated to the event protocol ([#3742](https://github.com/coveo/ui-kit/issues/3742)) ([dd22a28](https://github.com/coveo/ui-kit/commits/dd22a282844e1de2a7787c29c92ad8c80663f8a7))
- **headless:** started using the execute search action compatible with the new event protocol in all the insight controllers ([#3743](https://github.com/coveo/ui-kit/issues/3743)) ([1c4cb07](https://github.com/coveo/ui-kit/commits/1c4cb07a3313899677c9380076b0105ecf71e333)), closes [#3678](https://github.com/coveo/ui-kit/issues/3678)

## 2.58.1

### Bug Fixes

- **deps:** update dependency @reduxjs/toolkit to v2.2.2 j:kit-282 ([#3744](https://github.com/coveo/ui-kit/issues/3744)) ([5385009](https://github.com/coveo/ui-kit/commits/5385009e24fb718e884d8f90eb2f50481f1d7ce5))

## 2.58.0

### Bug Fixes

- **commerce:** replace barrel import with proper import ([#3729](https://github.com/coveo/ui-kit/issues/3729)) ([8f4d68d](https://github.com/coveo/ui-kit/commits/8f4d68d7a54d6aa539ed85b7fd0516c123097eb7))

### Features

- **commerce:** add commerce category facets ([#3495](https://github.com/coveo/ui-kit/issues/3495)) ([138a8b1](https://github.com/coveo/ui-kit/commits/138a8b184d07073103c83607c7aa4d7e6f05e2cd))
- **headless:** add isAnswerGenerated to the state ([#3740](https://github.com/coveo/ui-kit/issues/3740)) ([940e661](https://github.com/coveo/ui-kit/commits/940e6611a38bf1c640ac780276b485be3f17520a))
- **headless:** added the analytics section in the search requests made in the insight use case ([#3726](https://github.com/coveo/ui-kit/issues/3726)) ([55fc157](https://github.com/coveo/ui-kit/commits/55fc157acf743e66aaa4490be888365668aa5ea7))

## 2.57.1

### Bug Fixes

- **headless:** move relay-event-types to prd dep ([#3732](https://github.com/coveo/ui-kit/issues/3732)) ([dd341bb](https://github.com/coveo/ui-kit/commits/dd341bbcb880cfae8663b9c81ed5026781d10425)), closes [#3730](https://github.com/coveo/ui-kit/issues/3730)

## 2.57.0

### Features

- **commerce:** create commerce product view controller shell for analytics ([#3672](https://github.com/coveo/ui-kit/issues/3672)) ([401e6dc](https://github.com/coveo/ui-kit/commits/401e6dcc4ef2c2b5c1a7d789b23e691c8f1890c9))

## 2.56.1

## 2.56.0

### Features

- **headless/commerce:** allow purchasing from cart controller ([#3654](https://github.com/coveo/ui-kit/issues/3654)) ([2930cef](https://github.com/coveo/ui-kit/commits/2930cefb7355d99b31ecd4c8ba9f81c626294982))

## 2.55.0

### Features

- **headless:** in development, rebuild modules with source maps ([#3679](https://github.com/coveo/ui-kit/issues/3679)) ([fb6388b](https://github.com/coveo/ui-kit/commits/fb6388b636789708df14f95bb9cbb09c494f91ad)), closes [#192](https://github.com/coveo/ui-kit/issues/192)
- **headless:** question answering analytics events migrated to the new event protocol ([#3686](https://github.com/coveo/ui-kit/issues/3686)) ([1a35e41](https://github.com/coveo/ui-kit/commits/1a35e41d287a818a1409b7269d5c81121fabf088))

## 2.54.4

### Bug Fixes

- remove trackingId from commerce context ([#3697](https://github.com/coveo/ui-kit/issues/3697)) ([fe2a772](https://github.com/coveo/ui-kit/commits/fe2a772d3b61aac90fb407fd494769e9b03f6683))

## 2.54.3

### Bug Fixes

- **deps:** update dependency redux-thunk to v3 j:kit-282 ([#3665](https://github.com/coveo/ui-kit/issues/3665)) ([4f4c978](https://github.com/coveo/ui-kit/commits/4f4c978e113e611613878c4ca11605e98a88b0c2))

## 2.54.2

### Features

- **headless:** executeSearch action for insight refactored to be compatible with the new event protocol ([#3678](https://github.com/coveo/ui-kit/issues/3678)) ([b18d0ce](https://github.com/coveo/ui-kit/commits/b18d0ce59e40c4cdf4d5a60a233e3eeebf7c092f))

## 2.53.0

### Features

- **atomic,headless:** remove customData & middleware iff analyticsMode=next ([#3670](https://github.com/coveo/ui-kit/issues/3670)) ([ac15f5c](https://github.com/coveo/ui-kit/commits/ac15f5c11c89fd6af30a92d6abf7c6a5b984b8e5))
- **cart:** trigger relay cart action when updateItem ([#3630](https://github.com/coveo/ui-kit/issues/3630)) ([a483ab5](https://github.com/coveo/ui-kit/commits/a483ab570fc83a921e26154c123e5fc6157963f3))
- **headless/commerce:** set currency type as currency code iso4217 instead of string ([#3667](https://github.com/coveo/ui-kit/issues/3667)) ([723cfb2](https://github.com/coveo/ui-kit/commits/723cfb24a5e145c5dc0f01a8a0b2e16d28d198d6))
- **headless:** forbid next analytics on defunct engines ([#3668](https://github.com/coveo/ui-kit/issues/3668)) ([1b33acc](https://github.com/coveo/ui-kit/commits/1b33acc689e9a7023687ac6af1edee581bc9ebc7))

## 2.52.0

### Features

- **auto-facet:** bump max count to 20 ([#3642](https://github.com/coveo/ui-kit/issues/3642)) ([069a4be](https://github.com/coveo/ui-kit/commits/069a4be48522b65ae4c582162757fe1e441b1db7))
- **commerce:** simplify commerce facet types ([#3657](https://github.com/coveo/ui-kit/issues/3657)) ([8732da4](https://github.com/coveo/ui-kit/commits/8732da479858810a963bbbbbe3ef1cf47c4dac59)), closes github.com/coveo/barca-sports/pull/165#pullrequestreview-1870465243
- **headless:** expose relay on the engine ([#3658](https://github.com/coveo/ui-kit/issues/3658)) ([a5c846b](https://github.com/coveo/ui-kit/commits/a5c846bec4ee07a271c934aee4ac5832118b5e0c))
- **headless:** insight analytics actions migrated to new event protocol ([#3637](https://github.com/coveo/ui-kit/issues/3637)) ([f7bbe47](https://github.com/coveo/ui-kit/commits/f7bbe470c858a1bf7f98865773bf9b992e9f7913))
- **IPX:** add PageView in IPX actions history ([#3607](https://github.com/coveo/ui-kit/issues/3607)) ([155f04c](https://github.com/coveo/ui-kit/commits/155f04c66c2961c55ea337c0e37f2c1cee1bb1d2)), closes [github.com/coveo/coveo.analytics.js/blob/master/src/coveoua/browser.ts#L29](https://github.com/coveo/coveo.analytics.js/blob/master/src/coveoua/browser.ts#L29)

## 2.51.0

### Features

- **headless-commerce:** set clientId with storage value ([#3641](https://github.com/coveo/ui-kit/issues/3641)) ([58bd8d0](https://github.com/coveo/ui-kit/commits/58bd8d0f18f128d6603a5914928d6d26bdb37690)), closes [#3628](https://github.com/coveo/ui-kit/issues/3628)
- **headless/commerce:** facet search ([#3616](https://github.com/coveo/ui-kit/issues/3616)) ([2f88117](https://github.com/coveo/ui-kit/commits/2f88117c593eab09c92fc07fa2331c5e49f9a192))

## 2.50.2

## 2.50.1

## 2.50.0

### Bug Fixes

- bump coveo.analytics ([#3592](https://github.com/coveo/ui-kit/issues/3592)) ([b9fdb92](https://github.com/coveo/ui-kit/commits/b9fdb9255e05a467e6af49e610adf046e6400e23))
- remove clearAnalyticsClient behavior ([#3598](https://github.com/coveo/ui-kit/issues/3598)) ([04f7654](https://github.com/coveo/ui-kit/commits/04f765422c8a3222cd9517282da8ebdda694819a))

### Features

- **headless/commerce:** rework cart controller ([#3580](https://github.com/coveo/ui-kit/issues/3580)) ([3c0fa3e](https://github.com/coveo/ui-kit/commits/3c0fa3e5ebb2662b4645b2c88750fa4d2f3c6539))

## 2.49.1

### Bug Fixes

- **deps:** update all dependencies j:kit-282 ([#3576](https://github.com/coveo/ui-kit/issues/3576)) ([4887772](https://github.com/coveo/ui-kit/commits/48877723d6f8c5e5446a48296326519f009ae850))

## 2.49.0

### Features

- **analytics:** migrate quickview to EP ([#3570](https://github.com/coveo/ui-kit/issues/3570)) ([56fc66a](https://github.com/coveo/ui-kit/commits/56fc66ad028bb13d3cd7a7968518183d8d33eb3a))
- **commerce:** create commerce url and parameter managers ([#3543](https://github.com/coveo/ui-kit/issues/3543)) ([30dd6e5](https://github.com/coveo/ui-kit/commits/30dd6e5317b70c1e6b4cfb16022d4b4b878a07fe))
- **headless,atomic:** expose and leverage user defined label in administration tool for facets ([#3566](https://github.com/coveo/ui-kit/issues/3566)) ([5848396](https://github.com/coveo/ui-kit/commits/58483961a702887b54a5a51625a267753d727d6f))

## 2.48.0

### Bug Fixes

- **deps:** update all dependencies j:kit-282 ([#3535](https://github.com/coveo/ui-kit/issues/3535)) ([8cbc113](https://github.com/coveo/ui-kit/commits/8cbc113c323134c73ec9643260ee4580289e891b))
- **headless:** Improving how to handle the subscribeStateManager in the rga controller ([#3552](https://github.com/coveo/ui-kit/issues/3552)) ([74f61fe](https://github.com/coveo/ui-kit/commits/74f61fee73ec92b10704f24abd3747e17da87b20))
- **headless:** limit memory usage and property comparison for history manager ([#3558](https://github.com/coveo/ui-kit/issues/3558)) ([5b16462](https://github.com/coveo/ui-kit/commits/5b16462091d975c1d4070d306aa7e8da3a4cb486))
- **headless:** remove un-necessary client side events for new query correction ([#3551](https://github.com/coveo/ui-kit/issues/3551)) ([49fcf78](https://github.com/coveo/ui-kit/commits/49fcf7846db2057a30fd460aaf1974734e570054))

### Features

- **headless,atomic:** migrate framework versions from customData to source w/ next analytics ([#3544](https://github.com/coveo/ui-kit/issues/3544)) ([b4c9262](https://github.com/coveo/ui-kit/commits/b4c9262e89cf0e02d9f7392a3f1f198a5e61c64e))
- **headless:** export missing action to set query corrrection mode ([#3532](https://github.com/coveo/ui-kit/issues/3532)) ([fa96dc2](https://github.com/coveo/ui-kit/commits/fa96dc2cb8d395804e53392fe5954f7faf2b6c1e))

## 2.47.0

### Features

- **commerce:** allow setting referrer ([#3529](https://github.com/coveo/ui-kit/issues/3529)) ([a3db3e2](https://github.com/coveo/ui-kit/commits/a3db3e25c55d18cd2461b87e733ea1926ab2b9d0))
- **commerce:** isolate core commerce controllers ([#3540](https://github.com/coveo/ui-kit/issues/3540)) ([cc98717](https://github.com/coveo/ui-kit/commits/cc98717a1b4041c861e3c173b77800d691a4f0d9))

## 2.46.0

### Bug Fixes

- **deps:** update all dependencies j:kit-282 ([#3522](https://github.com/coveo/ui-kit/issues/3522)) ([59c3ac7](https://github.com/coveo/ui-kit/commits/59c3ac76c8a5c4d61cb2fa7cfc90fd2b901b0535))
- **samples/headless-ssr:** revisit url management with Search Parameter Manager ([#3516](https://github.com/coveo/ui-kit/issues/3516)) ([ceb58f4](https://github.com/coveo/ui-kit/commits/ceb58f499d18fe8255d0e79c81507f8dae3ef51f))

### Features

- **headless,atomic:** support new query correction system ([#3530](https://github.com/coveo/ui-kit/issues/3530)) ([1d81780](https://github.com/coveo/ui-kit/commits/1d81780b25f2e4159fcc3810461b6f2173776089))
- **headless:** refactored generated answer controllers to support working in multiple use cases ([#3489](https://github.com/coveo/ui-kit/issues/3489)) ([e636415](https://github.com/coveo/ui-kit/commits/e6364155c6c16be100212614ce44d4033b8eaba2))
- **headless:** Support the context search param with the insight engine ([#3531](https://github.com/coveo/ui-kit/issues/3531)) ([f29b1ae](https://github.com/coveo/ui-kit/commits/f29b1aef644781ebd4aca79c09cd0cca2b08a9ab))

## 2.45.1

### Bug Fixes

- **commerce:** handle facet, sort and pagination reset on context change ([#3500](https://github.com/coveo/ui-kit/issues/3500)) ([fe14eab](https://github.com/coveo/ui-kit/commits/fe14eabc3b528fcedce252cf85d538ae985e9570))

## 2.45.0

### Bug Fixes

- **commerce:** fix commerce search facet selectors and facet order ([#3496](https://github.com/coveo/ui-kit/issues/3496)) ([0166932](https://github.com/coveo/ui-kit/commits/0166932722b2d5a95f22c892092b7dce25259622))
- **commerce:** forward required display name ([#3490](https://github.com/coveo/ui-kit/issues/3490)) ([fdc2c60](https://github.com/coveo/ui-kit/commits/fdc2c6080a789a45fa9c6ad098e8c6e6cbe26ac2))
- **commerce:** use 0-based indexing for search box ([#3488](https://github.com/coveo/ui-kit/issues/3488)) ([1ec9ff8](https://github.com/coveo/ui-kit/commits/1ec9ff8814dedf91efad20ae8133e77d56025f85))

### Features

- **commerce:** add core + plp date range facets ([#3481](https://github.com/coveo/ui-kit/issues/3481)) ([19eb84a](https://github.com/coveo/ui-kit/commits/19eb84a20d1353a4241769c94d38490832a08e86))
- **headless:** getGeneratedAnswerMetadata method added to the InsightAnalytics provider ([#3498](https://github.com/coveo/ui-kit/issues/3498)) ([5cdece8](https://github.com/coveo/ui-kit/commits/5cdece8de2900de3ee6b9ede9d2ee50632f0a224))
- **headless:** removed the triggeredBy from the insight analytics actions for logCreateArticle ([#3484](https://github.com/coveo/ui-kit/issues/3484)) ([3074e55](https://github.com/coveo/ui-kit/commits/3074e5529dc150109353560b4a06edc8789647d3))

## 2.44.0

### Bug Fixes

- **exclude:** use unexclude actionCause when unexcluding ([#3478](https://github.com/coveo/ui-kit/issues/3478)) ([8f7071e](https://github.com/coveo/ui-kit/commits/8f7071e0b0e15fee425b60db81cc7bd5ffddebec))

### Features

- **commerce:** commerce search box + query suggest ([#3461](https://github.com/coveo/ui-kit/issues/3461)) ([74c3b65](https://github.com/coveo/ui-kit/commits/74c3b65cf2933e292744f48dd7e5987b8d8ae948))
- **commerce:** extract core pagination for plp and search ([#3475](https://github.com/coveo/ui-kit/issues/3475)) ([023fa90](https://github.com/coveo/ui-kit/commits/023fa902dc1a38a6d1c0ab57d945ca623a75a45a))
- **commerce:** extract core sort for plp and search ([#3474](https://github.com/coveo/ui-kit/issues/3474)) ([74c899a](https://github.com/coveo/ui-kit/commits/74c899a5ff7cd75e218a9bb9f9afd67de097a831))

## 2.43.0

### Bug Fixes

- **headless:** 404 error in query stream ([#3462](https://github.com/coveo/ui-kit/issues/3462)) ([392ada3](https://github.com/coveo/ui-kit/commits/392ada3d59b172156317f6027dae12edf9e912fd))
- **headless:** add cases reducers in pagination slice ([#3464](https://github.com/coveo/ui-kit/issues/3464)) ([702a04a](https://github.com/coveo/ui-kit/commits/702a04a919cce2df64e4555df5acdc6e787b0bc5))

### Features

- **atomic:** support core facet value exclusion ([#3103](https://github.com/coveo/ui-kit/issues/3103)) ([7b678c3](https://github.com/coveo/ui-kit/commits/7b678c3ba9ff8733fe6d0c6897679c4f2d67a213))
- **headless:** added feature to fetch additional fields in generated answer citations ([#3445](https://github.com/coveo/ui-kit/issues/3445)) ([90c28c9](https://github.com/coveo/ui-kit/commits/90c28c9ae69121aeba8e9ba959128ef60c6421f3))

## 2.42.0

### Features

- **commerce:** use `trackingId` in body ([#3441](https://github.com/coveo/ui-kit/issues/3441)) ([5c26108](https://github.com/coveo/ui-kit/commits/5c26108880fb4f5db208bd9e362b17f29e5d68fa))
- **context:** add reserved keys context ([#3424](https://github.com/coveo/ui-kit/issues/3424)) ([667a764](https://github.com/coveo/ui-kit/commits/667a764cc194d19fa682bd96c2a9cb01dad0cd37))
- **context:** create strict context factory ([#3423](https://github.com/coveo/ui-kit/issues/3423)) ([f4abf46](https://github.com/coveo/ui-kit/commits/f4abf465c4fdba9994cd9a7f35ca9942ec614f92))
- **headless:** Add RGA option to the Insight Interface Config Response ([#3408](https://github.com/coveo/ui-kit/issues/3408)) ([4e8d811](https://github.com/coveo/ui-kit/commits/4e8d81110f35058f34efa7caae9550beb39db33a))
- **headless:** create article insight analytics action created ([#3439](https://github.com/coveo/ui-kit/issues/3439)) ([c067a3d](https://github.com/coveo/ui-kit/commits/c067a3d6b2831b9d7b736f135b5405b910e0abb3))
- **relay:** add support for analytics/instantResult/open ([#3425](https://github.com/coveo/ui-kit/issues/3425)) ([a9c1b82](https://github.com/coveo/ui-kit/commits/a9c1b82f9a4080d486017cdfe330c3cbb4d19c0a))
- **relay:** add support for analytics/recommendation/open ([#3396](https://github.com/coveo/ui-kit/issues/3396)) ([05cd812](https://github.com/coveo/ui-kit/commits/05cd8126b0e94b55277e0bb17dc896244162d39c))

## 2.41.0

### Bug Fixes

- decode HTML content ([#3436](https://github.com/coveo/ui-kit/issues/3436)) ([ac676c9](https://github.com/coveo/ui-kit/commits/ac676c9beeda18f72bcba8dacbecbe06207045e3))
- **genai:** dispatch like and dislike properly ([#3393](https://github.com/coveo/ui-kit/issues/3393)) ([43ca99a](https://github.com/coveo/ui-kit/commits/43ca99a3be81fd2948d6eb457419d978255cd72f))
- **genai:** feedback modal fixes ([#3414](https://github.com/coveo/ui-kit/issues/3414)) ([6c2ed62](https://github.com/coveo/ui-kit/commits/6c2ed629a75796b040dfa8ab5aba44deed91ae48))
- **headless:** import correct analytics in product listing ([#3432](https://github.com/coveo/ui-kit/issues/3432)) ([4987aa2](https://github.com/coveo/ui-kit/commits/4987aa20da02e6fbab976134c640ca683fcb2fcd))

### Features

- **commerce:** create core facet generator, core facet, plp facet generator and plp facet for commerce ([#3389](https://github.com/coveo/ui-kit/issues/3389)) ([b5e479b](https://github.com/coveo/ui-kit/commits/b5e479b673e06b5eea850bddedc0d8646ec0eae0)), closes [#3392](https://github.com/coveo/ui-kit/issues/3392)
- **commerce:** create very basic search controller, actions and slice ([#3400](https://github.com/coveo/ui-kit/issues/3400)) ([2432693](https://github.com/coveo/ui-kit/commits/2432693a597e89fb128bb1a3ddb71c07a469fceb))
- **doc:** generate documentation for generated answer in headless, atomic and quantic ([#3397](https://github.com/coveo/ui-kit/issues/3397)) ([c5df083](https://github.com/coveo/ui-kit/commits/c5df0835dde13ea54376a04ba4945427ac7155e9))
- **headless:** generated answer insight analytics actions created ([#3416](https://github.com/coveo/ui-kit/issues/3416)) ([8233b30](https://github.com/coveo/ui-kit/commits/8233b3054a874e65e04707ec5d3f5f10ed630053))
- **relay:** add support for analytics/result/open ([#3282](https://github.com/coveo/ui-kit/issues/3282)) ([a38e686](https://github.com/coveo/ui-kit/commits/a38e686aaed83aa093055bb236bdd7e6c95b23fe))
- **relay:** add type safety for event types ([#3405](https://github.com/coveo/ui-kit/issues/3405)) ([440fcbc](https://github.com/coveo/ui-kit/commits/440fcbc04bece9cec3044e44dddd03a4f0163aa0))
- support url management with both `UrlManager` and `SearchParametersManager` ([#3420](https://github.com/coveo/ui-kit/issues/3420)) ([4f140a6](https://github.com/coveo/ui-kit/commits/4f140a6097622ec5588c1deb062f363911546fbe))

## 2.40.2

### Bug Fixes

- add missing reducers to `SearchParameterManager` controller ([#3360](https://github.com/coveo/ui-kit/issues/3360)) ([ea0b47f](https://github.com/coveo/ui-kit/commits/ea0b47fb920a6d7c00469b9694294b09ca245a77))

### Features

- **atomic:** added negative feedback modal for rga ([#3339](https://github.com/coveo/ui-kit/issues/3339)) ([194db3c](https://github.com/coveo/ui-kit/commits/194db3c0819aaa70e0e4089e5eb620c17fa21b88))
- support initialState in context controller ([#3337](https://github.com/coveo/ui-kit/issues/3337)) ([f3c4623](https://github.com/coveo/ui-kit/commits/f3c4623727d319f992915f5557fad8f78abf7cab))

## 2.39.0

### Bug Fixes

- **deps:** update all dependencies j:kit-282 ([#3366](https://github.com/coveo/ui-kit/issues/3366)) ([da241a8](https://github.com/coveo/ui-kit/commits/da241a81d2747c57968caf6da55778fe8db9e6d5))
- **headless:** dispatch action when fetchMoreResults() is called from a folded result list controller ([#3363](https://github.com/coveo/ui-kit/issues/3363)) ([d33048f](https://github.com/coveo/ui-kit/commits/d33048f6901139b3a7a4a84078d53bc59b3e1647))
- **headless:** rga controller ([#3370](https://github.com/coveo/ui-kit/issues/3370)) ([9ecca09](https://github.com/coveo/ui-kit/commits/9ecca0948f8806e5983436499745b39ad8556e91))

### Features

- **analytics:** extract the trackingId from the Coveo-Pendragon cookie ([#3353](https://github.com/coveo/ui-kit/issues/3353)) ([4a56285](https://github.com/coveo/ui-kit/commits/4a562859002190cd3623ce98fd01f126c9870a34))
- **headless:** exported highlights and result templates utilities in case assist, insight and recommendation bundles ([#3371](https://github.com/coveo/ui-kit/issues/3371)) ([403cc0a](https://github.com/coveo/ui-kit/commits/403cc0a7cda51979d1ba35ed047f18bbbaff8d19))

## 2.38.3

### Bug Fixes

- **deps:** update all dependencies j:kit-282 ([#3347](https://github.com/coveo/ui-kit/issues/3347)) ([047b2a8](https://github.com/coveo/ui-kit/commits/047b2a8e8d82445c1fb800c5ac19428223cf4e56))
- **headless:** fix pino logging incorrectly ([#3352](https://github.com/coveo/ui-kit/issues/3352)) ([4106362](https://github.com/coveo/ui-kit/commits/41063622930c33722b81991a77802c0ee62037a0))
- remove defineAutomaticFacet ([#3344](https://github.com/coveo/ui-kit/issues/3344)) ([f2f2913](https://github.com/coveo/ui-kit/commits/f2f2913dcf96a55dd29a5f095c11eea6f6e27e03))

### Features

- **atomic:** generated answer citation details on hover ([#3340](https://github.com/coveo/ui-kit/issues/3340)) ([894129f](https://github.com/coveo/ui-kit/commits/894129fde1a9ef95655a44d5f46510265bf1dc11))
- double publish the NPM packages into GitHub packages for use by internal repositories also using the [@coveo](https://github.com/coveo) scope ([#3251](https://github.com/coveo/ui-kit/issues/3251)) ([4d413e6](https://github.com/coveo/ui-kit/commits/4d413e6bb27065b6667f4705db17b21d6112128b))
- **headless:** expose generated answer text content ([#3316](https://github.com/coveo/ui-kit/issues/3316)) ([fd91e90](https://github.com/coveo/ui-kit/commits/fd91e90c7f3cf3f0a3b3ea9b255de3c870c25122))
- **headless:** new logCitationHover method added to the generated answer controller ([#3350](https://github.com/coveo/ui-kit/issues/3350)) ([78f3b5f](https://github.com/coveo/ui-kit/commits/78f3b5f68c3472992736c2bfe3ae69ca1b9d24f4))
- **hedless:** show generated answer metadata added to ua search events custom data ([#3325](https://github.com/coveo/ui-kit/issues/3325)) ([af5f035](https://github.com/coveo/ui-kit/commits/af5f035ea615f074f29e7ee6b489b6f72ea26a66))

## 2.37.0

### Features

- add analyticsMode & relay ([#3277](https://github.com/coveo/ui-kit/issues/3277)) ([8b33bb5](https://github.com/coveo/ui-kit/commits/8b33bb5f511926f7b7bb49ecb01aee9e4611ab95))
- add trackingId if analyticsMode=next ([#3295](https://github.com/coveo/ui-kit/issues/3295)) ([13f69a9](https://github.com/coveo/ui-kit/commits/13f69a960c24cb9d0007d0c9a079ed5d334ec881))
- add ze magic cookie ([#3299](https://github.com/coveo/ui-kit/issues/3299)) ([eda1e3c](https://github.com/coveo/ui-kit/commits/eda1e3c6c59a53b30fa11ff37bd715e03bc912f7))
- **atomic:** added buttons to rephrase a generated answer ([#3287](https://github.com/coveo/ui-kit/issues/3287)) ([60a841a](https://github.com/coveo/ui-kit/commits/60a841a229a77bfb14b825ab3e5d75a2203ea9d3))
- **commerce:** make sort comply with api ([#3271](https://github.com/coveo/ui-kit/issues/3271)) ([24a16ce](https://github.com/coveo/ui-kit/commits/24a16cee07ae268a1595459ab7af22b8d14b8e0f))
- **headless:** add Copy generated answer controller action for GenQA… ([#3290](https://github.com/coveo/ui-kit/issues/3290)) ([49a68d5](https://github.com/coveo/ui-kit/commits/49a68d5fa458d34d1f7936048a91c7dbc0f37aa8))

## 2.36.0

### Bug Fixes

- **headless:** prioritize root result when filtering out duplicates in folded collection ([#3265](https://github.com/coveo/ui-kit/issues/3265)) ([0ae8c4b](https://github.com/coveo/ui-kit/commits/0ae8c4b9f6852ae878d47ec63355086f765abd7f))

### Features

- **headless:** added RGA answer rephrasing ([#3279](https://github.com/coveo/ui-kit/issues/3279)) ([bb46537](https://github.com/coveo/ui-kit/commits/bb465377b913085ffcac06c32456c31c8536b6af))
- **headless:** create the toggle on/off controller action for GenQA component ([#3276](https://github.com/coveo/ui-kit/issues/3276)) ([8ba5550](https://github.com/coveo/ui-kit/commits/8ba55501d04199b01e4deae903a6183ab289b073))
- **headless:** feedback modal feature for RGA added ([#3255](https://github.com/coveo/ui-kit/issues/3255)) ([824ab09](https://github.com/coveo/ui-kit/commits/824ab097178b1439f90686d65efdcaee578fd57b))

## 2.35.0

### Bug Fixes

- import immer only as type ([#3246](https://github.com/coveo/ui-kit/issues/3246)) ([b868fc2](https://github.com/coveo/ui-kit/commits/b868fc210c66918f7acd5817e118df234234724f))

### Features

- **commerce:** expose sort on commerce module ([#3257](https://github.com/coveo/ui-kit/issues/3257)) ([0bd390f](https://github.com/coveo/ui-kit/commits/0bd390f888c719420a54f5d7bccbd672a2e4cded))
- **commerce:** support sorting v2 product listings ([#3240](https://github.com/coveo/ui-kit/issues/3240)) ([79bfed5](https://github.com/coveo/ui-kit/commits/79bfed553206e6c235bf921f143f8956fdec7c0a))
- **headless,headless-react:** added .fromBuildResult SSR utility ([#3242](https://github.com/coveo/ui-kit/issues/3242)) ([0026ae7](https://github.com/coveo/ui-kit/commits/0026ae7d47770a868be43f65b445cb2eac256aae))

## 2.34.0

### Bug Fixes

- **headless:** fix structuredClone for locker service ([#3238](https://github.com/coveo/ui-kit/issues/3238)) ([b836e01](https://github.com/coveo/ui-kit/commits/b836e013a6a5d630dddb29fd9640fe40a211d09f))

### Features

- **atomic,headless:** ga release for automatic-facets feature ([#3224](https://github.com/coveo/ui-kit/issues/3224)) ([4decff2](https://github.com/coveo/ui-kit/commits/4decff2d91f415d392177b94dfd10e4c3f8566e8))
- **commerce:** create context & cart controllers ([#3190](https://github.com/coveo/ui-kit/issues/3190)) ([2a51106](https://github.com/coveo/ui-kit/commits/2a511068f8b7e780a4b442e655f84ca41faf65dd))

## 2.33.0

### Bug Fixes

- **headless,headless-react:** remove defineUrlManager SSR utility ([#3214](https://github.com/coveo/ui-kit/issues/3214)) ([7719ab4](https://github.com/coveo/ui-kit/commits/7719ab456f44dccab70d32ae8fd120ded222fc42))

### Features

- **atomic:** interactive RGA citations ([#3199](https://github.com/coveo/ui-kit/issues/3199)) ([fabdd35](https://github.com/coveo/ui-kit/commits/fabdd357c6d0625413617c66734c3b7ae81ddb62))
- **headless:** wrap preprocess function that throws to prevent stopping the execution requests ([#3172](https://github.com/coveo/ui-kit/issues/3172)) ([8e50eb9](https://github.com/coveo/ui-kit/commits/8e50eb9cefca01034a499230696cfac04cdfca20))

## 2.32.0

### Bug Fixes

- **headless,headless-react:** make ssr terminology more consistent ([#3159](https://github.com/coveo/ui-kit/issues/3159)) ([91755ea](https://github.com/coveo/ui-kit/commits/91755ea60dd63790ae8f47b40d13848bc289d757))
- **headless:** bump coveo.analytics version ([#3178](https://github.com/coveo/ui-kit/issues/3178)) ([71f9c0c](https://github.com/coveo/ui-kit/commits/71f9c0c9af6b49edcec9d16bb8530bff011fe38f))
- **headless:** updating GenAI state only when stream id corresponds to the generativeQuestionAnsweringId of the latest search query ([#3182](https://github.com/coveo/ui-kit/issues/3182)) ([1d0dc46](https://github.com/coveo/ui-kit/commits/1d0dc46c8d21cee40bb0f6d990ce2b52aa15a48f))

### Features

- **commerce:** create PLP v2 pager controller ([#3130](https://github.com/coveo/ui-kit/issues/3130)) ([07bf79f](https://github.com/coveo/ui-kit/commits/07bf79fb18e241ffd20460865cbd04cedccde420))
- **commerce:** create PLP v2 product listing controller ([#3147](https://github.com/coveo/ui-kit/issues/3147)) ([d700a24](https://github.com/coveo/ui-kit/commits/d700a24de88858cea8f3c8458a0b99cb1cc5c096))
- **commerce:** move product listing features to commerce directory ([#3171](https://github.com/coveo/ui-kit/issues/3171)) ([1e32da2](https://github.com/coveo/ui-kit/commits/1e32da2fcae5832ddf000e7a4766fe019ad1f419))
- **headless:** added most ssr controller `define` functions ([#3157](https://github.com/coveo/ui-kit/issues/3157)) ([7c74862](https://github.com/coveo/ui-kit/commits/7c74862908ab79649ca1b2e9c1c0743eaca3d5ba))
- **headless:** support `resultsMustMatch` parameter on facet request ([#3158](https://github.com/coveo/ui-kit/issues/3158)) ([fe40054](https://github.com/coveo/ui-kit/commits/fe400549b5d602a94c13eedc6092fb3eed12a1e9))

## 2.31.0

### Features

- **commerce:** create basic boilerplate for commerce sub-package [CAPI-82] ([#3125](https://github.com/coveo/ui-kit/issues/3125)) ([11c216d](https://github.com/coveo/ui-kit/commits/11c216d5ae9894b1d8cca260a96f68dea2e7c526))
- **commerce:** create PLP v2 interactive result controller ([#3129](https://github.com/coveo/ui-kit/issues/3129)) ([4d3c39d](https://github.com/coveo/ui-kit/commits/4d3c39d8a1b9910f528be0ed9c372c92e242ff9e))
- **headless-react:** add headless react util defineSearchEngine ([#3107](https://github.com/coveo/ui-kit/issues/3107)) ([1d63e43](https://github.com/coveo/ui-kit/commits/1d63e431c427de9022238216cc5128b237b836b4))
- **headless:** add excludeFacetSearchResult search action ([#3149](https://github.com/coveo/ui-kit/issues/3149)) ([02480f6](https://github.com/coveo/ui-kit/commits/02480f6e97e54ad97974a8a93e8d784092e06973))

## 2.30.1

### Features

- **headless:** added defineSearchParametersManager SSR controller ([#3117](https://github.com/coveo/ui-kit/issues/3117)) ([99cca68](https://github.com/coveo/ui-kit/commits/99cca6864d94cbd53b9f60d4b049976b6f6a6981))

## 2.29.0

### Bug Fixes

- **headless:** bump coveo.analytics to fix click tracking issue on ios safari ([#3141](https://github.com/coveo/ui-kit/issues/3141)) ([402473f](https://github.com/coveo/ui-kit/commits/402473fe67709e70f27c1edfd92fa8e7227e07e7))
- **headless:** consider only selected value ancestry for analytics, history and breadcrumbs ([#3137](https://github.com/coveo/ui-kit/issues/3137)) ([fdc644b](https://github.com/coveo/ui-kit/commits/fdc644b4e8fc96385c498a5d9bc2abfa414df9ee))

### Features

- **headless:** add did-you-mean option to disable automatic query correction ([#3127](https://github.com/coveo/ui-kit/issues/3127)) ([242a8f9](https://github.com/coveo/ui-kit/commits/242a8f9d2a88d62ccd680f3b55e45b278f9b48f5))
- **headless:** exposes category facet values hierarchically ([#3105](https://github.com/coveo/ui-kit/issues/3105)) ([4b6b0af](https://github.com/coveo/ui-kit/commits/4b6b0af0c8fe245a6e7e4a5c180373696faaa56a))

## 2.28.0

### Features

- **headless:** support facet exclusion in search parameter manager ([#3122](https://github.com/coveo/ui-kit/issues/3122)) ([338e740](https://github.com/coveo/ui-kit/commits/338e740bfa108cead0785f34490192ed3bd50fd6))

## 2.27.0

### Bug Fixes

- **headless:** adapted the usage of the AbortController to make GenQI Quantic component work with locker service ([#3115](https://github.com/coveo/ui-kit/issues/3115)) ([b99864a](https://github.com/coveo/ui-kit/commits/b99864ad998e13d88bdd6ef7adf59be3abb783aa))

### Features

- **atomic, headless:** add numberOfValues property in automatic facet generator ([#3101](https://github.com/coveo/ui-kit/issues/3101)) ([8fcd1ed](https://github.com/coveo/ui-kit/commits/8fcd1edba96c2226ddc9fca6c3774e9842f3bca2))

## 2.26.1

### Bug Fixes

- **headless:** fixed ssr type inference ([#3098](https://github.com/coveo/ui-kit/issues/3098)) ([804af40](https://github.com/coveo/ui-kit/commits/804af40141ee0c3cc680ab1cc5a3a7ac4e62c155))

### Features

- **headless:** add categoryFacet/updateBasePath action ([#3077](https://github.com/coveo/ui-kit/issues/3077)) ([304b550](https://github.com/coveo/ui-kit/commits/304b55096b0a244dc05630e06e2399dff7eeeb89))
- **headless:** added defineResultList SSR controller ([#3099](https://github.com/coveo/ui-kit/issues/3099)) ([9fce780](https://github.com/coveo/ui-kit/commits/9fce7809eacb97387ba1b1523cbf678f949bdfef))

## 2.25.1

### Bug Fixes

- **atomic,headless:** add maximum value of 10 for 'desiredCount' ([#3089](https://github.com/coveo/ui-kit/issues/3089)) ([35bb410](https://github.com/coveo/ui-kit/commits/35bb4104eb9e31ec3e398f3b3fedc7ff714e4f9b))
- **headless:** make the generated answer interface extend from the controller interface ([#3085](https://github.com/coveo/ui-kit/issues/3085)) ([62b6709](https://github.com/coveo/ui-kit/commits/62b6709f8d363886883f26a7aa7d0b6c748437db))

### Performance Improvements

- **headless:** remove non-selected values in automatic facet request ([#3088](https://github.com/coveo/ui-kit/issues/3088)) ([acc2574](https://github.com/coveo/ui-kit/commits/acc257458b7607f27e7c5ca28e0419942527558c))

## 2.25.0

### Bug Fixes

- **headless:** back/forward on first selection of an automatic facet ([#3062](https://github.com/coveo/ui-kit/issues/3062)) ([4b69228](https://github.com/coveo/ui-kit/commits/4b692285332fe505ee7f3231d62ef6dd094e3996))

### Features

- scaffold initial headless sub-package for server-side rendering utils ([#3064](https://github.com/coveo/ui-kit/issues/3064)) ([c82d62c](https://github.com/coveo/ui-kit/commits/c82d62c568292f197f67c59df5608ae998b86c4d))

## 2.24.0

### Bug Fixes

- **test:** fix false positives from remove component assertion ([#3053](https://github.com/coveo/ui-kit/issues/3053)) ([23e5f0b](https://github.com/coveo/ui-kit/commits/23e5f0bf9a39cd6e7f704dcb66050ad1ac06fc50))

### Features

- **atomic, headless:** add breadbox support for automatic facets ([#3048](https://github.com/coveo/ui-kit/issues/3048)) ([1958cc6](https://github.com/coveo/ui-kit/commits/1958cc6e9ff8626f80b9f38ecd4514e15be6a4f9))
- **headless:** send clientId instead of visitorId in case assist ([#3067](https://github.com/coveo/ui-kit/issues/3067)) ([4370fdd](https://github.com/coveo/ui-kit/commits/4370fdd7fd77d31f9af1d5aeaa097a4eea6b2757))

## 2.23.0

### Bug Fixes

- **headless:** fixed analytics metadata for instant results search ([#3058](https://github.com/coveo/ui-kit/issues/3058)) ([8e6f33a](https://github.com/coveo/ui-kit/commits/8e6f33ac17e567c0a20699b482a6c291b1212314))
- **headless:** reset pagination when toggling automatic facet ([#3056](https://github.com/coveo/ui-kit/issues/3056)) ([2c3c4e4](https://github.com/coveo/ui-kit/commits/2c3c4e4c06df17b29a24faf797bfbc9869b0bb13))

### Features

- **headless:** add loadClickAnalyticsActions for PLP to fix interactive result ([#3049](https://github.com/coveo/ui-kit/issues/3049)) ([6f936ea](https://github.com/coveo/ui-kit/commits/6f936ea804f5251e919982b462f075ebbb80660b))
- **headless:** add url manager support for automatic facets ([#3033](https://github.com/coveo/ui-kit/issues/3033)) ([0e85aca](https://github.com/coveo/ui-kit/commits/0e85aca2123d0acf0b0b03f374008f1e0f6792a0))
- **headless:** breadcrumb manager facet exclusion ([#3043](https://github.com/coveo/ui-kit/issues/3043)) ([21d8259](https://github.com/coveo/ui-kit/commits/21d8259f37b9431c1c758a0bb68956d23cde1e5f))

## 2.22.0

### Bug Fixes

- **headless:** Issues when loading a collection from different pages in the HIP ([#3029](https://github.com/coveo/ui-kit/issues/3029)) ([18c7b86](https://github.com/coveo/ui-kit/commits/18c7b86547237d7d7e32e9c0754ef9b2f4b528dd))

### Features

- **atomic:** add the singular automatic facet component ([#3021](https://github.com/coveo/ui-kit/issues/3021)) ([ed45748](https://github.com/coveo/ui-kit/commits/ed4574841f8a130d6e78cfa80365f2129514f31c))
- **atomic:** added cursor effect and streamEnd event ([#3034](https://github.com/coveo/ui-kit/issues/3034)) ([9c5165d](https://github.com/coveo/ui-kit/commits/9c5165da35fe31ab685d64075fe95fe5339d5fab))
- **headless:** isUserActionView property added to the result interface ([#3017](https://github.com/coveo/ui-kit/issues/3017)) ([e796ab8](https://github.com/coveo/ui-kit/commits/e796ab8c12116fe2297d3487475a1397fd06ebbc))
- **headless:** support static filter value exclusion ([#3030](https://github.com/coveo/ui-kit/issues/3030)) ([1a6b08e](https://github.com/coveo/ui-kit/commits/1a6b08e222ec1b212328443cb53aa3b2caf8eb81))

## 2.21.0

### Bug Fixes

- **headless:** fix read-only error with facet descending order ([#3023](https://github.com/coveo/ui-kit/issues/3023)) ([aa89bf3](https://github.com/coveo/ui-kit/commits/aa89bf3a711ad6532c7f7767b43dfd99506e3deb))

### Features

- **atomic,headless:** support facet alphanumeric descending order ([#3011](https://github.com/coveo/ui-kit/issues/3011)) ([b572a0e](https://github.com/coveo/ui-kit/commits/b572a0e5ad7b55b0d3d57a46d67766effd6e18c9))
- **headless:** add support for automatic facets via the facet manager ([#3013](https://github.com/coveo/ui-kit/issues/3013)) ([6be6b4a](https://github.com/coveo/ui-kit/commits/6be6b4af2e5223d54ea3930be13443177990e509))

## 2.20.0

### Features

- **headless:** Add new insight analytics actions ([#2997](https://github.com/coveo/ui-kit/issues/2997)) ([b2d549e](https://github.com/coveo/ui-kit/commits/b2d549e70287b479bcc9caa8609624e827f45cfd))
- **headless:** added generated answer (Gen-Q&A) component ([#2995](https://github.com/coveo/ui-kit/issues/2995)) ([9e7c023](https://github.com/coveo/ui-kit/commits/9e7c023a07f46be07cd00326bf3efc23b14e6218))
- **headless:** support date range facet exclusion ([#2998](https://github.com/coveo/ui-kit/issues/2998)) ([5a5c1f4](https://github.com/coveo/ui-kit/commits/5a5c1f4b2cd89219cb080ab0cbeca649cb003f41))
- **headless:** support facet value exclusion for core facets ([#2989](https://github.com/coveo/ui-kit/issues/2989)) ([fbacc5e](https://github.com/coveo/ui-kit/commits/fbacc5e04bea4567e9ff42444dd14f5c7e528abe))

## 2.19.0

### Bug Fixes

- **headless:** add missing controllers for product listing facets ([#2983](https://github.com/coveo/ui-kit/issues/2983)) ([d8b9933](https://github.com/coveo/ui-kit/commits/d8b9933283cc431ec5a819f7edd5fef84757304e))
- **headless:** allow preloading state of non-default reducers ([#2972](https://github.com/coveo/ui-kit/issues/2972)) ([9652d51](https://github.com/coveo/ui-kit/commits/9652d517cb323f2f78f866201ab384e746267b36))
- **headless:** handle no question answer in insight api client ([#2979](https://github.com/coveo/ui-kit/issues/2979)) ([03a2fc5](https://github.com/coveo/ui-kit/commits/03a2fc5cf8d6462f927897ae0031b9d46664ca05))
- **headless:** prevent overriding queries from a different origin ([#2955](https://github.com/coveo/ui-kit/issues/2955)) ([0701f87](https://github.com/coveo/ui-kit/commits/0701f8751e13940a2aa8d6d8f99d99dd2ed3b284))
- **headless:** wrong type in product listing interactive result ([#2980](https://github.com/coveo/ui-kit/issues/2980)) ([693ce4e](https://github.com/coveo/ui-kit/commits/693ce4edfa0ad9248a0edb60ccb89cf53dc88815))

### Features

- add missing exports for headless/product-listing ([#2975](https://github.com/coveo/ui-kit/issues/2975)) ([170638b](https://github.com/coveo/ui-kit/commits/170638bdd22492ea38bb29dbd4c968f0457d1a69))
- **atomic,headless:** support custom sort for facets ([#2960](https://github.com/coveo/ui-kit/issues/2960)) ([21e00f2](https://github.com/coveo/ui-kit/commits/21e00f286f49b1a8f9af9a5d12e21dae36ae8e54))

## 2.18.4

### Bug Fixes

- undefined error when checking mismatch with new endpoint url ([#2944](https://github.com/coveo/ui-kit/issues/2944)) ([70ff673](https://github.com/coveo/ui-kit/commits/70ff673733417c036ecfb58bd70435613e256103))

## 2.18.3

### Features

- **atomic:** support fallback for `atomic-result-image` ([#2915](https://github.com/coveo/ui-kit/issues/2915)) ([2620f18](https://github.com/coveo/ui-kit/commits/2620f18cde02c7eb9ba5b31e2fb4042fa63ed0ad))
- **headless, folding:** Adapted the headless folded result list controller to support insight use ([#2897](https://github.com/coveo/ui-kit/issues/2897)) ([47028ee](https://github.com/coveo/ui-kit/commits/47028ee41972c4ec545266e6011dcc1d0220bef8))

## 2.17.1

### Features

- **atomic:** added smart snippet components for insight panels ([#2908](https://github.com/coveo/ui-kit/issues/2908)) ([b63c79d](https://github.com/coveo/ui-kit/commits/b63c79d33e27d20428f10aaa6f6d93b95f1d8fe1))

# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

## [2.16.5](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.16.4...@coveo/headless@2.16.5) (2023-05-17)

### Bug Fixes

- **headless:** serialize and deserialize endInclusive parameters for range facets (numeric, dates) ([#2883](https://github.com/coveo/ui-kit/issues/2883)) ([ff411f0](https://github.com/coveo/ui-kit/commit/ff411f01157f32e68e62fa1a6a38e6f686cb900c))

## [2.16.4](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.16.3...@coveo/headless@2.16.4) (2023-05-11)

**Note:** Version bump only for package @coveo/headless

## [2.16.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.16.2...@coveo/headless@2.16.3) (2023-05-11)

**Note:** Version bump only for package @coveo/headless

## [2.16.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.16.1...@coveo/headless@2.16.2) (2023-05-09)

### Bug Fixes

- **atomic,headless:** fix support for exact phrase stemming in quickview ([#2860](https://github.com/coveo/ui-kit/issues/2860)) ([a8be9fd](https://github.com/coveo/ui-kit/commit/a8be9fd222bdf187729c55b7b2574f2d0eeb961b))

## [2.16.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.16.0...@coveo/headless@2.16.1) (2023-05-08)

**Note:** Version bump only for package @coveo/headless

# [2.16.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.15.0...@coveo/headless@2.16.0) (2023-05-04)

### Bug Fixes

- **atomic:** support limited version of quickview when sandbox allow-same-origin not present ([#2866](https://github.com/coveo/ui-kit/issues/2866)) ([83dd211](https://github.com/coveo/ui-kit/commit/83dd211932b325442086360524d5089067bcece5))

### Features

- **headless:** smart snippet questions list controller created for the insight use case ([#2823](https://github.com/coveo/ui-kit/issues/2823)) ([030ff0b](https://github.com/coveo/ui-kit/commit/030ff0b27efcf07f72eac986958562022df73f40))

# [2.15.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.14.3...@coveo/headless@2.15.0) (2023-04-27)

### Features

- **smart snippet:** add headless smart snippet support for insight engine ([#2836](https://github.com/coveo/ui-kit/issues/2836)) ([95257b0](https://github.com/coveo/ui-kit/commit/95257b068cceec85ce03855af83a393aeda4350d))

## [2.14.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.14.2...@coveo/headless@2.14.3) (2023-04-27)

**Note:** Version bump only for package @coveo/headless

## [2.14.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.14.1...@coveo/headless@2.14.2) (2023-04-27)

**Note:** Version bump only for package @coveo/headless

## [2.14.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.14.0...@coveo/headless@2.14.1) (2023-04-26)

**Note:** Version bump only for package @coveo/headless

# [2.14.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.13.1...@coveo/headless@2.14.0) (2023-04-25)

### Features

- **organizationendpoints:** support organization endpoints for hosted-pages components ([#2838](https://github.com/coveo/ui-kit/issues/2838)) ([e0b73f1](https://github.com/coveo/ui-kit/commit/e0b73f16af1a4e794a49621a9e856cad95169cae))

## [2.13.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.13.0...@coveo/headless@2.13.1) (2023-04-24)

**Note:** Version bump only for package @coveo/headless

# [2.13.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.12.1...@coveo/headless@2.13.0) (2023-04-18)

### Features

- **headless:** include the loadgenericanalyticsactions action loader in the case assist & insight headless bundle ([#2835](https://github.com/coveo/ui-kit/issues/2835)) ([aa06d45](https://github.com/coveo/ui-kit/commit/aa06d45fad0b450e8adfd76790556265e1e85bd0))

## [2.12.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.12.0...@coveo/headless@2.12.1) (2023-04-14)

**Note:** Version bump only for package @coveo/headless

# [2.12.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.11.2...@coveo/headless@2.12.0) (2023-04-13)

### Features

- **headless:** create product listing analytics provider ([#2800](https://github.com/coveo/ui-kit/issues/2800)) ([b88b89f](https://github.com/coveo/ui-kit/commit/b88b89f92b44a3c1e52f199ba5ecee218076126e))

## [2.11.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.11.1...@coveo/headless@2.11.2) (2023-04-12)

### Bug Fixes

- **headless:** add warning on configuration mismatch between organizationId and organizationEndpoint ([#2824](https://github.com/coveo/ui-kit/issues/2824)) ([084c1c1](https://github.com/coveo/ui-kit/commit/084c1c16476f4de62f891c800e87ecc8162338ab))
- **headless:** reset preview content on `fetchMoreResults` and `fetchPage` ([#2812](https://github.com/coveo/ui-kit/issues/2812)) ([b15f02d](https://github.com/coveo/ui-kit/commit/b15f02d85b967e2b2a9c5a271e8f5b8db3088c56))

## [2.11.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.11.0...@coveo/headless@2.11.1) (2023-04-12)

### Bug Fixes

- **headless:** export missing action loaders from product-listing ([#2803](https://github.com/coveo/ui-kit/issues/2803) ([bc1badd](https://github.com/coveo/ui-kit/commit/bc1badd8b1ff067bf9d3615fd6ea72c0d035197e))

# [2.11.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.10.1...@coveo/headless@2.11.0) (2023-04-03)

### Features

- **headless,atomic:** add organizationEndpoints configuration option for headless ([#2799](https://github.com/coveo/ui-kit/issues/2799)) ([c868d6d](https://github.com/coveo/ui-kit/commit/c868d6d529b51713318ae6839285610c6136f793))

## [2.10.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.10.0...@coveo/headless@2.10.1) (2023-03-22)

**Note:** Version bump only for package @coveo/headless

# [2.10.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.9.0...@coveo/headless@2.10.0) (2023-03-15)

### Features

- add interactiveResult controller for ProductListingEngine ([#2768](https://github.com/coveo/ui-kit/issues/2768)) ([991a670](https://github.com/coveo/ui-kit/commit/991a6701727dd5bf4cc7eb21f923af0de4201d4f))

# [2.9.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.8.11...@coveo/headless@2.9.0) (2023-03-14)

### Bug Fixes

- **headless:** when a tab is selected, the pagination resets to 1 ([#2757](https://github.com/coveo/ui-kit/issues/2757)) ([b93211c](https://github.com/coveo/ui-kit/commit/b93211c7d899e86c609807b2d73b64db62043941))

### Features

- **headless:** typo in contribution guide ([#2776](https://github.com/coveo/ui-kit/issues/2776)) ([ae0a39c](https://github.com/coveo/ui-kit/commit/ae0a39c79ac255a95f6e4e3ae24a4c5f54677097))

## [2.8.11](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.8.10...@coveo/headless@2.8.11) (2023-03-10)

**Note:** Version bump only for package @coveo/headless

## [2.8.10](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.8.9...@coveo/headless@2.8.10) (2023-02-28)

### Bug Fixes

- **headless:** fixed tab set restore on history change ([#2747](https://github.com/coveo/ui-kit/issues/2747)) ([5de405c](https://github.com/coveo/ui-kit/commit/5de405c09ecc8619527f1e28dfb13d88a33814f3))

## [2.8.9](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.8.8...@coveo/headless@2.8.9) (2023-02-22)

**Note:** Version bump only for package @coveo/headless

## [2.8.8](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.8.7...@coveo/headless@2.8.8) (2023-02-22)

### Bug Fixes

- **atomic,headless:** fix analytics for number of results and results array ([#2738](https://github.com/coveo/ui-kit/issues/2738)) ([b870c41](https://github.com/coveo/ui-kit/commit/b870c4119a2a3b6c89ff5a4c046f9c7b66e1a08e))

## [2.8.7](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.8.6...@coveo/headless@2.8.7) (2023-02-20)

**Note:** Version bump only for package @coveo/headless

## [2.8.6](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.8.5...@coveo/headless@2.8.6) (2023-02-15)

**Note:** Version bump only for package @coveo/headless

## [2.8.5](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.8.4...@coveo/headless@2.8.5) (2023-02-09)

### Bug Fixes

- **headless:** remove facetSearch analytics ([#2720](https://github.com/coveo/ui-kit/issues/2720)) ([22a1b8b](https://github.com/coveo/ui-kit/commit/22a1b8bdeecf4214247c65cdab3d7f9a5d3dca58))

## [2.8.4](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.8.3...@coveo/headless@2.8.4) (2023-02-08)

### Bug Fixes

- **headless:** provide proper instant results query for analytics ([#2719](https://github.com/coveo/ui-kit/issues/2719)) ([d40668f](https://github.com/coveo/ui-kit/commit/d40668fb1cedb5805001aaa331a0ac1991885cc5))

## [2.8.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.8.2...@coveo/headless@2.8.3) (2023-02-06)

### Bug Fixes

- **atomic,headless:** update history with replaceState (before search) or pushState (after search) & validate tab values ([#2704](https://github.com/coveo/ui-kit/issues/2704)) ([5ae1115](https://github.com/coveo/ui-kit/commit/5ae1115abfc60fe198f55c8474786373d5e13f92))

## [2.8.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.8.1...@coveo/headless@2.8.2) (2023-02-06)

**Note:** Version bump only for package @coveo/headless

## [2.8.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.8.0...@coveo/headless@2.8.1) (2023-02-02)

### Bug Fixes

- **atomic,headless:** log proper search ID with instant results ([#2709](https://github.com/coveo/ui-kit/issues/2709)) ([3fb2015](https://github.com/coveo/ui-kit/commit/3fb20151d9f2c77f8aac7dee8f4a5e3aefc54d73))

# [2.8.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.7.1...@coveo/headless@2.8.0) (2023-02-01)

### Features

- **headless:** add instant results analytics ([#2703](https://github.com/coveo/ui-kit/issues/2703)) ([b90648f](https://github.com/coveo/ui-kit/commit/b90648fae90c24af71459afd8622f05587012474))

## [2.7.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.7.0...@coveo/headless@2.7.1) (2023-01-25)

**Note:** Version bump only for package @coveo/headless

# [2.7.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.6.1...@coveo/headless@2.7.0) (2023-01-23)

### Features

- **headless:** add quickview pagination mechanism to headless ([#2660](https://github.com/coveo/ui-kit/issues/2660)) ([51bb2ed](https://github.com/coveo/ui-kit/commit/51bb2ed87a5b0d2d269c3193d896f9fe2e2a0386))

## [2.6.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.6.0...@coveo/headless@2.6.1) (2023-01-16)

### Bug Fixes

- **headless:** allowed empty string for query pipeline ([#2659](https://github.com/coveo/ui-kit/issues/2659)) ([d1ea78d](https://github.com/coveo/ui-kit/commit/d1ea78d36c323cc2a6b343cb117a90fd2c4aaf3b))

# [2.6.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.5.0...@coveo/headless@2.6.0) (2023-01-13)

### Bug Fixes

- **headless,atomic,atomic-react,atomic-angular,quantic:** made query pipeline update with jwt tokens ([#2650](https://github.com/coveo/ui-kit/issues/2650)) ([1498706](https://github.com/coveo/ui-kit/commit/149870620f90c488f666b128ba659fdf09a34765))

### Features

- **headless:** reset preview content on new query ([#2657](https://github.com/coveo/ui-kit/issues/2657)) ([8daf76d](https://github.com/coveo/ui-kit/commit/8daf76d82334639bc23a044aa6a5ed9b5be06d7f))

# [2.5.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.4.0...@coveo/headless@2.5.0) (2023-01-12)

### Features

- **atomic:** added query syntax support to search box ([#2647](https://github.com/coveo/ui-kit/issues/2647)) ([c4c96b8](https://github.com/coveo/ui-kit/commit/c4c96b83136dd4b9a4cd34d613ec2b0737673e1b))

# [2.4.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.3.1...@coveo/headless@2.4.0) (2023-01-11)

### Features

- **atomic:** implement quickview pagination/navigation/keyword hit ([#2623](https://github.com/coveo/ui-kit/issues/2623)) ([c5ec5e1](https://github.com/coveo/ui-kit/commit/c5ec5e10e37ce3a9b4a0c6ac3220a57d6242c7a8))
- **headless:** updated insight result template detail type ([#2636](https://github.com/coveo/ui-kit/issues/2636)) ([9ec0bc8](https://github.com/coveo/ui-kit/commit/9ec0bc8bf6326960b35689d79e5974915ce512c0))

## [2.3.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.3.0...@coveo/headless@2.3.1) (2023-01-09)

**Note:** Version bump only for package @coveo/headless

# [2.3.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.2.0...@coveo/headless@2.3.0) (2023-01-05)

### Features

- **headless:** insight quickview using proper endpoint ([#2631](https://github.com/coveo/ui-kit/issues/2631)) ([9bb8ff9](https://github.com/coveo/ui-kit/commit/9bb8ff9a849b3d131f6f98b9d45cadf8cfceb2e3))

# [2.2.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.1.0...@coveo/headless@2.2.0) (2023-01-05)

### Bug Fixes

- **headless:** improve escape highlight function ([#2630](https://github.com/coveo/ui-kit/issues/2630)) ([c12d373](https://github.com/coveo/ui-kit/commit/c12d37371416ccd001bc67a7158de02952becf4b))

### Features

- **headless:** add support for attached results feature ([#2605](https://github.com/coveo/ui-kit/issues/2605)) ([9a7b2fb](https://github.com/coveo/ui-kit/commit/9a7b2fbe9c50762b581cc360d55f164b24103251))

# [2.1.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.0.1...@coveo/headless@2.1.0) (2022-12-16)

### Features

- **headless:** dispatch-able actions added to send attach to case analytics ([#2609](https://github.com/coveo/ui-kit/issues/2609)) ([151f405](https://github.com/coveo/ui-kit/commit/151f4050716eb6c3bc06e117b59e6d7d668ce00a))

## [2.0.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@2.0.0...@coveo/headless@2.0.1) (2022-12-15)

### Bug Fixes

- fixed v2 dependency linking ([#2614](https://github.com/coveo/ui-kit/issues/2614)) ([e9d8762](https://github.com/coveo/ui-kit/commit/e9d87627d21cf91dc258414f69e4cb5c13de39c3))

# [2.0.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.114.0...@coveo/headless@2.0.0) (2022-12-14)

### Bug Fixes

- **headless:** made result template manager throw errors instead of logging errors ([#2518](https://github.com/coveo/ui-kit/issues/2518)) ([5d54709](https://github.com/coveo/ui-kit/commit/5d547095c68615120a4b087b3c993c111b3d6169))
- **headless:** made trigger notify and execute events plural ([#2533](https://github.com/coveo/ui-kit/issues/2533)) ([dee24ad](https://github.com/coveo/ui-kit/commit/dee24ad9fc911e34111eb994c6b364d72a20b68f))
- **headless:** modify delimiting character for facet in url manager ([#2545](https://github.com/coveo/ui-kit/issues/2545)) ([9f43709](https://github.com/coveo/ui-kit/commit/9f437099b31c055c5181463eb1954b923a74f023))
- **headless:** add actionCause and customData to missing /v2 calls ([#2572](https://github.com/coveo/ui-kit/issues/2572)) ([130e94c](https://github.com/coveo/ui-kit/commit/130e94cede829f4417f86364de188e418480b083))
- **headless:** use new preparable analytics ([#2604](https://github.com/coveo/ui-kit/pull/2604)) ([4349fb9](https://github.com/coveo/ui-kit/commit/4349fb9169768b243a5753488a25d34216de1591))

### Features

- **headless:** added platform-specific origins to requests ([#2472](https://github.com/coveo/ui-kit/issues/2472)) ([88d2f11](https://github.com/coveo/ui-kit/commit/88d2f111f0bfd846b93b051b176dfc59a19d1a76))
- **headless:** added actionCause and customData to /v2 analytics object ([#2490](https://github.com/coveo/ui-kit/issues/2490)) ([2e2963d](https://github.com/coveo/ui-kit/commit/2e2963d287b6524f8f62ec79927d10e0c0190f71))
- **headless:** refactored field suggestion options ([#2581](https://github.com/coveo/ui-kit/issues/2581)) ([4a5577e](https://github.com/coveo/ui-kit/commit/4a5577ec78461a1456c81a43385be34f6546b0fc))

# [1.114.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.113.0...@coveo/headless@1.114.0) (2022-12-13)

### Features

- **headless:** add src to use quickview in iframe ([#2597](https://github.com/coveo/ui-kit/issues/2597)) ([faca366](https://github.com/coveo/ui-kit/commit/faca3665bcf6109ac237db977b8b4918360428bf))

# [1.113.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.112.0...@coveo/headless@1.113.0) (2022-12-09)

### Features

- **headless:** tab query parameter added to the insight search query ([#2599](https://github.com/coveo/ui-kit/issues/2599)) ([1347597](https://github.com/coveo/ui-kit/commit/1347597d9a41be3d87ff6df0fd293f516022d5db))

# [1.112.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.111.5...@coveo/headless@1.112.0) (2022-12-01)

### Features

- **headless:** New action creator added to logCopyToClipboard analytics ([#2573](https://github.com/coveo/ui-kit/issues/2573)) ([33473e1](https://github.com/coveo/ui-kit/commit/33473e198523b3a32a4d592ab2a732195e4c03d4))

## [1.111.5](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.111.4...@coveo/headless@1.111.5) (2022-11-30)

### Bug Fixes

- **headless:** disabled analytics when doNotTrack is on ([#2574](https://github.com/coveo/ui-kit/issues/2574)) ([8f6ebea](https://github.com/coveo/ui-kit/commit/8f6ebea6f55d89b66d7bd1a06c16118877b0993a))

## [1.111.4](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.111.3...@coveo/headless@1.111.4) (2022-11-28)

**Note:** Version bump only for package @coveo/headless

## [1.111.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.111.2...@coveo/headless@1.111.3) (2022-11-24)

**Note:** Version bump only for package @coveo/headless

## [1.111.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.111.1...@coveo/headless@1.111.2) (2022-11-22)

### Bug Fixes

- **headless:** made updating results per page update folded collections ([#2555](https://github.com/coveo/ui-kit/issues/2555)) ([c5ed500](https://github.com/coveo/ui-kit/commit/c5ed50049c3e9298a4bb11984a08199630bcff28))

## [1.111.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.111.0...@coveo/headless@1.111.1) (2022-11-10)

**Note:** Version bump only for package @coveo/headless

# [1.111.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.110.4...@coveo/headless@1.111.0) (2022-11-10)

### Features

- **headless:** added insight query suggest support ([#2536](https://github.com/coveo/ui-kit/issues/2536)) ([01f936b](https://github.com/coveo/ui-kit/commit/01f936bc214edf7bd724f241b18ecfb3148b8108))

## [1.110.4](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.110.3...@coveo/headless@1.110.4) (2022-11-08)

### Bug Fixes

- **headless:** folding cq should support spaces ([#2527](https://github.com/coveo/ui-kit/issues/2527)) ([28d0392](https://github.com/coveo/ui-kit/commit/28d0392a8fae5a97dd53aa70215e061605f61dfc))

## [1.110.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.110.2...@coveo/headless@1.110.3) (2022-11-04)

**Note:** Version bump only for package @coveo/headless

## [1.110.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.110.1...@coveo/headless@1.110.2) (2022-11-02)

### Bug Fixes

- **headless:** Case Metadata added to the payload of logDocumentOpen action ([#2522](https://github.com/coveo/ui-kit/issues/2522)) ([cd284f7](https://github.com/coveo/ui-kit/commit/cd284f7314c647712ddb274b817245ca1f34652d))

## [1.110.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.110.0...@coveo/headless@1.110.1) (2022-11-01)

### Bug Fixes

- **headless:** removed flag and renamed attribute ([#2526](https://github.com/coveo/ui-kit/issues/2526)) ([3f71dab](https://github.com/coveo/ui-kit/commit/3f71dab2edf1d25e0e43ee01443777179d86ce7b))

# [1.110.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.109.1...@coveo/headless@1.110.0) (2022-10-31)

### Features

- **headless:** updated insight interface with facet type ([#2519](https://github.com/coveo/ui-kit/issues/2519)) ([b9ca9ff](https://github.com/coveo/ui-kit/commit/b9ca9ff0d7698cb51d8da425d13d49ed0892f88e))

## [1.109.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.109.0...@coveo/headless@1.109.1) (2022-10-28)

### Bug Fixes

- **headless:** extract answerQuestion from ever changing response ([#2507](https://github.com/coveo/ui-kit/issues/2507)) ([164e4e2](https://github.com/coveo/ui-kit/commit/164e4e21f24573562b0b4de8d4e8530577350ca3))
- **headless:** instant results should disable abort warning ([#2512](https://github.com/coveo/ui-kit/issues/2512)) ([22fd8b1](https://github.com/coveo/ui-kit/commit/22fd8b1c205f22fc6855248a77abb9fcab7db3ac))
- **headless:** made category field suggestions not inherit the search context ([#2514](https://github.com/coveo/ui-kit/issues/2514)) ([9197fd5](https://github.com/coveo/ui-kit/commit/9197fd53b9d7621267c5d837bf9667d383f4f31d))
- **headless:** made field suggestions not inherit the search context ([#2508](https://github.com/coveo/ui-kit/issues/2508)) ([a49da55](https://github.com/coveo/ui-kit/commit/a49da55fc796c91678388029a372d44d6edbe23e))

# [1.109.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.108.0...@coveo/headless@1.109.0) (2022-10-18)

### Features

- **atomic:** add pagination to recommendations ([#2499](https://github.com/coveo/ui-kit/issues/2499)) ([4569412](https://github.com/coveo/ui-kit/commit/45694121bf252e7aa59dab7d0acb5d27a8423b55))

# [1.108.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.107.0...@coveo/headless@1.108.0) (2022-10-11)

### Features

- **atomic,headless:** use different InteractiveResult per engine/interface ([#2494](https://github.com/coveo/ui-kit/issues/2494)) ([ce4ab2b](https://github.com/coveo/ui-kit/commit/ce4ab2ba182ecaecda8a0f4e98d208827859fed4))

# [1.107.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.106.0...@coveo/headless@1.107.0) (2022-10-06)

### Features

- **atomic,headless:** add rec result & template components, add missing rec state, add recommendations list styling & layout ([#2484](https://github.com/coveo/ui-kit/issues/2484)) ([c3fb9eb](https://github.com/coveo/ui-kit/commit/c3fb9ebab3181da7b55a3c8152822455399fbfa1))

# [1.106.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.105.2...@coveo/headless@1.106.0) (2022-10-05)

### Features

- **atomic:** fields to include refactor ([#2480](https://github.com/coveo/ui-kit/issues/2480)) ([c86cd92](https://github.com/coveo/ui-kit/commit/c86cd92d6b93feb3ab6f10e10d3ecb9fbe3c64e9))

## [1.105.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.105.1...@coveo/headless@1.105.2) (2022-09-22)

### Bug Fixes

- **headless:** Handle product listings range facets responses ([#2459](https://github.com/coveo/ui-kit/issues/2459)) ([629f95e](https://github.com/coveo/ui-kit/commit/629f95e222a14812234fbf1f9ec2fe6eb4b7a456))

## [1.105.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.105.0...@coveo/headless@1.105.1) (2022-09-21)

### Bug Fixes

- **headless:** fixed didYoumean auto correction originalQuery ([#2461](https://github.com/coveo/ui-kit/issues/2461)) ([9e847ad](https://github.com/coveo/ui-kit/commit/9e847ad85f5caa5917e21b3774b0211c96ee0252))

# [1.105.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.104.2...@coveo/headless@1.105.0) (2022-09-20)

### Features

- **headless:** send the case metadata in the payload of all the insight analytics events ([#2449](https://github.com/coveo/ui-kit/issues/2449)) ([a43f86a](https://github.com/coveo/ui-kit/commit/a43f86adb390ba78b7ae461624531d2a4e1d255e))

## [1.104.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.104.1...@coveo/headless@1.104.2) (2022-09-19)

### Bug Fixes

- **headless:** made facet conditions manager initializable before facets ([#2446](https://github.com/coveo/ui-kit/issues/2446)) ([f5d0f20](https://github.com/coveo/ui-kit/commit/f5d0f2031538495e363d55ce17dceb015f1598b5))

## [1.104.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.104.0...@coveo/headless@1.104.1) (2022-09-16)

### Bug Fixes

- **headless:** insightSearchBox controller updated to use the correct analytics action when performing a search ([#2435](https://github.com/coveo/ui-kit/issues/2435)) ([c08776d](https://github.com/coveo/ui-kit/commit/c08776d38b02ea5f292d9e2f5f8d93d8b7ac81f9))

# [1.104.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.103.6...@coveo/headless@1.104.0) (2022-09-16)

### Features

- **headless:** Case Id and Case Number added to the case context state ([#2442](https://github.com/coveo/ui-kit/issues/2442)) ([4768378](https://github.com/coveo/ui-kit/commit/4768378721420c876c85185baa8da0036f2e4fbb))

## [1.103.6](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.103.5...@coveo/headless@1.103.6) (2022-09-16)

### Bug Fixes

- **headless:** insightFacet and insightDateFacet controllers set to use the correct analytics actions ([#2434](https://github.com/coveo/ui-kit/issues/2434)) ([6234ace](https://github.com/coveo/ui-kit/commit/6234acee8fba53fff75868459fce17004640e54c))

## [1.103.5](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.103.4...@coveo/headless@1.103.5) (2022-09-15)

### Bug Fixes

- **headless:** added smart snippet inline link analytics ([#2416](https://github.com/coveo/ui-kit/issues/2416)) ([99e5369](https://github.com/coveo/ui-kit/commit/99e5369032c0c35f0e5b57d373afe3c0ceda3e0e))

## [1.103.4](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.103.3...@coveo/headless@1.103.4) (2022-09-14)

### Bug Fixes

- **headless:** log search box submit + custom event on query trigger modification ([#2404](https://github.com/coveo/ui-kit/issues/2404)) ([35dd953](https://github.com/coveo/ui-kit/commit/35dd953735f0f9d5f7c9e7f2c801d4eeaee7d98b))

## [1.103.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.103.2...@coveo/headless@1.103.3) (2022-09-09)

### Bug Fixes

- **headless:** refactor query trigger and search actions to better support undo feature ([#2389](https://github.com/coveo/ui-kit/issues/2389)) ([8433ad5](https://github.com/coveo/ui-kit/commit/8433ad51c4836a5a23630430d72e752eee3dacf7))

## [1.103.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.103.1...@coveo/headless@1.103.2) (2022-09-07)

**Note:** Version bump only for package @coveo/headless

## [1.103.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.103.0...@coveo/headless@1.103.1) (2022-09-06)

**Note:** Version bump only for package @coveo/headless

# [1.103.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.102.0...@coveo/headless@1.103.0) (2022-09-02)

### Features

- **headless:** added insight use case to ref doc ([#2277](https://github.com/coveo/ui-kit/issues/2277)) ([6e3c76d](https://github.com/coveo/ui-kit/commit/6e3c76da84d83560dcbbd47942bb7a52d12ecfde))

# [1.102.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.101.2...@coveo/headless@1.102.0) (2022-08-24)

### Features

- **atomic,headless:** add query error support for insight panel ([#2368](https://github.com/coveo/ui-kit/issues/2368)) ([cb808cb](https://github.com/coveo/ui-kit/commit/cb808cb6464b5f07a544192c49bde7a2f13f5abf))

## [1.101.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.101.1...@coveo/headless@1.101.2) (2022-08-24)

### Bug Fixes

- **atomic,headless:** fixed setRange on Firefox and Safari ([#2360](https://github.com/coveo/ui-kit/issues/2360)) ([d1c69db](https://github.com/coveo/ui-kit/commit/d1c69db216b392cb8874a49b463ea928eea58e27))

## [1.101.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.101.0...@coveo/headless@1.101.1) (2022-08-17)

### Bug Fixes

- **headless:** remove idle range when generateAutomaticRanges is true ([#2345](https://github.com/coveo/ui-kit/issues/2345)) ([b28f3bf](https://github.com/coveo/ui-kit/commit/b28f3bfe582ea8b7eee5f67c67fb7d70ce898c5b))

# [1.101.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.100.0...@coveo/headless@1.101.0) (2022-08-16)

### Bug Fixes

- **headless:** prevent undefined enableQuerySyntax value to be added to the params manager ([#2343](https://github.com/coveo/ui-kit/issues/2343)) ([1e1f265](https://github.com/coveo/ui-kit/commit/1e1f265fbf4c01fc56b3029eda12b2baaad510d4))

### Features

- **atomic,headless:** deselect facets with hasBreadcrumbs=false on new query ([#2342](https://github.com/coveo/ui-kit/issues/2342)) ([fb90264](https://github.com/coveo/ui-kit/commit/fb902644864daa271c8ddc70cb6260e6fba401f9))

# [1.100.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.99.0...@coveo/headless@1.100.0) (2022-08-16)

### Features

- **headless:** added undo method to query trigger ([#2332](https://github.com/coveo/ui-kit/issues/2332)) ([f3f8782](https://github.com/coveo/ui-kit/commit/f3f8782a1c2a2e2f99a3208c78e8daaeb46110a8))

# [1.99.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.98.0...@coveo/headless@1.99.0) (2022-08-15)

### Bug Fixes

- **headless:** allow for negative score for QRE weights ([#2297](https://github.com/coveo/ui-kit/issues/2297)) ([22e496c](https://github.com/coveo/ui-kit/commit/22e496c58bdf711d0388fed24b10cbdc49b1d545))
- **headless:** fixed query trigger `wasQueryModified` and `listener` ([#2313](https://github.com/coveo/ui-kit/issues/2313)) ([36ab335](https://github.com/coveo/ui-kit/commit/36ab3355dfe79da6b4eb56114603e854c233ca75))

### Features

- **atomic,headless:** add atomic-insight-timeframe-facet ([#2292](https://github.com/coveo/ui-kit/issues/2292)) ([e3710f5](https://github.com/coveo/ui-kit/commit/e3710f541e51533687b6de7809ba9b6e187bba75)), closes [#2278](https://github.com/coveo/ui-kit/issues/2278)
- **headless:** add fieldsToInclude to insight search request ([#2294](https://github.com/coveo/ui-kit/issues/2294)) ([a713cb1](https://github.com/coveo/ui-kit/commit/a713cb155e7160e65520e0d9195f2bbf76cc9325))

# [1.98.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.97.0...@coveo/headless@1.98.0) (2022-08-08)

### Bug Fixes

- **atomic,headless:** fix atomic pager size overflow + headless page fraction ([#2289](https://github.com/coveo/ui-kit/issues/2289)) ([a0b01d3](https://github.com/coveo/ui-kit/commit/a0b01d313dd40e1c388ddc5ca711d6a588c007a4))
- **headless:** respect index limits when reaching max page ([#2279](https://github.com/coveo/ui-kit/issues/2279)) ([2f36e73](https://github.com/coveo/ui-kit/commit/2f36e73b7230892dcfdb94336502dbcd911adbef))

### Features

- **atomic,headless:** add atomic insight facet component ([#2272](https://github.com/coveo/ui-kit/issues/2272)) ([e1a275e](https://github.com/coveo/ui-kit/commit/e1a275efecc425e27a2922654d71b461ac5ca723)), closes [#2278](https://github.com/coveo/ui-kit/issues/2278)
- **atomic,headless:** add clearFilters option on search box ([#2285](https://github.com/coveo/ui-kit/issues/2285)) ([3300e97](https://github.com/coveo/ui-kit/commit/3300e97f89b7e29c7f01f85514f60c2bb176e4d4))
- **atomic,headless:** add insight numeric facet ([#2290](https://github.com/coveo/ui-kit/issues/2290)) ([195ff75](https://github.com/coveo/ui-kit/commit/195ff75e0e2e2223cc28ffa31fe9a07f930871eb)), closes [#2278](https://github.com/coveo/ui-kit/issues/2278)
- **atomic:** add leaf and node value part for category facet ([#2282](https://github.com/coveo/ui-kit/issues/2282)) ([1301a4a](https://github.com/coveo/ui-kit/commit/1301a4aab7a5a4c9b04fae87dedb52f764b23162))
- **headless:** log clicks for product recommendations ([#2287](https://github.com/coveo/ui-kit/issues/2287)) ([36336de](https://github.com/coveo/ui-kit/commit/36336de8c9a165a46c9824f0b87f18b015c546c8))
- **headless:** provide more details for request preprocessor ([#2265](https://github.com/coveo/ui-kit/issues/2265)) ([945675d](https://github.com/coveo/ui-kit/commit/945675dd1f917d1161d92b82916954c4e49b9efd))

# [1.97.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.96.1...@coveo/headless@1.97.0) (2022-08-02)

### Features

- **atomic:** add insight refine toggle and insight refine modal ([#2268](https://github.com/coveo/ui-kit/issues/2268)) ([d742a51](https://github.com/coveo/ui-kit/commit/d742a517dcb29d42a9d898a22a448b912f628811))

## [1.96.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.96.0...@coveo/headless@1.96.1) (2022-08-01)

### Bug Fixes

- **headless:** provide runtimeEnvironment for all Analytics Clients ([#2269](https://github.com/coveo/ui-kit/issues/2269)) ([27ea031](https://github.com/coveo/ui-kit/commit/27ea0313900e20b046e2c75250ba5c10debc111f))

# [1.96.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.95.0...@coveo/headless@1.96.0) (2022-07-28)

### Bug Fixes

- **headless:** Active tab added to the insight query request ([#2263](https://github.com/coveo/ui-kit/issues/2263)) ([13fe868](https://github.com/coveo/ui-kit/commit/13fe868ab8a91ac2fb67b5adcf1ee3bfa2c59161))

### Features

- **atomic,headless:** add result list and result template to insight ([#2197](https://github.com/coveo/ui-kit/issues/2197)) ([767b242](https://github.com/coveo/ui-kit/commit/767b24200e8fc43b64fb85075a97b574de5bc9ba))

# [1.95.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.94.0...@coveo/headless@1.95.0) (2022-07-28)

### Bug Fixes

- **headless:** exporting the missing pieces ([#2259](https://github.com/coveo/ui-kit/issues/2259)) ([f2da211](https://github.com/coveo/ui-kit/commit/f2da211de4ff71faf1312230085c59c115db20b5))

### Features

- **quantic:** update Quantic components to work with different engines ([#2239](https://github.com/coveo/ui-kit/issues/2239)) ([bd245a7](https://github.com/coveo/ui-kit/commit/bd245a7f18aa767c3369fc64f7fa9b3991adcc17))

# [1.94.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.93.0...@coveo/headless@1.94.0) (2022-07-27)

### Features

- **headless:** Refactor core and insight controllers ([#2215](https://github.com/coveo/ui-kit/issues/2215)) ([25fb657](https://github.com/coveo/ui-kit/commit/25fb657e43c725beb83a48a9e5fc8393a649c051))

# [1.93.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.92.0...@coveo/headless@1.93.0) (2022-07-25)

### Features

- **headless:** Add IP Tab controller ([#2200](https://github.com/coveo/ui-kit/issues/2200)) ([c6e531c](https://github.com/coveo/ui-kit/commit/c6e531c0313cefb70d78a7bc448f84025b88fd18))

# [1.92.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.91.0...@coveo/headless@1.92.0) (2022-07-25)

### Features

- **headless:** Add IP DidYouMean controller ([#2233](https://github.com/coveo/ui-kit/issues/2233)) ([4bd62e5](https://github.com/coveo/ui-kit/commit/4bd62e57e9edb8ad3e18758ad067072170991a8b))

# [1.91.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.90.0...@coveo/headless@1.91.0) (2022-07-25)

### Features

- **headless:** Add IP Search Parameters controller ([#2231](https://github.com/coveo/ui-kit/issues/2231)) ([07d9ab0](https://github.com/coveo/ui-kit/commit/07d9ab0de18cb6cfdc6f9bc0f73f43c720a1480a))

# [1.90.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.89.0...@coveo/headless@1.90.0) (2022-07-22)

### Features

- **headless:** new logContextChanged & logExpandToFullUI action added ([#2214](https://github.com/coveo/ui-kit/issues/2214)) ([620d4be](https://github.com/coveo/ui-kit/commit/620d4be5942b3f7419986fa19fdb5f61b3c0369c))

# [1.89.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.88.1...@coveo/headless@1.89.0) (2022-07-21)

### Features

- **headless:** Add IP Breadcrumb Manager ([#2224](https://github.com/coveo/ui-kit/issues/2224)) ([523959e](https://github.com/coveo/ui-kit/commit/523959e74ee946e4f3f9fb2196d39a08cff395b2))

## [1.88.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.88.0...@coveo/headless@1.88.1) (2022-07-15)

### Bug Fixes

- **headless:** clear analytics cookie as soon as analytics are disabled ([#2218](https://github.com/coveo/ui-kit/issues/2218)) ([637f832](https://github.com/coveo/ui-kit/commit/637f8323276ea40ce53d4b433e39271025562dad))

# [1.88.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.87.1...@coveo/headless@1.88.0) (2022-07-15)

### Features

- **atomic:** add support for search API A/B test feature ([#2212](https://github.com/coveo/ui-kit/issues/2212)) ([8072f68](https://github.com/coveo/ui-kit/commit/8072f68ffc42943b4d45016ae47ca49c9a120a7e))

## [1.87.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.87.0...@coveo/headless@1.87.1) (2022-07-14)

**Note:** Version bump only for package @coveo/headless

# [1.87.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.86.0...@coveo/headless@1.87.0) (2022-07-13)

### Features

- **headless:** clearAllBreadcrumbs only affects regular facets ([#2203](https://github.com/coveo/ui-kit/issues/2203)) ([7fdb44a](https://github.com/coveo/ui-kit/commit/7fdb44a0189cd60068442bf3ebf7cb5f512ccd6f))

# [1.86.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.85.1...@coveo/headless@1.86.0) (2022-07-12)

### Features

- **headless:** added sort controller ([#2204](https://github.com/coveo/ui-kit/issues/2204)) ([6c9167a](https://github.com/coveo/ui-kit/commit/6c9167ae0496207cebc2a11eb69a27bc3cb60dd6))

## [1.85.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.85.0...@coveo/headless@1.85.1) (2022-07-11)

### Bug Fixes

- **headless:** wrong payload interface for logClickEvent ([#2205](https://github.com/coveo/ui-kit/issues/2205)) ([b43be52](https://github.com/coveo/ui-kit/commit/b43be527ab2cde2e77621e76ef07509646cf81e7))

# [1.85.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.84.0...@coveo/headless@1.85.0) (2022-07-11)

### Bug Fixes

- **atomic,headless:** clear standalone search box state when redirecting ([#2195](https://github.com/coveo/ui-kit/issues/2195)) ([2a19960](https://github.com/coveo/ui-kit/commit/2a199600e9d177f4e9eaa63a41a73205ede25e6e))
- **headless:** properly support authentication query parameter to use with SAML ([#2176](https://github.com/coveo/ui-kit/issues/2176)) ([f2a8ccb](https://github.com/coveo/ui-kit/commit/f2a8ccb282362011ad603c3980f96cdb11f3c446))

### Features

- **headless:** added insight pager controller ([#2202](https://github.com/coveo/ui-kit/issues/2202)) ([3531c75](https://github.com/coveo/ui-kit/commit/3531c75ddc4c89472daf67cf38a91a63dd276b14))

# [1.84.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.83.0...@coveo/headless@1.84.0) (2022-07-08)

### Features

- **headless:** add insight numeric facet ([#2156](https://github.com/coveo/ui-kit/issues/2156)) ([5d52b73](https://github.com/coveo/ui-kit/commit/5d52b7307111423235d24bcab6fee43116d885b5))

# [1.83.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.82.0...@coveo/headless@1.83.0) (2022-07-08)

### Features

- **headless:** add insight date facet controller ([#2142](https://github.com/coveo/ui-kit/issues/2142)) ([44a30cb](https://github.com/coveo/ui-kit/commit/44a30cb65b6494574d0da8698dc4ed2166f3bbb0))

# [1.82.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.81.0...@coveo/headless@1.82.0) (2022-07-08)

### Features

- **headless:** add insight facet controller ([#2133](https://github.com/coveo/ui-kit/issues/2133)) ([4a40482](https://github.com/coveo/ui-kit/commit/4a40482486d8ced04933552e8ca632c8d8dd344e))

# [1.81.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.80.0...@coveo/headless@1.81.0) (2022-07-07)

### Features

- **atomic,headless:** add search box to insights ([#2188](https://github.com/coveo/ui-kit/issues/2188)) ([d0465f6](https://github.com/coveo/ui-kit/commit/d0465f6a8fff4028f70485d4e0349840a34b6ed7))

# [1.80.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.79.0...@coveo/headless@1.80.0) (2022-07-07)

### Features

- npm workspace migration ([#2180](https://github.com/coveo/ui-kit/issues/2180)) ([f3b6997](https://github.com/coveo/ui-kit/commit/f3b69977675837dbed5ebe1eb3cb7fb2c98305ea))

# [1.79.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.78.0...@coveo/headless@1.79.0) (2022-07-06)

### Features

- **headless:** Add insight CategoryFacet controller ([#2150](https://github.com/coveo/ui-kit/issues/2150)) ([eb677a7](https://github.com/coveo/ui-kit/commit/eb677a7fed78f5cc707f93e15f863d2a3a127321))
- **headless:** Add Insight QuerySummary ([#2181](https://github.com/coveo/ui-kit/issues/2181)) ([dcb2035](https://github.com/coveo/ui-kit/commit/dcb2035eee55adf96d5c6d80f6a9875672a812c6))

# [1.78.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.77.9...@coveo/headless@1.78.0) (2022-07-06)

### Features

- **headless:** Add analytics actions to insight-search ([#2147](https://github.com/coveo/ui-kit/issues/2147)) ([e5c72ad](https://github.com/coveo/ui-kit/commit/e5c72ad5c2073dd7ebeb3afc087246735c99a4e2))
- **headless:** add case context actions ([#2120](https://github.com/coveo/ui-kit/issues/2120)) ([925247b](https://github.com/coveo/ui-kit/commit/925247ba83eabbb0e4aa01ef04ae4cef92e23ba6))

## [1.77.9](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.77.8...@coveo/headless@1.77.9) (2022-07-05)

### Bug Fixes

- **atomic:** add explicit types for different types of store ([#2190](https://github.com/coveo/ui-kit/issues/2190)) ([16afb1e](https://github.com/coveo/ui-kit/commit/16afb1ea91a4b97ca5a34585b342dc6208dc9ed0))

## [1.77.8](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.77.7...@coveo/headless@1.77.8) (2022-07-05)

**Note:** Version bump only for package @coveo/headless

## [1.77.7](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.77.6...@coveo/headless@1.77.7) (2022-07-05)

### Bug Fixes

- **atomic:** revert aliases ([#2187](https://github.com/coveo/ui-kit/issues/2187)) ([702946a](https://github.com/coveo/ui-kit/commit/702946ae3de6f52370ab15bcee50d18e3f5b8fc2))

## [1.77.6](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.77.5...@coveo/headless@1.77.6) (2022-07-04)

### Bug Fixes

- **atomic:** add insight and case assist to headless files ([#2185](https://github.com/coveo/ui-kit/issues/2185)) ([6d85aca](https://github.com/coveo/ui-kit/commit/6d85acab276cbf845ab947d555cbe162bbb6c5c1))

## [1.77.5](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.77.4...@coveo/headless@1.77.5) (2022-06-30)

**Note:** Version bump only for package @coveo/headless

## [1.77.4](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.77.3...@coveo/headless@1.77.4) (2022-06-30)

**Note:** Version bump only for package @coveo/headless

## [1.77.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.77.2...@coveo/headless@1.77.3) (2022-06-30)

**Note:** Version bump only for package @coveo/headless

## [1.77.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.77.1...@coveo/headless@1.77.2) (2022-06-29)

**Note:** Version bump only for package @coveo/headless

## [1.77.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.77.0...@coveo/headless@1.77.1) (2022-06-29)

**Note:** Version bump only for package @coveo/headless

# [1.77.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.76.10...@coveo/headless@1.77.0) (2022-06-28)

### Features

- **atomic:** add functionality arrow button scroll ([#2130](https://github.com/coveo/ui-kit/issues/2130)) ([9b1b77b](https://github.com/coveo/ui-kit/commit/9b1b77be3bc17a8788acf272b3876f329ab4ecd7))

## [1.76.10](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.76.9...@coveo/headless@1.76.10) (2022-06-28)

### Bug Fixes

- make lockfiles part of the PR generated files ([#2167](https://github.com/coveo/ui-kit/issues/2167)) ([0b1d12a](https://github.com/coveo/ui-kit/commit/0b1d12a5f47879583ace719f0ebf03f0490499a5))

## [1.76.9](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.76.8...@coveo/headless@1.76.9) (2022-06-27)

**Note:** Version bump only for package @coveo/headless

## [1.76.8](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.76.7...@coveo/headless@1.76.8) (2022-06-27)

**Note:** Version bump only for package @coveo/headless

## [1.76.7](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.76.6...@coveo/headless@1.76.7) (2022-06-24)

### Bug Fixes

- **headless:** stop logging errors when user aborts request in instan… ([#2119](https://github.com/coveo/ui-kit/issues/2119)) ([c4a2394](https://github.com/coveo/ui-kit/commit/c4a239477ba0677185ecbbbc4e007b08cedcab96))

## [1.76.6](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.76.5...@coveo/headless@1.76.6) (2022-06-23)

**Note:** Version bump only for package @coveo/headless

## [1.76.5](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.76.4...@coveo/headless@1.76.5) (2022-06-22)

**Note:** Version bump only for package @coveo/headless

## [1.76.4](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.76.3...@coveo/headless@1.76.4) (2022-06-21)

### Bug Fixes

- **headless:** update recent queries only when query has results ([#2110](https://github.com/coveo/ui-kit/issues/2110)) ([623674b](https://github.com/coveo/ui-kit/commit/623674b6d64d0f03a129651fdfa859b570baff54))

## [1.76.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.76.2...@coveo/headless@1.76.3) (2022-06-21)

**Note:** Version bump only for package @coveo/headless

## [1.76.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.76.1...@coveo/headless@1.76.2) (2022-06-20)

**Note:** Version bump only for package @coveo/headless

## [1.76.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.76.0...@coveo/headless@1.76.1) (2022-06-20)

**Note:** Version bump only for package @coveo/headless

# [1.76.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.75.3...@coveo/headless@1.76.0) (2022-06-20)

### Features

- **headless:** add search box controller to the Insight use case ([#2087](https://github.com/coveo/ui-kit/issues/2087)) ([231aa62](https://github.com/coveo/ui-kit/commit/231aa6223434df5a185ea709041bd98fd21125ed))

## [1.75.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.75.2...@coveo/headless@1.75.3) (2022-06-20)

**Note:** Version bump only for package @coveo/headless

## [1.75.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.75.1...@coveo/headless@1.75.2) (2022-06-20)

**Note:** Version bump only for package @coveo/headless

## [1.75.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.75.0...@coveo/headless@1.75.1) (2022-06-17)

### Bug Fixes

- **headless:** prevent facetSearch from being sent in the search request ([#2115](https://github.com/coveo/ui-kit/issues/2115)) ([4776650](https://github.com/coveo/ui-kit/commit/4776650020cdc8f73c59c34914e3a345d680a3cc))

# [1.75.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.74.2...@coveo/headless@1.75.0) (2022-06-17)

### Features

- **headless:** add Insight controllers to support the result list ([#2076](https://github.com/coveo/ui-kit/issues/2076)) ([f3e945f](https://github.com/coveo/ui-kit/commit/f3e945fd617f1ad326893e1b0a8e232e38502c64))

## [1.74.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.74.1...@coveo/headless@1.74.2) (2022-06-17)

### Bug Fixes

- **headless:** disable linter error for fetchMoreResultsActionCreator ([#2109](https://github.com/coveo/ui-kit/issues/2109)) ([d2f0588](https://github.com/coveo/ui-kit/commit/d2f0588a57294a37444a012c5272ec9e5e696e7f))

## [1.74.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.74.0...@coveo/headless@1.74.1) (2022-06-16)

**Note:** Version bump only for package @coveo/headless

# [1.74.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.73.0...@coveo/headless@1.74.0) (2022-06-16)

### Features

- **atomic:** allow user to configure number of results in instant re… ([#2095](https://github.com/coveo/ui-kit/issues/2095)) ([e709c91](https://github.com/coveo/ui-kit/commit/e709c91745dc3d85d95d579f4624415a329d9cd3))

# [1.73.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.72.1...@coveo/headless@1.73.0) (2022-06-13)

### Bug Fixes

- commit package-lock files right when bumping, undo last bump & fix region ([#2074](https://github.com/coveo/ui-kit/issues/2074)) ([28ad872](https://github.com/coveo/ui-kit/commit/28ad872363d2b84711865cda0c6d61bba7354927))

### Features

- **atomic,headless:** add support for allowed values for specific facets ([#2075](https://github.com/coveo/ui-kit/issues/2075)) ([5ad9bf1](https://github.com/coveo/ui-kit/commit/5ad9bf165813d3cc9d882ef8178da74f90260203))

## [1.72.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.72.0...@coveo/headless@1.72.1) (2022-06-09)

**Note:** Version bump only for package @coveo/headless

# [1.72.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.71.0...@coveo/headless@1.72.0) (2022-06-09)

### Bug Fixes

- **headless:** restoreSearchParameters action deletes the unselected values of the standard facet ([#2054](https://github.com/coveo/ui-kit/issues/2054)) ([8fad395](https://github.com/coveo/ui-kit/commit/8fad39512e689b8d25b42d18931620939e930084))

### Features

- **atomic:** extract result list interface ([#2064](https://github.com/coveo/ui-kit/issues/2064)) ([4e0054d](https://github.com/coveo/ui-kit/commit/4e0054d4229fe594b8ab44954cf6941cf3745336))

# [1.71.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.70.1...@coveo/headless@1.71.0) (2022-06-08)

### Bug Fixes

- **atomic:** fix issue with changing panels while results load ([#2060](https://github.com/coveo/ui-kit/issues/2060)) ([d10a8e9](https://github.com/coveo/ui-kit/commit/d10a8e90d170bc23dda19b3dd59aa9bf70f61a70))

### Features

- **atomic,headless:** added custom default value for search parameters' numberOfResults ([#2058](https://github.com/coveo/ui-kit/issues/2058)) ([fd419a1](https://github.com/coveo/ui-kit/commit/fd419a1ae7d4606bd6772b231097f8ff85da18d7))

## [1.70.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.70.0...@coveo/headless@1.70.1) (2022-06-08)

### Bug Fixes

- **headless:** triggered notify-trigger subscriber when notifications are removed ([#2055](https://github.com/coveo/ui-kit/issues/2055)) ([8061479](https://github.com/coveo/ui-kit/commit/80614791c447451707bef8f52d78e9fb5de7c37e))

# [1.70.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.69.1...@coveo/headless@1.70.0) (2022-06-07)

### Bug Fixes

- **headless:** fix invalid number of results for recommendations ([#2052](https://github.com/coveo/ui-kit/issues/2052)) ([b46e50e](https://github.com/coveo/ui-kit/commit/b46e50e2e12d2e2db2cd4e4bec10efdcae7d3111))

### Features

- **atomic:** hide facets on "no results" & "error" status (search layout) ([#2053](https://github.com/coveo/ui-kit/issues/2053)) ([5d75cd2](https://github.com/coveo/ui-kit/commit/5d75cd2e6f73777b44dda0e20a5c01b001315e8b))

## [1.69.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.69.0...@coveo/headless@1.69.1) (2022-06-06)

### Bug Fixes

- **atomic:** made facet values focus when pressing show more/show less ([#2043](https://github.com/coveo/ui-kit/issues/2043)) ([1e77f3e](https://github.com/coveo/ui-kit/commit/1e77f3e8bbd23c97f240e11685fcabb5029bb50d))

# [1.69.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.68.1...@coveo/headless@1.69.0) (2022-06-06)

### Bug Fixes

- **headless:** exposed notify and execute triggers as arrays ([#2045](https://github.com/coveo/ui-kit/issues/2045)) ([6be5910](https://github.com/coveo/ui-kit/commit/6be59102c70766633a0423c0d78d37318397cc81))

### Features

- **headless:** add insight "get interface" action ([#2036](https://github.com/coveo/ui-kit/issues/2036)) ([942dfe8](https://github.com/coveo/ui-kit/commit/942dfe8d72de29ad4b2ac619dc2f9704148325d3))

## [1.68.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.68.0...@coveo/headless@1.68.1) (2022-06-03)

### Bug Fixes

- **atomic:** add getAnimations() check ([#2040](https://github.com/coveo/ui-kit/issues/2040)) ([47161a3](https://github.com/coveo/ui-kit/commit/47161a3ec2ef14b9c454a04bad6abbdd21f0ef0d))

# [1.68.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.67.1...@coveo/headless@1.68.0) (2022-06-02)

### Features

- **atomic:** change dayjs language when i18n language changes ([#2033](https://github.com/coveo/ui-kit/issues/2033)) ([f6093cd](https://github.com/coveo/ui-kit/commit/f6093cd9f575a26c821b7bf2698bdcf429871c12))

## [1.67.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.67.0...@coveo/headless@1.67.1) (2022-06-01)

### Bug Fixes

- **atomic,headless:** fix schema definition for foldedResultList controller ([#2038](https://github.com/coveo/ui-kit/issues/2038)) ([a058e11](https://github.com/coveo/ui-kit/commit/a058e1166fb2c5f0e4c219a61937d243053b8ad5))
- **headless:** fix highlighting to escape last part of the value ([#2039](https://github.com/coveo/ui-kit/issues/2039)) ([06ae2c8](https://github.com/coveo/ui-kit/commit/06ae2c83d249cd42e66b8d9b0095b74b142e94f2))
- **headless:** replace qa by stg ([#2046](https://github.com/coveo/ui-kit/issues/2046)) ([90ccce0](https://github.com/coveo/ui-kit/commit/90ccce0100140298ba94f72b949325bd7ebc7268))

# [1.67.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.66.3...@coveo/headless@1.67.0) (2022-05-30)

### Features

- **atomic:** add atomic-result-html component ([#2014](https://github.com/coveo/ui-kit/issues/2014)) ([ce1d9c2](https://github.com/coveo/ui-kit/commit/ce1d9c299b16d736730d9e7731f4bfa9c782a369))
- **headless:** add insight engine ([#2026](https://github.com/coveo/ui-kit/issues/2026)) ([aa79c31](https://github.com/coveo/ui-kit/commit/aa79c318226f4c297a4805d1d5f90444ab38c226))
- **headless:** add Insight Panel API client ([#1996](https://github.com/coveo/ui-kit/issues/1996)) ([e73652f](https://github.com/coveo/ui-kit/commit/e73652f4fede3e8e43801afa3cafb6f8c6fc3868))

## [1.66.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.66.2...@coveo/headless@1.66.3) (2022-05-25)

### Bug Fixes

- **headless:** add more defensive code for folding + handle parentResult in createCollections ([#1991](https://github.com/coveo/ui-kit/issues/1991)) ([05f3800](https://github.com/coveo/ui-kit/commit/05f3800077cc063ddf0583d34b94e588d8da80ad))

## [1.66.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.66.1...@coveo/headless@1.66.2) (2022-05-19)

### Bug Fixes

- **headless:** add dedicated context controller for recommendation & product-recommendations engines ([#1997](https://github.com/coveo/ui-kit/issues/1997)) ([ca90e63](https://github.com/coveo/ui-kit/commit/ca90e6311205ab330b88e48a9d6883c206440c5e))

## [1.66.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.66.0...@coveo/headless@1.66.1) (2022-05-18)

**Note:** Version bump only for package @coveo/headless

# [1.66.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.65.0...@coveo/headless@1.66.0) (2022-05-17)

### Features

- **headless:** add instant results to controller ([#1985](https://github.com/coveo/ui-kit/issues/1985)) ([593b56f](https://github.com/coveo/ui-kit/commit/593b56f89175ca84c1122209fe3d148c61228213))

# [1.65.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.64.0...@coveo/headless@1.65.0) (2022-05-13)

### Features

- **headless:** added smart snippet suggestions source click analytics ([#1983](https://github.com/coveo/ui-kit/issues/1983)) ([6240b06](https://github.com/coveo/ui-kit/commit/6240b067a12e9434d8b12a8358159157d28ce0fd))

# [1.64.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.63.1...@coveo/headless@1.64.0) (2022-05-11)

### Features

- **atomic,headless:** add more out of the box analytics configuration for atomic ([#1977](https://github.com/coveo/ui-kit/issues/1977)) ([7dff239](https://github.com/coveo/ui-kit/commit/7dff239d942140ef2f085e7aecbf21f1db039c8c))

## [1.63.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.63.0...@coveo/headless@1.63.1) (2022-05-09)

### Bug Fixes

- **headless,atomic:** added unique id to related question answers ([#1961](https://github.com/coveo/ui-kit/issues/1961)) ([fd1194e](https://github.com/coveo/ui-kit/commit/fd1194ea5346112198d8928e4e3578a498ce4dd2))
- **headless:** added missing actions to actions loaders ([#1969](https://github.com/coveo/ui-kit/issues/1969)) ([9982005](https://github.com/coveo/ui-kit/commit/9982005f1c0c6c0550036dde7c25f304d32ad0c8))

# [1.63.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.62.0...@coveo/headless@1.63.0) (2022-05-03)

### Bug Fixes

- **headless:** fix search ID generation for results-per-page controller ([#1956](https://github.com/coveo/ui-kit/issues/1956)) ([5d66e9a](https://github.com/coveo/ui-kit/commit/5d66e9a4660721ea55a65c2f05a9224c56b8e860))

### Features

- **atomic,headless:** added atomic-smart-snippet-suggestions ([#1954](https://github.com/coveo/ui-kit/issues/1954)) ([8d502ff](https://github.com/coveo/ui-kit/commit/8d502ff3ce7f89d6178c39f7dec42815162f4e87))
- **atomic:** added smart snippet feedback modal ([#1950](https://github.com/coveo/ui-kit/issues/1950)) ([3fd232f](https://github.com/coveo/ui-kit/commit/3fd232f9a72865df528813b49e4808e780d5c3c5))

# [1.62.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.61.1...@coveo/headless@1.62.0) (2022-04-28)

### Features

- **atomic,headless:** add analytics to the show more/show less button ([#1945](https://github.com/coveo/ui-kit/issues/1945)) ([be9c694](https://github.com/coveo/ui-kit/commit/be9c6940c279014cdffeeebd50723d6de01e979b))

## [1.61.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.61.0...@coveo/headless@1.61.1) (2022-04-26)

**Note:** Version bump only for package @coveo/headless

# [1.61.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.60.1...@coveo/headless@1.61.0) (2022-04-25)

### Features

- **headless:** add methods for finding results by id and by collection ([#1933](https://github.com/coveo/ui-kit/issues/1933)) ([80eb892](https://github.com/coveo/ui-kit/commit/80eb892c1e87da1f2c123091aff2df0bc2d43115))

## [1.60.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.60.0...@coveo/headless@1.60.1) (2022-04-22)

### Bug Fixes

- **headless:** rework pagination logic to reuse existing searchResponseId ([#1938](https://github.com/coveo/ui-kit/issues/1938)) ([8a1b299](https://github.com/coveo/ui-kit/commit/8a1b29932cd0ed9469754e1424687c68030832e8))
- **headless:** set root result as main result instead of collection p… ([#1936](https://github.com/coveo/ui-kit/issues/1936)) ([6d7c194](https://github.com/coveo/ui-kit/commit/6d7c1940bb628bbb813960654e27c97ac3df1b99))

# [1.60.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.59.0...@coveo/headless@1.60.0) (2022-04-19)

### Features

- **headless,atomic:** added smart snippet source analytics ([#1876](https://github.com/coveo/ui-kit/issues/1876)) ([8e7ec24](https://github.com/coveo/ui-kit/commit/8e7ec2490615b346aac692aa1c970a6d6b536a27))

# [1.59.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.58.0...@coveo/headless@1.59.0) (2022-04-13)

### Features

- **commerce:** add a context controller for the product listings engine ([#1917](https://github.com/coveo/ui-kit/issues/1917)) ([0c4083d](https://github.com/coveo/ui-kit/commit/0c4083da66fd05e8ee6f795b9a3978499b00accf))

# [1.58.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.57.0...@coveo/headless@1.58.0) (2022-04-07)

### Features

- **headless, quantic:** search hub added to payload of case assist analytics" ([#1884](https://github.com/coveo/ui-kit/issues/1884)) ([a135b71](https://github.com/coveo/ui-kit/commit/a135b71c5e11ea25a351b0aeda8fb8c7b586d871))

# [1.57.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.56.0...@coveo/headless@1.57.0) (2022-04-04)

### Features

- **headless:** stageName parameter added to loadCaseNextStage case assist event ([#1886](https://github.com/coveo/ui-kit/issues/1886)) ([9d3f030](https://github.com/coveo/ui-kit/commit/9d3f03033cb6e35c64877134f46d80dd2f066c25))

# [1.56.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.55.0...@coveo/headless@1.56.0) (2022-03-31)

### Features

- **headless:** added feedback modal logic & analytics ([#1843](https://github.com/coveo/ui-kit/issues/1843)) ([24efb0c](https://github.com/coveo/ui-kit/commit/24efb0ccf0c0619899a939d31f01720a580ab7fb))

# [1.55.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.54.4...@coveo/headless@1.55.0) (2022-03-31)

### Features

- **headless:** export SearchDefaultFieldsToInclude ([#1874](https://github.com/coveo/ui-kit/issues/1874)) ([11b5a11](https://github.com/coveo/ui-kit/commit/11b5a1140c8b96104bc6cb4bfa29ebc098485248))

## [1.54.4](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.54.3...@coveo/headless@1.54.4) (2022-03-29)

**Note:** Version bump only for package @coveo/headless

## [1.54.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.54.2...@coveo/headless@1.54.3) (2022-03-28)

**Note:** Version bump only for package @coveo/headless

## [1.54.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.54.1...@coveo/headless@1.54.2) (2022-03-28)

### Bug Fixes

- **headless:** made question answer reset its state when changed ([#1844](https://github.com/coveo/ui-kit/issues/1844)) ([8d13fa2](https://github.com/coveo/ui-kit/commit/8d13fa2f08da97223189d2eb0e06385e5bdb09eb))

## [1.54.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.54.0...@coveo/headless@1.54.1) (2022-03-25)

**Note:** Version bump only for package @coveo/headless

# [1.54.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.53.0...@coveo/headless@1.54.0) (2022-03-24)

### Features

- **headless:** add support for disjunctionQuery parameter ([#1845](https://github.com/coveo/ui-kit/issues/1845)) ([9301fa8](https://github.com/coveo/ui-kit/commit/9301fa807b5945da8330b2fb843e1513d35ddebb))

# [1.53.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.52.1...@coveo/headless@1.53.0) (2022-03-22)

### Features

- **headless:** add field suggestions controller ([#1842](https://github.com/coveo/ui-kit/issues/1842)) ([73adff0](https://github.com/coveo/ui-kit/commit/73adff0608234c700771098c0de670c6a603289c))

## [1.52.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.52.0...@coveo/headless@1.52.1) (2022-03-18)

### Bug Fixes

- **headless:** prevent empty query values in actionHistory ([#1837](https://github.com/coveo/ui-kit/issues/1837)) ([d264195](https://github.com/coveo/ui-kit/commit/d2641959dcc2f3692957d6a9bcc24b2d22c88319))

# [1.52.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.51.0...@coveo/headless@1.52.0) (2022-03-16)

### Bug Fixes

- **headless:** add actionsHistory to search request ([#1824](https://github.com/coveo/ui-kit/issues/1824)) ([1a4f3f8](https://github.com/coveo/ui-kit/commit/1a4f3f81befa1c342c9b4595a5aaa13c85864425))

### Features

- **headless:** added FacetConditionsManager ([#1792](https://github.com/coveo/ui-kit/issues/1792)) ([102d0db](https://github.com/coveo/ui-kit/commit/102d0db312896e457dfdd0adf32adb5f8d2815a1))

# [1.51.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.50.1...@coveo/headless@1.51.0) (2022-03-11)

### Features

- **headless:** add excerpt length support ([#1812](https://github.com/coveo/ui-kit/issues/1812)) ([b54f937](https://github.com/coveo/ui-kit/commit/b54f9371034e4ceca71118331943fa79e515db52))

## [1.50.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.50.0...@coveo/headless@1.50.1) (2022-03-09)

**Note:** Version bump only for package @coveo/headless

# [1.50.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.49.1...@coveo/headless@1.50.0) (2022-03-08)

### Features

- **headless:** reconcile search token config with engine config ([#1797](https://github.com/coveo/ui-kit/issues/1797)) ([89633b3](https://github.com/coveo/ui-kit/commit/89633b30c12160e247be6418b01bdce7eba06058))

## [1.49.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.49.0...@coveo/headless@1.49.1) (2022-03-08)

**Note:** Version bump only for package @coveo/headless

# [1.49.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.48.2...@coveo/headless@1.49.0) (2022-03-03)

### Features

- **headless:** added disable facets functionality ([#1735](https://github.com/coveo/ui-kit/issues/1735)) ([c8862de](https://github.com/coveo/ui-kit/commit/c8862de04e92c4cb8c9b8d6f3f2510c6d1fd3ab2))

## [1.48.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.48.1...@coveo/headless@1.48.2) (2022-03-02)

**Note:** Version bump only for package @coveo/headless

## [1.48.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.48.0...@coveo/headless@1.48.1) (2022-02-28)

### Bug Fixes

- **headless, quantic:** Update analytics events sent when auto selecting the classification with the highest confidence ([#1740](https://github.com/coveo/ui-kit/issues/1740)) ([4145187](https://github.com/coveo/ui-kit/commit/414518781cbb7791b841e9596eb5317608fcb7a7))

# [1.48.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.47.1...@coveo/headless@1.48.0) (2022-02-25)

### Features

- **case-assist:** add JSDoc support ([#1762](https://github.com/coveo/ui-kit/issues/1762)) ([bdf24cb](https://github.com/coveo/ui-kit/commit/bdf24cb0178b20fa2ff503ad86149cc04d43828b))

## [1.47.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.47.0...@coveo/headless@1.47.1) (2022-02-24)

**Note:** Version bump only for package @coveo/headless

# [1.47.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.46.3...@coveo/headless@1.47.0) (2022-02-24)

### Bug Fixes

- **headless:** add warning on missing permanentid ([#1758](https://github.com/coveo/ui-kit/issues/1758)) ([dd0a3d7](https://github.com/coveo/ui-kit/commit/dd0a3d74929cd38a5988a9c5497e7938e2582925))

### Features

- **headless:** add support for analytics parameter in search API ([#1752](https://github.com/coveo/ui-kit/issues/1752)) ([3dc96a7](https://github.com/coveo/ui-kit/commit/3dc96a745675ea6bd01198af2bc92a6b6bfaee53))

## [1.46.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.46.2...@coveo/headless@1.46.3) (2022-02-21)

**Note:** Version bump only for package @coveo/headless

## [1.46.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.46.1...@coveo/headless@1.46.2) (2022-02-16)

**Note:** Version bump only for package @coveo/headless

## [1.46.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.46.0...@coveo/headless@1.46.1) (2022-02-15)

### Bug Fixes

- **headless:** relevance inspector fetchFieldsDescription rename interface & enable by default ([#1733](https://github.com/coveo/ui-kit/issues/1733)) ([d1a3f3e](https://github.com/coveo/ui-kit/commit/d1a3f3eab52b54837c3f8cce3f1cbca147669c4c))

# [1.46.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.45.2...@coveo/headless@1.46.0) (2022-02-11)

### Features

- **headless:** add originContext to analytics' state & configuration ([#1721](https://github.com/coveo/ui-kit/issues/1721)) ([e1974f8](https://github.com/coveo/ui-kit/commit/e1974f815c621604cdd0a8a2fbde87306a09c6a0))

## [1.45.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.45.1...@coveo/headless@1.45.2) (2022-02-09)

**Note:** Version bump only for package @coveo/headless

## [1.45.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.45.0...@coveo/headless@1.45.1) (2022-02-07)

### Bug Fixes

- **headless:** cleanup Jenkinsfile, add test for missing parsed_doc.json file ([#1708](https://github.com/coveo/ui-kit/issues/1708)) ([cd38df9](https://github.com/coveo/ui-kit/commit/cd38df9b1c24159b9a82aef08af45bed6623e072))
- **headless, quantic:** Prevent search analytics event when using QV in case assist ([#1701](https://github.com/coveo/ui-kit/issues/1701)) ([4c3d63a](https://github.com/coveo/ui-kit/commit/4c3d63aeabed28fe9ca808eb8e1a640f2347143a))

# [1.45.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.44.0...@coveo/headless@1.45.0) (2022-02-02)

### Features

- **headless:** allow toggleSelectFacetValue to add new values ([#1704](https://github.com/coveo/ui-kit/issues/1704)) ([403507e](https://github.com/coveo/ui-kit/commit/403507e38755c1164522e13f27fef17dd1fbc3f1))

# [1.44.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.43.2...@coveo/headless@1.44.0) (2022-01-24)

### Features

- **atomic:** allow atomic-search-box to be standalone ([#1689](https://github.com/coveo/ui-kit/issues/1689)) ([d756277](https://github.com/coveo/ui-kit/commit/d7562779ec5b960dee75b2745fa2fd5a7777abb1))

## [1.43.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.43.1...@coveo/headless@1.43.2) (2022-01-20)

### Bug Fixes

- **headless:** add product grouping support ([#1669](https://github.com/coveo/ui-kit/issues/1669)) ([5754c08](https://github.com/coveo/ui-kit/commit/5754c0824ce28046503bb39905cee00505888f5d))

## [1.43.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.43.0...@coveo/headless@1.43.1) (2022-01-19)

### Bug Fixes

- **headless:** Add export for category recommendation strategies ([#1678](https://github.com/coveo/ui-kit/issues/1678)) ([6a540c3](https://github.com/coveo/ui-kit/commit/6a540c3e66db218d6f5cdb36028a6e077a531e7a))
- Typos for occurrences ([a1d0d16](https://github.com/coveo/ui-kit/commit/a1d0d16b0440affeb00118b0b1cfabc5cf9d9cb1))

# [1.43.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.42.0...@coveo/headless@1.43.0) (2022-01-18)

### Features

- **headless:** facet show more/less improvements ([#1670](https://github.com/coveo/ui-kit/issues/1670)) ([1bc70ae](https://github.com/coveo/ui-kit/commit/1bc70aed9fbd2ef15e4d03955ab980a2d40627f0))

# [1.42.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.41.12...@coveo/headless@1.42.0) (2022-01-18)

### Features

- **headless:** Add FrequentlyViewedSameCategory and FrequentlyViewedDifferentCategory strategies ([#1667](https://github.com/coveo/ui-kit/issues/1667)) ([48af22f](https://github.com/coveo/ui-kit/commit/48af22f30173517bf28b62d88f49009621aaa073))

## [1.41.12](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.41.11...@coveo/headless@1.41.12) (2022-01-12)

### Bug Fixes

- **headless:** add updateFacetAutoSelection & stop preventing auto select on new searches ([#1652](https://github.com/coveo/ui-kit/issues/1652)) ([d807d40](https://github.com/coveo/ui-kit/commit/d807d40184d9ab323470c9addc0c23b05e4be6bc))

## [1.41.11](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.41.10...@coveo/headless@1.41.11) (2022-01-05)

### Bug Fixes

- **headless:** adjust \_\_require statements in node esm bundles ([#1624](https://github.com/coveo/ui-kit/issues/1624)) ([d2eedcb](https://github.com/coveo/ui-kit/commit/d2eedcb63db8f21e6fb679b011edd402ba22d5cb))

## [1.41.10](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.41.9...@coveo/headless@1.41.10) (2022-01-05)

**Note:** Version bump only for package @coveo/headless

## [1.41.9](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.41.8...@coveo/headless@1.41.9) (2022-01-05)

**Note:** Version bump only for package @coveo/headless

## [1.41.8](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.41.7...@coveo/headless@1.41.8) (2022-01-04)

**Note:** Version bump only for package @coveo/headless

## [1.41.7](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.41.6...@coveo/headless@1.41.7) (2021-12-17)

**Note:** Version bump only for package @coveo/headless

## [1.41.6](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.41.5...@coveo/headless@1.41.6) (2021-12-16)

### Bug Fixes

- (headless): Send correct analytics events from Product Listing controllers ([#1597](https://github.com/coveo/ui-kit/issues/1597)) ([c7a57bb](https://github.com/coveo/ui-kit/commit/c7a57bbf5084d63f2eb5ee4b8473fa8ab305e30a))

## [1.41.5](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.41.4...@coveo/headless@1.41.5) (2021-12-16)

**Note:** Version bump only for package @coveo/headless

## [1.41.4](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.41.3...@coveo/headless@1.41.4) (2021-12-13)

**Note:** Version bump only for package @coveo/headless

## [1.41.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.41.2...@coveo/headless@1.41.3) (2021-12-09)

**Note:** Version bump only for package @coveo/headless

## [1.41.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.41.1...@coveo/headless@1.41.2) (2021-12-09)

**Note:** Version bump only for package @coveo/headless

## [1.41.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.41.0...@coveo/headless@1.41.1) (2021-12-09)

**Note:** Version bump only for package @coveo/headless

# [1.41.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.40.1...@coveo/headless@1.41.0) (2021-12-02)

### Features

- **atomic,headless:** add analytics metadata about headless and atomic version number ([#1558](https://github.com/coveo/ui-kit/issues/1558)) ([6bdf967](https://github.com/coveo/ui-kit/commit/6bdf967113ed50ce3a0cd639aecfb1f3efa12225))

## [1.40.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.40.0...@coveo/headless@1.40.1) (2021-12-02)

### Bug Fixes

- **headless:** rework previous state comparison for controllers to allow multiple subscribers ([#1555](https://github.com/coveo/ui-kit/issues/1555)) ([24f7c8b](https://github.com/coveo/ui-kit/commit/24f7c8bf5db6882cacd663ec0fc567cf22f77197))

# [1.40.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.39.0...@coveo/headless@1.40.0) (2021-12-01)

### Features

- **headless:** add Case Field controller for Case Assist ([#1550](https://github.com/coveo/ui-kit/issues/1550)) ([c753e53](https://github.com/coveo/ui-kit/commit/c753e533fd0fc8dd75e6b5cdb4ffa8069de3996f))

# [1.39.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.38.1...@coveo/headless@1.39.0) (2021-12-01)

### Features

- **headless:** added document suggestion controller ([#1547](https://github.com/coveo/ui-kit/issues/1547)) ([000e6f0](https://github.com/coveo/ui-kit/commit/000e6f089fa4c42853dbdd4b9369d2d3475158b9))

## [1.38.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.38.0...@coveo/headless@1.38.1) (2021-12-01)

### Bug Fixes

- **headless:** always build external builds locally ([#1546](https://github.com/coveo/ui-kit/issues/1546)) ([39f442a](https://github.com/coveo/ui-kit/commit/39f442a729cda7781fc573651f06de8489d4b561))

# [1.38.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.37.2...@coveo/headless@1.38.0) (2021-12-01)

### Features

- **headless:** added case input controller ([#1542](https://github.com/coveo/ui-kit/issues/1542)) ([9c7cb42](https://github.com/coveo/ui-kit/commit/9c7cb420c68ab890aac19bd1363b1c154e722767))

## [1.37.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.37.1...@coveo/headless@1.37.2) (2021-11-30)

**Note:** Version bump only for package @coveo/headless

## [1.37.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.37.0...@coveo/headless@1.37.1) (2021-11-30)

**Note:** Version bump only for package @coveo/headless

# [1.37.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.36.0...@coveo/headless@1.37.0) (2021-11-29)

### Features

- **case-assist:** connect Case Assist analytics client in Headless ([#1518](https://github.com/coveo/ui-kit/issues/1518)) ([6e4a399](https://github.com/coveo/ui-kit/commit/6e4a399dd5187642631e0cca4a3daa3bc99aa26b))

# [1.36.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.35.2...@coveo/headless@1.36.0) (2021-11-26)

### Features

- **headless:** added document suggestion actions ([#1522](https://github.com/coveo/ui-kit/issues/1522)) ([dc7ac1b](https://github.com/coveo/ui-kit/commit/dc7ac1b525ab70abed16070c8d73985f141b46b6))

## [1.35.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.35.1...@coveo/headless@1.35.2) (2021-11-26)

**Note:** Version bump only for package @coveo/headless

## [1.35.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.35.0...@coveo/headless@1.35.1) (2021-11-26)

### Bug Fixes

- **headless:** renamed interface to match state ([#1527](https://github.com/coveo/ui-kit/issues/1527)) ([1c702dc](https://github.com/coveo/ui-kit/commit/1c702dc1036eec4bec1829ddae1706800b7d2a6c))

# [1.35.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.34.0...@coveo/headless@1.35.0) (2021-11-25)

### Features

- **auth:** add auth package ([#1514](https://github.com/coveo/ui-kit/issues/1514)) ([a977c62](https://github.com/coveo/ui-kit/commit/a977c62b7f7086746096d1930a4ddab044d70d41))

# [1.34.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.33.2...@coveo/headless@1.34.0) (2021-11-25)

### Features

- **headless:** added case classification-related actions ([#1505](https://github.com/coveo/ui-kit/issues/1505)) ([d596848](https://github.com/coveo/ui-kit/commit/d596848cf8a38f7618f09a15e4996333fca77dd8))

## [1.33.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.33.1...@coveo/headless@1.33.2) (2021-11-25)

**Note:** Version bump only for package @coveo/headless

## [1.33.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.33.0...@coveo/headless@1.33.1) (2021-11-23)

**Note:** Version bump only for package @coveo/headless

# [1.33.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.32.0...@coveo/headless@1.33.0) (2021-11-22)

### Features

- **headless:** added case assist engine ([#1502](https://github.com/coveo/ui-kit/issues/1502)) ([cb6b275](https://github.com/coveo/ui-kit/commit/cb6b275b969b96b47c9492bbe6632dc0abb6a2e7))

# [1.32.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.31.7...@coveo/headless@1.32.0) (2021-11-22)

### Features

- **atomic:** expose headless as a subpackage ([#1500](https://github.com/coveo/ui-kit/issues/1500)) ([4ac4b05](https://github.com/coveo/ui-kit/commit/4ac4b05f62ecd78fa08739cecb185fc611e2a2d6))

## [1.31.7](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.31.6...@coveo/headless@1.31.7) (2021-11-18)

**Note:** Version bump only for package @coveo/headless

## [1.31.6](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.31.5...@coveo/headless@1.31.6) (2021-11-15)

### Bug Fixes

- **headless:** fix visitorID parameter retrieved from coveo.analytics ([#1478](https://github.com/coveo/ui-kit/issues/1478)) ([c6adb69](https://github.com/coveo/ui-kit/commit/c6adb69310c785b4e60dc6f7eb6a6f9fcfba2a42))

## [1.31.5](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.31.4...@coveo/headless@1.31.5) (2021-11-12)

### Bug Fixes

- **headless:** load sourcemaps from CDN ([#1462](https://github.com/coveo/ui-kit/issues/1462)) ([34c386e](https://github.com/coveo/ui-kit/commit/34c386edf23176db1e25842db394ed34fb748d35))
- **headless:** send filterFacetCount param with facet search request ([#1475](https://github.com/coveo/ui-kit/issues/1475)) ([f83e143](https://github.com/coveo/ui-kit/commit/f83e143c44a455abaefd25d78c9413cee494afcd))

## [1.31.4](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.31.3...@coveo/headless@1.31.4) (2021-11-10)

### Bug Fixes

- **headless): fix(headless:** remove ca.js/src import ([#1466](https://github.com/coveo/ui-kit/issues/1466)) ([84f4ad4](https://github.com/coveo/ui-kit/commit/84f4ad479eb77223f1e6a3a3c552584ef812462f))

## [1.31.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.31.2...@coveo/headless@1.31.3) (2021-11-09)

### Bug Fixes

- **headless:** remove ca.js/src import ([#1461](https://github.com/coveo/ui-kit/issues/1461)) ([9204769](https://github.com/coveo/ui-kit/commit/9204769f48e8658d527a1cb6171f4b095c54687d))

## [1.31.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.31.1...@coveo/headless@1.31.2) (2021-11-02)

### Bug Fixes

- **ci:** update production and qa docker containers ([#1423](https://github.com/coveo/ui-kit/issues/1423)) ([946a057](https://github.com/coveo/ui-kit/commit/946a057933dff770d1806a907de3fe30bdce1049))

## [1.31.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.31.0...@coveo/headless@1.31.1) (2021-11-02)

**Note:** Version bump only for package @coveo/headless

# [1.31.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.30.3...@coveo/headless@1.31.0) (2021-11-01)

### Features

- expression builder poc using v4 structure ([#1369](https://github.com/coveo/ui-kit/issues/1369)) ([c622999](https://github.com/coveo/ui-kit/commit/c62299921f58354de09c196b354f918b20c15a7c))

## [1.30.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.30.2...@coveo/headless@1.30.3) (2021-11-01)

**Note:** Version bump only for package @coveo/headless

## [1.30.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.30.1...@coveo/headless@1.30.2) (2021-11-01)

**Note:** Version bump only for package @coveo/headless

## [1.30.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.30.0...@coveo/headless@1.30.1) (2021-10-28)

### Bug Fixes

- **atomic,headless:** handle 404s and other fetch errors ([#1391](https://github.com/coveo/ui-kit/issues/1391)) ([a3b5f65](https://github.com/coveo/ui-kit/commit/a3b5f650e95cbcfee9f1c08b33c742d4c15a15af))
- **headless:** don't append /rest/ua to proxy urls ([#1394](https://github.com/coveo/ui-kit/issues/1394)) ([1ffbcf9](https://github.com/coveo/ui-kit/commit/1ffbcf9fc8ce2d803d12846bb11d8aa7aab7d394))
- **headless:** only update search parameter & url manager when a search is executed ([#1388](https://github.com/coveo/ui-kit/issues/1388)) ([85e44b8](https://github.com/coveo/ui-kit/commit/85e44b8699eda3ccf347a122666fe887c4d1beab))

# [1.30.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.29.1...@coveo/headless@1.30.0) (2021-10-25)

### Bug Fixes

- **headless:** limit relative dates minimum ([#1366](https://github.com/coveo/ui-kit/issues/1366)) ([df47a10](https://github.com/coveo/ui-kit/commit/df47a102b0d959af4f50a3473d4b1b260c2d73d7))

### Features

- **atomic:** improve MapProp to support multiple word properties ([#1375](https://github.com/coveo/ui-kit/issues/1375)) ([9d80699](https://github.com/coveo/ui-kit/commit/9d80699e97a2453007a11bc0ed93aa8323713904))
- **headless:** add StaticFilter ([#1322](https://github.com/coveo/ui-kit/issues/1322)) ([c28ddc5](https://github.com/coveo/ui-kit/commit/c28ddc50c9096d4fc3db91166e746353f8b2cba0))

## [1.29.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.29.0...@coveo/headless@1.29.1) (2021-10-20)

### Bug Fixes

- **headless:** improve sort criterion error messages ([#1367](https://github.com/coveo/ui-kit/issues/1367)) ([b75badc](https://github.com/coveo/ui-kit/commit/b75badc14e123e6090b5d9ab894018085ee76ba9))

# [1.29.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.28.2...@coveo/headless@1.29.0) (2021-10-19)

### Features

- **headless:** match recentquery select with searchbox behaviour ([#1358](https://github.com/coveo/ui-kit/issues/1358)) ([6769a05](https://github.com/coveo/ui-kit/commit/6769a05bb39080a1bdaa1808c2bc2a5c9cda75e1))

## [1.28.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.28.1...@coveo/headless@1.28.2) (2021-10-18)

### Bug Fixes

- **headless:** handle custom Coveo domains in basic configuration ([#1340](https://github.com/coveo/ui-kit/issues/1340)) ([2b150db](https://github.com/coveo/ui-kit/commit/2b150db1f94750b9d5f618b860dd825398b60d9a))

## [1.28.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.28.0...@coveo/headless@1.28.1) (2021-10-12)

### Bug Fixes

- **headless:** create dedicated tab set ([#1301](https://github.com/coveo/ui-kit/issues/1301)) ([5f25b4a](https://github.com/coveo/ui-kit/commit/5f25b4a24c625af1bf71a04eda6150afa7a7790e))

# [1.28.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.27.0...@coveo/headless@1.28.0) (2021-10-07)

### Features

- **headless:** change default analytics endpoint URL ([#1289](https://github.com/coveo/ui-kit/issues/1289)) ([a3198d1](https://github.com/coveo/ui-kit/commit/a3198d14671d6a8af41c40f5b17c538b1adcf64c))

# [1.27.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.26.0...@coveo/headless@1.27.0) (2021-10-07)

### Features

- **core:** make facet search use generic interface ([#1259](https://github.com/coveo/ui-kit/issues/1259)) ([4fe68e3](https://github.com/coveo/ui-kit/commit/4fe68e31f53545c5ed3e4105e9c0a6a844364c45))
- **productlisting:** Create documentation ([#1291](https://github.com/coveo/ui-kit/issues/1291)) ([34654e4](https://github.com/coveo/ui-kit/commit/34654e497ecd9952ccbdf802c05eacbe68179ae6))

# [1.26.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.25.0...@coveo/headless@1.26.0) (2021-10-06)

### Features

- **atomic:** add configurable query suggestions & recent queries to search box ([#1261](https://github.com/coveo/ui-kit/issues/1261)) ([bb38b27](https://github.com/coveo/ui-kit/commit/bb38b273fd6f98062b516b6a00fd2f3b2767cefd))

# [1.25.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.24.1...@coveo/headless@1.25.0) (2021-10-05)

### Features

- **headless:** add support for fields debugging in relevance inspector ([#1236](https://github.com/coveo/ui-kit/issues/1236)) ([282c7c1](https://github.com/coveo/ui-kit/commit/282c7c141a13173a8fd848bbae9611653ba92c67))
- **headless:** support dictionaryFieldContext on recommendation and product-recommendation ([#1287](https://github.com/coveo/ui-kit/issues/1287)) ([1027dc6](https://github.com/coveo/ui-kit/commit/1027dc678fb6ccef32a8d35b5aa259a27b94598a))

## [1.24.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.24.0...@coveo/headless@1.24.1) (2021-10-05)

### Bug Fixes

- **headless:** fix platformURL exported function ([#1285](https://github.com/coveo/ui-kit/issues/1285)) ([a41874f](https://github.com/coveo/ui-kit/commit/a41874f6be10b957d59f4d9eeaca9920f1d6096e))

# [1.24.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.23.0...@coveo/headless@1.24.0) (2021-10-04)

### Features

- **headless:** support DictionaryFieldContext ([#1268](https://github.com/coveo/ui-kit/issues/1268)) ([17c4562](https://github.com/coveo/ui-kit/commit/17c456234e0fe9f7dc30142252ea81f217ef9b9d))

# [1.23.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.22.0...@coveo/headless@1.23.0) (2021-09-29)

### Features

- **core:** add exports for product-listing results-per-page ([#1266](https://github.com/coveo/ui-kit/issues/1266)) ([7034a6c](https://github.com/coveo/ui-kit/commit/7034a6c80cd5b64fa1689a6cf63b971ca0264611))

# [1.22.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.21.0...@coveo/headless@1.22.0) (2021-09-28)

### Features

- **core:** split results-per-page into core ([#1257](https://github.com/coveo/ui-kit/issues/1257)) ([ae74725](https://github.com/coveo/ui-kit/commit/ae7472528e31bbda9fb69221d3e7289ba5a8b74b))
- **productlisting:** send analytics after fetch ([#1262](https://github.com/coveo/ui-kit/issues/1262)) ([80349ca](https://github.com/coveo/ui-kit/commit/80349caf54fe5aa02e83516cbe971471ed2866b2))

# [1.21.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.20.4...@coveo/headless@1.21.0) (2021-09-28)

### Features

- **atomic:** set maximumNumberOfResultsFromIndex to 5000 ([#1252](https://github.com/coveo/ui-kit/issues/1252)) ([cf3e48e](https://github.com/coveo/ui-kit/commit/cf3e48e6899859baa1f9164efe4fca7ef2419f0e))

## [1.20.4](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.20.3...@coveo/headless@1.20.4) (2021-09-28)

### Bug Fixes

- **headless:** prevent state update when all reducer keys already exist ([#1246](https://github.com/coveo/ui-kit/issues/1246)) ([89c5217](https://github.com/coveo/ui-kit/commit/89c52170c8aff1b6e463e6107208de470764f44d))

## [1.20.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.20.2...@coveo/headless@1.20.3) (2021-09-27)

### Bug Fixes

- **headless:** rework default pipeline parameter ([#1247](https://github.com/coveo/ui-kit/issues/1247)) ([0be2ef3](https://github.com/coveo/ui-kit/commit/0be2ef37caffec40bcf9deec977019a9c0b43972))

## [1.20.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.20.1...@coveo/headless@1.20.2) (2021-09-22)

### Bug Fixes

- **headless:** support selecting deep category facet values ([#1214](https://github.com/coveo/ui-kit/issues/1214)) ([dbfce2e](https://github.com/coveo/ui-kit/commit/dbfce2e2a7c47fe675a29dfc4122d32f6066227d))

## [1.20.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.20.0...@coveo/headless@1.20.1) (2021-09-21)

### Bug Fixes

- **headless:** validate action that receives a payload that is not an object ([#1227](https://github.com/coveo/ui-kit/issues/1227)) ([9849f97](https://github.com/coveo/ui-kit/commit/9849f97897adba31ae2417d17b6970fe9e1d50fa))

# [1.20.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.19.5...@coveo/headless@1.20.0) (2021-09-21)

### Bug Fixes

- **headless:** result templates helpers should all evaluate root result object ([#1221](https://github.com/coveo/ui-kit/issues/1221)) ([3dcc484](https://github.com/coveo/ui-kit/commit/3dcc484713eae580bd33f698e015d94741bf9e11))

### Features

- **headless:** support relative urls ([#1229](https://github.com/coveo/ui-kit/issues/1229)) ([dd6c82a](https://github.com/coveo/ui-kit/commit/dd6c82a047bff19dcdedfbdc06061de0a7ccae8a))

## [1.19.5](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.19.4...@coveo/headless@1.19.5) (2021-09-20)

**Note:** Version bump only for package @coveo/headless

## [1.19.4](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.19.3...@coveo/headless@1.19.4) (2021-09-20)

### Bug Fixes

- **headless:** trim query string before saving it in recent queries ([#1216](https://github.com/coveo/ui-kit/issues/1216)) ([a84c59f](https://github.com/coveo/ui-kit/commit/a84c59f62ae4e64fb9358f36c3296b2436b63ef5))

## [1.19.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.19.2...@coveo/headless@1.19.3) (2021-09-15)

### Bug Fixes

- **headless:** fix no results back analytics event ([#1202](https://github.com/coveo/ui-kit/issues/1202)) ([635c40a](https://github.com/coveo/ui-kit/commit/635c40ad3cc0af69506c0eaa646c1f7a4768c361))

## [1.19.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.19.1...@coveo/headless@1.19.2) (2021-09-14)

### Bug Fixes

- **headless:** fix folding load collection ([#1199](https://github.com/coveo/ui-kit/issues/1199)) ([983e56e](https://github.com/coveo/ui-kit/commit/983e56e3a0e6598ac8d7cb109906b3833a72946f))

## [1.19.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.19.0...@coveo/headless@1.19.1) (2021-09-03)

### Bug Fixes

- **uikit:** regenerate package lock files ([#1170](https://github.com/coveo/ui-kit/issues/1170)) ([e67165a](https://github.com/coveo/ui-kit/commit/e67165a83a3b37e4f9b89f956113dd8ded28a15a))

# [1.19.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.18.5...@coveo/headless@1.19.0) (2021-09-01)

### Features

- **headless:** support for large query expression ([#1152](https://github.com/coveo/ui-kit/issues/1152)) ([ef1c183](https://github.com/coveo/ui-kit/commit/ef1c183265aa836dcbdf48846bc663c79be7da4f))

## [1.18.5](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.18.4...@coveo/headless@1.18.5) (2021-08-31)

### Bug Fixes

- **headless:** use origin level 2 for interface change analytics event ([#1151](https://github.com/coveo/ui-kit/issues/1151)) ([d26376f](https://github.com/coveo/ui-kit/commit/d26376f2a0cba1bdf58e6ccef00c01ad13f4d1d6))

## [1.18.4](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.18.3...@coveo/headless@1.18.4) (2021-08-31)

### Bug Fixes

- **headless:** disable redux dev tool hot reload ([#1146](https://github.com/coveo/ui-kit/issues/1146)) ([c4ebcce](https://github.com/coveo/ui-kit/commit/c4ebccea7795aa255fceba89b623233c29511241))

## [1.18.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.18.2...@coveo/headless@1.18.3) (2021-08-30)

### Bug Fixes

- **headless:** specify dymanically required node bundle dependencies as peer dependencies ([#1142](https://github.com/coveo/ui-kit/issues/1142)) ([c63ffdc](https://github.com/coveo/ui-kit/commit/c63ffdc6e5b803585a1cc31423f263d4d16ac6a5))

## [1.18.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.18.1...@coveo/headless@1.18.2) (2021-08-30)

### Bug Fixes

- **headless:** added some debounce to click actions ([#1138](https://github.com/coveo/ui-kit/issues/1138)) ([3fc1a98](https://github.com/coveo/ui-kit/commit/3fc1a98d459e70d8afaad00dc5a81d4b1a799d52))

## [1.18.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.18.0...@coveo/headless@1.18.1) (2021-08-27)

### Bug Fixes

- **headless:** fix analytics click event for result folding ([#1133](https://github.com/coveo/ui-kit/issues/1133)) ([0b25520](https://github.com/coveo/ui-kit/commit/0b2552097f0cc32a7c87e110f1ab9984315392ad))
- **headless:** search parameter preventing auto selection on category facet ([#1127](https://github.com/coveo/ui-kit/issues/1127)) ([8ae636e](https://github.com/coveo/ui-kit/commit/8ae636eb631772ffc208f870926ed01036523b8e))

# [1.18.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.17.3...@coveo/headless@1.18.0) (2021-08-26)

### Features

- **headless:** added recent results controller ([#1119](https://github.com/coveo/ui-kit/issues/1119)) ([7931d3c](https://github.com/coveo/ui-kit/commit/7931d3c774b468178e0093833935f634ff18455a))

## [1.17.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.17.2...@coveo/headless@1.17.3) (2021-08-25)

**Note:** Version bump only for package @coveo/headless

## [1.17.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.17.1...@coveo/headless@1.17.2) (2021-08-25)

### Bug Fixes

- **headless:** corrected actions mismatch and slice list ([#1125](https://github.com/coveo/ui-kit/issues/1125)) ([18eb86f](https://github.com/coveo/ui-kit/commit/18eb86f1763182ba840a2a7bef364620b7656f52))

## [1.17.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.17.0...@coveo/headless@1.17.1) (2021-08-23)

### Bug Fixes

- **atomic,headless:** fix result rendering by adding searchResponseId ([#1118](https://github.com/coveo/ui-kit/issues/1118)) ([b16dd65](https://github.com/coveo/ui-kit/commit/b16dd65c38f568572c02a6a8e08ea1bfe4b8e74e))

# [1.17.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.16.2...@coveo/headless@1.17.0) (2021-08-20)

### Features

- **headless:** added recent queries ([#1113](https://github.com/coveo/ui-kit/issues/1113)) ([8e69f79](https://github.com/coveo/ui-kit/commit/8e69f796104fce1368de5acdd8e28854dccae6cf))

## [1.16.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.16.1...@coveo/headless@1.16.2) (2021-08-19)

### Bug Fixes

- **headless:** fix special characters encoding for search parameter manager ([#1106](https://github.com/coveo/ui-kit/issues/1106)) ([bd1bd7a](https://github.com/coveo/ui-kit/commit/bd1bd7a8803a253fbc28cb59e9d0c68bdd0db422))

## [1.16.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.16.0...@coveo/headless@1.16.1) (2021-08-18)

**Note:** Version bump only for package @coveo/headless

# [1.16.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.15.0...@coveo/headless@1.16.0) (2021-08-18)

### Features

- **headless:** send query suggest response id with query suggest click metadata ([#1094](https://github.com/coveo/ui-kit/issues/1094)) ([1a4ba30](https://github.com/coveo/ui-kit/commit/1a4ba30317cae9563373a82e11bd319964d2fd4a))

# [1.15.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.14.1...@coveo/headless@1.15.0) (2021-08-17)

### Bug Fixes

- **headless:** fix prevent auto select when restoring facet search parameters ([#1099](https://github.com/coveo/ui-kit/issues/1099)) ([d48f028](https://github.com/coveo/ui-kit/commit/d48f0288638b324c1704206c7593eecd274b32b8))

### Features

- **headless:** add support for anonymous analytics events ([#1098](https://github.com/coveo/ui-kit/issues/1098)) ([6533bbb](https://github.com/coveo/ui-kit/commit/6533bbbc23f4c0d588073a417f7c1fd4d6bfea7b))

## [1.14.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.14.0...@coveo/headless@1.14.1) (2021-08-10)

### Bug Fixes

- **headless:** various fixes for query suggest "q" param updates ([#1065](https://github.com/coveo/ui-kit/issues/1065)) ([e9b43f6](https://github.com/coveo/ui-kit/commit/e9b43f6d40ff4dfa47ae5b99ba0e31b803edc3aa))

# [1.14.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.13.1...@coveo/headless@1.14.0) (2021-08-10)

### Features

- **headless:** allow relative redirection urls, communicate state using localstorage ([#1042](https://github.com/coveo/ui-kit/issues/1042)) ([9d8d0cb](https://github.com/coveo/ui-kit/commit/9d8d0cb922f0abf57b44bbe70e36202c168bffd3))

## [1.13.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.13.0...@coveo/headless@1.13.1) (2021-08-09)

**Note:** Version bump only for package @coveo/headless

# [1.13.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.12.0...@coveo/headless@1.13.0) (2021-08-05)

### Features

- **atomic:** add outline color & ring color ([#1057](https://github.com/coveo/ui-kit/issues/1057)) ([738c3ba](https://github.com/coveo/ui-kit/commit/738c3ba81b2b38cee253dc8cbbf491aceb2bcb97))

# [1.12.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.11.4...@coveo/headless@1.12.0) (2021-08-02)

### Features

- **headless:** add isLoadingSuggestions to search box ([#1032](https://github.com/coveo/ui-kit/issues/1032)) ([5c5c20b](https://github.com/coveo/ui-kit/commit/5c5c20b9a57b32647f3fd2c15461a7a4aeee4513))

## [1.11.4](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.11.3...@coveo/headless@1.11.4) (2021-07-30)

### Bug Fixes

- **headless:** clear response/results when search contains an error ([#1024](https://github.com/coveo/ui-kit/issues/1024)) ([33af76e](https://github.com/coveo/ui-kit/commit/33af76ef510ede565279098d35f9e92ee2f4c9c1))

## [1.11.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.11.2...@coveo/headless@1.11.3) (2021-07-29)

### Bug Fixes

- **headless:** set hasResults to false when hasError is true ([#1014](https://github.com/coveo/ui-kit/issues/1014)) ([d4a8254](https://github.com/coveo/ui-kit/commit/d4a8254f16e1aa6d2f84915e09bba9f4db622059))

## [1.11.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.11.1...@coveo/headless@1.11.2) (2021-07-28)

**Note:** Version bump only for package @coveo/headless

## [1.11.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.11.0...@coveo/headless@1.11.1) (2021-07-28)

**Note:** Version bump only for package @coveo/headless

# [1.11.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.10.0...@coveo/headless@1.11.0) (2021-07-28)

### Features

- **headless:** add timezone to engines config, deprecate useLocalTime for buildDateRange ([#1006](https://github.com/coveo/ui-kit/issues/1006)) ([abe64be](https://github.com/coveo/ui-kit/commit/abe64be498600e0d722aef6d1a2c34a8fc171f98))

# [1.10.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.9.0...@coveo/headless@1.10.0) (2021-07-28)

### Features

- **atomic:** support Facet Value Captions ([#997](https://github.com/coveo/ui-kit/issues/997)) ([aa9bc6e](https://github.com/coveo/ui-kit/commit/aa9bc6eb71b71367c934b14f11e80cdc5777a754))
- **headless:** expose synchronize method on search parameter manager ([#1000](https://github.com/coveo/ui-kit/issues/1000)) ([a100a7f](https://github.com/coveo/ui-kit/commit/a100a7f32aad8af07c2b18d40a6a7efbe5fc9ec0))

# [1.9.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.8.0...@coveo/headless@1.9.0) (2021-07-26)

### Features

- **headless:** support relative dates in date facet ([#987](https://github.com/coveo/ui-kit/issues/987)) ([b4d8ad8](https://github.com/coveo/ui-kit/commit/b4d8ad8ffdb554930f15c350f25d4a49d77915d6))

# [1.8.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.7.4...@coveo/headless@1.8.0) (2021-07-23)

### Features

- **headless:** export action loaders ([#986](https://github.com/coveo/ui-kit/issues/986)) ([b0d5ba0](https://github.com/coveo/ui-kit/commit/b0d5ba08e1f9a569dbde8dc1d5aadea95ddb47ca))

## [1.7.4](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.7.3...@coveo/headless@1.7.4) (2021-07-23)

### Bug Fixes

- **headless:** fixed logClickEvent's documentPosition after fetchMoreResults ([#982](https://github.com/coveo/ui-kit/issues/982)) ([dc15c94](https://github.com/coveo/ui-kit/commit/dc15c94b4182021f989f559e21d4ecad7e60ab4b))

## [1.7.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.7.2...@coveo/headless@1.7.3) (2021-07-21)

**Note:** Version bump only for package @coveo/headless

## [1.7.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.7.1...@coveo/headless@1.7.2) (2021-07-20)

**Note:** Version bump only for package @coveo/headless

## [1.7.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.7.0...@coveo/headless@1.7.1) (2021-07-15)

**Note:** Version bump only for package @coveo/headless

# [1.7.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.6.3...@coveo/headless@1.7.0) (2021-07-14)

### Features

- **headless:** improve standalone search box experience ([#962](https://github.com/coveo/ui-kit/issues/962)) ([e7c6d22](https://github.com/coveo/ui-kit/commit/e7c6d22d779cdde02d122f05e497de4d6c4ccfea))

## [1.6.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.6.2...@coveo/headless@1.6.3) (2021-07-13)

**Note:** Version bump only for package @coveo/headless

## [1.6.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.6.1...@coveo/headless@1.6.2) (2021-07-09)

**Note:** Version bump only for package @coveo/headless

## [1.6.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.6.0...@coveo/headless@1.6.1) (2021-07-08)

**Note:** Version bump only for package @coveo/headless

# [1.6.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.5.2...@coveo/headless@1.6.0) (2021-07-08)

### Features

- **headless:** execute Triggers ([#944](https://github.com/coveo/ui-kit/issues/944)) ([f429f1c](https://github.com/coveo/ui-kit/commit/f429f1cc64cd362358a7273b1f551026d1f5a74a))

## [1.5.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.5.1...@coveo/headless@1.5.2) (2021-07-08)

**Note:** Version bump only for package @coveo/headless

## [1.5.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.5.0...@coveo/headless@1.5.1) (2021-07-06)

**Note:** Version bump only for package @coveo/headless

# [1.5.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.4.1...@coveo/headless@1.5.0) (2021-07-06)

### Features

- **atomic:** add numeric facet custom input ([#941](https://github.com/coveo/ui-kit/issues/941)) ([b1f2ecd](https://github.com/coveo/ui-kit/commit/b1f2ecd0b2d660d888bc2688ba6ca6760f773e74))

## [1.4.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.4.0...@coveo/headless@1.4.1) (2021-07-06)

### Bug Fixes

- **headless:** update searchHub/pipeline from configuration for recommendation engines ([#931](https://github.com/coveo/ui-kit/issues/931)) ([ba3a37d](https://github.com/coveo/ui-kit/commit/ba3a37d8ccb23b20611734987559b29a9525d9e5))

# [1.4.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.3.3...@coveo/headless@1.4.0) (2021-07-05)

### Features

- **headless:** Notify Triggers ([#926](https://github.com/coveo/ui-kit/issues/926)) ([cd48b14](https://github.com/coveo/ui-kit/commit/cd48b1420b1d30661e651c5406981f1c068765f6))

## [1.3.3](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.3.2...@coveo/headless@1.3.3) (2021-07-02)

**Note:** Version bump only for package @coveo/headless

## [1.3.2](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.3.1...@coveo/headless@1.3.2) (2021-07-02)

### Bug Fixes

- **headless:** fix Redirect Triggers ([#938](https://github.com/coveo/ui-kit/issues/938)) ([9163ef4](https://github.com/coveo/ui-kit/commit/9163ef41aa90053c58c5367ccfe81dad0ed7d9b7))

## [1.3.1](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.3.0...@coveo/headless@1.3.1) (2021-07-02)

**Note:** Version bump only for package @coveo/headless

# [1.3.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.2.0...@coveo/headless@1.3.0) (2021-06-30)

### Features

- **headless:** Query Triggers ([#918](https://github.com/coveo/ui-kit/issues/918)) ([81d0277](https://github.com/coveo/ui-kit/commit/81d027769a0cc5b3485dd57a53fd5fee3ba2c446))

# [1.2.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.1.0...@coveo/headless@1.2.0) (2021-06-25)

### Features

- **headless:** add headless-numeric-filter & headless-date-filter controllers ([#916](https://github.com/coveo/ui-kit/issues/916)) ([40f30f9](https://github.com/coveo/ui-kit/commit/40f30f9f7b63bc33390be60d0194631b69b1ab79))

# [1.1.0](https://github.com/coveo/ui-kit/compare/@coveo/headless@1.0.0...@coveo/headless@1.1.0) (2021-06-23)

### Features

- **headless:** add sample for smart snippet controller ([#920](https://github.com/coveo/ui-kit/issues/920)) ([a23b638](https://github.com/coveo/ui-kit/commit/a23b6387068ee9166d99b02655abaa15d11443b0))

## 1.0.0

### Features

- **headless:** shim incomplete or partial question answer response from the API ([#914](https://github.com/coveo/ui-kit/issues/914)) ([c1d70ee](https://github.com/coveo/ui-kit/commit/c1d70eec5dfdd7141257d602338d273a4dae75f1))
- **headless:** v1 breaking changes ([#876](https://github.com/coveo/ui-kit/issues/876)) ([25a83d0](https://github.com/coveo/ui-kit/commit/25a83d0d08b758478b8941c0636d1948bb11cb59))

## 0.31.1

## 0.31.0

## 0.30.0

### Features

- **headless:** TriggerRedirection ([#875](https://github.com/coveo/ui-kit/issues/875)) ([1439c9c](https://github.com/coveo/ui-kit/commit/1439c9c5eda19355898a203024f3d85c1f191045))

## 0.29.1

## 0.29.0

### Features

- **headless:** handle smart snippet expand/collapse/like/dislike ([#904](https://github.com/coveo/ui-kit/issues/904)) ([2db0c85](https://github.com/coveo/ui-kit/commit/2db0c858abd0519a8f1b0731505a78b9b861942b))

## 0.28.1

## 0.28.0

## 0.27.0

### Bug Fixes

- **headless:** send originLevel3 to searchapi using referrer parameter ([#905](https://github.com/coveo/ui-kit/issues/905)) ([e5cde7a](https://github.com/coveo/ui-kit/commit/e5cde7ad512cdbc8606c178f50c5513cf9a089fb))

### Features

- **headless:** expose logRecommendationOpen action ([#902](https://github.com/coveo/ui-kit/issues/902)) ([68fca5b](https://github.com/coveo/ui-kit/commit/68fca5b58621d17afe8baeda4e12310b8167f483))

## 0.26.0

## 0.25.0

### Features

- **headless:** add analytics support for smart snippet feature ([#901](https://github.com/coveo/ui-kit/issues/901)) ([7079a04](https://github.com/coveo/ui-kit/commit/7079a04736f3d720cf0e02ea742241a6950cede3))
- **headless:** add single selection feature for facets ([#899](https://github.com/coveo/ui-kit/issues/899)) ([e250d58](https://github.com/coveo/ui-kit/commit/e250d58da7d52795119af885877e1580ddb36e75))

## 0.24.0

### Bug Fixes

- **headless:** prevented folding loop & added tests ([#894](https://github.com/coveo/ui-kit/issues/894)) ([b6d5542](https://github.com/coveo/ui-kit/commit/b6d5542165c6daf41055876b1c9d59a6a3c2e578))

### Features

- **headless:** initial support for question answering ([#897](https://github.com/coveo/ui-kit/issues/897)) ([45e7d64](https://github.com/coveo/ui-kit/commit/45e7d6490cde5fefd371795d3adb853629d9b05e))

## 0.23.3

### Bug Fixes

- **headless:** fix analytics payload for query suggestion selection ([#881](https://github.com/coveo/ui-kit/issues/881)) ([2b74297](https://github.com/coveo/ui-kit/commit/2b7429777c7c8d2e860fdbb579a4471fe7401c02))

## 0.23.1

## 0.23.0

## 0.22.1

### Bug Fixes

- **atomic,headless:** add new packages to dev files being copied ([#880](https://github.com/coveo/ui-kit/issues/880)) ([36ab657](https://github.com/coveo/ui-kit/commit/36ab6579cf0e301275bfde1f4d668e505842b323))

## 0.22.0

### Features

- **headless:** expose and migrate to new engines ([#872](https://github.com/coveo/ui-kit/issues/872)) ([23e61b3](https://github.com/coveo/ui-kit/commit/23e61b3f344b9e3f20995a21a6958711f64481d5))
- **headless:** expose generic analytics actions via loader function ([#873](https://github.com/coveo/ui-kit/issues/873)) ([b61e099](https://github.com/coveo/ui-kit/commit/b61e0990e577c3dec4a972bbcf44fa7659ab1951))

## 0.21.0

## 0.20.0

### Bug Fixes

- **headless:** use console.log for RelevanceInspector and deprecate logging method + option ([#870](https://github.com/coveo/ui-kit/issues/870)) ([ae2d6fb](https://github.com/coveo/ui-kit/commit/ae2d6fb9b9e89aa44cf0b57723f66deecc1671e5))

## 0.19.0

### Features

- **headless:** added folding show more ([#862](https://github.com/coveo/ui-kit/issues/862)) ([e0cc1dc](https://github.com/coveo/ui-kit/commit/e0cc1dcfe959f531070d85382da9b7742f2da594))
- **headless,atomic:** added error when losing connection ([#865](https://github.com/coveo/ui-kit/issues/865)) ([37e0dc6](https://github.com/coveo/ui-kit/commit/37e0dc6cbfbfca4b6d9c60c8bd2b2958ea00092f))

## 0.18.0

## 0.17.0

### Features

- **headless:** allow algorithm choice for Range Facets (equiprobable vs even distribution) ([#843](https://github.com/coveo/ui-kit/issues/843)) ([b1c5051](https://github.com/coveo/ui-kit/commit/b1c50513e0e24745ac90692a0ef32a62be6d8a75))

## 0.16.2

### Bug Fixes

- **headless:** fix invalid field usage for sourceName click event ([#860](https://github.com/coveo/ui-kit/issues/860)) ([4b49540](https://github.com/coveo/ui-kit/commit/4b49540b9bb12fff4d65702ed782866c92e8b2e6))

## 0.16.1

## 0.16.0

## 0.15.6

## 0.15.5

## 0.15.3

## 0.15.2

## 0.15.0

### Bug Fixes

- **atomic,headless:** change update hash strategy of the url manager ([#825](https://github.com/coveo/ui-kit/issues/825)) ([83b91ab](https://github.com/coveo/ui-kit/commit/83b91ab6ba954bcfbca8d79f292a03c09ab90ed9))
- **atomic,headless:** url manager only updates when the paramaters values change and not their order ([#834](https://github.com/coveo/ui-kit/issues/834)) ([5afb188](https://github.com/coveo/ui-kit/commit/5afb18815d7705fe287418cefec0721b8a781cd7))
- **headless:** modifying filters (facets) should reset the pagination ([#829](https://github.com/coveo/ui-kit/issues/829)) ([b787e56](https://github.com/coveo/ui-kit/commit/b787e56fb7f65ca570fc81500172485a2f5f0a82))

### Features

- **headless:** add #id option to tab controller; send originLevel2 as #tab parameter ([#828](https://github.com/coveo/ui-kit/issues/828)) ([cc96af1](https://github.com/coveo/ui-kit/commit/cc96af1ed25d44707c54c189f8d85b198db6b129))
- **headless:** allow configuration option to allow to specify redux dev tool "store name" ([#835](https://github.com/coveo/ui-kit/issues/835)) ([3da7472](https://github.com/coveo/ui-kit/commit/3da7472ac9ea9c5d4cb279c5e252bf9f0cafc8ba))

## 0.14.1

## 0.14.0

## 0.14.0-alpha.8

### Bug Fixes

- **headless:** prevent facet search race conditions ([#821](https://github.com/coveo/ui-kit/issues/821)) ([273f210](https://github.com/coveo/ui-kit/commit/273f210fce4a12def258de97aaad6d2200666d29))

## 0.14.0-alpha.7

### Features

- **atomic,headless:** quickview maximumDocumentSize parameter ([#800](https://github.com/coveo/ui-kit/issues/800)) ([7e8061f](https://github.com/coveo/ui-kit/commit/7e8061fccac9051fd4c4895b38afb03edabedf88))

## 0.14.0-alpha.6

### Bug Fixes

- **headless:** register missing reducers when needed ([#818](https://github.com/coveo/ui-kit/issues/818)) ([ee9cc89](https://github.com/coveo/ui-kit/commit/ee9cc8965a7bcaeab69693a432eb29a580a2f8de))

## 0.14.0-alpha.4

### Features

- **headless:** add advanced search query action loader ([#757](https://github.com/coveo/ui-kit/issues/757)) ([5b1911c](https://github.com/coveo/ui-kit/commit/5b1911c3c0ceb19683ceac4d8a4bb62d00e338a8))

## 0.14.0-alpha.3

## 0.14.0-alpha.0

### Features

- **headless:** added folding ([#740](https://github.com/coveo/ui-kit/issues/740)) ([06f52e8](https://github.com/coveo/ui-kit/commit/06f52e8f564ddf1bcdccf2f143b1119ffce40656))

## 0.13.0

### Features

- **atomic,headless:** expose facetSearch query in controllers state ([#778](https://github.com/coveo/ui-kit/issues/778)) ([aaf253b](https://github.com/coveo/ui-kit/commit/aaf253bad592e0888efa9f4291c26d5865caa53d))

## 0.13.0-alpha.7

## 0.13.0-alpha.6

### Features

- **atomic,headless:** clearFiltersOnNewQuery ([#770](https://github.com/coveo/ui-kit/issues/770)) ([6bd5f1b](https://github.com/coveo/ui-kit/commit/6bd5f1b0279b1fb2164872caf5bd240a0d59d52c))

## 0.13.0-alpha.5

## 0.13.0-alpha.2

### Bug Fixes

- **headless:** make ec_thumbnails array ([#761](https://github.com/coveo/ui-kit/issues/761)) ([117435a](https://github.com/coveo/ui-kit/commit/117435a45e0e8281adbfee4e8da0622a872da5e2))

## 0.13.0-alpha.1

## 0.13.0-alpha.0

### Features

- add loadSearchActions ([#742](https://github.com/coveo/ui-kit/issues/742)) ([68cd845](https://github.com/coveo/ui-kit/commit/68cd845307f7ac08befba455dfe6d7ec6bc6e11d))

## 0.12.0

## 0.12.0-alpha.0

### Features

- **atomic:** set headless language config on atomic language change ([#746](https://github.com/coveo/ui-kit/issues/746)) ([e895404](https://github.com/coveo/ui-kit/commit/e895404d311b5eac19245b46ff7f842979b968d6))

## 0.11.0

## 0.11.0-alpha.12

### Bug Fixes

- **headless:** fix create engine logger before validation ([#745](https://github.com/coveo/ui-kit/issues/745)) ([c02f9cb](https://github.com/coveo/ui-kit/commit/c02f9cbf6f3f5b5408b8b5c8038677f56da0a783))

## 0.11.0-alpha.10

### Features

- **headless:** add clear method to facet search ([#738](https://github.com/coveo/ui-kit/issues/738)) ([795804e](https://github.com/coveo/ui-kit/commit/795804ebe555ee9842d3ec2eca2cb3fadcbd74b6))

## 0.11.0-alpha.8

## 1.1.0-alpha.3

## 1.1.0-alpha.1

## 1.1.0-alpha.0

### Features

- **headless:** add case assist API client ([#711](https://github.com/coveo/ui-kit/issues/711)) ([f632af1](https://github.com/coveo/ui-kit/commit/f632af1207794f038444431fef27c751d8a11556))

## 0.11.0-alpha.5

### Bug Fixes

- **atomic:** add original query to did you mean controller ([#675](https://github.com/coveo/ui-kit/issues/675)) ([abe9f22](https://github.com/coveo/ui-kit/commit/abe9f22b25aaf6769247e978864beb7c95a5e000))

## 0.11.0-alpha.3

### Bug Fixes

- **headless:** add wildcards in facet search initially query ([#714](https://github.com/coveo/ui-kit/issues/714)) ([f703d4e](https://github.com/coveo/ui-kit/commit/f703d4ec4a16d11d251572ceae454a463c55dd9d))

## 0.11.0-alpha.2

## 0.10.0

## 0.10.0-alpha.17

### Features

- **atomic:** use the getFacetState method of the SearchPageClientProvider ([#696](https://github.com/coveo/ui-kit/issues/696)) ([729163e](https://github.com/coveo/ui-kit/commit/729163eb111e4e1d65755db96b7e850163f82319))

## 0.10.0-alpha.16

## 0.10.0-alpha.15

### Features

- **atomic:** add path to CategoryFacet search ([#690](https://github.com/coveo/ui-kit/issues/690)) ([9b7b002](https://github.com/coveo/ui-kit/commit/9b7b0028c510bf61950206e6d81421ed6e9282d3))
- **headless:** log document quickview event ([#694](https://github.com/coveo/ui-kit/issues/694)) ([14227e8](https://github.com/coveo/ui-kit/commit/14227e8e20a966c3f4a96e59eb1227b312f833cf))

## 0.10.0-alpha.14

## 0.10.0-alpha.13

### Features

- **headless:** expose debug actions ([#692](https://github.com/coveo/ui-kit/issues/692)) ([dc156d0](https://github.com/coveo/ui-kit/commit/dc156d0d507a8568b41557ee5e98d856b156320d))

## 0.10.0-alpha.12

### Features

- **headless:** add isLoading to Quickview controller ([#686](https://github.com/coveo/ui-kit/issues/686)) ([8596c33](https://github.com/coveo/ui-kit/commit/8596c337545ad96e25d13c77e7057f22ca300af9))

## 0.10.0-alpha.11

### Features

- **atomic:** Add quickview and modal components ([#672](https://github.com/coveo/ui-kit/issues/672)) ([4c7d99b](https://github.com/coveo/ui-kit/commit/4c7d99bd9e7e29f01d1b4c33f1262543101322c7))

## 0.10.0-alpha.10

### Bug Fixes

- **headless:** add full path as UA category facet value ([#677](https://github.com/coveo/ui-kit/issues/677)) ([800c7c7](https://github.com/coveo/ui-kit/commit/800c7c709344b2b180c2f36abad196297017ceaa))

## 0.10.0-alpha.7

## 0.10.0-alpha.6

## 0.10.0-alpha.4

### Features

- **headless:** add Quickview controller ([#627](https://github.com/coveo/ui-kit/issues/627)) ([6e9fbf3](https://github.com/coveo/ui-kit/commit/6e9fbf3fb824f09d48b451e8d61523ba9a1127b4))

## 0.10.0-alpha.3

### Bug Fixes

- **headless:** throw error when start of range is greater than the end of the range ([#639](https://github.com/coveo/ui-kit/issues/639)) ([0753563](https://github.com/coveo/ui-kit/commit/075356395387b701d01e8f52d17675655f3fbfdb))

## 0.10.0-alpha.0

### Features

- **headless,atomic:** exposed build version ([#633](https://github.com/coveo/ui-kit/issues/633)) ([9878a98](https://github.com/coveo/ui-kit/commit/9878a98a66d2b31dac453f90d501beff4a003d82))

## 0.9.0

## 0.9.0-alpha.9

## 0.9.0-alpha.7

### Features

- **atomic,headless:** add UrlHashManager controller & handle hash change in atomic ([#645](https://github.com/coveo/ui-kit/issues/645)) ([a3af1a3](https://github.com/coveo/ui-kit/commit/a3af1a33ebb544e5e4da55e373c6af89a148a15f))

## 0.9.0-alpha.0

### Features

- **productrecommendations:** allow adding additional fields ([#630](https://github.com/coveo/ui-kit/issues/630)) ([a403931](https://github.com/coveo/ui-kit/commit/a40393150f48a60042833c67b7b79a358086423f))

## 0.8.1-alpha.0

## 0.8.0

## 0.8.0-alpha.20

## 0.8.0-alpha.19

## 0.8.0-alpha.17

## 0.8.0-alpha.16

### Features

- **headless:** add moreResultsAvailable to ResultList state ([#611](https://github.com/coveo/ui-kit/issues/611)) ([fa85a5c](https://github.com/coveo/ui-kit/commit/fa85a5cda5087adb3d451048c2a4e0534e627f9d))

## 0.8.0-alpha.15

### Features

- **atomic,headless:** complete atomic-query-error & return generic platform errors ([#605](https://github.com/coveo/ui-kit/issues/605)) ([dee98b8](https://github.com/coveo/ui-kit/commit/dee98b831c09e993f7c0e68787d3da1c8a8edbd4))

## 0.8.0-alpha.12

## 0.8.0-alpha.10

## 0.8.0-alpha.9

### Features

- **atomic:** breadcrumb manager ([#574](https://github.com/coveo/ui-kit/issues/574)) ([5c8b9af](https://github.com/coveo/ui-kit/commit/5c8b9afde01fb5a014defa776932ce7c38b57514))

## 0.8.0-alpha.8

## 0.8.0-alpha.7

## 0.8.0-alpha.5

## 0.8.0-alpha.3

## 0.8.0-alpha.2

## 0.8.0-alpha.1

### Bug Fixes

- **atomic:** prepend timestamp to the results key ([#589](https://github.com/coveo/ui-kit/issues/589)) ([d9d6701](https://github.com/coveo/ui-kit/commit/d9d670125f526ab24074f7ad354bd11a47d09508))

## 0.7.0

## 0.7.0-alpha.39

## 0.7.0-alpha.38

## 0.7.0-alpha.36

## 0.7.0-alpha.35

## 0.7.0-alpha.34

## 0.7.0-alpha.33

## 0.7.0-alpha.31

### Bug Fixes

- **headless:** allowed the constant query to be unset ([#522](https://github.com/coveo/ui-kit/issues/522)) ([07dbcf2](https://github.com/coveo/ui-kit/commit/07dbcf2ab0e53cbd0056d4d074832661ea9367f6))

## 0.7.0-alpha.30

## 0.7.0-alpha.29

## 0.7.0-alpha.26

## 0.7.0-alpha.25

## 0.7.0-alpha.24

### Bug Fixes

- **headless:** made RelevanceInspector call its subscribers when enabled/disabled ([#530](https://github.com/coveo/ui-kit/issues/530)) ([12450ea](https://github.com/coveo/ui-kit/commit/12450ea69ace9c4273c4499a0d1d6e03da022649))

## 0.7.0-alpha.23

## 0.7.0-alpha.22

### Features

- **atomic:** category Facet ([#542](https://github.com/coveo/ui-kit/issues/542)) ([cdd2c01](https://github.com/coveo/ui-kit/commit/cdd2c01c0eb34585c703f03fd6b764723c77b3e0))

## 0.7.0-alpha.21

### Features

- **headless:** made facet manager's sort results include every payload ([#548](https://github.com/coveo/ui-kit/issues/548)) ([3bdb34d](https://github.com/coveo/ui-kit/commit/3bdb34da9f1c6f6c6fd972c8f10629e118564f44))

## 0.7.0-alpha.20

## 0.7.0-alpha.19

## 0.7.0-alpha.17

### Features

- **headless:** add support for locale parameter + analytics language ([#532](https://github.com/coveo/ui-kit/issues/532)) ([49b8318](https://github.com/coveo/ui-kit/commit/49b83182c0c1569198c4c1a5572310c1bd2d5f04))

## 0.7.0-alpha.16

## 0.7.0-alpha.15

## 0.7.0-alpha.14

## 0.7.0-alpha.13

## 0.7.0-alpha.12

## 0.7.0-alpha.11

### Bug Fixes

- **headless:** support multiple author for a document for analytics ([#515](https://github.com/coveo/ui-kit/issues/515)) ([a0c7c48](https://github.com/coveo/ui-kit/commit/a0c7c486c2ee1d0e750579ec965ac9c606a31294))

### Features

- **atomic,headless:** add highlights, atomic-result-excerpt & atomic-result-uri components ([#524](https://github.com/coveo/ui-kit/issues/524)) ([2b73da1](https://github.com/coveo/ui-kit/commit/2b73da10bbfdf52d9ada6533b532b9ae7463cd98))

## 0.7.0-alpha.10

## 0.7.0-alpha.3

## 0.7.0-alpha.2

### Features

- **headless:** added `ResultLinkAnalytics` ([#492](https://github.com/coveo/ui-kit/issues/492)) ([de45056](https://github.com/coveo/ui-kit/commit/de45056386fd0b487c835090bb68f37aab8652aa))

## 0.7.0-alpha.1

### Bug Fixes

- **headless:** remove history initial state deconstruction ([#514](https://github.com/coveo/ui-kit/issues/514)) ([3e1035c](https://github.com/coveo/ui-kit/commit/3e1035cda793106f52ff4e48c2903eff5c55a733))

## 0.7.0-alpha.0

### Bug Fixes

- **headless:** only compare selected values for facets history ([#510](https://github.com/coveo/ui-kit/issues/510)) ([026b517](https://github.com/coveo/ui-kit/commit/026b51794e50e97b26d01ca65ae5c61b72cbdbb6))

### Features

- **atomic,headless:** add search status controller and handle state ([#511](https://github.com/coveo/ui-kit/issues/511)) ([39a375b](https://github.com/coveo/ui-kit/commit/39a375b2290a0cfe299cfa82b119cb2c6148f5c8))

## 0.6.1-alpha.0

## 0.6.0

### Features

- **atomic:** atomic-query-summary & atomic-no-results components completion ([#491](https://github.com/coveo/ui-kit/issues/491)) ([83f8b05](https://github.com/coveo/ui-kit/commit/83f8b05676dc5d6290d615afc8b6c0d212618f54))

## 0.6.0-alpha.8

### Bug Fixes

- **headless:** refactored undoable to remove initial state and update only on snapshots ([#498](https://github.com/coveo/ui-kit/issues/498)) ([bb01bef](https://github.com/coveo/ui-kit/commit/bb01befc5bd828477bf342be7bce022c75b77c69))

## 0.6.0-alpha.7

## 0.6.0-alpha.6

### Bug Fixes

- **headless:** remove #state attribute from FacetSearch interface ([#493](https://github.com/coveo/ui-kit/issues/493)) ([845b18b](https://github.com/coveo/ui-kit/commit/845b18b2e3745ea06988b4823329c615e0f7ce5e))

## 0.6.0-alpha.4

### Bug Fixes

- **headless:** made `executeSearch` always log analytics events after the query ([#489](https://github.com/coveo/ui-kit/issues/489)) ([97908f2](https://github.com/coveo/ui-kit/commit/97908f206823f673c15be2ead00ada711b61b31e))

## 0.6.0-alpha.2

### Features

- **headless:** add preprocessRequest for both Analytics/SearchAPI ([#488](https://github.com/coveo/ui-kit/issues/488)) ([c026310](https://github.com/coveo/ui-kit/commit/c0263106cf6328556893874b37d7521e42f73d5a))

## 0.6.0-alpha.1

## 0.6.0-alpha.0

### Features

- **atomic:** atomic-sort-dropdown completion ([#475](https://github.com/coveo/ui-kit/issues/475)) ([64ff6d8](https://github.com/coveo/ui-kit/commit/64ff6d8394b05bc03a50fe813a174ed40a8b7ff1))

## 0.5.0

### Features

- **atomic:** update search box styles ([#468](https://github.com/coveo/ui-kit/issues/468)) ([4ee87e5](https://github.com/coveo/ui-kit/commit/4ee87e58c7d48db983dbace7fb42d6e7e5bf824d))

## 0.5.0-alpha.2

### Features

- **headless:** bump rtk to 1.5.0 ([#470](https://github.com/coveo/ui-kit/issues/470)) ([92d48dc](https://github.com/coveo/ui-kit/commit/92d48dc52970876826af39b95a9ae77d084ad380))

## 0.5.0-alpha.1

## 0.5.0-alpha.0

### Features

- **atomic:** atomic-pager & atomic-result-per-page components completion ([#456](https://github.com/coveo/ui-kit/issues/456)) ([af75a9b](https://github.com/coveo/ui-kit/commit/af75a9bc918d98ef8fe65d8b2899190e432de227))

## 0.4.0

## 0.4.0-alpha.8

## 0.4.0-alpha.7

## 0.4.0-alpha.4

## 0.3.0

## 0.3.0-alpha.5

## 0.3.0-alpha.4

### Bug Fixes

- **headless:** pass searchUid for recommendation analytics events ([#430](https://github.com/coveo/ui-kit/issues/430)) ([03ef3c1](https://github.com/coveo/ui-kit/commit/03ef3c139bf4344f613152cc133b391b7e4595f0))

## 0.3.0-alpha.0

### Bug Fixes

- **headless:** improve PreprocessRequestMiddleware type; simplify PlatformClientCallOptions type ([#424](https://github.com/coveo/ui-kit/issues/424)) ([aa64491](https://github.com/coveo/ui-kit/commit/aa644917aa66a0e8071b7bb1ee3872e6ce808085))

### Features

- **headless:** export deselectAllFacets action and Facet Actions ([#419](https://github.com/coveo/ui-kit/issues/419)) ([8c2ed8f](https://github.com/coveo/ui-kit/commit/8c2ed8f64d529b3b97f2ab4759e4fe96815bd48f))

## 0.2.1

## 0.2.1-alpha.0

### Bug Fixes

- **headless:** make AbortController usable in locker service ([#420](https://github.com/coveo/ui-kit/issues/420)) ([ac1cc8b](https://github.com/coveo/ui-kit/commit/ac1cc8bd6ea689d9324c604ce05db7f263bbc0da))

## 0.2.0

## 0.2.0-alpha.10

## 0.2.0-alpha.9

### Features

- **headless:** add support for deselecting breadcrumb directly from the manager ([#406](https://github.com/coveo/ui-kit/issues/406)) ([ae7ecaf](https://github.com/coveo/ui-kit/commit/ae7ecaf859ec02374ee06d3599fd546d6312995a))

## 0.2.0-alpha.7

## 0.2.0-alpha.6

## 0.2.0-alpha.5

### Features

- **headless:** add unit tests to controller action thunks ([#394](https://github.com/coveo/ui-kit/issues/394)) ([337ed6d](https://github.com/coveo/ui-kit/commit/337ed6d6a9fcfd3b9265224d00a2f3c14d06fe72))

## 0.2.0-alpha.4

### Bug Fixes

- **headless:** add breadcrumbs actions and log breadcrumb analytics ([#362](https://github.com/coveo/ui-kit/issues/362)) ([33a3fb7](https://github.com/coveo/ui-kit/commit/33a3fb71049f564fa87771d6070f9471dd559630))

## 0.2.0-alpha.3

### Bug Fixes

- **headless:** on category facet breadcrumb click, reset numberOfValues to initial value ([#380](https://github.com/coveo/ui-kit/issues/380)) ([74e159f](https://github.com/coveo/ui-kit/commit/74e159ff48ac637b1fcf0ccd44b46e233409d699))

### Features

- **headless:** send context info inside analytics event payload ([#389](https://github.com/coveo/ui-kit/issues/389)) ([f97f9e4](https://github.com/coveo/ui-kit/commit/f97f9e4a416ad3b7f58451035ded5b28f31eda5a))

## 0.1.0

## 0.1.0-alpha.113

### Bug Fixes

- **headless:** make validateResultPayload less strict ([#388](https://github.com/coveo/ui-kit/issues/388)) ([197da05](https://github.com/coveo/ui-kit/commit/197da05c0051b2fdeeb992b7ca5ff9f22d1d0832))

## 0.1.0-alpha.112

## 0.1.0-alpha.111

### Bug Fixes

- **headless:** save facet order in the history state ([#372](https://github.com/coveo/ui-kit/issues/372)) ([aefb3d3](https://github.com/coveo/ui-kit/commit/aefb3d383a4497985a58fff362c1cfcf34ffc434))

## 0.1.0-alpha.110

### Bug Fixes

- **headless:** get queryCorrections from fetched response instead of retried response ([#377](https://github.com/coveo/ui-kit/issues/377)) ([3a00391](https://github.com/coveo/ui-kit/commit/3a00391d0a43a16b4ef7f1cfe1e0d1f232f0d42f))

## 0.1.0-alpha.109

## 0.1.0-alpha.108

## 0.1.0-alpha.107

## 0.1.0-alpha.106

### Features

- **headless:** support numeric and date facets in url ([#356](https://github.com/coveo/ui-kit/issues/356)) ([e975aa9](https://github.com/coveo/ui-kit/commit/e975aa9450d15efe29aa0f73c41931647c816c20))

## 0.1.0-alpha.105

### Features

- **headless:** add support for coveo analytics runtimes ([#360](https://github.com/coveo/ui-kit/issues/360)) ([ce9cf6e](https://github.com/coveo/ui-kit/commit/ce9cf6ee6f38ee78d059092f1a64a89033ab999e))

## 0.1.0-alpha.104

## 0.1.0-alpha.103

## 0.1.0-alpha.102

## 0.1.0-alpha.101

### Features

- **headless:** dispatch analyticsAction before retrying query with correction ([079fbdd](https://github.com/coveo/ui-kit/commit/079fbdd32af45cf47b5df3550567d7da267d4cba))

## 0.1.0-alpha.100

### Bug Fixes

- **headless:** fix facet state analytics ([#346](https://github.com/coveo/ui-kit/issues/346)) ([592233f](https://github.com/coveo/ui-kit/commit/592233f8521f0798b6ccfb590bef38291e561495))

## 0.1.0-alpha.99

### Features

- **headless:** logQueryError when there is a query error ([#357](https://github.com/coveo/ui-kit/issues/357)) ([c01bf2c](https://github.com/coveo/ui-kit/commit/c01bf2c33df7dd8ccbdd143c8a6666c96e5c70cd))

## 0.1.0-alpha.98

### Features

- **atomic,headless:** add infinite scroll with preventative measures for consecutive queries ([#347](https://github.com/coveo/ui-kit/issues/347)) ([bc49c12](https://github.com/coveo/ui-kit/commit/bc49c120e49e654b2f82d07a3f0fd7c60ef4e2cd))

## 0.1.0-alpha.97

### Bug Fixes

- **recommendations:** remove maximum age from product recommendations ([#354](https://github.com/coveo/ui-kit/issues/354)) ([61a0b08](https://github.com/coveo/ui-kit/commit/61a0b0878541b3fe4257658054a8f86cc1c2d19b))

## 0.1.0-alpha.96

### Bug Fixes

- **headless:** logActionErrorMiddleware should only stop on SchemaValidationError ([#353](https://github.com/coveo/ui-kit/issues/353)) ([ddd72ec](https://github.com/coveo/ui-kit/commit/ddd72ec9728ac548a1203e6325ed86cefb1bf37f))

## 0.1.0-alpha.95

### Features

- **headless:** support category facets in url ([#336](https://github.com/coveo/ui-kit/issues/336)) ([eb2f7b9](https://github.com/coveo/ui-kit/commit/eb2f7b97648071059b88fdf2ef45b33525a8da63))

## 0.1.0-alpha.94

### Features

- **headless:** change ResultTemplateManager to a method and log error on validation ([#349](https://github.com/coveo/ui-kit/issues/349)) ([8f6b2d8](https://github.com/coveo/ui-kit/commit/8f6b2d87ae76ffbad011ba5bdce64fb7c5ab0758))

## 0.1.0-alpha.93

### Bug Fixes

- **headlesss:** fixed number of values for Category facet ([#350](https://github.com/coveo/ui-kit/issues/350)) ([a75636d](https://github.com/coveo/ui-kit/commit/a75636d2a46f840d0e4678972c0eb833f09f52e3))

### Features

- **headless:** add #f url parameter ([#326](https://github.com/coveo/ui-kit/issues/326)) ([239af65](https://github.com/coveo/ui-kit/commit/239af658f60d678f25400cbb0d27dc1d63064a3a))

## 0.1.0-alpha.92

### Features

- **headless:** prevent calling fetchMoreResults multiple times ([#342](https://github.com/coveo/ui-kit/issues/342)) ([d34e9c1](https://github.com/coveo/ui-kit/commit/d34e9c177d1d7a0c89c716f864778e1c743cf912))

## 0.1.0-alpha.91

## 0.1.0-alpha.90

## 0.1.0-alpha.89

### Features

- **atomic,headless:** improve engine error handling ([#331](https://github.com/coveo/ui-kit/issues/331)) ([bc8082f](https://github.com/coveo/ui-kit/commit/bc8082f151bf81d606efc6b398bb757de08f3fc1))
- **headless:** cancel successive search requests ([#332](https://github.com/coveo/ui-kit/issues/332)) ([8116b8f](https://github.com/coveo/ui-kit/commit/8116b8fb8f5e1dcf2ca9924cbfe34bba1c2a6a12))

## 0.1.0-alpha.88

### Features

- **atomic,headless:** set atomic facet's facetId to deterministic value from controller. ([#330](https://github.com/coveo/ui-kit/issues/330)) ([f39855c](https://github.com/coveo/ui-kit/commit/f39855cb195f69e743a0c60175ce27ddefe2a860))

## 0.1.0-alpha.87

### Features

- **atomic:** breadcrumbs styling ([#264](https://github.com/coveo/ui-kit/issues/264)) ([d9dbcc4](https://github.com/coveo/ui-kit/commit/d9dbcc422c7e244209c94135b6e2e56775d995c8))

## 0.1.0-alpha.86

### Bug Fixes

- **headless:** fix facet search for headless controllers facet controllers ([#325](https://github.com/coveo/ui-kit/issues/325)) ([d104f1e](https://github.com/coveo/ui-kit/commit/d104f1e9a7cfe8bd6d98deb181ca46cac69cf4eb))
- **headless:** fix log custom event with new ua version ([#327](https://github.com/coveo/ui-kit/issues/327)) ([c41bbb6](https://github.com/coveo/ui-kit/commit/c41bbb6ffe82e96f6362bd3a357e30020eb31de2))

### Features

- **headless:** add debug search parameter to be serializable/deserializable ([#317](https://github.com/coveo/ui-kit/issues/317)) ([c6a8383](https://github.com/coveo/ui-kit/commit/c6a838336a724a6416120977ffb5b1b15c4cc663))

## 0.1.0-alpha.85

### Features

- **headless:** log actions validation errors ([#310](https://github.com/coveo/ui-kit/issues/310)) ([9397844](https://github.com/coveo/ui-kit/commit/93978444eae51a5bb88d0fa63b8e8c8e3892e452))

## 0.1.0-alpha.83

### Features

- **headless:** added middleware to preprocess responses ([#304](https://github.com/coveo/ui-kit/issues/304)) ([20a834d](https://github.com/coveo/ui-kit/commit/20a834d214b6690740c00df3f9c448370bf1e136))

## 0.1.0-alpha.82

## 0.1.0-alpha.81

### Bug Fixes

- **headless:** throw an error from Bueno when facet id is invalid ([#314](https://github.com/coveo/ui-kit/issues/314)) ([6deacb2](https://github.com/coveo/ui-kit/commit/6deacb2e48c8ad08115e716d1cfebe47c3b41ea1))

## 0.1.0-alpha.80

### Features

- **headless,atomic:** add basic debug mode ([#296](https://github.com/coveo/ui-kit/issues/296)) ([c1af0a5](https://github.com/coveo/ui-kit/commit/c1af0a55fcc8130f54999a4fbc382edb8695f270))

## 0.1.0-alpha.79

### Features

- **headless:** support more search parameters in url ([#308](https://github.com/coveo/ui-kit/issues/308)) ([d78b31f](https://github.com/coveo/ui-kit/commit/d78b31f383d15a2aca4c67ac9e2f7430fc985c8b))

## 0.1.0-alpha.77

### Bug Fixes

- **headless:** generate facet ids deterministically ([#303](https://github.com/coveo/ui-kit/issues/303)) ([892ddcb](https://github.com/coveo/ui-kit/commit/892ddcb4847a8bb254d9e479c5ff5a9a23197626))

## 0.1.0-alpha.75

### Features

- **headless,atomic:** add infinite scrolling ([#305](https://github.com/coveo/ui-kit/issues/305)) ([ea1f55b](https://github.com/coveo/ui-kit/commit/ea1f55b347d0f70454e84bb54961b3c1d3d939a8))

## 0.1.0-alpha.74

### Features

- **headless:** export analytics actions for all features ([#298](https://github.com/coveo/ui-kit/issues/298)) ([fe5ffc0](https://github.com/coveo/ui-kit/commit/fe5ffc0e0033d1795afac7eee6829486febfac2e))

## 0.1.0-alpha.73

### Features

- **headless:** log analytics requests/responses ([2611d43](https://github.com/coveo/ui-kit/commit/2611d43057413b25e0caa1dc1cb3a3410a299cd7))

## 0.1.0-alpha.72

### Features

- **headless:** deselectAllFacets action ([#287](https://github.com/coveo/ui-kit/issues/287)) ([6b42111](https://github.com/coveo/ui-kit/commit/6b421117992ae7666250af25e39eb0823fb6dc8e))

## 0.1.0-alpha.71

### Features

- **headless:** add Bueno Validation to HeadlessEngine ([#297](https://github.com/coveo/ui-kit/issues/297)) ([72f9bac](https://github.com/coveo/ui-kit/commit/72f9bacb1d792a96e582da71321421ef8ce7d309))

## 0.1.0-alpha.69

### Features

- **headless:** add search-parameter-manager controller ([#283](https://github.com/coveo/ui-kit/issues/283)) ([4b3b7ed](https://github.com/coveo/ui-kit/commit/4b3b7ed58e68355eaeaa595689748ba3b28963e1))

## 0.1.0-alpha.68

### Bug Fixes

- **headless:** prevent logging search box sumbit when clicking a query suggestion. ([#286](https://github.com/coveo/ui-kit/issues/286)) ([79ef4a5](https://github.com/coveo/ui-kit/commit/79ef4a5e2a91ab315c5ff0a5a77ad5382bfd7566))

## 0.1.0-alpha.66

### Features

- **headless:** add fieldsToInclude on headless result list controller ([#272](https://github.com/coveo/ui-kit/issues/272)) ([697034e](https://github.com/coveo/ui-kit/commit/697034e1aa55af533c488fa2b72503507beac4d6))

## 0.1.0-alpha.65

### Features

- **headless:** added middleware to allow for request preprocessing ([#285](https://github.com/coveo/ui-kit/issues/285)) ([0037051](https://github.com/coveo/ui-kit/commit/00370516c575848bbfe3e811395a10f0bf035e25))

## 0.1.0-alpha.64

### Features

- **headless:** add a logging library, pino ([#284](https://github.com/coveo/ui-kit/issues/284)) ([608e4c1](https://github.com/coveo/ui-kit/commit/608e4c126a55eb903872afcca0cd194e42711ce1))

## 0.1.0-alpha.63

## 0.1.0-alpha.62

### Features

- **headless:** expose hook to preprocess analytics events ([2012fe7](https://github.com/coveo/ui-kit/commit/2012fe795d74a6e21ed2c1d1c91e32ce7d19d3d0))

## 0.1.0-alpha.61

### Bug Fixes

- **headless:** move numberOfSuggestions condition to #showSuggestions ([618d69b](https://github.com/coveo/ui-kit/commit/618d69b4fdabe7a38dbfeab218ad63d58cf57a9f))

## 0.1.0-alpha.60

### Bug Fixes

- **headless:** make standalone search-box options optional ([1c7e4cd](https://github.com/coveo/ui-kit/commit/1c7e4cdecbc5a533a8f910d19cba1516a516235e))

## 0.1.0-alpha.58

### Features

- **headless:** add enableQuerySyntax parameter on SearchBox & Standalone SearchBox ([417a6b3](https://github.com/coveo/ui-kit/commit/417a6b3835e66af4cf2f859dffe58a8f32262ee8))

## 0.1.0-alpha.57

### Features

- **atomic:** various improvements for the feedback demo (mostly customization) ([e928bf2](https://github.com/coveo/ui-kit/commit/e928bf26c78e29fb713d1d514b53f7b399097442))

## 0.1.0-alpha.56

## 0.1.0-alpha.55

## 0.1.0-alpha.53

### Features

- **headless:** Actions payload validation ([0a38be5](https://github.com/coveo/ui-kit/commit/0a38be552a86da06dcb7eb5387890f5dbfce4cf6))

## 0.1.0-alpha.52

### Features

- **headless:** validate facet controller options ([b93463e](https://github.com/coveo/ui-kit/commit/b93463e4b70acde18922aa424ca19498b18e5805))

## 0.1.0-alpha.51

### Features

- **atomic:** add styling for results ([3c31eee](https://github.com/coveo/ui-kit/commit/3c31eeee6cc299ec20624b42733a0443bb7be43b))

## 0.1.0-alpha.50

## 0.1.0-alpha.49

## 0.1.0-alpha.48

## 0.1.0-alpha.47

## 0.1.0-alpha.46

## 0.1.0-alpha.45

## 0.1.0-alpha.42

### Features

- **headless:** make store accessible from HeadlessEngine ([d29969c](https://github.com/coveo/ui-kit/commit/d29969c6ca6d2612850947d90efb78d75183cee1))

## 0.1.0-alpha.41

## 0.1.0-alpha.40

## 0.1.0-alpha.39

### Features

- **atomic:** Add Search Box interactivity and remove sub components ([34867ec](https://github.com/coveo/ui-kit/commit/34867ec9bc6bc8cfdf961de2b5c36b94aa005e70))
- **bueno:** add context message to #schema.validate, validate ResultsPerPage initialState ([d02dcee](https://github.com/coveo/ui-kit/commit/d02dceef7f5db7c89396bfdff0d3bb28120d2e72))

## 0.1.0-alpha.38

## 0.1.0-alpha.37

## 0.1.0-alpha.36

## 0.1.0-alpha.35

## 0.1.0-alpha.34

## 0.1.0-alpha.33

### Bug Fixes

- **headless:** Fix missing export ([fac1eab](https://github.com/coveo/ui-kit/commit/fac1eab260ed649301ce0104aac6817195937bde))

## 0.1.0-alpha.32

## 0.1.0-alpha.30

## 0.1.0-alpha.29

### Bug Fixes

- **headless:** Fix typo recommendationAppReducers ([4dab140](https://github.com/coveo/ui-kit/commit/4dab1401410799a4d13166b922d37abf17827992))

## 0.1.0-alpha.28

### Features

- **headless:** add recommendation controller ([1e50a46](https://github.com/coveo/ui-kit/commit/1e50a461e38617a15cc64a3155f05bfb85100f70))

## 0.1.0-alpha.27

## 0.1.0-alpha.26

## 0.1.0-alpha.24

## 0.1.0-alpha.23

## 0.1.0-alpha.22

### Features

- **atomic:** document slots & add examples ([b8627a5](https://github.com/coveo/ui-kit/commit/b8627a5ea8e7d508331969a2e41533b3fa7d07c8))

## 0.1.0-alpha.21

### Bug Fixes

- **headless:** history undo/redo ([ed5a183](https://github.com/coveo/ui-kit/commit/ed5a18320d1d71ffd16e33ba1b2752832481da71))

## 0.1.0-alpha.19

## 0.1.0-alpha.18

## 0.1.0-alpha.17

## 0.1.0-alpha.16

## 0.1.0-alpha.15

## 0.1.0-alpha.14

## 0.1.0-alpha.13

## 0.1.0-alpha.12

## 0.1.0-alpha.11

## 0.1.0-alpha.10

## 0.1.0-alpha.9

## 0.1.0-alpha.8

### Features

- **headless:** basic recommendation state + reducers ([51717fd](https://github.com/coveo/ui-kit/commit/51717fd006d147a029a8c588ea6e5ee0c5400bce))

## 0.1.0-alpha.7

## 0.1.0-alpha.6

### Features

- **headless:** Refactor cq and aq as string in an single object ([7b0010a](https://github.com/coveo/ui-kit/commit/7b0010a4b75f8e1faef28a9211cc6596cc8f3bd8))

## 0.1.0-alpha.5

### Features

- **headless:** add support for analytics originLevel1/2/3 ([9795647](https://github.com/coveo/ui-kit/commit/979564732ebce12778cdd1caa2e858606ee28e06))
- **headless:** add visitorId to send to the searchAPI ([9ab80e1](https://github.com/coveo/ui-kit/commit/9ab80e1dcef0d7045d5622fcad488c1d6eedd369))

## [0.31.1](https://github.com/coveo/ui-kit/compare/v0.31.0...v0.31.1) (2021-06-22)

**Note:** Version bump only for package @coveo/headless

# [0.31.0](https://github.com/coveo/ui-kit/compare/v0.30.0...v0.31.0) (2021-06-21)

**Note:** Version bump only for package @coveo/headless

# [0.30.0](https://github.com/coveo/ui-kit/compare/v0.29.1...v0.30.0) (2021-06-21)

### Features

- **headless:** TriggerRedirection ([#875](https://github.com/coveo/ui-kit/issues/875)) ([1439c9c](https://github.com/coveo/ui-kit/commit/1439c9c5eda19355898a203024f3d85c1f191045))

## [0.29.1](https://github.com/coveo/ui-kit/compare/v0.29.0...v0.29.1) (2021-06-21)

**Note:** Version bump only for package @coveo/headless

# [0.29.0](https://github.com/coveo/ui-kit/compare/v0.28.1...v0.29.0) (2021-06-21)

### Features

- **headless:** handle smart snippet expand/collapse/like/dislike ([#904](https://github.com/coveo/ui-kit/issues/904)) ([2db0c85](https://github.com/coveo/ui-kit/commit/2db0c858abd0519a8f1b0731505a78b9b861942b))

## [0.28.1](https://github.com/coveo/ui-kit/compare/v0.28.0...v0.28.1) (2021-06-18)

**Note:** Version bump only for package @coveo/headless

# [0.28.0](https://github.com/coveo/ui-kit/compare/v0.27.0...v0.28.0) (2021-06-18)

**Note:** Version bump only for package @coveo/headless

# [0.27.0](https://github.com/coveo/ui-kit/compare/v0.26.0...v0.27.0) (2021-06-17)

### Bug Fixes

- **headless:** send originLevel3 to searchapi using referrer parameter ([#905](https://github.com/coveo/ui-kit/issues/905)) ([e5cde7a](https://github.com/coveo/ui-kit/commit/e5cde7ad512cdbc8606c178f50c5513cf9a089fb))

### Features

- **headless:** expose logRecommendationOpen action ([#902](https://github.com/coveo/ui-kit/issues/902)) ([68fca5b](https://github.com/coveo/ui-kit/commit/68fca5b58621d17afe8baeda4e12310b8167f483))

# [0.26.0](https://github.com/coveo/ui-kit/compare/v0.25.0...v0.26.0) (2021-06-17)

**Note:** Version bump only for package @coveo/headless

# [0.25.0](https://github.com/coveo/ui-kit/compare/v0.24.0...v0.25.0) (2021-06-17)

### Features

- **headless:** add analytics support for smart snippet feature ([#901](https://github.com/coveo/ui-kit/issues/901)) ([7079a04](https://github.com/coveo/ui-kit/commit/7079a04736f3d720cf0e02ea742241a6950cede3))
- **headless:** add single selection feature for facets ([#899](https://github.com/coveo/ui-kit/issues/899)) ([e250d58](https://github.com/coveo/ui-kit/commit/e250d58da7d52795119af885877e1580ddb36e75))

# [0.24.0](https://github.com/coveo/ui-kit/compare/v0.23.6...v0.24.0) (2021-06-17)

### Bug Fixes

- **headless:** prevented folding loop & added tests ([#894](https://github.com/coveo/ui-kit/issues/894)) ([b6d5542](https://github.com/coveo/ui-kit/commit/b6d5542165c6daf41055876b1c9d59a6a3c2e578))

### Features

- **headless:** initial support for question answering ([#897](https://github.com/coveo/ui-kit/issues/897)) ([45e7d64](https://github.com/coveo/ui-kit/commit/45e7d6490cde5fefd371795d3adb853629d9b05e))

## [0.23.3](https://github.com/coveo/ui-kit/compare/v0.23.2...v0.23.3) (2021-06-11)

### Bug Fixes

- **headless:** fix analytics payload for query suggestion selection ([#881](https://github.com/coveo/ui-kit/issues/881)) ([2b74297](https://github.com/coveo/ui-kit/commit/2b7429777c7c8d2e860fdbb579a4471fe7401c02))

## [0.23.1](https://github.com/coveo/ui-kit/compare/v0.23.0...v0.23.1) (2021-06-10)

**Note:** Version bump only for package @coveo/headless

# [0.23.0](https://github.com/coveo/ui-kit/compare/v0.22.1...v0.23.0) (2021-06-10)

**Note:** Version bump only for package @coveo/headless

## [0.22.1](https://github.com/coveo/ui-kit/compare/v0.22.0...v0.22.1) (2021-06-10)

### Bug Fixes

- **atomic,headless:** add new packages to dev files being copied ([#880](https://github.com/coveo/ui-kit/issues/880)) ([36ab657](https://github.com/coveo/ui-kit/commit/36ab6579cf0e301275bfde1f4d668e505842b323))

# [0.22.0](https://github.com/coveo/ui-kit/compare/v0.21.0...v0.22.0) (2021-06-09)

### Features

- **headless:** expose and migrate to new engines ([#872](https://github.com/coveo/ui-kit/issues/872)) ([23e61b3](https://github.com/coveo/ui-kit/commit/23e61b3f344b9e3f20995a21a6958711f64481d5))
- **headless:** expose generic analytics actions via loader function ([#873](https://github.com/coveo/ui-kit/issues/873)) ([b61e099](https://github.com/coveo/ui-kit/commit/b61e0990e577c3dec4a972bbcf44fa7659ab1951))

# [0.21.0](https://github.com/coveo/ui-kit/compare/v0.20.0...v0.21.0) (2021-06-09)

**Note:** Version bump only for package @coveo/headless

# [0.20.0](https://github.com/coveo/ui-kit/compare/v0.19.0...v0.20.0) (2021-06-08)

### Bug Fixes

- **headless:** use console.log for RelevanceInspector and deprecate logging method + option ([#870](https://github.com/coveo/ui-kit/issues/870)) ([ae2d6fb](https://github.com/coveo/ui-kit/commit/ae2d6fb9b9e89aa44cf0b57723f66deecc1671e5))

# [0.19.0](https://github.com/coveo/ui-kit/compare/v0.18.0...v0.19.0) (2021-06-08)

### Features

- **headless:** added folding show more ([#862](https://github.com/coveo/ui-kit/issues/862)) ([e0cc1dc](https://github.com/coveo/ui-kit/commit/e0cc1dcfe959f531070d85382da9b7742f2da594))
- **headless,atomic:** added error when losing connection ([#865](https://github.com/coveo/ui-kit/issues/865)) ([37e0dc6](https://github.com/coveo/ui-kit/commit/37e0dc6cbfbfca4b6d9c60c8bd2b2958ea00092f))

# [0.18.0](https://github.com/coveo/ui-kit/compare/v0.17.0...v0.18.0) (2021-06-08)

**Note:** Version bump only for package @coveo/headless

# [0.17.0](https://github.com/coveo/ui-kit/compare/v0.16.2...v0.17.0) (2021-06-07)

### Features

- **headless:** allow algorithm choice for Range Facets (equiprobable vs even distribution) ([#843](https://github.com/coveo/ui-kit/issues/843)) ([b1c5051](https://github.com/coveo/ui-kit/commit/b1c50513e0e24745ac90692a0ef32a62be6d8a75))

## [0.16.2](https://github.com/coveo/ui-kit/compare/v0.16.1...v0.16.2) (2021-06-02)

### Bug Fixes

- **headless:** fix invalid field usage for sourceName click event ([#860](https://github.com/coveo/ui-kit/issues/860)) ([4b49540](https://github.com/coveo/ui-kit/commit/4b49540b9bb12fff4d65702ed782866c92e8b2e6))

## [0.16.1](https://github.com/coveo/ui-kit/compare/v0.16.0...v0.16.1) (2021-06-02)

**Note:** Version bump only for package @coveo/headless

# [0.16.0](https://github.com/coveo/ui-kit/compare/v0.15.6...v0.16.0) (2021-06-02)

**Note:** Version bump only for package @coveo/headless

## [0.15.6](https://github.com/coveo/ui-kit/compare/v0.15.5...v0.15.6) (2021-06-01)

**Note:** Version bump only for package @coveo/headless

## [0.15.5](https://github.com/coveo/ui-kit/compare/v0.15.4...v0.15.5) (2021-06-01)

**Note:** Version bump only for package @coveo/headless

## [0.15.3](https://github.com/coveo/ui-kit/compare/v0.15.2...v0.15.3) (2021-06-01)

**Note:** Version bump only for package @coveo/headless

## [0.15.2](https://github.com/coveo/ui-kit/compare/v0.15.1...v0.15.2) (2021-05-31)

**Note:** Version bump only for package @coveo/headless

# [0.15.0](https://github.com/coveo/ui-kit/compare/v0.14.2...v0.15.0) (2021-05-31)

### Bug Fixes

- **atomic,headless:** change update hash strategy of the url manager ([#825](https://github.com/coveo/ui-kit/issues/825)) ([83b91ab](https://github.com/coveo/ui-kit/commit/83b91ab6ba954bcfbca8d79f292a03c09ab90ed9))
- **atomic,headless:** url manager only updates when the paramaters values change and not their order ([#834](https://github.com/coveo/ui-kit/issues/834)) ([5afb188](https://github.com/coveo/ui-kit/commit/5afb18815d7705fe287418cefec0721b8a781cd7))
- **headless:** modifying filters (facets) should reset the pagination ([#829](https://github.com/coveo/ui-kit/issues/829)) ([b787e56](https://github.com/coveo/ui-kit/commit/b787e56fb7f65ca570fc81500172485a2f5f0a82))

### Features

- **headless:** add #id option to tab controller; send originLevel2 as #tab parameter ([#828](https://github.com/coveo/ui-kit/issues/828)) ([cc96af1](https://github.com/coveo/ui-kit/commit/cc96af1ed25d44707c54c189f8d85b198db6b129))
- **headless:** allow configuration option to allow to specify redux dev tool "store name" ([#835](https://github.com/coveo/ui-kit/issues/835)) ([3da7472](https://github.com/coveo/ui-kit/commit/3da7472ac9ea9c5d4cb279c5e252bf9f0cafc8ba))

## [0.14.1](https://github.com/coveo/ui-kit/compare/v0.14.0...v0.14.1) (2021-05-19)

**Note:** Version bump only for package @coveo/headless

# [0.14.0](https://github.com/coveo/ui-kit/compare/v0.14.0-alpha.8...v0.14.0) (2021-05-19)

**Note:** Version bump only for package @coveo/headless

# [0.14.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.14.0-alpha.7...v0.14.0-alpha.8) (2021-05-18)

### Bug Fixes

- **headless:** prevent facet search race conditions ([#821](https://github.com/coveo/ui-kit/issues/821)) ([273f210](https://github.com/coveo/ui-kit/commit/273f210fce4a12def258de97aaad6d2200666d29))

# [0.14.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.14.0-alpha.6...v0.14.0-alpha.7) (2021-05-18)

### Features

- **atomic,headless:** quickview maximumDocumentSize parameter ([#800](https://github.com/coveo/ui-kit/issues/800)) ([7e8061f](https://github.com/coveo/ui-kit/commit/7e8061fccac9051fd4c4895b38afb03edabedf88))

# [0.14.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.14.0-alpha.5...v0.14.0-alpha.6) (2021-05-17)

### Bug Fixes

- **headless:** register missing reducers when needed ([#818](https://github.com/coveo/ui-kit/issues/818)) ([ee9cc89](https://github.com/coveo/ui-kit/commit/ee9cc8965a7bcaeab69693a432eb29a580a2f8de))

# [0.14.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.14.0-alpha.3...v0.14.0-alpha.4) (2021-05-13)

### Features

- **headless:** add advanced search query action loader ([#757](https://github.com/coveo/ui-kit/issues/757)) ([5b1911c](https://github.com/coveo/ui-kit/commit/5b1911c3c0ceb19683ceac4d8a4bb62d00e338a8))

# [0.14.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.14.0-alpha.2...v0.14.0-alpha.3) (2021-05-13)

**Note:** Version bump only for package @coveo/headless

# [0.14.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.13.2-alpha.1...v0.14.0-alpha.0) (2021-05-11)

### Features

- **headless:** added folding ([#740](https://github.com/coveo/ui-kit/issues/740)) ([06f52e8](https://github.com/coveo/ui-kit/commit/06f52e8f564ddf1bcdccf2f143b1119ffce40656))

# [0.13.0](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.10...v0.13.0) (2021-05-07)

### Features

- **atomic,headless:** expose facetSearch query in controllers state ([#778](https://github.com/coveo/ui-kit/issues/778)) ([aaf253b](https://github.com/coveo/ui-kit/commit/aaf253bad592e0888efa9f4291c26d5865caa53d))

# [0.13.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.6...v0.13.0-alpha.7) (2021-05-06)

**Note:** Version bump only for package @coveo/headless

# [0.13.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.5...v0.13.0-alpha.6) (2021-05-05)

### Features

- **atomic,headless:** clearFiltersOnNewQuery ([#770](https://github.com/coveo/ui-kit/issues/770)) ([6bd5f1b](https://github.com/coveo/ui-kit/commit/6bd5f1b0279b1fb2164872caf5bd240a0d59d52c))

# [0.13.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.4...v0.13.0-alpha.5) (2021-05-05)

**Note:** Version bump only for package @coveo/headless

# [0.13.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.1...v0.13.0-alpha.2) (2021-05-04)

### Bug Fixes

- **headless:** make ec_thumbnails array ([#761](https://github.com/coveo/ui-kit/issues/761)) ([117435a](https://github.com/coveo/ui-kit/commit/117435a45e0e8281adbfee4e8da0622a872da5e2))

# [0.13.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.0...v0.13.0-alpha.1) (2021-05-04)

**Note:** Version bump only for package @coveo/headless

# [0.13.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.12.0...v0.13.0-alpha.0) (2021-04-30)

### Features

- add loadSearchActions ([#742](https://github.com/coveo/ui-kit/issues/742)) ([68cd845](https://github.com/coveo/ui-kit/commit/68cd845307f7ac08befba455dfe6d7ec6bc6e11d))

# [0.12.0](https://github.com/coveo/ui-kit/compare/v0.12.0-alpha.0...v0.12.0) (2021-04-29)

**Note:** Version bump only for package @coveo/headless

# [0.12.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.11.1-alpha.0...v0.12.0-alpha.0) (2021-04-29)

### Features

- **atomic:** set headless language config on atomic language change ([#746](https://github.com/coveo/ui-kit/issues/746)) ([e895404](https://github.com/coveo/ui-kit/commit/e895404d311b5eac19245b46ff7f842979b968d6))

# [0.11.0](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.13...v0.11.0) (2021-04-29)

**Note:** Version bump only for package @coveo/headless

# [0.11.0-alpha.12](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.11...v0.11.0-alpha.12) (2021-04-29)

### Bug Fixes

- **headless:** fix create engine logger before validation ([#745](https://github.com/coveo/ui-kit/issues/745)) ([c02f9cb](https://github.com/coveo/ui-kit/commit/c02f9cbf6f3f5b5408b8b5c8038677f56da0a783))

# [0.11.0-alpha.10](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.9...v0.11.0-alpha.10) (2021-04-27)

### Features

- **headless:** add clear method to facet search ([#738](https://github.com/coveo/ui-kit/issues/738)) ([795804e](https://github.com/coveo/ui-kit/commit/795804ebe555ee9842d3ec2eca2cb3fadcbd74b6))

# [0.11.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.7...v0.11.0-alpha.8) (2021-04-21)

### Features

- **headless:** add case assist API client ([#711](https://github.com/coveo/ui-kit/issues/711)) ([f632af1](https://github.com/coveo/ui-kit/commit/f632af1207794f038444431fef27c751d8a11556))

# [0.11.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.4...v0.11.0-alpha.5) (2021-04-19)

### Bug Fixes

- **atomic:** add original query to did you mean controller ([#675](https://github.com/coveo/ui-kit/issues/675)) ([abe9f22](https://github.com/coveo/ui-kit/commit/abe9f22b25aaf6769247e978864beb7c95a5e000))

# [0.11.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.2...v0.11.0-alpha.3) (2021-04-16)

### Bug Fixes

- **headless:** add wildcards in facet search initially query ([#714](https://github.com/coveo/ui-kit/issues/714)) ([f703d4e](https://github.com/coveo/ui-kit/commit/f703d4ec4a16d11d251572ceae454a463c55dd9d))

# [0.11.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.1...v0.11.0-alpha.2) (2021-04-15)

**Note:** Version bump only for package @coveo/headless

# [0.10.0](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.20...v0.10.0) (2021-04-14)

**Note:** Version bump only for package @coveo/headless

# [0.10.0-alpha.17](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.16...v0.10.0-alpha.17) (2021-04-13)

### Features

- **atomic:** use the getFacetState method of the SearchPageClientProvider ([#696](https://github.com/coveo/ui-kit/issues/696)) ([729163e](https://github.com/coveo/ui-kit/commit/729163eb111e4e1d65755db96b7e850163f82319))

# [0.10.0-alpha.16](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.15...v0.10.0-alpha.16) (2021-04-13)

**Note:** Version bump only for package @coveo/headless

# [0.10.0-alpha.15](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.14...v0.10.0-alpha.15) (2021-04-12)

### Features

- **atomic:** add path to CategoryFacet search ([#690](https://github.com/coveo/ui-kit/issues/690)) ([9b7b002](https://github.com/coveo/ui-kit/commit/9b7b0028c510bf61950206e6d81421ed6e9282d3))
- **headless:** log document quickview event ([#694](https://github.com/coveo/ui-kit/issues/694)) ([14227e8](https://github.com/coveo/ui-kit/commit/14227e8e20a966c3f4a96e59eb1227b312f833cf))

# [0.10.0-alpha.14](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.13...v0.10.0-alpha.14) (2021-04-12)

**Note:** Version bump only for package @coveo/headless

# [0.10.0-alpha.13](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.12...v0.10.0-alpha.13) (2021-04-12)

### Features

- **headless:** expose debug actions ([#692](https://github.com/coveo/ui-kit/issues/692)) ([dc156d0](https://github.com/coveo/ui-kit/commit/dc156d0d507a8568b41557ee5e98d856b156320d))

# [0.10.0-alpha.12](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.11...v0.10.0-alpha.12) (2021-04-09)

### Features

- **headless:** add isLoading to Quickview controller ([#686](https://github.com/coveo/ui-kit/issues/686)) ([8596c33](https://github.com/coveo/ui-kit/commit/8596c337545ad96e25d13c77e7057f22ca300af9))

# [0.10.0-alpha.11](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.10...v0.10.0-alpha.11) (2021-04-09)

### Features

- **atomic:** Add quickview and modal components ([#672](https://github.com/coveo/ui-kit/issues/672)) ([4c7d99b](https://github.com/coveo/ui-kit/commit/4c7d99bd9e7e29f01d1b4c33f1262543101322c7))

# [0.10.0-alpha.10](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.9...v0.10.0-alpha.10) (2021-04-08)

### Bug Fixes

- **headless:** add full path as UA category facet value ([#677](https://github.com/coveo/ui-kit/issues/677)) ([800c7c7](https://github.com/coveo/ui-kit/commit/800c7c709344b2b180c2f36abad196297017ceaa))

# [0.10.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.6...v0.10.0-alpha.7) (2021-04-06)

**Note:** Version bump only for package @coveo/headless

# [0.10.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.5...v0.10.0-alpha.6) (2021-04-06)

**Note:** Version bump only for package @coveo/headless

# [0.10.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.3...v0.10.0-alpha.4) (2021-03-31)

### Features

- **headless:** add Quickview controller ([#627](https://github.com/coveo/ui-kit/issues/627)) ([6e9fbf3](https://github.com/coveo/ui-kit/commit/6e9fbf3fb824f09d48b451e8d61523ba9a1127b4))

# [0.10.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.2...v0.10.0-alpha.3) (2021-03-31)

### Bug Fixes

- **headless:** throw error when start of range is greater than the end of the range ([#639](https://github.com/coveo/ui-kit/issues/639)) ([0753563](https://github.com/coveo/ui-kit/commit/075356395387b701d01e8f52d17675655f3fbfdb))

# [0.10.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.9.0...v0.10.0-alpha.0) (2021-03-30)

### Features

- **headless,atomic:** exposed build version ([#633](https://github.com/coveo/ui-kit/issues/633)) ([9878a98](https://github.com/coveo/ui-kit/commit/9878a98a66d2b31dac453f90d501beff4a003d82))

# [0.9.0](https://github.com/coveo/ui-kit/compare/v0.9.0-alpha.9...v0.9.0) (2021-03-26)

**Note:** Version bump only for package @coveo/headless

# [0.9.0-alpha.9](https://github.com/coveo/ui-kit/compare/v0.9.0-alpha.8...v0.9.0-alpha.9) (2021-03-26)

**Note:** Version bump only for package @coveo/headless

# [0.9.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.9.0-alpha.6...v0.9.0-alpha.7) (2021-03-25)

### Features

- **atomic,headless:** add UrlHashManager controller & handle hash change in atomic ([#645](https://github.com/coveo/ui-kit/issues/645)) ([a3af1a3](https://github.com/coveo/ui-kit/commit/a3af1a33ebb544e5e4da55e373c6af89a148a15f))

# [0.9.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.8.1-alpha.0...v0.9.0-alpha.0) (2021-03-18)

### Features

- **productrecommendations:** allow adding additional fields ([#630](https://github.com/coveo/ui-kit/issues/630)) ([a403931](https://github.com/coveo/ui-kit/commit/a40393150f48a60042833c67b7b79a358086423f))

## [0.8.1-alpha.0](https://github.com/coveo/ui-kit/compare/v0.8.0...v0.8.1-alpha.0) (2021-03-17)

**Note:** Version bump only for package @coveo/headless

# [0.8.0](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.26...v0.8.0) (2021-03-17)

**Note:** Version bump only for package @coveo/headless

# [0.8.0-alpha.20](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.19...v0.8.0-alpha.20) (2021-03-15)

**Note:** Version bump only for package @coveo/headless

# [0.8.0-alpha.19](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.18...v0.8.0-alpha.19) (2021-03-15)

**Note:** Version bump only for package @coveo/headless

# [0.8.0-alpha.17](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.16...v0.8.0-alpha.17) (2021-03-15)

**Note:** Version bump only for package @coveo/headless

# [0.8.0-alpha.16](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.15...v0.8.0-alpha.16) (2021-03-12)

### Features

- **headless:** add moreResultsAvailable to ResultList state ([#611](https://github.com/coveo/ui-kit/issues/611)) ([fa85a5c](https://github.com/coveo/ui-kit/commit/fa85a5cda5087adb3d451048c2a4e0534e627f9d))

# [0.8.0-alpha.15](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.14...v0.8.0-alpha.15) (2021-03-12)

### Features

- **atomic,headless:** complete atomic-query-error & return generic platform errors ([#605](https://github.com/coveo/ui-kit/issues/605)) ([dee98b8](https://github.com/coveo/ui-kit/commit/dee98b831c09e993f7c0e68787d3da1c8a8edbd4))

# [0.8.0-alpha.12](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.11...v0.8.0-alpha.12) (2021-03-11)

**Note:** Version bump only for package @coveo/headless

# [0.8.0-alpha.10](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.9...v0.8.0-alpha.10) (2021-03-11)

**Note:** Version bump only for package @coveo/headless

# [0.8.0-alpha.9](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.8...v0.8.0-alpha.9) (2021-03-11)

### Features

- **atomic:** breadcrumb manager ([#574](https://github.com/coveo/ui-kit/issues/574)) ([5c8b9af](https://github.com/coveo/ui-kit/commit/5c8b9afde01fb5a014defa776932ce7c38b57514))

# [0.8.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.7...v0.8.0-alpha.8) (2021-03-09)

**Note:** Version bump only for package @coveo/headless

# [0.8.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.6...v0.8.0-alpha.7) (2021-03-09)

**Note:** Version bump only for package @coveo/headless

# [0.8.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.4...v0.8.0-alpha.5) (2021-03-09)

**Note:** Version bump only for package @coveo/headless

# [0.8.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.2...v0.8.0-alpha.3) (2021-03-09)

**Note:** Version bump only for package @coveo/headless

# [0.8.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.1...v0.8.0-alpha.2) (2021-03-09)

**Note:** Version bump only for package @coveo/headless

# [0.8.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.0...v0.8.0-alpha.1) (2021-03-08)

### Bug Fixes

- **atomic:** prepend timestamp to the results key ([#589](https://github.com/coveo/ui-kit/issues/589)) ([d9d6701](https://github.com/coveo/ui-kit/commit/d9d670125f526ab24074f7ad354bd11a47d09508))

# [0.7.0](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.39...v0.7.0) (2021-03-08)

**Note:** Version bump only for package @coveo/headless

# [0.7.0-alpha.39](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.38...v0.7.0-alpha.39) (2021-03-08)

**Note:** Version bump only for package @coveo/headless

# [0.7.0-alpha.38](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.37...v0.7.0-alpha.38) (2021-03-08)

**Note:** Version bump only for package @coveo/headless

# [0.7.0-alpha.36](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.35...v0.7.0-alpha.36) (2021-03-08)

**Note:** Version bump only for package @coveo/headless

# [0.7.0-alpha.35](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.34...v0.7.0-alpha.35) (2021-03-08)

**Note:** Version bump only for package @coveo/headless

# [0.7.0-alpha.34](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.33...v0.7.0-alpha.34) (2021-03-05)

**Note:** Version bump only for package @coveo/headless

# [0.7.0-alpha.33](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.32...v0.7.0-alpha.33) (2021-03-04)

**Note:** Version bump only for package @coveo/headless

# [0.7.0-alpha.31](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.30...v0.7.0-alpha.31) (2021-03-04)

### Bug Fixes

- **headless:** allowed the constant query to be unset ([#522](https://github.com/coveo/ui-kit/issues/522)) ([07dbcf2](https://github.com/coveo/ui-kit/commit/07dbcf2ab0e53cbd0056d4d074832661ea9367f6))

# [0.7.0-alpha.30](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.29...v0.7.0-alpha.30) (2021-03-04)

**Note:** Version bump only for package @coveo/headless

# [0.7.0-alpha.29](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.28...v0.7.0-alpha.29) (2021-03-03)

**Note:** Version bump only for package @coveo/headless

# [0.7.0-alpha.26](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.25...v0.7.0-alpha.26) (2021-03-02)

**Note:** Version bump only for package @coveo/headless

# [0.7.0-alpha.25](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.24...v0.7.0-alpha.25) (2021-03-01)

**Note:** Version bump only for package @coveo/headless

# [0.7.0-alpha.24](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.23...v0.7.0-alpha.24) (2021-02-26)

### Bug Fixes

- **headless:** made RelevanceInspector call its subscribers when enabled/disabled ([#530](https://github.com/coveo/ui-kit/issues/530)) ([12450ea](https://github.com/coveo/ui-kit/commit/12450ea69ace9c4273c4499a0d1d6e03da022649))

# [0.7.0-alpha.23](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.22...v0.7.0-alpha.23) (2021-02-26)

**Note:** Version bump only for package @coveo/headless

# [0.7.0-alpha.22](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.21...v0.7.0-alpha.22) (2021-02-26)

### Features

- **atomic:** category Facet ([#542](https://github.com/coveo/ui-kit/issues/542)) ([cdd2c01](https://github.com/coveo/ui-kit/commit/cdd2c01c0eb34585c703f03fd6b764723c77b3e0))

# [0.7.0-alpha.21](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.20...v0.7.0-alpha.21) (2021-02-25)

### Features

- **headless:** made facet manager's sort results include every payload ([#548](https://github.com/coveo/ui-kit/issues/548)) ([3bdb34d](https://github.com/coveo/ui-kit/commit/3bdb34da9f1c6f6c6fd972c8f10629e118564f44))

# [0.7.0-alpha.20](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.19...v0.7.0-alpha.20) (2021-02-24)

**Note:** Version bump only for package @coveo/headless

# [0.7.0-alpha.19](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.18...v0.7.0-alpha.19) (2021-02-24)

**Note:** Version bump only for package @coveo/headless

# [0.7.0-alpha.17](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.16...v0.7.0-alpha.17) (2021-02-23)

### Features

- **headless:** add support for locale parameter + analytics language ([#532](https://github.com/coveo/ui-kit/issues/532)) ([49b8318](https://github.com/coveo/ui-kit/commit/49b83182c0c1569198c4c1a5572310c1bd2d5f04))

# [0.7.0-alpha.16](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.15...v0.7.0-alpha.16) (2021-02-23)

**Note:** Version bump only for package @coveo/headless

# [0.7.0-alpha.15](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.14...v0.7.0-alpha.15) (2021-02-22)

**Note:** Version bump only for package @coveo/headless

# [0.7.0-alpha.14](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.13...v0.7.0-alpha.14) (2021-02-22)

**Note:** Version bump only for package @coveo/headless

# [0.7.0-alpha.13](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.12...v0.7.0-alpha.13) (2021-02-22)

**Note:** Version bump only for package @coveo/headless

# [0.7.0-alpha.12](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.11...v0.7.0-alpha.12) (2021-02-22)

**Note:** Version bump only for package @coveo/headless

# [0.7.0-alpha.11](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.10...v0.7.0-alpha.11) (2021-02-21)

### Bug Fixes

- **headless:** support multiple author for a document for analytics ([#515](https://github.com/coveo/ui-kit/issues/515)) ([a0c7c48](https://github.com/coveo/ui-kit/commit/a0c7c486c2ee1d0e750579ec965ac9c606a31294))

### Features

- **atomic,headless:** add highlights, atomic-result-excerpt & atomic-result-uri components ([#524](https://github.com/coveo/ui-kit/issues/524)) ([2b73da1](https://github.com/coveo/ui-kit/commit/2b73da10bbfdf52d9ada6533b532b9ae7463cd98))

# [0.7.0-alpha.10](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.9...v0.7.0-alpha.10) (2021-02-19)

**Note:** Version bump only for package @coveo/headless

# [0.7.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.2...v0.7.0-alpha.3) (2021-02-17)

**Note:** Version bump only for package @coveo/headless

# [0.7.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.1...v0.7.0-alpha.2) (2021-02-17)

### Features

- **headless:** added `ResultLinkAnalytics` ([#492](https://github.com/coveo/ui-kit/issues/492)) ([de45056](https://github.com/coveo/ui-kit/commit/de45056386fd0b487c835090bb68f37aab8652aa))

# [0.7.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.0...v0.7.0-alpha.1) (2021-02-17)

### Bug Fixes

- **headless:** remove history initial state deconstruction ([#514](https://github.com/coveo/ui-kit/issues/514)) ([3e1035c](https://github.com/coveo/ui-kit/commit/3e1035cda793106f52ff4e48c2903eff5c55a733))

# [0.7.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.6.1-alpha.0...v0.7.0-alpha.0) (2021-02-17)

### Bug Fixes

- **headless:** only compare selected values for facets history ([#510](https://github.com/coveo/ui-kit/issues/510)) ([026b517](https://github.com/coveo/ui-kit/commit/026b51794e50e97b26d01ca65ae5c61b72cbdbb6))

### Features

- **atomic,headless:** add search status controller and handle state ([#511](https://github.com/coveo/ui-kit/issues/511)) ([39a375b](https://github.com/coveo/ui-kit/commit/39a375b2290a0cfe299cfa82b119cb2c6148f5c8))

## [0.6.1-alpha.0](https://github.com/coveo/ui-kit/compare/v0.6.0...v0.6.1-alpha.0) (2021-02-16)

**Note:** Version bump only for package @coveo/headless

# [0.6.0](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.8...v0.6.0) (2021-02-16)

### Features

- **atomic:** atomic-query-summary & atomic-no-results components completion ([#491](https://github.com/coveo/ui-kit/issues/491)) ([83f8b05](https://github.com/coveo/ui-kit/commit/83f8b05676dc5d6290d615afc8b6c0d212618f54))

# [0.6.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.7...v0.6.0-alpha.8) (2021-02-16)

### Bug Fixes

- **headless:** refactored undoable to remove initial state and update only on snapshots ([#498](https://github.com/coveo/ui-kit/issues/498)) ([bb01bef](https://github.com/coveo/ui-kit/commit/bb01befc5bd828477bf342be7bce022c75b77c69))

# [0.6.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.6...v0.6.0-alpha.7) (2021-02-15)

**Note:** Version bump only for package @coveo/headless

# [0.6.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.5...v0.6.0-alpha.6) (2021-02-11)

### Bug Fixes

- **headless:** remove #state attribute from FacetSearch interface ([#493](https://github.com/coveo/ui-kit/issues/493)) ([845b18b](https://github.com/coveo/ui-kit/commit/845b18b2e3745ea06988b4823329c615e0f7ce5e))

# [0.6.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.3...v0.6.0-alpha.4) (2021-02-11)

### Bug Fixes

- **headless:** made `executeSearch` always log analytics events after the query ([#489](https://github.com/coveo/ui-kit/issues/489)) ([97908f2](https://github.com/coveo/ui-kit/commit/97908f206823f673c15be2ead00ada711b61b31e))

# [0.6.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.1...v0.6.0-alpha.2) (2021-02-10)

### Features

- **headless:** add preprocessRequest for both Analytics/SearchAPI ([#488](https://github.com/coveo/ui-kit/issues/488)) ([c026310](https://github.com/coveo/ui-kit/commit/c0263106cf6328556893874b37d7521e42f73d5a))

# [0.6.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.0...v0.6.0-alpha.1) (2021-02-10)

**Note:** Version bump only for package @coveo/headless

# [0.6.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.5.1-alpha.1...v0.6.0-alpha.0) (2021-02-08)

### Features

- **atomic:** atomic-sort-dropdown completion ([#475](https://github.com/coveo/ui-kit/issues/475)) ([64ff6d8](https://github.com/coveo/ui-kit/commit/64ff6d8394b05bc03a50fe813a174ed40a8b7ff1))

# [0.5.0](https://github.com/coveo/ui-kit/compare/v0.5.0-alpha.7...v0.5.0) (2021-02-04)

**Note:** Version bump only for package @coveo/headless

# [0.5.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.5.0-alpha.1...v0.5.0-alpha.2) (2021-02-02)

### Features

- **headless:** bump rtk to 1.5.0 ([#470](https://github.com/coveo/ui-kit/issues/470)) ([92d48dc](https://github.com/coveo/ui-kit/commit/92d48dc52970876826af39b95a9ae77d084ad380))

# [0.5.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.5.0-alpha.0...v0.5.0-alpha.1) (2021-02-01)

**Note:** Version bump only for package @coveo/headless

# [0.5.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.4.0...v0.5.0-alpha.0) (2021-02-01)

### Features

- **atomic:** atomic-pager & atomic-result-per-page components completion ([#456](https://github.com/coveo/ui-kit/issues/456)) ([af75a9b](https://github.com/coveo/ui-kit/commit/af75a9bc918d98ef8fe65d8b2899190e432de227))

# [0.4.0](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.11...v0.4.0) (2021-01-29)

**Note:** Version bump only for package @coveo/headless

# [0.4.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.7...v0.4.0-alpha.8) (2021-01-28)

**Note:** Version bump only for package @coveo/headless

# [0.4.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.6...v0.4.0-alpha.7) (2021-01-28)

**Note:** Version bump only for package @coveo/headless

# [0.4.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.3...v0.4.0-alpha.4) (2021-01-27)

**Note:** Version bump only for package @coveo/headless

# [0.3.0](https://github.com/coveo/ui-kit/compare/v0.3.0-alpha.5...v0.3.0) (2021-01-25)

**Note:** Version bump only for package @coveo/headless

# [0.3.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.3.0-alpha.4...v0.3.0-alpha.5) (2021-01-25)

**Note:** Version bump only for package @coveo/headless

# [0.3.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.3.0-alpha.3...v0.3.0-alpha.4) (2021-01-22)

### Bug Fixes

- **headless:** pass searchUid for recommendation analytics events ([#430](https://github.com/coveo/ui-kit/issues/430)) ([03ef3c1](https://github.com/coveo/ui-kit/commit/03ef3c139bf4344f613152cc133b391b7e4595f0))

# [0.3.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.2.2-alpha.0...v0.3.0-alpha.0) (2021-01-20)

### Bug Fixes

- **headless:** improve PreprocessRequestMiddleware type; simplify PlatformClientCallOptions type ([#424](https://github.com/coveo/ui-kit/issues/424)) ([aa64491](https://github.com/coveo/ui-kit/commit/aa644917aa66a0e8071b7bb1ee3872e6ce808085))

### Features

- **headless:** export deselectAllFacets action and Facet Actions ([#419](https://github.com/coveo/ui-kit/issues/419)) ([8c2ed8f](https://github.com/coveo/ui-kit/commit/8c2ed8f64d529b3b97f2ab4759e4fe96815bd48f))

## [0.2.1](https://github.com/coveo/ui-kit/compare/v0.2.1-alpha.0...v0.2.1) (2021-01-19)

**Note:** Version bump only for package @coveo/headless

## [0.2.1-alpha.0](https://github.com/coveo/ui-kit/compare/v0.2.0...v0.2.1-alpha.0) (2021-01-19)

### Bug Fixes

- **headless:** make AbortController usable in locker service ([#420](https://github.com/coveo/ui-kit/issues/420)) ([ac1cc8b](https://github.com/coveo/ui-kit/commit/ac1cc8bd6ea689d9324c604ce05db7f263bbc0da))

# [0.2.0](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.11...v0.2.0) (2021-01-15)

**Note:** Version bump only for package @coveo/headless

# [0.2.0-alpha.10](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.9...v0.2.0-alpha.10) (2021-01-12)

**Note:** Version bump only for package @coveo/headless

# [0.2.0-alpha.9](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.8...v0.2.0-alpha.9) (2021-01-12)

### Features

- **headless:** add support for deselecting breadcrumb directly from the manager ([#406](https://github.com/coveo/ui-kit/issues/406)) ([ae7ecaf](https://github.com/coveo/ui-kit/commit/ae7ecaf859ec02374ee06d3599fd546d6312995a))

# [0.2.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.6...v0.2.0-alpha.7) (2021-01-07)

**Note:** Version bump only for package @coveo/headless

# [0.2.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.5...v0.2.0-alpha.6) (2021-01-05)

**Note:** Version bump only for package @coveo/headless

# [0.2.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.4...v0.2.0-alpha.5) (2020-12-29)

### Features

- **headless:** add unit tests to controller action thunks ([#394](https://github.com/coveo/ui-kit/issues/394)) ([337ed6d](https://github.com/coveo/ui-kit/commit/337ed6d6a9fcfd3b9265224d00a2f3c14d06fe72))

# [0.2.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.3...v0.2.0-alpha.4) (2020-12-22)

### Bug Fixes

- **headless:** add breadcrumbs actions and log breadcrumb analytics ([#362](https://github.com/coveo/ui-kit/issues/362)) ([33a3fb7](https://github.com/coveo/ui-kit/commit/33a3fb71049f564fa87771d6070f9471dd559630))

# [0.2.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.1.0...v0.2.0-alpha.3) (2020-12-21)

### Bug Fixes

- **headless:** on category facet breadcrumb click, reset numberOfValues to initial value ([#380](https://github.com/coveo/ui-kit/issues/380)) ([74e159f](https://github.com/coveo/ui-kit/commit/74e159ff48ac637b1fcf0ccd44b46e233409d699))

### Features

- **headless:** send context info inside analytics event payload ([#389](https://github.com/coveo/ui-kit/issues/389)) ([f97f9e4](https://github.com/coveo/ui-kit/commit/f97f9e4a416ad3b7f58451035ded5b28f31eda5a))

# [0.2.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.1.0...v0.2.0-alpha.2) (2020-12-18)

### Features

- **headless:** send context info inside analytics event payload ([#389](https://github.com/coveo/ui-kit/issues/389)) ([f97f9e4](https://github.com/coveo/ui-kit/commit/f97f9e4a416ad3b7f58451035ded5b28f31eda5a))

# [0.2.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.1.0...v0.2.0-alpha.1) (2020-12-18)

### Features

- **headless:** send context info inside analytics event payload ([#389](https://github.com/coveo/ui-kit/issues/389)) ([f97f9e4](https://github.com/coveo/ui-kit/commit/f97f9e4a416ad3b7f58451035ded5b28f31eda5a))

# [0.2.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.1.0...v0.2.0-alpha.0) (2020-12-18)

### Features

- **headless:** send context info inside analytics event payload ([#389](https://github.com/coveo/ui-kit/issues/389)) ([f97f9e4](https://github.com/coveo/ui-kit/commit/f97f9e4a416ad3b7f58451035ded5b28f31eda5a))

# [0.1.0](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.113...v0.1.0) (2020-12-18)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.113](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.112...v0.1.0-alpha.113) (2020-12-18)

### Bug Fixes

- **headless:** make validateResultPayload less strict ([#388](https://github.com/coveo/ui-kit/issues/388)) ([197da05](https://github.com/coveo/ui-kit/commit/197da05c0051b2fdeeb992b7ca5ff9f22d1d0832))

# [0.1.0-alpha.112](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.111...v0.1.0-alpha.112) (2020-12-18)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.111](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.110...v0.1.0-alpha.111) (2020-12-17)

### Bug Fixes

- **headless:** save facet order in the history state ([#372](https://github.com/coveo/ui-kit/issues/372)) ([aefb3d3](https://github.com/coveo/ui-kit/commit/aefb3d383a4497985a58fff362c1cfcf34ffc434))

# [0.1.0-alpha.110](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.109...v0.1.0-alpha.110) (2020-12-17)

### Bug Fixes

- **headless:** get queryCorrections from fetched response instead of retried response ([#377](https://github.com/coveo/ui-kit/issues/377)) ([3a00391](https://github.com/coveo/ui-kit/commit/3a00391d0a43a16b4ef7f1cfe1e0d1f232f0d42f))

# [0.1.0-alpha.109](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.108...v0.1.0-alpha.109) (2020-12-17)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.108](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.107...v0.1.0-alpha.108) (2020-12-17)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.107](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.106...v0.1.0-alpha.107) (2020-12-16)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.106](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.105...v0.1.0-alpha.106) (2020-12-16)

### Features

- **headless:** support numeric and date facets in url ([#356](https://github.com/coveo/ui-kit/issues/356)) ([e975aa9](https://github.com/coveo/ui-kit/commit/e975aa9450d15efe29aa0f73c41931647c816c20))

# [0.1.0-alpha.105](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.104...v0.1.0-alpha.105) (2020-12-16)

### Features

- **headless:** add support for coveo analytics runtimes ([#360](https://github.com/coveo/ui-kit/issues/360)) ([ce9cf6e](https://github.com/coveo/ui-kit/commit/ce9cf6ee6f38ee78d059092f1a64a89033ab999e))

# [0.1.0-alpha.104](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.103...v0.1.0-alpha.104) (2020-12-16)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.103](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.102...v0.1.0-alpha.103) (2020-12-15)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.102](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.101...v0.1.0-alpha.102) (2020-12-15)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.101](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.100...v0.1.0-alpha.101) (2020-12-15)

### Features

- **headless:** dispatch analyticsAction before retrying query with correction ([079fbdd](https://github.com/coveo/ui-kit/commit/079fbdd32af45cf47b5df3550567d7da267d4cba))

# [0.1.0-alpha.100](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.99...v0.1.0-alpha.100) (2020-12-15)

### Bug Fixes

- **headless:** fix facet state analytics ([#346](https://github.com/coveo/ui-kit/issues/346)) ([592233f](https://github.com/coveo/ui-kit/commit/592233f8521f0798b6ccfb590bef38291e561495))

# [0.1.0-alpha.99](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.98...v0.1.0-alpha.99) (2020-12-14)

### Features

- **headless:** logQueryError when there is a query error ([#357](https://github.com/coveo/ui-kit/issues/357)) ([c01bf2c](https://github.com/coveo/ui-kit/commit/c01bf2c33df7dd8ccbdd143c8a6666c96e5c70cd))

# [0.1.0-alpha.98](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.97...v0.1.0-alpha.98) (2020-12-14)

### Features

- **atomic,headless:** add infinite scroll with preventative measures for consecutive queries ([#347](https://github.com/coveo/ui-kit/issues/347)) ([bc49c12](https://github.com/coveo/ui-kit/commit/bc49c120e49e654b2f82d07a3f0fd7c60ef4e2cd))

# [0.1.0-alpha.97](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.96...v0.1.0-alpha.97) (2020-12-11)

### Bug Fixes

- **recommendations:** remove maximum age from product recommendations ([#354](https://github.com/coveo/ui-kit/issues/354)) ([61a0b08](https://github.com/coveo/ui-kit/commit/61a0b0878541b3fe4257658054a8f86cc1c2d19b))

# [0.1.0-alpha.96](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.95...v0.1.0-alpha.96) (2020-12-11)

### Bug Fixes

- **headless:** logActionErrorMiddleware should only stop on SchemaValidationError ([#353](https://github.com/coveo/ui-kit/issues/353)) ([ddd72ec](https://github.com/coveo/ui-kit/commit/ddd72ec9728ac548a1203e6325ed86cefb1bf37f))

# [0.1.0-alpha.95](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.94...v0.1.0-alpha.95) (2020-12-11)

### Features

- **headless:** support category facets in url ([#336](https://github.com/coveo/ui-kit/issues/336)) ([eb2f7b9](https://github.com/coveo/ui-kit/commit/eb2f7b97648071059b88fdf2ef45b33525a8da63))

# [0.1.0-alpha.94](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.93...v0.1.0-alpha.94) (2020-12-10)

### Features

- **headless:** change ResultTemplateManager to a method and log error on validation ([#349](https://github.com/coveo/ui-kit/issues/349)) ([8f6b2d8](https://github.com/coveo/ui-kit/commit/8f6b2d87ae76ffbad011ba5bdce64fb7c5ab0758))

# [0.1.0-alpha.93](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.92...v0.1.0-alpha.93) (2020-12-10)

### Bug Fixes

- **headlesss:** fixed number of values for Category facet ([#350](https://github.com/coveo/ui-kit/issues/350)) ([a75636d](https://github.com/coveo/ui-kit/commit/a75636d2a46f840d0e4678972c0eb833f09f52e3))

### Features

- **headless:** add #f url parameter ([#326](https://github.com/coveo/ui-kit/issues/326)) ([239af65](https://github.com/coveo/ui-kit/commit/239af658f60d678f25400cbb0d27dc1d63064a3a))

# [0.1.0-alpha.92](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.91...v0.1.0-alpha.92) (2020-12-09)

### Features

- **headless:** prevent calling fetchMoreResults multiple times ([#342](https://github.com/coveo/ui-kit/issues/342)) ([d34e9c1](https://github.com/coveo/ui-kit/commit/d34e9c177d1d7a0c89c716f864778e1c743cf912))

# [0.1.0-alpha.91](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.90...v0.1.0-alpha.91) (2020-12-09)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.90](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.89...v0.1.0-alpha.90) (2020-12-09)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.89](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.88...v0.1.0-alpha.89) (2020-12-09)

### Features

- **atomic,headless:** improve engine error handling ([#331](https://github.com/coveo/ui-kit/issues/331)) ([bc8082f](https://github.com/coveo/ui-kit/commit/bc8082f151bf81d606efc6b398bb757de08f3fc1))
- **headless:** cancel successive search requests ([#332](https://github.com/coveo/ui-kit/issues/332)) ([8116b8f](https://github.com/coveo/ui-kit/commit/8116b8fb8f5e1dcf2ca9924cbfe34bba1c2a6a12))

# [0.1.0-alpha.88](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.87...v0.1.0-alpha.88) (2020-12-08)

### Features

- **atomic,headless:** set atomic facet's facetId to deterministic value from controller. ([#330](https://github.com/coveo/ui-kit/issues/330)) ([f39855c](https://github.com/coveo/ui-kit/commit/f39855cb195f69e743a0c60175ce27ddefe2a860))

# [0.1.0-alpha.87](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.86...v0.1.0-alpha.87) (2020-12-08)

### Features

- **atomic:** breadcrumbs styling ([#264](https://github.com/coveo/ui-kit/issues/264)) ([d9dbcc4](https://github.com/coveo/ui-kit/commit/d9dbcc422c7e244209c94135b6e2e56775d995c8))

# [0.1.0-alpha.86](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.85...v0.1.0-alpha.86) (2020-12-08)

### Bug Fixes

- **headless:** fix facet search for headless controllers facet controllers ([#325](https://github.com/coveo/ui-kit/issues/325)) ([d104f1e](https://github.com/coveo/ui-kit/commit/d104f1e9a7cfe8bd6d98deb181ca46cac69cf4eb))
- **headless:** fix log custom event with new ua version ([#327](https://github.com/coveo/ui-kit/issues/327)) ([c41bbb6](https://github.com/coveo/ui-kit/commit/c41bbb6ffe82e96f6362bd3a357e30020eb31de2))

### Features

- **headless:** add debug search parameter to be serializable/deserializable ([#317](https://github.com/coveo/ui-kit/issues/317)) ([c6a8383](https://github.com/coveo/ui-kit/commit/c6a838336a724a6416120977ffb5b1b15c4cc663))

# [0.1.0-alpha.85](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.84...v0.1.0-alpha.85) (2020-12-07)

### Features

- **headless:** log actions validation errors ([#310](https://github.com/coveo/ui-kit/issues/310)) ([9397844](https://github.com/coveo/ui-kit/commit/93978444eae51a5bb88d0fa63b8e8c8e3892e452))

# [0.1.0-alpha.83](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.82...v0.1.0-alpha.83) (2020-12-07)

### Features

- **headless:** added middleware to preprocess responses ([#304](https://github.com/coveo/ui-kit/issues/304)) ([20a834d](https://github.com/coveo/ui-kit/commit/20a834d214b6690740c00df3f9c448370bf1e136))

# [0.1.0-alpha.82](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.81...v0.1.0-alpha.82) (2020-12-07)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.81](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.80...v0.1.0-alpha.81) (2020-12-07)

### Bug Fixes

- **headless:** throw an error from Bueno when facet id is invalid ([#314](https://github.com/coveo/ui-kit/issues/314)) ([6deacb2](https://github.com/coveo/ui-kit/commit/6deacb2e48c8ad08115e716d1cfebe47c3b41ea1))

# [0.1.0-alpha.80](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.79...v0.1.0-alpha.80) (2020-12-04)

### Features

- **headless,atomic:** add basic debug mode ([#296](https://github.com/coveo/ui-kit/issues/296)) ([c1af0a5](https://github.com/coveo/ui-kit/commit/c1af0a55fcc8130f54999a4fbc382edb8695f270))

# [0.1.0-alpha.79](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.78...v0.1.0-alpha.79) (2020-12-03)

### Features

- **headless:** support more search parameters in url ([#308](https://github.com/coveo/ui-kit/issues/308)) ([d78b31f](https://github.com/coveo/ui-kit/commit/d78b31f383d15a2aca4c67ac9e2f7430fc985c8b))

# [0.1.0-alpha.77](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.76...v0.1.0-alpha.77) (2020-12-03)

### Bug Fixes

- **headless:** generate facet ids deterministically ([#303](https://github.com/coveo/ui-kit/issues/303)) ([892ddcb](https://github.com/coveo/ui-kit/commit/892ddcb4847a8bb254d9e479c5ff5a9a23197626))

# [0.1.0-alpha.75](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.74...v0.1.0-alpha.75) (2020-12-02)

### Features

- **headless,atomic:** add infinite scrolling ([#305](https://github.com/coveo/ui-kit/issues/305)) ([ea1f55b](https://github.com/coveo/ui-kit/commit/ea1f55b347d0f70454e84bb54961b3c1d3d939a8))

# [0.1.0-alpha.74](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.73...v0.1.0-alpha.74) (2020-12-01)

### Features

- **headless:** export analytics actions for all features ([#298](https://github.com/coveo/ui-kit/issues/298)) ([fe5ffc0](https://github.com/coveo/ui-kit/commit/fe5ffc0e0033d1795afac7eee6829486febfac2e))

# [0.1.0-alpha.73](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.72...v0.1.0-alpha.73) (2020-12-01)

### Features

- **headless:** log analytics requests/responses ([2611d43](https://github.com/coveo/ui-kit/commit/2611d43057413b25e0caa1dc1cb3a3410a299cd7))

# [0.1.0-alpha.72](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.71...v0.1.0-alpha.72) (2020-12-01)

### Features

- **headless:** deselectAllFacets action ([#287](https://github.com/coveo/ui-kit/issues/287)) ([6b42111](https://github.com/coveo/ui-kit/commit/6b421117992ae7666250af25e39eb0823fb6dc8e))

# [0.1.0-alpha.71](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.70...v0.1.0-alpha.71) (2020-12-01)

### Features

- **headless:** add Bueno Validation to HeadlessEngine ([#297](https://github.com/coveo/ui-kit/issues/297)) ([72f9bac](https://github.com/coveo/ui-kit/commit/72f9bacb1d792a96e582da71321421ef8ce7d309))

# [0.1.0-alpha.69](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.68...v0.1.0-alpha.69) (2020-11-30)

### Features

- **headless:** add search-parameter-manager controller ([#283](https://github.com/coveo/ui-kit/issues/283)) ([4b3b7ed](https://github.com/coveo/ui-kit/commit/4b3b7ed58e68355eaeaa595689748ba3b28963e1))

# [0.1.0-alpha.68](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.67...v0.1.0-alpha.68) (2020-11-30)

### Bug Fixes

- **headless:** prevent logging search box sumbit when clicking a query suggestion. ([#286](https://github.com/coveo/ui-kit/issues/286)) ([79ef4a5](https://github.com/coveo/ui-kit/commit/79ef4a5e2a91ab315c5ff0a5a77ad5382bfd7566))

# [0.1.0-alpha.66](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.65...v0.1.0-alpha.66) (2020-11-27)

### Features

- **headless:** add fieldsToInclude on headless result list controller ([#272](https://github.com/coveo/ui-kit/issues/272)) ([697034e](https://github.com/coveo/ui-kit/commit/697034e1aa55af533c488fa2b72503507beac4d6))

# [0.1.0-alpha.65](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.64...v0.1.0-alpha.65) (2020-11-27)

### Features

- **headless:** added middleware to allow for request preprocessing ([#285](https://github.com/coveo/ui-kit/issues/285)) ([0037051](https://github.com/coveo/ui-kit/commit/00370516c575848bbfe3e811395a10f0bf035e25))

# [0.1.0-alpha.64](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.63...v0.1.0-alpha.64) (2020-11-26)

### Features

- **headless:** add a logging library, pino ([#284](https://github.com/coveo/ui-kit/issues/284)) ([608e4c1](https://github.com/coveo/ui-kit/commit/608e4c126a55eb903872afcca0cd194e42711ce1))

# [0.1.0-alpha.63](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.62...v0.1.0-alpha.63) (2020-11-26)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.62](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.61...v0.1.0-alpha.62) (2020-11-23)

### Features

- **headless:** expose hook to preprocess analytics events ([2012fe7](https://github.com/coveo/ui-kit/commits/2012fe795d74a6e21ed2c1d1c91e32ce7d19d3d0))

# [0.1.0-alpha.61](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.60...v0.1.0-alpha.61) (2020-11-20)

### Bug Fixes

- **headless:** move numberOfSuggestions condition to #showSuggestions ([618d69b](https://github.com/coveo/ui-kit/commits/618d69b4fdabe7a38dbfeab218ad63d58cf57a9f))

# [0.1.0-alpha.60](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.59...v0.1.0-alpha.60) (2020-11-20)

### Bug Fixes

- **headless:** make standalone search-box options optional ([1c7e4cd](https://github.com/coveo/ui-kit/commits/1c7e4cdecbc5a533a8f910d19cba1516a516235e))

# [0.1.0-alpha.58](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.57...v0.1.0-alpha.58) (2020-11-19)

### Features

- **headless:** add enableQuerySyntax parameter on SearchBox & Standalone SearchBox ([417a6b3](https://github.com/coveo/ui-kit/commits/417a6b3835e66af4cf2f859dffe58a8f32262ee8))

# [0.1.0-alpha.57](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.56...v0.1.0-alpha.57) (2020-11-19)

### Features

- **atomic:** various improvements for the feedback demo (mostly customization) ([e928bf2](https://github.com/coveo/ui-kit/commits/e928bf26c78e29fb713d1d514b53f7b399097442))

# [0.1.0-alpha.56](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.55...v0.1.0-alpha.56) (2020-11-19)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.55](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.54...v0.1.0-alpha.55) (2020-11-18)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.53](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.52...v0.1.0-alpha.53) (2020-11-17)

### Features

- **headless:** Actions payload validation ([0a38be5](https://github.com/coveo/ui-kit/commits/0a38be552a86da06dcb7eb5387890f5dbfce4cf6))

# [0.1.0-alpha.52](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.51...v0.1.0-alpha.52) (2020-11-16)

### Features

- **headless:** validate facet controller options ([b93463e](https://github.com/coveo/ui-kit/commits/b93463e4b70acde18922aa424ca19498b18e5805))

# [0.1.0-alpha.51](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.50...v0.1.0-alpha.51) (2020-11-13)

### Features

- **atomic:** add styling for results ([3c31eee](https://github.com/coveo/ui-kit/commits/3c31eeee6cc299ec20624b42733a0443bb7be43b))

# [0.1.0-alpha.50](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.49...v0.1.0-alpha.50) (2020-11-13)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.49](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.48...v0.1.0-alpha.49) (2020-11-12)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.48](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.47...v0.1.0-alpha.48) (2020-11-12)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.47](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.46...v0.1.0-alpha.47) (2020-11-11)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.46](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.45...v0.1.0-alpha.46) (2020-11-11)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.45](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.44...v0.1.0-alpha.45) (2020-11-11)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.42](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.41...v0.1.0-alpha.42) (2020-11-11)

### Features

- **headless:** make store accessible from HeadlessEngine ([d29969c](https://github.com/coveo/ui-kit/commits/d29969c6ca6d2612850947d90efb78d75183cee1))

# [0.1.0-alpha.41](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.40...v0.1.0-alpha.41) (2020-11-10)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.40](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.39...v0.1.0-alpha.40) (2020-11-10)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.39](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.38...v0.1.0-alpha.39) (2020-11-09)

### Features

- **atomic:** Add Search Box interactivity and remove sub components ([34867ec](https://github.com/coveo/ui-kit/commits/34867ec9bc6bc8cfdf961de2b5c36b94aa005e70))
- **bueno:** add context message to #schema.validate, validate ResultsPerPage initialState ([d02dcee](https://github.com/coveo/ui-kit/commits/d02dceef7f5db7c89396bfdff0d3bb28120d2e72))

# [0.1.0-alpha.38](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.37...v0.1.0-alpha.38) (2020-11-06)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.37](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.36...v0.1.0-alpha.37) (2020-11-05)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.36](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.35...v0.1.0-alpha.36) (2020-11-05)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.35](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.34...v0.1.0-alpha.35) (2020-11-04)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.34](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.33...v0.1.0-alpha.34) (2020-11-04)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.33](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.32...v0.1.0-alpha.33) (2020-11-04)

### Bug Fixes

- **headless:** Fix missing export ([fac1eab](https://github.com/coveo/ui-kit/commits/fac1eab260ed649301ce0104aac6817195937bde))

# [0.1.0-alpha.32](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.31...v0.1.0-alpha.32) (2020-11-03)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.30](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.29...v0.1.0-alpha.30) (2020-11-03)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.29](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.28...v0.1.0-alpha.29) (2020-10-30)

### Bug Fixes

- **headless:** Fix typo recommendationAppReducers ([4dab140](https://github.com/coveo/ui-kit/commits/4dab1401410799a4d13166b922d37abf17827992))

# [0.1.0-alpha.28](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.27...v0.1.0-alpha.28) (2020-10-29)

### Features

- **headless:** add recommendation controller ([1e50a46](https://github.com/coveo/ui-kit/commits/1e50a461e38617a15cc64a3155f05bfb85100f70))

# [0.1.0-alpha.27](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.26...v0.1.0-alpha.27) (2020-10-29)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.26](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.25...v0.1.0-alpha.26) (2020-10-29)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.24](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.23...v0.1.0-alpha.24) (2020-10-28)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.23](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.22...v0.1.0-alpha.23) (2020-10-27)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.22](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.21...v0.1.0-alpha.22) (2020-10-27)

### Features

- **atomic:** document slots & add examples ([b8627a5](https://github.com/coveo/ui-kit/commits/b8627a5ea8e7d508331969a2e41533b3fa7d07c8))

# [0.1.0-alpha.21](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.20...v0.1.0-alpha.21) (2020-10-27)

### Bug Fixes

- **headless:** history undo/redo ([ed5a183](https://github.com/coveo/ui-kit/commits/ed5a18320d1d71ffd16e33ba1b2752832481da71))

# [0.1.0-alpha.19](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.18...v0.1.0-alpha.19) (2020-10-26)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.18](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.17...v0.1.0-alpha.18) (2020-10-23)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.17](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.16...v0.1.0-alpha.17) (2020-10-23)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.16](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.15...v0.1.0-alpha.16) (2020-10-22)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.15](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.14...v0.1.0-alpha.15) (2020-10-22)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.14](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.13...v0.1.0-alpha.14) (2020-10-22)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.13](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.12...v0.1.0-alpha.13) (2020-10-22)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.12](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.11...v0.1.0-alpha.12) (2020-10-22)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.11](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.10...v0.1.0-alpha.11) (2020-10-21)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.10](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.9...v0.1.0-alpha.10) (2020-10-21)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.9](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.8...v0.1.0-alpha.9) (2020-10-20)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.7...v0.1.0-alpha.8) (2020-10-20)

### Features

- **headless:** basic recommendation state + reducers ([51717fd](https://github.com/coveo/ui-kit/commits/51717fd006d147a029a8c588ea6e5ee0c5400bce))

# [0.1.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.6...v0.1.0-alpha.7) (2020-10-20)

**Note:** Version bump only for package @coveo/headless

# [0.1.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.5...v0.1.0-alpha.6) (2020-10-19)

### Features

- **headless:** Refactor cq and aq as string in an single object ([7b0010a](https://github.com/coveo/ui-kit/commits/7b0010a4b75f8e1faef28a9211cc6596cc8f3bd8))

## 0.1.0-alpha.5

### Features

- **headless:** add support for analytics originLevel1/2/3 ([9795647](https://github.com/coveo/ui-kit/commits/979564732ebce12778cdd1caa2e858606ee28e06))
- **headless:** add visitorId to send to the searchAPI ([9ab80e1](https://github.com/coveo/ui-kit/commits/9ab80e1dcef0d7045d5622fcad488c1d6eedd369))

## 0.1.0-alpha.4

**Note:** Version bump only for package @coveo/headless

## 0.1.0-alpha.3

**Note:** Version bump only for package @coveo/headless

## 0.1.0-alpha.2

**Note:** Version bump only for package @coveo/headless

## 0.1.0-alpha.0

### Features

- **headless:** add support for analytics originLevel1/2/3 ([9795647](https://github.com/coveo/ui-kit/commits/979564732ebce12778cdd1caa2e858606ee28e06))

## 0.0.2-alpha.2

**Note:** Version bump only for package @coveo/headless

## 0.0.2-alpha.1

**Note:** Version bump only for package @coveo/headless

## 0.0.2-alpha.0

**Note:** Version bump only for package @coveo/headless

## 0.0.1

Initial version
