import {
  type CommerceEngineDefinitionOptions,
  defineBreadcrumbManager,
  defineDidYouMean,
  defineFacetGenerator,
  defineInstantProducts,
  definePagination,
  defineProductEnrichment,
  defineProductList,
  defineProductView,
  defineRecommendations,
  defineSearchBox,
  defineSort,
  defineStandaloneSearchBox,
  defineSummary,
  getSampleCommerceEngineConfiguration,
} from '@coveo/headless-ssr/react/commerce';
import {MOCK_API_URL_GLOBAL} from './mock-api-url';

const sampleCommerceEngineConfiguration = await getSampleCommerceEngineConfiguration();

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

export default {
  // By default, the logger level is set to 'warn'. To get more detailed error
  // messages while debugging, set it to a more verbose level such as 'debug'.
  // loggerOptions: {level: 'debug'},
  configuration: {
    ...sampleCommerceEngineConfiguration,
    // Used internally in https://github.com/coveo/ui-kit for testing purposes, not needed in your own implementation.
    // When MOCK_API_URL is set (e.g. during e2e tests), route all API calls
    // through the local @mswjs/http-middleware mock server.
    ...(mockApiUrl && {
      proxyBaseUrl: `${mockApiUrl}/rest/organizations/${sampleCommerceEngineConfiguration.organizationId}/commerce/v2`,
    }),
  },
  // Every listing and search request fills `results` (products and spotlight content).
  enableResults: true,
  controllers: {
    summary: defineSummary(),
    productList: defineProductList(),
    popularViewed: defineRecommendations({
      options: {
        slotId: 'd73afbd2-8521-4ee6-a9b8-31f064721e73',
      },
    }),
    popularBought: defineRecommendations({
      options: {
        slotId: 'af4fb7ba-6641-4b67-9cf9-be67e9f30174',
      },
    }),
    viewedTogether: defineRecommendations({
      options: {
        slotId: 'ff5d8804-d398-4dd5-b68c-6a729c66454b',
      },
    }),
    searchBox: defineSearchBox({
      options: {
        highlightOptions: {
          exactMatchDelimiters: {open: '<strong>', close: '</strong>'},
        },
      },
    }),
    standaloneSearchBox: defineStandaloneSearchBox({
      options: {
        redirectionUrl: '/search',
        highlightOptions: {
          exactMatchDelimiters: {open: '<strong>', close: '</strong>'},
        },
      },
    }),
    instantProducts: defineInstantProducts(),
    pagination: definePagination({options: {pageSize: 15}}),
    sort: defineSort(),
    productView: defineProductView(),
    didYouMean: defineDidYouMean(),
    facetGenerator: defineFacetGenerator(),
    breadcrumbManager: defineBreadcrumbManager(),
    productEnrichment: defineProductEnrichment({
      options: {placementIds: ['70b493b2-a1f1-4049-ad70-16695cef39cd']},
    }),
  },
} satisfies CommerceEngineDefinitionOptions;
