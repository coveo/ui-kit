import type {HttpHandler} from 'msw';
import {EndpointHarness, type MockApi} from '../_base.js';
import type {APIErrorWithStatusCode} from '../_common/error.js';
import {baseResponse as baseBadgesResponse} from './badges-response.js';
import {commerceEnableResultsTransformer} from './enable-results-transformer.js';
import type {FacetSearchResponse} from './facet-transformer.js';
import {richResponse as baseListingResponse} from './listing-response.js';
import {baseResponse as baseProductSuggestResponse} from './productSuggest-response.js';
import {baseResponse as baseQuerySuggestResponse} from './querySuggest-response.js';
import {baseResponse as baseRecommendationResponse} from './recommendation-response.js';
import {
  richResponse as baseSearchResponse,
  type CommerceSearchResponse,
} from './search-response.js';
import {commerceSortTransformer} from './sort-transformer.js';

const baseFacetSearchResponse: FacetSearchResponse = {
  values: [],
  moreValuesAvailable: false,
};

// No redirection trigger: a standalone search box goes to its own redirection URL.
const baseSearchRedirectResponse: {redirect: string | null} = {
  redirect: null,
};

export class MockCommerceApi implements MockApi {
  readonly searchEndpoint;
  readonly recommendationEndpoint;
  readonly querySuggestEndpoint;
  readonly productSuggestEndpoint;
  readonly productListingEndpoint;
  readonly facetSearchEndpoint;
  readonly searchRedirectEndpoint;
  readonly badgesEndpoint;

  constructor(basePath: string = 'https://:orgId.org.coveo.com') {
    this.searchEndpoint = new EndpointHarness<CommerceSearchResponse | APIErrorWithStatusCode>(
      'POST',
      `${basePath}/rest/organizations/:orgId/commerce/v2/search`,
      baseSearchResponse
    ).addRequestTransformer<CommerceSearchResponse>(
      commerceEnableResultsTransformer,
      commerceSortTransformer
    );

    this.recommendationEndpoint = new EndpointHarness(
      'POST',
      `${basePath}/rest/organizations/:orgId/commerce/v2/recommendations`,
      baseRecommendationResponse
    );
    this.querySuggestEndpoint = new EndpointHarness(
      'POST',
      `${basePath}/rest/organizations/:orgId/commerce/v2/search/querySuggest`,
      baseQuerySuggestResponse
    );
    this.productSuggestEndpoint = new EndpointHarness(
      'POST',
      `${basePath}/rest/organizations/:orgId/commerce/v2/search/productSuggest`,
      baseProductSuggestResponse
    );
    this.productListingEndpoint = new EndpointHarness(
      'POST',
      `${basePath}/rest/organizations/:orgId/commerce/v2/listing`,
      baseListingResponse
    ).addRequestTransformer(commerceEnableResultsTransformer, commerceSortTransformer);

    this.facetSearchEndpoint = new EndpointHarness<FacetSearchResponse>(
      'POST',
      `${basePath}/rest/organizations/:orgId/commerce/v2/facet`,
      baseFacetSearchResponse
    );

    this.searchRedirectEndpoint = new EndpointHarness(
      'POST',
      `${basePath}/rest/organizations/:orgId/commerce/v2/search/redirect`,
      baseSearchRedirectResponse
    );

    // Product enrichment badges: the Commerce API takes the tracking ID in the path.
    this.badgesEndpoint = new EndpointHarness(
      'POST',
      `${basePath}/rest/organizations/:orgId/commerce/v2/tracking-ids/:trackingId/badges`,
      baseBadgesResponse
    );
  }

  get handlers(): HttpHandler[] {
    return [
      this.searchEndpoint.generateHandler(),
      this.querySuggestEndpoint.generateHandler(),
      this.productSuggestEndpoint.generateHandler(),
      this.recommendationEndpoint.generateHandler(),
      this.productListingEndpoint.generateHandler(),
      this.facetSearchEndpoint.generateHandler(),
      this.searchRedirectEndpoint.generateHandler(),
      this.badgesEndpoint.generateHandler(),
    ];
  }

  clearAll(): void {
    this.searchEndpoint.clear();
    this.recommendationEndpoint.clear();
    this.querySuggestEndpoint.clear();
    this.productSuggestEndpoint.clear();
    this.productListingEndpoint.clear();
    this.facetSearchEndpoint.clear();
    this.searchRedirectEndpoint.clear();
    this.badgesEndpoint.clear();
  }
}
