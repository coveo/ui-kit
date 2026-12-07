/**
 * The Headless internals that `@coveo/headless-ssr` uses. Not public API: no semver guarantee.
 *
 * Only pure functions, schemas and types belong here. Never add thunks, RTK Query APIs, classes
 * checked with `instanceof`, or `Symbol()` keys, which a second copy of a module would break.
 *
 * @internal
 */
export type {BaseFacetSearchResult} from './api/search/facet-search/base/base-facet-search-response.js';
export {buildLogger} from './app/logger.js';
export type {CoreCommerceFacet} from './controllers/commerce/core/facets/headless-core-commerce-facet.js';
export type {CorePaginationOptions} from './controllers/commerce/core/pagination/headless-core-commerce-pagination.js';
export type {SummaryState} from './controllers/commerce/core/summary/headless-core-summary.js';
export type {LegacySearchAction} from './features/analytics/analytics-utils.js';
export {contextDefinition} from './features/commerce/context/context-validation.js';
export {parametersDefinition} from './features/commerce/parameters/parameters-schema.js';
export {buildParameterSerializer} from './features/commerce/parameters/parameters-serializer.ssr.js';
export type {ProductListingParameters} from './features/commerce/product-listing-parameters/product-listing-parameters-actions.js';
export {buildSSRSearchParameterSerializer} from './features/search-parameters/search-parameter-serializer.ssr.js';
export type {
  CommerceAppState,
  CommerceProductListingParametersState,
  CommerceSearchParametersState,
} from './state/commerce-app-state.js';
