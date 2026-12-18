import {CommerceAPIClient} from '../../../../api/commerce/commerce-api-client.js';
import type {CommerceListingRequest} from '../../../../api/commerce/listing/request.js';
import type {CommerceSearchRequest} from '../../../../api/commerce/search/request.js';
import type {SearchCommerceSuccessResponse} from '../../../../api/commerce/search/response.js';
import {
  buildCommerceEngine,
  type CommerceEngine,
} from '../../../../app/commerce-engine/commerce-engine.js';
import {buildSampleCommerceEngineConfiguration} from '../../../../app/commerce-engine/commerce-engine-configuration.js';
import {stateKey} from '../../../../app/state-key.js';
import {setPageSize} from '../../../../features/commerce/pagination/pagination-actions.js';
import {selectQuerySuggestion} from '../../../../features/commerce/query-suggest/query-suggest-actions.js';
import {executeSearch} from '../../../../features/commerce/search/search-actions.js';
import {applySort} from '../../../../features/commerce/sort/sort-actions.js';
import {
  buildFieldsSortCriterion,
  buildRelevanceSortCriterion,
  SortDirection,
} from '../../../../features/commerce/sort/sort.js';
import {testSampleCredentials} from '../../../../test/sample-credentials.js';
import {buildProductListing} from '../../product-listing/headless-product-listing.js';
import {buildSearch} from '../../search/headless-search.js';

const TOTAL_PAGES = 3;
let responseCount = 0;

function buildResponse({
  page = 0,
  perPage = 10,
  sort,
}: CommerceSearchRequest | CommerceListingRequest): SearchCommerceSuccessResponse {
  return {
    responseId: `response-${++responseCount}`,
    facets: [],
    sort: {
      appliedSort: sort?.sortCriteria === 'fields' ? sort : {sortCriteria: 'relevance'},
      availableSorts: [],
    },
    triggers: [],
    products: [],
    results: [],
    pagination: {
      page,
      perPage,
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
    const configuration = buildSampleCommerceEngineConfiguration(testSampleCredentials);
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

  it('records a selected query suggestion, so going back to the previous query fetches it', async () => {
    const request = vi
      .spyOn(CommerceAPIClient.prototype, 'search')
      .mockImplementation(async (req) => ({success: buildResponse(req)}));
    const controller = buildSearch(engine, {enableResults: true});
    const urlManager = controller.urlManager({initialState: {fragment: 'q=shoes'}});
    const waitForResponse = () =>
      vi.waitFor(() => expect(controller.summary().state.isLoading).toBe(false));
    controller.executeFirstSearch();
    await waitForResponse();

    engine.dispatch(selectQuerySuggestion({id: 'search-box', expression: 'boots'}));
    engine.dispatch(executeSearch({enableResults: true}));
    await waitForResponse();
    expect(request.mock.lastCall?.[0].query).toBe('boots');
    expect(urlManager.state.fragment).toBe('q=boots');
    request.mockClear();

    urlManager.synchronize('q=shoes');
    await waitForResponse();

    expect(request).toHaveBeenCalledTimes(1);
    expect(request.mock.calls[0][0].query).toBe('shoes');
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
    function mockRequests() {
      return vi
        .spyOn(
          CommerceAPIClient.prototype as unknown as Record<
            typeof method,
            (req: CommerceSearchRequest | CommerceListingRequest) => Promise<unknown>
          >,
          method
        )
        .mockImplementation(async (req) => ({success: buildResponse(req)}));
    }

    async function waitForResponse(controller: ReturnType<typeof build>) {
      await vi.waitFor(() => expect(controller.summary().state.isLoading).toBe(false));
    }

    describe('when going back to an empty fragment', () => {
      it('restores the page size set before the manager was built', async () => {
        const request = mockRequests();
        const controller = build();
        engine.dispatch(setPageSize({pageSize: 24}));
        const urlManager = controller.urlManager({initialState: {fragment: ''}});
        executeFirstRequest(controller as never);
        await waitForResponse(controller);
        controller.pagination().setPageSize(12);
        await waitForResponse(controller);
        expect(urlManager.state.fragment).toBe('perPage=12');
        request.mockClear();

        urlManager.synchronize('');
        await waitForResponse(controller);

        expect(request).toHaveBeenCalledTimes(1);
        expect(request.mock.calls[0][0].perPage).toBe(24);
        expect(engine[stateKey].commercePagination?.principal.perPage).toBe(24);
        expect(urlManager.state.fragment).toBe('');
      });

      it('restores the sort applied before the manager was built', async () => {
        const request = mockRequests();
        const controller = build();
        const priceAscending = buildFieldsSortCriterion([
          {name: 'ec_price', direction: SortDirection.Ascending},
        ]);
        engine.dispatch(applySort(priceAscending));
        const urlManager = controller.urlManager({initialState: {fragment: ''}});
        executeFirstRequest(controller as never);
        await waitForResponse(controller);
        controller.sort().sortBy(buildRelevanceSortCriterion());
        await waitForResponse(controller);
        expect(urlManager.state.fragment).toBe('sortCriteria=relevance');
        request.mockClear();

        urlManager.synchronize('');
        await waitForResponse(controller);

        expect(request).toHaveBeenCalledTimes(1);
        expect(request.mock.calls[0][0].sort).toEqual({
          sortCriteria: 'fields',
          fields: [{field: 'ec_price', direction: 'asc'}],
        });
        expect(engine[stateKey].commerceSort?.appliedSort).toEqual(priceAscending);
        expect(urlManager.state.fragment).toBe('');
      });
    });

    describe('when two pages are picked before the first response arrives', () => {
      it.each([
        {
          order: 'in order',
          resolveOrder: [0, 1],
          expectedNotifications: ['page=1', 'page=2', 'page=1', 'page=2'],
        },
        {
          order: 'out of order',
          resolveOrder: [1, 0],
          expectedNotifications: ['page=1', 'page=2', 'page=1'],
        },
      ])(
        'ends on the page of the last response applied, $order',
        async ({resolveOrder, expectedNotifications}) => {
          const request = mockRequests();
          const controller = build();
          const urlManager = controller.urlManager({initialState: {fragment: ''}});
          const pagination = controller.pagination();
          executeFirstRequest(controller as never);
          await waitForResponse(controller);

          const pending: Array<() => void> = [];
          request.mockImplementation(
            (req) =>
              new Promise((resolve) => pending.push(() => resolve({success: buildResponse(req)})))
          );
          const notifiedFragments: string[] = [];
          urlManager.subscribe(() => notifiedFragments.push(urlManager.state.fragment));
          notifiedFragments.length = 0;

          pagination.selectPage(1);
          pagination.selectPage(2);
          await vi.waitFor(() => expect(pending).toHaveLength(2));
          const respondedPages: number[] = [];
          for (const index of resolveOrder) {
            pending[index]();
            respondedPages.push(index + 1);
            await vi.waitFor(() => expect(pagination.state.page).toBe(index + 1));
          }
          await waitForResponse(controller);

          const lastPage = respondedPages.at(-1);
          expect(pagination.state.page).toBe(lastPage);
          expect(urlManager.state.fragment).toBe(`page=${lastPage}`);
          expect(notifiedFragments.at(-1)).toBe(urlManager.state.fragment);
          expect(notifiedFragments).toEqual(expectedNotifications);
        }
      );
    });

    it('when a next page is rejected on the last page, notifies the accepted page once the response arrives', async () => {
      mockRequests();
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
