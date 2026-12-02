import {type Logger, pino} from 'pino';
import {
  type PlatformRequestOptions,
  type PreprocessRequest,
  type PreprocessRequestWrapper,
  type RequestMetadata,
  wrappedPreprocessRequest,
} from '../preprocess-request.js';
import {warnOnDeprecatedFacetRequestProperties} from './deprecated-facet-request-properties.js';

type Body = Record<string, unknown>;
type Facet = Record<string, unknown>;

const retrieveCountWarning =
  '[Deprecated] A `preprocessRequest` hook sends a hierarchical commerce facet whose `retrieveCount` differs from its `numberOfValues` under a selected value. In June 2027, the Commerce API stops reading `retrieveCount` and returns `numberOfValues` child values instead. Set `retrieveCount` and `numberOfValues` to the count you want.';

const facetSearchFieldWarning =
  '[Deprecated] A `preprocessRequest` hook removes `field` from a commerce facet value search. In June 2027, the Commerce API stops accepting `facetId` alone. Keep `field` in the request.';

describe('#warnOnDeprecatedFacetRequestProperties', () => {
  let logger: Logger;

  const regularFacet = (): Facet => ({
    facetId: 'ec_brand',
    field: 'ec_brand',
    type: 'regular',
    displayName: 'Brand',
    numberOfValues: 8,
    isFieldExpanded: false,
    freezeCurrentValues: false,
    preventAutoSelect: false,
    values: [{value: 'Aqua Marina', state: 'selected'}],
  });

  const numericalFacet = (): Facet => ({
    facetId: 'ec_price',
    field: 'ec_price',
    type: 'numericalRange',
    displayName: 'Price',
    numberOfValues: 5,
    isFieldExpanded: false,
    interval: 'even',
    domain: {min: 0, max: 100, increment: 1},
    freezeCurrentValues: false,
    preventAutoSelect: false,
    values: [{start: 0, end: 20, endInclusive: false, state: 'selected'}],
  });

  const hierarchicalFacet = (): Facet => ({
    facetId: 'ec_category',
    field: 'ec_category',
    type: 'hierarchical',
    displayName: 'Category',
    numberOfValues: 8,
    retrieveCount: 8,
    isFieldExpanded: false,
    delimitingCharacter: '|',
    preventAutoSelect: true,
    values: [
      {
        value: 'Accessories',
        state: 'idle',
        children: [{value: 'Hats', state: 'selected', children: []}],
      },
    ],
  });

  const buildBody = (): Body => ({
    query: 'kayak',
    facets: [regularFacet(), numericalFacet(), hierarchicalFacet()],
  });

  const buildRequest = (body: Body = buildBody()): PlatformRequestOptions => ({
    url: 'https://example.com/rest/organizations/org/commerce/v2/search',
    method: 'POST',
    body: JSON.stringify(body),
  });

  const changeBody =
    (change: (body: Body) => void) =>
    (request: PlatformRequestOptions): PlatformRequestOptions => {
      const body: Body = JSON.parse(String(request.body));
      change(body);
      return {...request, body: JSON.stringify(body)};
    };

  const changeFacet = (type: string, change: (facet: Facet) => void) =>
    changeBody((body) => {
      const facets = body.facets as Facet[];
      change(facets.find((facet) => facet.type === type)!);
    });

  const setRetrieveCount = () =>
    changeFacet('hierarchical', (facet) => {
      facet.retrieveCount = 20;
    });

  const run = async (
    hook: PreprocessRequest,
    metadata: RequestMetadata = {method: 'search'},
    request = buildRequest(),
    engineLogger = logger
  ) =>
    warnOnDeprecatedFacetRequestProperties(hook, engineLogger)(
      request,
      'commerceApiFetch',
      metadata
    );

  const warnings = () => vi.mocked(logger.warn).mock.calls.map(([message]) => message);

  beforeEach(() => {
    logger = pino({level: 'silent'});
    vi.spyOn(logger, 'warn');
  });

  it('calls the hook with the request, the client origin and the metadata', async () => {
    const hook = vi.fn((request: PlatformRequestOptions) => request);
    const request = buildRequest();
    const metadata: RequestMetadata = {method: 'search'};

    await warnOnDeprecatedFacetRequestProperties(hook, logger)(
      request,
      'commerceApiFetch',
      metadata
    );

    expect(hook).toHaveBeenCalledWith(request, 'commerceApiFetch', metadata);
  });

  it('returns what the hook returns', async () => {
    const processedRequest = {...buildRequest(), headers: {'x-custom': 'value'}};

    expect(await run(() => processedRequest)).toBe(processedRequest);
  });

  it('when the hook throws, rejects with its error and does not warn', async () => {
    const error = new Error('hook failure');

    await expect(
      run(() => {
        throw error;
      })
    ).rejects.toBe(error);
    expect(logger.warn).not.toHaveBeenCalled();
  });

  describe('when the hook makes #retrieveCount and #numberOfValues differ under a selected category', () => {
    it.each([
      {case: 'changes #retrieveCount', hook: setRetrieveCount()},
      {
        case: 'changes #numberOfValues',
        hook: changeFacet('hierarchical', (facet) => {
          facet.numberOfValues = 3;
        }),
      },
      {
        case: 'removes #numberOfValues',
        hook: changeFacet('hierarchical', (facet) => {
          delete facet.numberOfValues;
        }),
      },
      {
        case: 'sets #retrieveCount on the selected value',
        hook: changeFacet('hierarchical', (facet) => {
          const [root] = facet.values as Facet[];
          (root.children as Facet[])[0].retrieveCount = 20;
        }),
      },
      {
        case: 'adds such a facet',
        hook: changeBody((body) => {
          (body.facets as Facet[]).push({
            field: 'ec_department',
            type: 'hierarchical',
            numberOfValues: 3,
            retrieveCount: 20,
            values: [{value: 'Surf', state: 'selected', children: []}],
          });
        }),
      },
    ])('warns when it $case', async ({hook}) => {
      await run(hook);

      expect(warnings()).toEqual([retrieveCountWarning]);
    });

    it('warns when it changes the request in place and returns it', async () => {
      await run((request) => {
        const body: Body = JSON.parse(String(request.body));
        (body.facets as Facet[])[2].retrieveCount = 20;
        request.body = JSON.stringify(body);
        return request;
      });

      expect(warnings()).toEqual([retrieveCountWarning]);
    });
  });

  describe('when the hook leaves the count of every selected category as the Commerce API will read it', () => {
    it.each([
      {case: 'returns the request as is', hook: (request: PlatformRequestOptions) => request},
      {
        case: 'only adds a header',
        hook: (request: PlatformRequestOptions) => ({
          ...request,
          headers: {'x-custom': 'value'},
        }),
      },
      {
        case: 'changes a property outside the facets',
        hook: changeBody((body) => {
          body.query = 'canoe';
        }),
      },
      {
        case: 'sets #retrieveCount and #numberOfValues to the same count',
        hook: changeFacet('hierarchical', (facet) => {
          facet.retrieveCount = 20;
          facet.numberOfValues = 20;
        }),
      },
      {
        case: 'removes #retrieveCount',
        hook: changeFacet('hierarchical', (facet) => {
          delete facet.retrieveCount;
        }),
      },
      {
        case: 'changes #retrieveCount on a category without a selected value',
        hook: changeFacet('hierarchical', (facet) => {
          facet.values = [{value: 'Accessories', state: 'idle', children: []}];
          facet.retrieveCount = 20;
        }),
      },
      {
        case: 'sets #isFieldExpanded',
        hook: changeBody((body) => {
          for (const facet of body.facets as Facet[]) {
            facet.isFieldExpanded = true;
          }
        }),
      },
      {
        case: 'sets properties that the Commerce API never reads',
        hook: changeBody((body) => {
          const [regular, numerical, hierarchical] = body.facets as Facet[];
          regular.sortCriteria = 'alphanumeric';
          regular.customOrder = ['Aqua Marina'];
          regular.resultsMustMatch = 'allValues';
          regular.displayName = 'Brands';
          numerical.numberOfValues = 10;
          numerical.interval = 'equiprobable';
          hierarchical.delimitingCharacter = '>';
          hierarchical.filterByBasePath = true;
          body.legacyFacetOptions = {freezeFacetOrder: true};
        }),
      },
      {
        case: 'removes properties',
        hook: changeBody((body) => {
          for (const facet of body.facets as Facet[]) {
            delete facet.facetId;
            delete facet.displayName;
            delete facet.isFieldExpanded;
          }
        }),
      },
      {
        case: 'removes a facet',
        hook: changeBody((body) => {
          body.facets = (body.facets as Facet[]).slice(1);
        }),
      },
      {
        case: 'reorders the facets',
        hook: changeBody((body) => {
          body.facets = (body.facets as Facet[]).toReversed();
        }),
      },
    ])('does not warn when it $case', async ({hook}) => {
      await run(hook);

      expect(logger.warn).not.toHaveBeenCalled();
    });

    it('does not warn when the counts already differed before the hook', async () => {
      const body = buildBody();
      (body.facets as Facet[])[2].retrieveCount = 20;

      await run(
        changeBody((processedBody) => {
          processedBody.query = 'canoe';
        }),
        {method: 'search'},
        buildRequest(body)
      );

      expect(logger.warn).not.toHaveBeenCalled();
    });
  });

  describe('when the request is a facet value search', () => {
    const facetSearchBody = (): Body => ({
      ...buildBody(),
      facetId: 'ec_brand',
      field: 'ec_brand',
      facetQuery: '*a*',
    });

    const runFacetSearch = (
      hook: (request: PlatformRequestOptions) => PlatformRequestOptions,
      body = facetSearchBody()
    ) => run(hook, {method: 'facet'}, buildRequest(body));

    it.each([
      {
        case: 'removes #field',
        hook: changeBody((body) => {
          delete body.field;
        }),
      },
      {
        case: 'empties #field',
        hook: changeBody((body) => {
          body.field = ' ';
        }),
      },
    ])('warns when the hook $case', async ({hook}) => {
      await runFacetSearch(hook);

      expect(warnings()).toEqual([facetSearchFieldWarning]);
    });

    it('does not warn when the hook changes #facetId and keeps #field', async () => {
      await runFacetSearch(
        changeBody((body) => {
          body.facetId = 'ec_brand_name';
        })
      );

      expect(logger.warn).not.toHaveBeenCalled();
    });

    it('does not warn when the request had no #field before the hook', async () => {
      const {field: _field, ...bodyWithoutField} = facetSearchBody();

      await runFacetSearch(
        changeBody((body) => {
          body.facetQuery = '*b*';
        }),
        bodyWithoutField
      );

      expect(logger.warn).not.toHaveBeenCalled();
    });

    it('warns when the hook makes the counts of a selected category differ', async () => {
      await runFacetSearch(setRetrieveCount());

      expect(warnings()).toEqual([retrieveCountWarning]);
    });
  });

  it('logs each warning once, however many requests repeat it', async () => {
    const watchedHook = warnOnDeprecatedFacetRequestProperties(
      changeBody((body) => {
        (body.facets as Facet[])[2].retrieveCount = 20;
        delete body.field;
      }),
      logger
    );
    const facetSearchRequest = () =>
      buildRequest({...buildBody(), facetId: 'ec_brand', field: 'ec_brand', facetQuery: '*a*'});

    await watchedHook(buildRequest(), 'commerceApiFetch', {method: 'search'});
    await watchedHook(buildRequest(), 'commerceApiFetch', {method: 'listing'});
    await watchedHook(facetSearchRequest(), 'commerceApiFetch', {method: 'facet'});
    await watchedHook(facetSearchRequest(), 'commerceApiFetch', {method: 'facet'});

    expect(warnings()).toEqual([retrieveCountWarning, facetSearchFieldWarning]);
  });

  it('logs each warning once per hook, however many engines use it', async () => {
    const hook = setRetrieveCount();
    const otherEngineLogger = pino({level: 'silent'});
    vi.spyOn(otherEngineLogger, 'warn');

    await run(hook);
    await run(hook, {method: 'search'}, buildRequest(), otherEngineLogger);

    expect(warnings()).toEqual([retrieveCountWarning]);
    expect(otherEngineLogger.warn).not.toHaveBeenCalled();
  });

  it('logs each warning again for another hook', async () => {
    await run(setRetrieveCount());
    await run(setRetrieveCount());

    expect(warnings()).toEqual([retrieveCountWarning, retrieveCountWarning]);
  });

  describe('when a Headless wrapper calls the hook, as server-side rendering does for each request', () => {
    const wrap = (hook?: PreprocessRequest): PreprocessRequestWrapper => {
      const wrapper: PreprocessRequestWrapper = (request, clientOrigin, metadata) =>
        hook ? hook(request, clientOrigin, metadata) : request;
      wrapper[wrappedPreprocessRequest] = hook;
      return wrapper;
    };

    it('logs each warning once per wrapped hook', async () => {
      const hook = setRetrieveCount();

      await run(wrap(hook));
      await run(wrap(hook));

      expect(warnings()).toEqual([retrieveCountWarning]);
    });

    it('returns the wrapper as is when it wraps no hook', () => {
      const wrapper = wrap();

      expect(warnOnDeprecatedFacetRequestProperties(wrapper, logger)).toBe(wrapper);
    });
  });

  describe('when the request is not checked', () => {
    it('does not warn for a commerce request without facets', async () => {
      await run(setRetrieveCount(), {method: 'recommendations'});

      expect(logger.warn).not.toHaveBeenCalled();
    });

    it('does not warn for a request to another API', async () => {
      await warnOnDeprecatedFacetRequestProperties(setRetrieveCount(), logger)(
        buildRequest(),
        'searchApiFetch',
        {method: 'search'}
      );

      expect(logger.warn).not.toHaveBeenCalled();
    });

    it('does not warn, and returns what the hook returns, when the body is not JSON', async () => {
      const processedRequest = {...buildRequest(), body: 'not json'};

      expect(await run(() => processedRequest)).toBe(processedRequest);
      expect(logger.warn).not.toHaveBeenCalled();
    });

    it('does not warn when the hook replaces the facets with something that is not a list', async () => {
      await run(
        changeBody((body) => {
          body.facets = {retrieveCount: 20};
        })
      );

      expect(logger.warn).not.toHaveBeenCalled();
    });
  });
});
