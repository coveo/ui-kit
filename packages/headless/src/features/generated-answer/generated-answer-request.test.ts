import HistoryStore from '../../api/analytics/coveo.analytics/history-store.js';
import {buildMockAnalyticsState} from '../../test/mock-analytics-state.js';
import {buildMockNavigatorContextProvider} from '../../test/mock-navigator-context-provider.js';
import {getConfigurationInitialState} from '../configuration/configuration-state.js';
import {
  expectedStreamAnswerAPIParam,
  streamAnswerAPIStateMock,
  streamAnswerAPIStateMockWithAnalyticsEnabled,
  streamAnswerAPIStateMockWithATabWithAnExpression,
  streamAnswerAPIStateMockWithCaseContextIncluded,
  streamAnswerAPIStateMockWithDebugFalse,
  streamAnswerAPIStateMockWithDebugTrue,
  streamAnswerAPIStateMockWithDebugUndefined,
  streamAnswerAPIStateMockWithDictionaryFieldContext,
  streamAnswerAPIStateMockWithExcerptLength,
  streamAnswerAPIStateMockWithFieldsToInclude,
  streamAnswerAPIStateMockWithFoldingDisabled,
  streamAnswerAPIStateMockWithFoldingEnabled,
  streamAnswerAPIStateMockWithLegacyDidYouMean,
  streamAnswerAPIStateMockWithNextDidYouMeanAutoCorrect,
  streamAnswerAPIStateMockWithNextDidYouMeanNoAutoCorrect,
  streamAnswerAPIStateMockWithNonValidFilters,
  streamAnswerAPIStateMockWithoutAnyFacets,
  streamAnswerAPIStateMockWithoutAnyFilters,
  streamAnswerAPIStateMockWithoutAnyTab,
  streamAnswerAPIStateMockWithoutContext,
  streamAnswerAPIStateMockWithoutFields,
  streamAnswerAPIStateMockWithoutSearchAction,
  streamAnswerAPIStateMockWithQuerySyntaxEnabled,
  streamAnswerAPIStateMockWithSortableFacets,
  streamAnswerAPIStateMockWithStaticFiltersAndTabExpression,
  streamAnswerAPIStateMockWithStaticFiltersAndTabExpressionWithEmptyCQ,
  streamAnswerAPIStateMockWithStaticFiltersSelected,
} from './generated-answer-mocks.js';
import {
  buildStreamingRequest,
  constructAnswerAPIQueryParams,
  constructGenerateHeadAnswerParams,
  type StateNeededForHeadAnswerParams,
} from './generated-answer-request.js';
import {getGeneratedAnswerInitialState} from './generated-answer-state.js';

describe('constructAnswerAPIQueryParams', () => {
  beforeEach(() => {
    vi.useFakeTimers().setSystemTime(new Date('2020-01-01'));
  });
  afterAll(() => {
    vi.useRealTimers();
  });

  describe('basic query construction', () => {
    it('returns the correct query params with fetch usage', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMock,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams).toEqual(expectedStreamAnswerAPIParam);
    });
  });

  describe('tab expression handling', () => {
    it('should merge tab expression in request constant query when expression is not a blank string', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithATabWithAnExpression,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams).toMatchObject({
        cq: 'cq-test-query AND @fileType=html',
        tab: 'default',
      });
    });

    it('should default to the default tab when there is NO tab specified', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithoutAnyTab,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams).toMatchObject({
        tab: 'default',
      });
    });
  });

  describe('filter expression handling', () => {
    it('should merge filter expressions in request constant query when expression is selected', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithStaticFiltersSelected,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams).toMatchObject({
        cq: 'cq-test-query AND @filetype=="youtubevideo"',
      });
    });

    it('should not include filter info when there is NO filter', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithoutAnyFilters,
        buildMockNavigatorContextProvider()()
      );
      expect(queryParams).toEqual(expectedStreamAnswerAPIParam);
    });

    it('should not include non-selected filters and empty filters', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithNonValidFilters,
        buildMockNavigatorContextProvider()()
      );
      expect(queryParams).toEqual(expectedStreamAnswerAPIParam);
    });

    it('should merge multiple filter expressions and a tab expression', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithStaticFiltersAndTabExpression,
        buildMockNavigatorContextProvider()()
      );
      expect(queryParams).toMatchObject({
        cq: 'cq-test-query AND @fileType=html AND (@filetype=="youtubevideo" OR @filetype=="dropbox") AND @filetype=="tsx"',
      });
    });
  });

  describe('advanced search query handling', () => {
    it('should not include advanced search queries when there are no advanced search queries', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithStaticFiltersAndTabExpressionWithEmptyCQ,
        buildMockNavigatorContextProvider()()
      );
      expect(queryParams).toMatchObject({
        cq: '@fileType=html AND (@filetype=="youtubevideo" OR @filetype=="dropbox") AND @filetype=="tsx"',
      });
    });
  });

  describe('analytics parameter handling', () => {
    it('should accept an undefined SearchAction', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithoutSearchAction,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams).toMatchObject({
        analytics: {
          actionCause: '',
        },
      });
    });

    it('should include all analytics fields when usage is fetch', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMock,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams.analytics).toBeDefined();
      expect(queryParams.analytics?.clientTimestamp).toBeDefined();
      expect(queryParams.analytics?.actionCause).toBeDefined();
      expect(queryParams.analytics?.capture).toBeDefined();
      expect(queryParams.analytics?.clientId).toBeDefined();
      expect(queryParams.analytics?.originContext).toBeDefined();
      expect(queryParams.analytics?.source).toBeDefined();
    });

    it('should include actionsHistory when analytics are enabled and history is present', async () => {
      const history = [
        {name: 'search', value: 'some query', time: new Date().toISOString()},
        {name: 'click', value: 'some uri', time: new Date().toISOString()},
      ];
      const mockHistoryStore: Pick<HistoryStore, 'getHistoryAsync'> = {
        getHistoryAsync: vi.fn(async () => history),
      };
      vi.spyOn(HistoryStore, 'getInstance').mockReturnValue(mockHistoryStore as HistoryStore);

      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithAnalyticsEnabled,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams.actionsHistory).toEqual(history);
      expect(queryParams.actionsHistory?.length).toBe(2);
    });
  });

  describe('referrer handling', () => {
    it('should include empty string referrer when there is NO referrer', async () => {
      const navigatorContext = buildMockNavigatorContextProvider();
      const context = navigatorContext();
      context.referrer = null;

      const queryParams = await constructAnswerAPIQueryParams(streamAnswerAPIStateMock, context);

      expect(queryParams).toMatchObject({
        referrer: '',
        analytics: {
          documentReferrer: null,
        },
      });
    });
  });

  describe('folding parameter handling', () => {
    it('should not include folding params when folding is disabled', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithFoldingDisabled,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams).toMatchObject({
        filterField: '',
        childField: '',
        parentField: '',
        filterFieldRange: 0,
      });
    });

    it('should include folding params when folding is enabled', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithFoldingEnabled,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams).toMatchObject({
        filterField: 'testCollection',
        childField: 'testParent',
        parentField: 'testChild',
        filterFieldRange: 1,
      });
    });
  });

  describe('optional parameter handling', () => {
    it('should include excerptLength when it is set in state', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithExcerptLength,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams).toMatchObject({
        excerptLength: 300,
      });
    });

    it('should include dictionaryFieldContext when it has context values', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithDictionaryFieldContext,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams).toMatchObject({
        dictionaryFieldContext: {
          key1: 'value1',
          key2: 'value2',
        },
      });
    });

    it('should correctly set enableQuerySyntax when set in state', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithQuerySyntaxEnabled,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams).toMatchObject({
        enableQuerySyntax: true,
      });
    });

    it('should correctly set locale and timezone when set in state', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMock,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams.locale).toEqual('en');
      expect(queryParams.timezone).toEqual('America/New_York');
    });

    it('should include fieldsToInclude when fields state is present', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithFieldsToInclude,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams.fieldsToInclude).toEqual(['title', 'summary', 'uri', 'author']);
    });

    it('should not include fieldsToInclude when fields state is undefined', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithoutFields,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams.fieldsToInclude).toBeUndefined();
    });
  });

  describe('context parameter handling', () => {
    it('should correctly set case context when set in state', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithCaseContextIncluded,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams).toMatchObject({
        caseContext: {caseSubject: 'foo', caseDescription: 'bar'},
      });
    });

    it('should not set case context when not included in state', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMock,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams.caseContext).toBeUndefined();
    });

    it('should correctly set custom context when set in state', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMock,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams.context).toMatchObject({
        testKey: 'testValue',
      });
    });

    it('should not set custom context when not included in state', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithoutContext,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams.context).toBeUndefined();
    });
  });

  describe('required field validation', () => {
    it('should always include required pipeline rule parameters', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMock,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams.pipelineRuleParameters).toBeDefined();
      expect(queryParams.pipelineRuleParameters?.mlGenerativeQuestionAnswering).toBeDefined();
      expect(
        queryParams.pipelineRuleParameters?.mlGenerativeQuestionAnswering?.responseFormat
      ).toBeDefined();
      expect(
        queryParams.pipelineRuleParameters?.mlGenerativeQuestionAnswering?.citationsFieldToInclude
      ).toBeDefined();
    });

    it('should always include required navigation context fields', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMock,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams.referrer).toBeDefined();
      expect(queryParams.actionsHistory).toBeDefined();
    });

    it('should always include required sort criteria', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMock,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams.sortCriteria).toBeDefined();
    });

    it('should always include required pagination fields', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMock,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams.numberOfResults).toBeDefined();
      expect(queryParams.firstResult).toBeDefined();
    });

    it('should always include facetOptions field', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMock,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams.facetOptions).toBeDefined();
    });
  });

  describe('diYouMean parameter handling', () => {
    it('should include legacy didYouMean when using legacy mode', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithLegacyDidYouMean,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams.enableDidYouMean).toBe(true);
      expect(queryParams.queryCorrection?.enabled).toBe(false);
    });

    it('should include next didYouMean params when using next mode', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithNextDidYouMeanAutoCorrect,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams.queryCorrection?.enabled).toBe(true);
      expect(queryParams.queryCorrection?.options?.automaticallyCorrect).toBe('whenNoResults');
      expect(queryParams.enableDidYouMean).toBe(false);
    });

    it('should set automaticallyCorrectQuery to "never" when in next mode', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithNextDidYouMeanNoAutoCorrect,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams.queryCorrection?.options?.automaticallyCorrect).toBe('never');
    });
  });

  describe('debug parameter handling', () => {
    it('should include debug parameter when set to true', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithDebugTrue,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams.debug).toBe(true);
    });

    it('should include debug parameter when set to false', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithDebugFalse,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams.debug).toBe(false);
    });

    it('should not include debug parameter when undefined', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithDebugUndefined,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams.debug).toBeUndefined();
    });
  });

  describe('facet parameter handling', () => {
    it('should sort facets by facetId alphabetically', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithSortableFacets,
        buildMockNavigatorContextProvider()()
      );

      const facetIds = queryParams.facets?.map((f) => f.facetId);
      expect(facetIds).toEqual(['alpha-facet', 'beta-facet', 'zebra-facet']);
    });

    it('should handle empty facetSet', async () => {
      const queryParams = await constructAnswerAPIQueryParams(
        streamAnswerAPIStateMockWithoutAnyFacets,
        buildMockNavigatorContextProvider()()
      );

      expect(queryParams.facets).toBeUndefined();
    });
  });
});

describe('constructGenerateHeadAnswerParams', () => {
  const buildState = (overrides = {}): StateNeededForHeadAnswerParams => ({
    configuration: {
      ...getConfigurationInitialState(),
      search: {
        locale: 'en',
        timezone: 'America/New_York',
        authenticationProviders: [],
      },
      analytics: buildMockAnalyticsState({
        enabled: true,
        originLevel2: 'default',
        originLevel3: 'default',
        documentLocation: 'http://test.com',
      }),
    },
    query: {q: 'test query', enableQuerySyntax: false},
    generatedAnswer: {
      ...getGeneratedAnswerInitialState(),
      responseFormat: {contentFormat: ['text/plain']},
      fieldsToIncludeInCitations: ['field1', 'field2'],
    },
    searchHub: 'test-hub',
    pipeline: 'test-pipeline',
    facetSet: {},
    ...overrides,
  });

  it('constructs head answer params from state', () => {
    const params = constructGenerateHeadAnswerParams(
      buildState(),
      buildMockNavigatorContextProvider()()
    );

    expect(params).toMatchObject({
      q: 'test query',
      citationsFieldToInclude: ['field1', 'field2'],
      searchHub: 'test-hub',
      pipeline: 'test-pipeline',
      locale: 'en',
      tab: 'default',
      referrer: 'some-test-referrer',
      analytics: expect.any(Object),
    });
  });

  it('includes aq and cq when advanced search queries are present', () => {
    const params = constructGenerateHeadAnswerParams(
      buildState({
        advancedSearchQueries: {
          aq: '@foo',
          cq: '@bar',
          dq: '',
          lq: '',
          defaultFilters: {
            aq: '',
            cq: '',
          },
        },
      }),
      buildMockNavigatorContextProvider()()
    );

    expect(params.aq).toBe('@foo');
    expect(params.cq).toBe('@bar');
  });

  it('merges active tab expression into cq', () => {
    const params = constructGenerateHeadAnswerParams(
      streamAnswerAPIStateMockWithATabWithAnExpression,
      buildMockNavigatorContextProvider()()
    );

    expect(params.cq).toBe('cq-test-query AND @fileType=html');
  });

  it('includes active tab when available', () => {
    const params = constructGenerateHeadAnswerParams(
      buildState({
        tabSet: {
          all: {
            id: 'all',
            expression: '',
            isActive: true,
          },
          support: {
            id: 'support',
            expression: '@source=="support"',
            isActive: false,
          },
        },
      }),
      buildMockNavigatorContextProvider()()
    );

    expect(params.tab).toBe('all');
  });

  it('returns null referrer when navigator context has no referrer', () => {
    const navigatorContext = buildMockNavigatorContextProvider()();
    navigatorContext.referrer = null;

    const params = constructGenerateHeadAnswerParams(buildState(), navigatorContext);

    expect(params.referrer).toBeNull();
  });

  it('includes referrer when navigator context has one', () => {
    const navigatorContext = buildMockNavigatorContextProvider()();
    navigatorContext.referrer = 'https://www.example.com/from-page';

    const params = constructGenerateHeadAnswerParams(buildState(), navigatorContext);

    expect(params.referrer).toBe('https://www.example.com/from-page');
  });

  it('uses empty string when query is undefined', () => {
    const params = constructGenerateHeadAnswerParams(
      buildState({query: undefined}),
      buildMockNavigatorContextProvider()()
    );
    expect(params.q).toBe('');
  });

  it('does not include search hub when empty', () => {
    const params = constructGenerateHeadAnswerParams(
      buildState({searchHub: ''}),
      buildMockNavigatorContextProvider()()
    );
    expect(params.searchHub).toBeUndefined();
  });

  it('does not include pipeline when empty', () => {
    const params = constructGenerateHeadAnswerParams(
      buildState({pipeline: ''}),
      buildMockNavigatorContextProvider()()
    );
    expect(params.pipeline).toBeUndefined();
  });

  it('includes search context when present', () => {
    const params = constructGenerateHeadAnswerParams(
      buildState({
        context: {
          contextValues: {
            userRole: 'admin',
            locale: ['en', 'fr'],
          },
        },
      }),
      buildMockNavigatorContextProvider()()
    );

    expect(params.context).toEqual({
      userRole: 'admin',
      locale: ['en', 'fr'],
    });
  });

  it('does not include search context when absent', () => {
    const params = constructGenerateHeadAnswerParams(
      buildState({context: undefined}),
      buildMockNavigatorContextProvider()()
    );

    expect(params.context).toBeUndefined();
  });

  it('includes facets when present and sorts them alphabetically', () => {
    const params = constructGenerateHeadAnswerParams(
      buildState({
        facetSet: {
          'zebra-facet': {
            request: {
              facetId: 'zebra-facet',
              field: 'field3',
              type: 'specific',
              currentValues: [],
            },
          },
          'alpha-facet': {
            request: {
              facetId: 'alpha-facet',
              field: 'field1',
              type: 'specific',
              currentValues: [],
            },
          },
        },
      }),
      buildMockNavigatorContextProvider()()
    );
    expect(params.facets?.map((f) => f.facetId)).toEqual(['alpha-facet', 'zebra-facet']);
  });

  it('does not include facets when facetSet is empty', () => {
    const params = constructGenerateHeadAnswerParams(
      buildState({facetSet: {}}),
      buildMockNavigatorContextProvider()()
    );
    expect(params.facets).toBeUndefined();
  });
});

describe('buildStreamingRequest', () => {
  const buildState = (overrides = {}) => ({
    configuration: {
      ...getConfigurationInitialState(),
      accessToken: 'test-token',
      organizationId: 'myorg',
      environment: 'prod' as const,
      search: {
        locale: 'en',
        timezone: 'America/New_York',
        authenticationProviders: [],
      },
    },
    search: {
      response: {results: [], searchUid: '', totalCountFiltered: 0, facets: []},
      extendedResults: {generativeQuestionAnsweringId: 'stream-123'},
      isLoading: false,
      error: null,
      requestId: '',
    },
    generatedAnswer: {
      ...getGeneratedAnswerInitialState(),
    },
    ...overrides,
  });

  it('uses search.apiBaseUrl as the URL when set (proxy path)', async () => {
    const proxyUrl = 'https://proxy.example.com';
    const state = buildState({
      configuration: {
        ...buildState().configuration,
        search: {
          ...buildState().configuration.search,
          apiBaseUrl: proxyUrl,
        },
      },
    });

    const request = await buildStreamingRequest(state as any);
    expect(request.url).toBe(proxyUrl);
  });

  it('falls back to organization endpoint when search.apiBaseUrl is not set', async () => {
    const state = buildState();
    const request = await buildStreamingRequest(state as any);
    expect(request.url).toContain('myorg');
    expect(request.url).not.toContain('proxy');
  });

  it('includes the streamId from extendedResults', async () => {
    const state = buildState();
    const request = await buildStreamingRequest(state as any);
    expect(request.streamId).toBe('stream-123');
  });
});
