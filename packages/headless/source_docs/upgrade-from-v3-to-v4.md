---
title: v3 to v4
group: Guides
category: Upgrade
slug: upgrade/v3-to-v4
---

# Upgrade from v3 to v4

[Headless](https://docs.coveo.com/en/lcdf0493/) v4 ships one server-side rendering (SSR) API and removes the members that v3 deprecated.

> [!IMPORTANT]
>
> The following are breaking changes from Headless v3 to v4.

## Requirements

### Node.js 24 <!-- KIT-6387 -->

Headless v4 requires Node.js 24 and no longer supports Node.js 20 or 22. Node.js 20 reached its end of life in April 2026, and Node.js 22 reaches it in April 2027, shortly after v4 ships.

**Headless Version 3**

Node.js 20 (20.9.0 or later), 22 (22.11.0 or later) or 24 (24.11.0 or later).

**Headless Version 4**

Node.js 24 (24.11.0 or later).

Run the Node.js processes that load Headless, such as your server-side rendering server and your tests, on Node.js 24.11.0 or later.

### ECMAScript 2024 output <!-- KIT-6735 -->

Headless v4 is compiled to ECMAScript 2024. The CDN bundles move from ES2020, so they now contain syntax such as class fields, which every browser in the [Coveo browser support policy](https://docs.coveo.com/en/oc2f2377/) runs. The npm ES modules move from ES2022, so their code doesn't change: ES2024's only new syntax over ES2022 is hashbang (`#!`) lines (ES2023) and the RegExp `v` flag (ES2024), and Headless uses neither.

**Headless Version 3**

CDN bundles and CommonJS build: ES2020. npm ES modules: ES2022.

**Headless Version 4**

ES2024 everywhere, except the internal bundle built for Quantic, which stays ES2020. The CommonJS build is removed (see "CommonJS build").

If your project parses or re-bundles Headless, make sure that its tools accept ES2024. For example, webpack 4 can't parse class fields, so upgrade to webpack 5. If you transpile `node_modules` for older browsers, make sure that your transpiler handles ES2024 syntax.

### TypeScript 6 <!-- KIT-6127 -->

Headless v4 requires TypeScript 6 when your project uses TypeScript, and no longer supports TypeScript 5, which hasn't had a release since September 2025. TypeScript stays optional for JavaScript projects.

**Headless Version 3**

TypeScript 5.0 or later.

**Headless Version 4**

TypeScript 6.

Use TypeScript 6, and keep `"moduleResolution": "bundler"`. TypeScript 7 isn't supported yet, so a project already on TypeScript 7 must move back to 6. TypeScript 6.0 deprecates some compiler options, so check its [release notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html) before you upgrade.

## Modified behaviors

<!-- TODO: KIT-6388 -->

### Entry points

#### CommonJS build <!-- KIT-6874 -->

Headless ships only ES modules: the CommonJS build (`dist/cjs`), the `require` conditions of its `exports` and the `module` field are removed, and `main` points to the ES module build. Node.js 24 loads ES modules through `require()`, so every entry point keeps the same exports, and an app that both imports and requires Headless no longer gets two copies of the engine.

**Headless Version 3**

```js
const {buildSearchEngine} = require('@coveo/headless'); // dist/cjs/headless.cjs
```

**Headless Version 4**

```js
import {buildSearchEngine} from '@coveo/headless'; // dist/esm/index.js
```

Use `import`, or `require()` on Node.js 24, which loads the ES module build. Bundlers need no change.

### Analytics

#### Coveo UA-only analytics options <!-- KIT-6961 -->

`AnalyticsConfiguration` is a union on `analyticsMode`, so `analyticsClientMiddleware`, `anonymous` and `disableBrowserPrivacySignals`, which only Coveo UA reads, are TypeScript errors unless `analyticsMode` is `'legacy'`. Only the types change: Headless reads these options as in v3.

**Headless Version 3**

```ts
const engine = buildSearchEngine({
  configuration: {
    ...getSampleSearchEngineConfiguration(),
    analytics: {anonymous: true, analyticsClientMiddleware: (_event, payload) => payload},
  },
});
```

**Headless Version 4**

```ts
const engine = buildSearchEngine({
  configuration: {
    ...getSampleSearchEngineConfiguration(),
    analytics: {
      analyticsMode: 'legacy',
      anonymous: true,
      analyticsClientMiddleware: (_event, payload) => payload,
    },
  },
});
```

If you use Coveo UA, set `analyticsMode: 'legacy'`, also in the payload of `updateAnalyticsConfiguration` when it sets `anonymous`; otherwise, remove these options. Every other option works in both modes, and the new `EventProtocolAnalytics`, `LegacyAnalytics` and `SharedAnalytics` types name the members of the union.

### Case Assist

#### `logDocumentSuggestionRating` <!-- SFINT-5471 -->

`logDocumentSuggestionRating` takes a boolean that tells whether the user liked the document suggestion, instead of a numeric rating, to match the feedback event that Case Assist analytics record.

**Headless Version 3**

```ts
const {logDocumentSuggestionRating} = loadCaseAssistAnalyticsActions(engine);
engine.dispatch(logDocumentSuggestionRating(suggestionId, 1));
```

**Headless Version 4**

```ts
const {logDocumentSuggestionRating} = loadCaseAssistAnalyticsActions(engine);
engine.dispatch(logDocumentSuggestionRating(suggestionId, true));
```

Pass `true` when the user liked the suggestion and `false` otherwise. If you collect a score, such as a number of stars, decide which scores count as liked: v3 reported every score except `0` as liked. With `analyticsMode: 'legacy'`, `true` is sent as a rating of `1` and `false` as a rating of `0`.

### Commerce

#### Default parameters in commerce URLs <!-- KIT-6893 -->

The commerce `urlManager` and `parameterManager` sub-controllers always leave out the parameters that the Commerce API applies by default, such as the merchandiser's page size and default sort, so URLs hold only what the shopper changed or restored. In v3, this took `excludeDefaultParameters: true`; without it, every URL carried `perPage`, and `sortCriteria` when the default sort wasn't relevance.

**Headless Version 3**

```ts
const urlManager = productListingController.urlManager({
  initialState: {fragment: fragment()},
  excludeDefaultParameters: true,
});
```

**Headless Version 4**

```ts
const urlManager = productListingController.urlManager({
  initialState: {fragment: fragment()},
});
```

Remove `excludeDefaultParameters`, and read the effective sort and page size from the `sort` and `pagination` sub-controllers rather than from the URL. Links that carry `perPage` or `sortCriteria` still restore them, and an explicit pick of the relevance sort now appears as `sortCriteria=relevance`. A URL that leaves them out, such as the one that Back returns to, restores the page size and sort that were in effect when the manager was built.

The `urlManager` also notifies its subscribers when a response arrives and the fragment changed, for example when the response returns a different page than the one requested. Use `history.replaceState` for a notification that arrives while no request is loading, so that this correction doesn't add a history entry:

```ts
urlManager.subscribe(() => {
  const hash = `#${urlManager.state.fragment}`;
  const {responseId, isLoading} = productListingController.state;
  if (!responseId || !isLoading) {
    history.replaceState(null, document.title, hash);
    return;
  }
  history.pushState(null, document.title, hash);
});
```

#### `moreValuesAvailable` on commerce category facet values <!-- KIT-6922 -->

`CategoryFacetValue.moreValuesAvailable` is typed `boolean | null`, because the simplified facet responses of the Commerce API, planned for summer 2027, set it only on the selected value and return `null` on every other value of a category facet.

**Headless Version 3**

```ts
const {activeValue} = categoryFacet.state;
const showMoreButton: boolean = activeValue ? activeValue.moreValuesAvailable : false;
```

**Headless Version 4**

```ts
const showMoreButton = categoryFacet.state.canShowMoreValues;
```

`canShowMoreValues` in the category facet state tells whether more values are available: the selected value's children, or the root values when nothing is selected. Version 3 already has it, so you can switch to it before you upgrade. Handle `null` wherever you read `moreValuesAvailable` on a value.

### Insight

#### Attached results action types <!-- KIT-6953 -->

The action types of the attached results actions start with `insight/attachedResults/` instead of `insight/attachToCase/`, to match the `AttachedResults` controller and the `loadAttachedResultsActions` loader. Only the type strings change: the action creators of `loadAttachedResultsActions` keep their names. The same release also removes `loading` from the `setAttachedResults` payload (see the Insight removals).

**Headless Version 3**

```ts
if (action.type === 'insight/attachToCase/attach') {
  // ...
}
```

**Headless Version 4**

```ts
if (action.type === 'insight/attachedResults/attach') {
  // ...
}
```

If your code matches these actions by their type string, for example in a Redux middleware, use `insight/attachedResults/setAttachedResults`, `insight/attachedResults/attach` and `insight/attachedResults/detach`.

### Search and Insight

#### `next` is the default query correction mode <!-- KIT-6944 -->

The did-you-mean state and the Insight `DidYouMean` controller default to the `next` query correction mode, like the search `DidYouMean` controller already did in v3. In v3, they defaulted to `legacy`, so an Insight interface, or an engine that enabled did you mean through `loadDidYouMeanActions` without setting a mode, used the index-based corrections. The `next` mode relies on machine learning and needs a query suggestion model in your Coveo organization; without one, no corrections are returned.

**Headless Version 3**

```ts
const didYouMean = buildDidYouMean(insightEngine);
```

**Headless Version 4**

```ts
const didYouMean = buildDidYouMean(insightEngine, {
  options: {queryCorrectionMode: 'legacy'},
});
```

To keep the index-based corrections, pass `queryCorrectionMode: 'legacy'` to the controller, call `updateQueryCorrectionMode('legacy')`, or dispatch `setCorrectionMode('legacy')` of `loadDidYouMeanActions`. To use `next`, make sure your organization has a query suggestion model.

Under `next`, the controller state exposes the correction the same way as under `legacy` and in the commerce `DidYouMean` controller: `queryCorrection.correctedQuery` holds the corrected query and `queryCorrection.wordCorrections` the corrected words, taken from the first correction that the Search API returns, or an empty array when there's none. In v3, `next` left `wordCorrections` undefined, so a UI that highlights the corrected words showed none; it works unchanged in v4.

### Server-side rendering

Server-side rendering moves out of Headless into the `@coveo/headless-ssr` package, and its API is new.
You pass the facts of the page (navigator context, context, cart, search parameters, access token, recommendation slots) to `fetchStaticState()`, and you pass the static state it returns, as is, to `hydrateStaticState()`.

| Topic              | Headless v3                                                                          | Headless v4                                                                                                                                                                                                     |
| ------------------ | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Engine definitions | `defineSearchEngine()` returns one definition; `defineCommerceEngine()` returns four | `defineSearchEngine()` returns `searchEngineDefinition` and `standaloneEngineDefinition`; `defineCommerceEngine()` returns `listingEngineDefinition`, `searchEngineDefinition` and `standaloneEngineDefinition` |
| Navigator context  | `setNavigatorContextProvider()` on the shared definition                             | `navigatorContext` option of `fetchStaticState()`, built with `buildNavigatorContext()`                                                                                                                         |
| Page inputs        | `controllers` props map and `configuration.context`                                  | `context`, `cart`, `searchParams` and `accessToken` options of `fetchStaticState()`                                                                                                                             |
| Hydration          | `hydrateStaticState({searchAction, controllers})`                                    | `hydrateStaticState(staticState)`                                                                                                                                                                               |
| Definition types   | `EngineDefinition` typed by controllers, engine options, and engine or solution type | `EngineDefinition<TStaticState, THydratedState>`; `InferStaticState<typeof definition>` for one definition                                                                                                      |
| Recommendations    | `recommendationEngineDefinition` with an `enabled` prop per slot                     | `recommendations` and `productId` options on any definition                                                                                                                                                     |
| Controller props   | Per request, through `controllers`                                                   | Static options in the definers; page facts in `fetchStaticState()`                                                                                                                                              |
| `enableResults`    | On each definer                                                                      | Once, on the engine definition                                                                                                                                                                                  |

#### Sub-package paths <!-- KIT-6941 -->

The v3 API of `@coveo/headless/ssr` and `@coveo/headless/ssr-commerce` is removed. Server-side rendering moves to the `@coveo/headless-ssr` package, which Coveo releases with the same version number as Headless: import search from `@coveo/headless-ssr` and commerce from `@coveo/headless-ssr/commerce`. The `ssr` and `ssr-commerce` CDN bundles, which set the `CoveoHeadlessSSR` and `CoveoHeadlessCommerceSSR` globals, are removed with no replacement: `@coveo/headless-ssr` ships on npm only, so a page that loads them from the CDN must install it from npm instead.

**Headless Version 3**

```ts
import {defineSearchEngine} from '@coveo/headless/ssr';

const engineDefinition = defineSearchEngine(config);

export const {fetchStaticState, hydrateStaticState, setNavigatorContextProvider} = engineDefinition;
```

**Headless Version 4**

```ts
import {defineSearchEngine} from '@coveo/headless-ssr';

export const {searchEngineDefinition, standaloneEngineDefinition} = defineSearchEngine(config);
```

Install `@coveo/headless-ssr` at the version of `@coveo/headless`, change your import paths, then apply the changes below; the TypeScript compiler reports every member that no longer exists. `@coveo/headless-ssr` ships ES modules only, with no CommonJS build.

#### Engine definitions

`defineSearchEngine()` returns a search definition and a standalone definition, and `defineCommerceEngine()` no longer returns `recommendationEngineDefinition`.

**Headless Version 3**

```ts
import {defineCommerceEngine} from '@coveo/headless/ssr-commerce';

const engineDefinition = defineCommerceEngine(engineConfig);

export const {
  listingEngineDefinition,
  searchEngineDefinition,
  recommendationEngineDefinition,
  standaloneEngineDefinition,
} = engineDefinition;
```

**Headless Version 4**

```ts
import {defineCommerceEngine} from '@coveo/headless-ssr/commerce';

export const {listingEngineDefinition, searchEngineDefinition, standaloneEngineDefinition} =
  defineCommerceEngine(engineConfig);
```

Each definition exposes `fetchStaticState()` and `hydrateStaticState()` only.
Use `standaloneEngineDefinition` for pages that run no search or listing request on the server, such as a home page with a search box, a cart page or a product page.

#### Navigator context

The navigator context is passed to `fetchStaticState()` on every request, and `buildNavigatorContext()` builds it from the request headers.

**Headless Version 3**

```ts
import {headers} from 'next/headers';
import {fetchStaticState, setNavigatorContextProvider} from '../../lib/generic/engine';
import {NextJsAppRouterNavigatorContext} from '../../navigatorContextProvider';

const navigatorContext = new NextJsAppRouterNavigatorContext(await headers());

setNavigatorContextProvider(() => navigatorContext);

const staticState = await fetchStaticState({
  controllers: {
    searchParameterManager: {initialState: {parameters: searchParameters}},
  },
});
```

**Headless Version 4**

```ts
// proxy.ts: forward the page URL as a request header and, only for a visitor who agreed to analytics,
// the client ID of the `coveo_visitorId` cookie (`CLIENT_ID_COOKIE_NAME`). Mint one when it is missing
// or not a valid UUID, and store it; remove the cookie of a visitor who did not agree.
import {type NextRequest, NextResponse} from 'next/server';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

// Stands for your consent tool: replace it with a check of the visitor's answer.
function hasAnalyticsConsent(request: NextRequest) {
  return request.cookies.get('analytics_consent')?.value === 'granted';
}

export default function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set('x-href', request.nextUrl.href);
  requestHeaders.delete('x-coveo-client-id');
  const response = () => NextResponse.next({request: {headers: requestHeaders}});

  if (!hasAnalyticsConsent(request)) {
    const untrackedResponse = response();
    if (request.cookies.has('coveo_visitorId')) {
      untrackedResponse.cookies.delete({name: 'coveo_visitorId', path: '/'});
    }
    return untrackedResponse;
  }

  const cookieClientId = request.cookies.get('coveo_visitorId')?.value;
  const clientId =
    cookieClientId && uuidPattern.test(cookieClientId) ? cookieClientId : crypto.randomUUID();
  requestHeaders.set('x-coveo-client-id', clientId);
  const trackedResponse = response();
  trackedResponse.cookies.set('coveo_visitorId', clientId, {
    maxAge: 60 * 60 * 24 * 365,
    path: '/',
    sameSite: 'lax',
  });
  return trackedResponse;
}

// app/search/page.tsx
import {buildNavigatorContext} from '@coveo/headless-ssr';
import {headers} from 'next/headers';
import {searchEngineDefinition} from '../../lib/engine';

const requestHeaders = await headers();
const navigatorContext = buildNavigatorContext({
  headers: requestHeaders,
  location: requestHeaders.get('x-href'),
  clientId: requestHeaders.get('x-coveo-client-id'),
});

const staticState = await searchEngineDefinition.fetchStaticState({
  navigatorContext,
  searchParams: searchParameters,
});
```

`buildNavigatorContext()` reads the referrer, the user agent and the `x-forwarded-for` header.
The client ID decides whether the visitor is tracked: when none, or an invalid one, is given, the navigator context has an empty client ID, and the engine built for that request sends no analytics, on the server and in the browser after hydration.
Create and store a client ID only for visitors you can track under the privacy laws that apply to your site, for example once they have agreed in your cookie banner, and remove the cookie of a visitor who declines or withdraws consent (see [Data tracking](https://docs.coveo.com/en/3348/)).
It works with any server framework: pass the request headers as they come (a `Headers` instance, or a plain object such as Express's `req.headers`) and, outside Next.js, pass the request URL as `location` directly instead of forwarding it in an `x-href` header.
Keep such a visitor across requests where the response can still set cookies, as the proxy above does: read the `coveo_visitorId` cookie (exported as `CLIENT_ID_COOKIE_NAME`), store a new client ID when it is missing, and pass it on. The browser then reports the same visitor after hydration.
Coveo's browser libraries store that cookie on the site's registrable domain (`example.com`, not `www.example.com`), so on a site that spans subdomains, set the cookie's `domain` to it where you store the cookie and where you remove it: every subdomain then reads the same client ID.
The static state carries the navigator context to `hydrateStaticState()`, without `forwardedFor`, so you set it once per request.

#### Page inputs

`context`, `cart`, `searchParams` and `accessToken` are options of `fetchStaticState()`, not controller props or engine configuration, and `context.view.url` defaults to the page URL of the navigator context.

**Headless Version 3**

```ts
const staticState = await searchEngineDefinition.fetchStaticState({
  navigatorContext,
  controllers: {
    cart: {initialState: {items: getCartItems(req)}},
    context: {
      language: 'en',
      country: 'US',
      currency: 'USD',
      view: {url: 'https://sports.barca.group/search'},
    },
    parameterManager: {initialState: {parameters: deserializeParameters(req)}},
  },
});
```

**Headless Version 4**

```ts
const staticState = await searchEngineDefinition.fetchStaticState({
  navigatorContext,
  context: {language: 'en', country: 'US', currency: 'USD'},
  cart: {items: getCartItems(req)},
  searchParams: deserializeParameters(req),
  accessToken: userToken, // optional, for this request only
});
```

Set `context.view.url` only when your merchandising configuration targets another URL than the page being rendered.
For search, `searchParams` replaces the `searchParameterManager` props, since every search definition includes a `parameterManager` controller.
The per-request `accessToken` overrides the configured token for that request, on search and commerce alike, and the static state carries it to `hydrateStaticState()`, so use a scoped search token rather than an API key.
The commerce `configuration.context` and the `setAccessToken()` and `getAccessToken()` methods are removed; configure `renewAccessToken` to rotate a token.

#### Hydration

`hydrateStaticState()` takes the static state returned by `fetchStaticState()` as is, and a mismatch fails with a named error.

**Headless Version 3**

```ts
listingEngineDefinition.setNavigatorContextProvider(() => navigatorContext);

const {engine, controllers} = await listingEngineDefinition.hydrateStaticState({
  searchActions: staticState.searchActions,
  controllers: {
    cart: {initialState: {items: staticState.controllers.cart.state.items}},
    context: staticState.controllers.context.state,
    parameterManager: {
      initialState: {parameters: staticState.controllers.parameterManager.state.parameters},
    },
  },
});
```

**Headless Version 4**

```ts
const {engine, controllers} = await listingEngineDefinition.hydrateStaticState(staticState);
```

The static state carries `searchActions` (an array, on search too), the controller states and the page facts, and the commerce static state also carries the `solutionType` of the definition that fetched it.
Mistakes fail early, with these errors:

| Error                                   | Thrown when                                                                                                            |
| --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| `SolutionTypeMismatchError`             | A static state is hydrated with another commerce definition than the one that fetched it.                              |
| `MultipleRecommendationError`           | Two `defineRecommendations()` controllers target the same `slotId`, at define time.                                    |
| `Error` naming the reserved controllers | A controller is named `parameterManager` or `context` (search), or `context`, `cart` or `parameterManager` (commerce). |
| `Error` naming the engine definition    | An option of `fetchStaticState()` fails validation, for example an unknown recommendation name.                        |
| `Error` asking for the page URL         | Neither `context.view.url` nor `navigatorContext.location` is set (commerce).                                          |

#### Engine definition types <!-- KIT-6384 -->

`EngineDefinition` describes a definition by its static state and its hydrated state, instead of its controllers, its engine options and its engine (search) or solution type (commerce), so code that takes any definition has two type parameters, constrained to what it reads.

**Headless Version 3**

```ts
type ProviderProps<
  TControllers extends ControllerDefinitionsMap<Controller>,
  TEngineOptions,
  TSolutionType extends SolutionType,
> = {
  definition: EngineDefinition<TControllers, TEngineOptions, TSolutionType>;
  staticState: InferStaticState<EngineDefinition<TControllers, TEngineOptions, TSolutionType>>;
};
```

**Headless Version 4**

```ts
type ProviderProps<
  TStaticState extends {controllers: object},
  THydratedState extends {engine: unknown; controllers: object},
> = {
  definition: EngineDefinition<TStaticState, THydratedState>;
  staticState: TStaticState;
};
```

Both type parameters are inferred from the definition you pass, so the controllers stay typed.
Code that also fetches takes the options of `fetchStaticState()` as a third type parameter, `EngineDefinition<TStaticState, THydratedState, TFetchOptions>`, and types them `NoInfer<TFetchOptions>` (TypeScript 5.4 and later) so that they are checked against the definition.
For one definition, keep using `InferStaticState<typeof definition>` and `InferHydratedState<typeof definition>`: their `controllers` list the controllers of the page by name, and so do editor tooltips and compiler errors.

#### Recommendations

Recommendation slots are requested through the `recommendations` option of any definition and seeded with `productId`, and `recommendationEngineDefinition` is removed.

**Headless Version 3**

```ts
const staticState = await listingEngineDefinition.fetchStaticState({
  navigatorContext: navigatorContext.marshal,
  controllers: {
    cart: {initialState: {items}},
    context: {/* ...language, country, currency, view */},
    parameterManager: {initialState: {parameters}},
  },
});

const recsStaticState = await recommendationEngineDefinition.fetchStaticState({
  navigatorContext: navigatorContext.marshal,
  controllers: {
    popularBought: {enabled: true},
    popularViewed: {enabled: true},
    cart: {initialState: {items}},
    context: {/* ...language, country, currency, view */},
  },
});
```

**Headless Version 4**

```ts
// Listing page: one request for the listing and its two slots
const staticState = await listingEngineDefinition.fetchStaticState({
  navigatorContext,
  context,
  cart: {items},
  searchParams: parameters,
  recommendations: ['popularBought', 'popularViewed'],
});

// Product page: the product ID seeds the slot
const productState = await standaloneEngineDefinition.fetchStaticState({
  navigatorContext,
  context,
  cart: {items},
  recommendations: ['viewedTogether'],
  productId,
});
```

`recommendations` is typed from the names you gave to `defineRecommendations()`, slots that aren't listed keep an empty state until you refresh them in the browser, and a page that only shows recommendations uses `standaloneEngineDefinition`.

#### Controller props

Definers take static options only, page facts go to `fetchStaticState()`, and the per-request `controllers` map is removed.

**Headless Version 3**

```ts
import {defineCommerceEngine, defineProductEnrichment} from '@coveo/headless/ssr-commerce';

const {standaloneEngineDefinition} = defineCommerceEngine({
  configuration,
  controllers: {productEnrichment: defineProductEnrichment()},
});

const staticState = await standaloneEngineDefinition.fetchStaticState({
  navigatorContext,
  controllers: {
    productEnrichment: {options: {productId, placementIds: ['<PLACEMENT_ID>']}},
    // ...rest of the page inputs
  },
});
```

**Headless Version 4**

```ts
import {defineCommerceEngine, defineProductEnrichment} from '@coveo/headless-ssr/commerce';

const {standaloneEngineDefinition} = defineCommerceEngine({
  configuration,
  controllers: {
    productEnrichment: defineProductEnrichment({options: {placementIds: ['<PLACEMENT_ID>']}}),
  },
});

const staticState = await standaloneEngineDefinition.fetchStaticState({
  navigatorContext,
  context,
  productId,
});
```

Move the static options of each controller into its definer and pass the product being viewed once, through `productId`; the static state carries the page facts, so there's nothing to re-wire on the client.

A hand-written commerce controller definition sets the flag of each kind of page it serves to `true`, such as `listing: true`: the engine definitions build it on those pages only.

#### Search context

Every search definition includes a `context` controller, fed by a top-level `context` option of `fetchStaticState()`.

**Headless Version 3**

```ts
import {defineContext, defineSearchEngine, defineSearchParameterManager} from '@coveo/headless/ssr';

const {fetchStaticState} = defineSearchEngine({
  configuration,
  controllers: {
    context: defineContext(),
    searchParameterManager: defineSearchParameterManager(),
    // ...rest of the controllers
  },
});

const staticState = await fetchStaticState({
  controllers: {
    context: {initialState: {values: {ageGroup: '30-45', mainInterest: 'sports'}}},
    searchParameterManager: {initialState: {parameters: searchParameters}},
  },
});
```

**Headless Version 4**

```ts
import {defineSearchEngine} from '@coveo/headless-ssr';

const {searchEngineDefinition} = defineSearchEngine({
  configuration,
  controllers: {
    // ...rest of the controllers
  },
});

const staticState = await searchEngineDefinition.fetchStaticState({
  navigatorContext,
  searchParams: searchParameters,
  context: {ageGroup: '30-45', mainInterest: 'sports'},
});
```

Remove `context: defineContext()` and `searchParameterManager: defineSearchParameterManager()` from your definition: `context` and `parameterManager` are reserved names, and the matching controllers are built from the `context` and `searchParams` options.

#### `enableResults`

`enableResults` is set once on the commerce engine definition, as a boolean or per solution type, instead of on each definer.

**Headless Version 3**

```ts
export default {
  configuration: {...getSampleCommerceEngineConfiguration()},
  controllers: {
    productList: defineProductList({enableResults: true}),
    searchBox: defineSearchBox({options: {enableResults: true}}),
    didYouMean: defineDidYouMean(),
  },
} satisfies CommerceEngineDefinitionOptions;
```

**Headless Version 4**

```ts
export default {
  configuration: {...getSampleCommerceEngineConfiguration()},
  enableResults: {search: true, listing: true},
  controllers: {
    productList: defineProductList(),
    searchBox: defineSearchBox(),
    didYouMean: defineDidYouMean(),
  },
} satisfies CommerceEngineDefinitionOptions;
```

The flag applies to every request that the controllers of the definition send, so `state.results` (products and spotlight content) is populated the same way whichever of them triggers the request; pass `true` to enable it for search and listing pages alike. Requests you dispatch through action loaders take their own `enableResults`.

## Removals

<!-- TODO: KIT-6388 -->

### Commerce

Commerce location facets were a retired experimental feature. A v3 patch already removed their runtime, the `'location'` member of the `FacetType` union and the `lf` key of the `Parameters` type. Version 4 removes the deprecated members that remained.

The Commerce API removes date range facets in June 2027, with no replacement, so version 4 also removes the commerce date facet members that v3 deprecated. The facet generator no longer builds date range facets, and the `df` and `dfExcluded` URL parameters are ignored and removed from the URL, like the `lf` parameters of the retired location facets.

In June 2027, the Commerce API also stops returning the `isAutoSelected` and `isSuggested` facet value properties, and `moreValuesAvailable` on regular and numeric facet values. It already ignores the request properties that two core facet action creators set. Version 4 removes these members as well. It also stops reading `retrieveCount` on hierarchical facets and counts the child values of a selected category with `numberOfValues`, so version 4 no longer sends `retrieveCount`. The Commerce API's facet value search identifies the facet by `field` alone, so version 4 no longer sends `facetId` in that request.

The Commerce API doesn't support facet value exclusion: it ignores an excluded facet value and returns it as `idle`, so exclusion has no effect, and version 4 removes the commerce exclusion members. The regular and numeric facet actions reject an `'excluded'` state, and the `fExcluded`, `nfExcluded` and `mnfExcluded` URL parameters are ignored and removed from the URL, like the `df` and `lf` parameters.

| Removed                                                                                                                                                                                                                                                                                                                                                                                                                                                      | Replacement                                                                                                                                                                                                              |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `loadLocationFacetActions`, `LocationFacetActionCreators`, `ToggleSelectLocationFacetValuePayload`, `LocationFacet`, `LocationFacetState`, `LocationFacetValue` and `LocationFacetValueRequest`                                                                                                                                                                                                                                                              | None: commerce location facets were a retired experimental feature, and these members have no effect since v3 <!-- KIT-6890 -->                                                                                          |
| `DateFacet`, `DateFacetState`, `DateFacetValue`, `DateFilterRange`, `DateRangeRequest` and `buildDateRange` of the commerce sub-package, `loadDateFacetActions`, `DateFacetActionCreators`, `ToggleSelectDateFacetValuePayload`, `ToggleExcludeDateFacetValuePayload`, `UpdateDateFacetValuesPayload`, the `'dateRange'` member of `FacetType`, and the `df` and `dfExcluded` keys of `Parameters`                                                           | None: the Commerce API removes date range facets in June 2027 <!-- KIT-6839 -->                                                                                                                                          |
| `isAutoSelected` and `isSuggested` on commerce facet values                                                                                                                                                                                                                                                                                                                                                                                                  | None: the Commerce API stops returning them in June 2027 <!-- KIT-6840 -->                                                                                                                                               |
| `moreValuesAvailable` on regular and numeric commerce facet values                                                                                                                                                                                                                                                                                                                                                                                           | The facet's `moreValuesAvailable`, exposed as `canShowMoreValues` in the facet state <!-- KIT-6840 -->                                                                                                                   |
| `updateCoreFacetIsFieldExpanded` of `loadCoreFacetActions`, and `UpdateCoreFacetIsFieldExpandedPayload`                                                                                                                                                                                                                                                                                                                                                      | `showMoreValues` and `showLessValues` on the facet controller <!-- KIT-6840 -->                                                                                                                                          |
| `updateAutoSelectionForAllCoreFacets` of `loadCoreFacetActions`, and `UpdateAutoSelectionForAllCoreFacetsPayload`                                                                                                                                                                                                                                                                                                                                            | None: the Commerce API has never used `preventAutoSelect` <!-- KIT-6840 -->                                                                                                                                              |
| `retrieveCount` of `ToggleSelectCategoryFacetValuePayload`, and on hierarchical facets in the commerce requests that a `preprocessRequest` hook receives                                                                                                                                                                                                                                                                                                     | `numberOfValues`, which a facet search pick after a show more now resets to the initial count <!-- KIT-4347 -->                                                                                                          |
| `isFieldExpanded` on every facet in the commerce requests that a `preprocessRequest` hook receives, on the commerce facet requests of the engine state, and in the commerce facet response types                                                                                                                                                                                                                                                             | None: the Commerce API only copies it back to the response, and removes it in June 2027 <!-- KIT-6924 -->                                                                                                                |
| `facetId` in the commerce facet value search requests that a `preprocessRequest` hook receives                                                                                                                                                                                                                                                                                                                                                               | `field`, which identifies the same facet <!-- KIT-6923 -->                                                                                                                                                               |
| In the commerce requests that a `preprocessRequest` hook receives: `facetId`, `displayName`, `preventAutoSelect` and `initialNumberOfValues` on every facet, `numberOfValues` and `domain` on numerical facets, `freezeCurrentValues` on numerical and hierarchical facets, and `delimitingCharacter` on hierarchical facets                                                                                                                                 | None: the Commerce API ignores them. Identify a facet by its `field` <!-- KIT-6925 -->                                                                                                                                   |
| In the same requests: `isAutoSelected`, `isSuggested` and `moreValuesAvailable` on facet values restored from a shared link or built from a numeric response                                                                                                                                                                                                                                                                                                 | None: the Commerce API ignores them <!-- KIT-6925 -->                                                                                                                                                                    |
| `preventAutoSelect` on the commerce facet requests of the engine state, `domain` on numerical ones and `delimitingCharacter` on hierarchical ones, and `increment` in the `domain` of numerical facets and `delimitingCharacter` on hierarchical facets in the commerce facet response types                                                                                                                                                                 | None: the Commerce API ignores the first three, and Headless no longer reads the last two <!-- KIT-6925 -->                                                                                                              |
| `toggleExclude`, `toggleSingleExclude` and `isValueExcluded` on commerce regular and numeric facets, `exclude` and `singleExclude` on the commerce regular facet's `facetSearch`, `toggleExcludeFacetValue` of `loadRegularFacetActions`, `ToggleExcludeFacetValuePayload`, `toggleExcludeNumericFacetValue` of `loadNumericFacetActions`, `ToggleExcludeNumericFacetValuePayload`, and the `fExcluded`, `nfExcluded` and `mnfExcluded` keys of `Parameters` | None: the Commerce API has never supported facet value exclusion <!-- KIT-6895 -->                                                                                                                                       |
| `excludeDefaultParameters` of `ParameterManagerProps` and `UrlManagerProps`                                                                                                                                                                                                                                                                                                                                                                                  | None: the commerce parameter and URL managers always leave out the default parameters <!-- KIT-6893 -->                                                                                                                  |
| `buildFieldSuggestionsGenerator`, `FieldSuggestionsGenerator`, `GeneratedFieldSuggestionsControllers`, `CategoryFieldSuggestions` and `CategoryFieldSuggestionsState` of the commerce sub-package                                                                                                                                                                                                                                                            | `buildFilterSuggestionsGenerator` and its `filterSuggestions`, `FilterSuggestionsGenerator`, `GeneratedFilterSuggestionsControllers`, `CategoryFilterSuggestions` and `CategoryFilterSuggestionsState` <!-- KIT-6383 --> |
| `excerptsHighlights` on `Product`                                                                                                                                                                                                                                                                                                                                                                                                                            | `excerptHighlights` <!-- KIT-6383 -->                                                                                                                                                                                    |

#### Commerce field suggestions <!-- KIT-6383 -->

The filter suggestion controllers replace the alpha field suggestion controllers. The generator also returns controllers for regular facets, and `select` clears the selected facet values and sets the query before it runs the search.

**Headless Version 3**

```ts
const generator = buildFieldSuggestionsGenerator(engine);
generator.fieldSuggestions.forEach((controller) => controller.updateText(query));

controller.select(value);
```

**Headless Version 4**

```ts
const generator = buildFilterSuggestionsGenerator(engine);
generator.filterSuggestions.forEach((controller) => controller.updateQuery(query));

// Search page's search box
controller.select(value);

// Standalone search box: redirect with these instead
const parameters = controller.getSearchParameters(value);
```

Render each controller by its `type`, `'regular'` or `'hierarchical'`, and call `updateQuery` instead of `updateText` and `search`. Call `select` from the search page's search box; from a standalone search box, redirect with the parameters that `getSearchParameters` returns.

### Insight

Headless never uses the `loading` property of the attached results, so version 4 removes it.

The `AttachedResults` controller replaces the `AttachToCase` controller, which v3 deprecated. One `AttachedResults` controller covers every result of a case, so version 4 removes `AttachToCase`.

| Removed                                                                                                                             | Replacement                                                                                                        |
| ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `loading` in the `AttachedResults` controller state, the `attachedResults` engine state and the `setAttachedResults` action payload | None: track the loading of your attached results in your own code <!-- SFINT-6404 -->                              |
| `buildAttachToCase`, `AttachToCase`, `AttachToCaseOptions` and `AttachToCaseProps`                                                  | `buildAttachedResults`, `AttachedResults`, `AttachedResultsOptions` and `AttachedResultsProps` <!-- SFINT-6395 --> |

#### `AttachToCase` controller <!-- KIT-6953 -->

The `AttachToCase` controller, built for one result, is removed. Build one `AttachedResults` controller for the case instead, and pass the result to each of its methods.

**Headless Version 3**

```ts
const attachToCase = buildAttachToCase(engine, {options: {result, caseId}});

attachToCase.isAttached();
attachToCase.attach();
attachToCase.detach();
```

**Headless Version 4**

```ts
const attachedResults = buildAttachedResults(engine, {options: {caseId}});

attachedResults.isAttached(result);
attachedResults.attach(result);
attachedResults.detach(result);
```

The `AttachedResults` state lists the attached results of the case in `results`.

### Search

| Removed                                                                                                                                                                                                     | Replacement                                                                                                                                                               |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `activeTab` of the `registerFacet`, `registerCategoryFacet`, `registerDateFacet` and `registerNumericFacet` payloads, and on the facets of the Search API requests that a `preprocessRequest` hook receives | None: Headless reads the active tab from the engine state, and the `TabManager` controller exposes it <!-- KIT-6383 -->                                                   |
| `restoreTab` of `loadSearchParameterActions`                                                                                                                                                                | `updateActiveTab` of `loadTabSetActions`, which also resets pagination and deselects the facets hidden on the tab, so dispatch it before restoring them <!-- KIT-6383 --> |

### Generated answer

| Removed                                                                                                                                                                                                                                            | Replacement                                                                                          |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `show()`, `hide()` and the `isVisible` state property of the `GeneratedAnswer` controller (search and insight)                                                                                                                                     | None: the answer is always shown. To save space, use `collapse()` and `expand()` <!-- SFINT-7087 --> |
| The `isVisible` option of `initialState` in `buildGeneratedAnswer` (search and insight)                                                                                                                                                            | None: remove the option <!-- SFINT-7087 -->                                                          |
| The `generatedAnswerShowAnswers` and `generatedAnswerHideAnswers` Coveo Usage Analytics events, the `Rga.AnswerAction` events with the `show` and `hide` actions, and the `showGeneratedAnswer` custom data on Coveo Usage Analytics search events | None: these are no longer sent. Update any report or dimension built on them <!-- SFINT-7087 -->     |

### Server-side rendering

| Removed                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | Replacement                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `setNavigatorContextProvider()`, the `navigatorContextProvider` engine option, `NavigatorContextProvider`, and `BrowserNavigatorContextProvider` (commerce)                                                                                                                                                                                                                                                                                                                                                 | `navigatorContext` option of `fetchStaticState()`, built with `buildNavigatorContext()`; the static state carries it to `hydrateStaticState()`                                                                                                                                                                                                                                                  |
| `build()`, its `extend` option, `fromBuildResult`, and the `Build`, `BuildOptions`, `FromBuildResult`, `FromBuildResultOptions`, `InferBuildResult` and `EngineDefinitionBuildResult` types                                                                                                                                                                                                                                                                                                                 | `fetchStaticState()` and `hydrateStaticState()`; customize requests with definer options, `searchParams`, and `middlewares` or `preprocessRequest` in the configuration                                                                                                                                                                                                                         |
| `getAccessToken()` and `setAccessToken()`                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `accessToken` option of `fetchStaticState()`; `renewAccessToken` in the configuration to rotate an expiring token                                                                                                                                                                                                                                                                               |
| `recommendationEngineDefinition`, `SolutionType.recommendation` and the `enabled` prop of recommendation controllers                                                                                                                                                                                                                                                                                                                                                                                        | `recommendations` and `productId` options of the listing, search and standalone definitions                                                                                                                                                                                                                                                                                                     |
| `configuration.context` of the commerce engine definition                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `context` option of `fetchStaticState()`                                                                                                                                                                                                                                                                                                                                                        |
| `searchAction` in the search static state                                                                                                                                                                                                                                                                                                                                                                                                                                                                   | `searchActions`                                                                                                                                                                                                                                                                                                                                                                                 |
| `listing` and `search` options of the commerce definers                                                                                                                                                                                                                                                                                                                                                                                                                                                     | None: controllers are built for both search and listing pages                                                                                                                                                                                                                                                                                                                                   |
| The type parameters of `EngineDefinition` (engine, controllers, engine options, solution type), `EngineDefinitionOptions`, `OptionsTuple`, `Kind` and `ControllerWithKind`                                                                                                                                                                                                                                                                                                                                  | `CommerceEngineDefinition<TControllers, TSolutionType>` or `SearchEngineDefinition<TControllers>` for one kind of definition; `EngineDefinition<TStaticState, THydratedState, TFetchOptions>` for code that takes any definition; `SearchEngineDefinitionOptions` and `CommerceEngineDefinitionOptions` for the definition's options                                                            |
| `HydratedState`, `FetchStaticState`, `FetchStaticStateOptions`, `HydrateStaticState` and `HydrateStaticStateOptions` (commerce)                                                                                                                                                                                                                                                                                                                                                                             | `InferStaticState<typeof definition>` and `InferHydratedState<typeof definition>`, which list the controllers of the page; `Parameters<typeof definition.fetchStaticState>[0]` for the options                                                                                                                                                                                                  |
| The search action type parameter of `EngineStaticState` (commerce)                                                                                                                                                                                                                                                                                                                                                                                                                                          | Drop it: `EngineStaticState<UnknownAction, TStates>` becomes `EngineStaticState<TStates>`, where `TStates` maps each controller name to its state; or use `InferStaticState<typeof definition>`                                                                                                                                                                                                 |
| `InferControllersMapFromDefinition`, `InferControllerStaticStateMapFromDefinitions`, `InferControllerStaticStateMapFromDefinitionsWithSolutionType`, `InferControllerStaticStateFromController` and `InferControllerStaticStateMapFromControllers`                                                                                                                                                                                                                                                          | The `controllers` member of `InferStaticState<typeof definition>` and `InferHydratedState<typeof definition>`                                                                                                                                                                                                                                                                                   |
| `defineCart()`, `defineContext()` and `defineParameterManager()` (commerce)                                                                                                                                                                                                                                                                                                                                                                                                                                 | None: `cart` and `context` come with every commerce definition, and `parameterManager` with listing and search, fed by the `cart`, `context` and `searchParams` options                                                                                                                                                                                                                         |
| `defineContext()`, `defineSearchParameterManager()` and `defineUrlManager()` (search)                                                                                                                                                                                                                                                                                                                                                                                                                       | None: the `context` and `parameterManager` controllers are included in every search definition and fed by the `context` and `searchParams` options; for the URL fragment that `defineUrlManager()` gave, use `buildSearchParameterSerializer().serialize(parameterManager.state.parameters)`, or `buildSSRSearchParameterSerializer().serialize(parameters, url)` with a `URL` for the full URL |
| The `controllers` option of `fetchStaticState()`, `buildWithProps()`, the `ControllerDefinitionWithProps`, `ControllerDefinitionWithoutProps` and other `...WithProps` definition types, `SearchParameterManagerBuildProps` and `UrlManagerBuildProps` (search), `CartBuildProps` and `SSRParameterManagerProps` (commerce), `InferControllerPropsMapFromDefinitions`, `ControllersPropsMap`, `EngineDefinitionControllersPropsOption`, `MissingControllerProps`, and `controllerProps` in the static state | Static options in the definers; page facts (`navigatorContext`, `accessToken`, `context`, `cart`, `searchParams`, `productId`, `recommendations`) in `fetchStaticState()`                                                                                                                                                                                                                       |
| `build(engine, solutionType?)` (commerce) and `build(engine)` (search) in a hand-written controller definition                                                                                                                                                                                                                                                                                                                                                                                              | `build(engine, context)`, where `context` is a `ControllerBuildContext`: `{solutionType, buildConfig, enableResults}` on commerce, `{buildConfig}` on search, `buildConfig` being the page facts passed to `fetchStaticState()` and `enableResults` the results flag of the engine definition for each kind of request; check it with `satisfies ControllerDefinition<YourController>`          |
| `enableResults` on `defineProductList()`, `defineSearchBox()`, `defineDidYouMean()` and `defineRecentQueriesList()`, and the `DidYouMeanOptions` type                                                                                                                                                                                                                                                                                                                                                       | `enableResults` on the engine definition, applied to the requests of its controllers                                                                                                                                                                                                                                                                                                            |
| `CoreSearchBox` (commerce)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  | `SearchBox`                                                                                                                                                                                                                                                                                                                                                                                     |
| `ExternalEngineOptions`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     | `SearchEngineDefinitionOptions` or `CommerceEngineDefinitionOptions`                                                                                                                                                                                                                                                                                                                            |
