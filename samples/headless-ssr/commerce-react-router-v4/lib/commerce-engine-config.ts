import {
  type CommerceEngineDefinitionOptions,
  defineBreadcrumbManager,
  defineDidYouMean,
  defineFacetGenerator,
  defineInstantProducts,
  defineNotifyTrigger,
  definePagination,
  defineProductList,
  defineProductView,
  defineQueryTrigger,
  defineRecentQueriesList,
  defineRecommendations,
  defineRedirectionTrigger,
  defineSearchBox,
  defineSort,
  defineStandaloneSearchBox,
  defineSummary,
  getSampleCommerceEngineConfiguration,
} from '@coveo/headless-ssr/react/commerce';
import {MOCK_API_URL_GLOBAL} from './mock-api-url';

const sampleConfiguration = await getSampleCommerceEngineConfiguration();

// Used internally in https://github.com/coveo/ui-kit for testing purposes, not
// needed in your own implementation.
//
// On the server this reads the environment directly. In the browser it reads the
// value published by the root layout, so the mock URL stays a runtime concern and
// never has to be baked into the client bundle at build time.
function getMockApiUrl() {
  if (typeof window === 'undefined') {
    return process.env.MOCK_API_URL;
  }
  return window[MOCK_API_URL_GLOBAL];
}

const mockApiUrl = getMockApiUrl();

/**
 * The configuration and the controllers that the server and the browser share.
 *
 * The `cart`, `context` and `parameterManager` controllers are built in: every engine definition
 * includes them, so they are not declared here. Each page passes their initial state to
 * `fetchStaticState()`.
 */
export default {
  // By default, the logger level is set to 'warn'. This level may not provide enough information for
  // some server-side errors. To get more detailed error messages, set the logger level to a more
  // verbose level, such as 'debug'.
  // loggerOptions: {level: 'debug'},
  configuration: {
    // The public credentials of the `searchuisamples` organization. Each page sends this access token
    // to the browser with its static state (see `lib/access-token.server.ts`), so use a public API key
    // or a short-lived search token, never an API key with more privileges.
    ...sampleConfiguration,
    // Used internally in https://github.com/coveo/ui-kit for testing purposes, not needed in your own implementation.
    // When MOCK_API_URL is set (e.g. during e2e tests), route all Commerce API calls
    // through the local @mswjs/http-middleware mock server.
    ...(mockApiUrl && {
      proxyBaseUrl: `${mockApiUrl}/rest/organizations/${sampleConfiguration.organizationId}/commerce/v2`,
    }),
  },
  controllers: {
    summary: defineSummary(),
    productList: defineProductList(),
    popularViewedRecs: defineRecommendations({
      options: {
        slotId: 'd73afbd2-8521-4ee6-a9b8-31f064721e73',
      },
    }),
    popularBoughtRecs: defineRecommendations({
      options: {
        slotId: 'af4fb7ba-6641-4b67-9cf9-be67e9f30174',
      },
    }),
    searchBox: defineSearchBox(),
    recentQueriesList: defineRecentQueriesList(),
    notifyTrigger: defineNotifyTrigger(),
    queryTrigger: defineQueryTrigger(),
    redirectionTrigger: defineRedirectionTrigger(),
    standaloneSearchBox: defineStandaloneSearchBox({
      options: {redirectionUrl: '/search'},
    }),
    instantProducts: defineInstantProducts(),
    pagination: definePagination(),
    sort: defineSort(),
    productView: defineProductView(),
    didYouMean: defineDidYouMean(),
    facetGenerator: defineFacetGenerator(),
    breadcrumbManager: defineBreadcrumbManager(),
  },
} satisfies CommerceEngineDefinitionOptions;
