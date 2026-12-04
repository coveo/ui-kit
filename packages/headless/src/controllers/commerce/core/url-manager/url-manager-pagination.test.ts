import {CommerceAPIClient} from '../../../../api/commerce/commerce-api-client.js';
import type {CommerceListingRequest} from '../../../../api/commerce/listing/request.js';
import type {CommerceSearchRequest} from '../../../../api/commerce/search/request.js';
import type {SearchCommerceSuccessResponse} from '../../../../api/commerce/search/response.js';
import {
  buildCommerceEngine,
  type CommerceEngine,
} from '../../../../app/commerce-engine/commerce-engine.js';
import {getSampleCommerceEngineConfiguration} from '../../../../app/commerce-engine/commerce-engine-configuration.js';
import {setPageSize} from '../../../../features/commerce/pagination/pagination-actions.js';
import {applySort} from '../../../../features/commerce/sort/sort-actions.js';
import {buildFieldsSortCriterion, SortDirection} from '../../../../features/commerce/sort/sort.js';
import {buildProductListing} from '../../product-listing/headless-product-listing.js';
import {buildSearch} from '../../search/headless-search.js';

const TOTAL_PAGES = 3;

function buildResponse({page = 0}: {page?: number}): SearchCommerceSuccessResponse {
  return {
    responseId: `response-${page}`,
    facets: [],
    sort: {appliedSort: {sortCriteria: 'relevance'}, availableSorts: []},
    triggers: [],
    products: [],
    results: [],
    pagination: {
      page,
      perPage: 10,
      totalEntries: TOTAL_PAGES * 10,
      totalPages: TOTAL_PAGES,
      totalProducts: TOTAL_PAGES * 10,
      totalSpotlightContent: 0,
    },
  } as SearchCommerceSuccessResponse;
}

describe('commerce URL manager and pagination', () => {
  let engine: CommerceEngine;

  beforeEach(() => {
    const configuration = getSampleCommerceEngineConfiguration();
    engine = buildCommerceEngine({
      configuration: {
        ...configuration,
        analytics: {...configuration.analytics, enabled: false},
      },
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('leaves out the sort and page size set before it is built, and includes those set after', () => {
    const controller = buildProductListing(engine);
    engine.dispatch(setPageSize({pageSize: 48}));
    engine.dispatch(
      applySort(buildFieldsSortCriterion([{name: 'ec_price', direction: SortDirection.Ascending}]))
    );

    const urlManager = controller.urlManager({initialState: {fragment: ''}});
    expect(urlManager.state.fragment).toBe('');

    engine.dispatch(setPageSize({pageSize: 24}));
    expect(urlManager.state.fragment).toBe('perPage=24');
  });

  describe.each([
    {
      name: 'search',
      method: 'search' as const,
      build: () => buildSearch(engine, {enableResults: true}),
      executeFirstRequest: (controller: ReturnType<typeof buildSearch>) =>
        controller.executeFirstSearch(),
    },
    {
      name: 'product listing',
      method: 'getProductListing' as const,
      build: () => buildProductListing(engine, {enableResults: true}),
      executeFirstRequest: (controller: ReturnType<typeof buildProductListing>) =>
        controller.executeFirstRequest(),
    },
  ])('$name', ({method, build, executeFirstRequest}) => {
    it('when a next page is rejected on the last page, notifies the accepted page once the response arrives', async () => {
      vi.spyOn(
        CommerceAPIClient.prototype as unknown as Record<
          typeof method,
          (req: CommerceSearchRequest | CommerceListingRequest) => Promise<unknown>
        >,
        method
      ).mockImplementation(async (req) => ({success: buildResponse(req)}));
      const controller = build();
      const urlManager = controller.urlManager({initialState: {fragment: ''}});
      const notifiedFragments: string[] = [];
      urlManager.subscribe(() => notifiedFragments.push(urlManager.state.fragment));
      const pagination = controller.pagination();
      const waitForPage = (page: number) =>
        vi.waitFor(() => {
          expect(controller.summary().state.isLoading).toBe(false);
          expect(pagination.state.page).toBe(page);
        });

      executeFirstRequest(controller as never);
      await waitForPage(0);
      pagination.selectPage(TOTAL_PAGES - 1);
      await waitForPage(TOTAL_PAGES - 1);

      pagination.nextPage();
      await waitForPage(TOTAL_PAGES - 1);

      expect(urlManager.state.fragment).toBe(`page=${TOTAL_PAGES - 1}`);
      expect(notifiedFragments.at(-1)).toBe(urlManager.state.fragment);
    });
  });
});
