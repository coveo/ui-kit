import {
  type ContextPayload,
  defineFacet,
  defineResultList,
  defineSearchBox,
  defineTab,
  getSampleSearchEngineConfiguration,
  type SearchEngineDefinitionOptions,
} from '@coveo/headless-ssr';
import {MOCK_API_URL_GLOBAL} from './mock-api-url';

const sampleConfiguration = await getSampleSearchEngineConfiguration();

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
 * The configuration and controllers shared by the framework-agnostic and React engine definitions.
 *
 * Every definition also includes the `parameterManager` and `context` controllers: they are built in,
 * so they are not declared here.
 */
export const config = {
  // By default, the logger level is set to 'warn'. To get more detailed error
  // messages while debugging, set it to a more verbose level such as 'debug'.
  // loggerOptions: {level: 'debug'},
  configuration: {
    // The public sample credentials and their default search hub, which the tabs' expressions target:
    // under the `BarcaKnowledge` hub, the Countries and Videos tabs return no results.
    ...sampleConfiguration,
    // Used internally in https://github.com/coveo/ui-kit for testing purposes, not needed in your own implementation.
    // When MOCK_API_URL is set (e.g. during e2e tests), route all search requests
    // through the local @mswjs/http-middleware mock server.
    ...(mockApiUrl && {
      search: {...sampleConfiguration.search, proxyBaseUrl: `${mockApiUrl}/rest/search/v2`},
    }),
    analytics: {
      analyticsMode: 'next',
      trackingId: 'sports-ui-samples',
    },
  },
  controllers: {
    searchBox: defineSearchBox(),
    resultList: defineResultList(),
    tabAll: defineTab({
      options: {id: 'all', expression: ''},
      initialState: {isActive: true},
    }),
    tabCountries: defineTab({
      options: {id: 'countries', expression: '@source="Coveo Sample - Atlas"'},
    }),
    tabVideos: defineTab({
      options: {id: 'videos', expression: '@filetype=YouTubeVideo'},
    }),
    authorFacet: defineFacet({
      options: {facetId: 'author-1', field: 'author', tabs: {included: ['all', 'videos']}},
    }),
  },
} satisfies SearchEngineDefinitionOptions;

/**
 * Hard-coded context values that stand for a user segment (age group 30-45, main interest in sports).
 * Each page passes them to `fetchStaticState()`, which adds them to the payload of every search request.
 */
export const contextValues: ContextPayload = {
  ageGroup: '30-45',
  mainInterest: 'sports',
};
