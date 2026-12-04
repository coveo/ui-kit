import type {Mock} from 'vitest';
import {searchSerializer} from '../../../../features/commerce/parameters/parameters-serializer.js';
import type {CommerceSearchParameters} from '../../../../features/commerce/search-parameters/search-parameters-actions.js';
import {buildFieldsSortCriterion, SortDirection} from '../../../../features/commerce/sort/sort.js';
import {buildMockCommerceState} from '../../../../test/mock-commerce-state.js';
import {
  buildMockCommerceEngine,
  type MockedCommerceEngine,
} from '../../../../test/mock-engine-v2.js';
import {buildNumericRange} from '../../../core/facets/range-facet/numeric-facet/numeric-range.js';
import {buildCoreUrlManager, type UrlManager} from './headless-core-url-manager.js';

describe('core url manager', () => {
  let engine: MockedCommerceEngine;
  let manager: UrlManager;
  const mockRequestIdSelector = vi.fn();
  const mockExecuteSearchAction = vi.fn();
  const mockParameterManagerBuilder = vi.fn();
  const mockSerializer = {
    serialize: vi.fn(),
    deserialize: vi.fn(),
  };

  function initEngine(preloadedState = buildMockCommerceState()) {
    engine = buildMockCommerceEngine(preloadedState);
  }

  function initUrlManager(
    fragment = '',
    props: Partial<Parameters<typeof buildCoreUrlManager<CommerceSearchParameters>>[1]> = {}
  ) {
    manager = buildCoreUrlManager(engine, {
      initialState: {
        fragment,
      },
      requestIdSelector: mockRequestIdSelector,
      parameterManagerBuilder: mockParameterManagerBuilder,
      serializer: mockSerializer,
      ...props,
    });
  }

  beforeEach(() => {
    vi.resetAllMocks();
    initEngine();
    initUrlManager();
  });

  describe('initialization', () => {
    it('initializes', () => {
      expect(manager).toBeTruthy();
    });

    it('builds #parameterManagerBuilder', () => {
      const parameters = {
        page: 1,
        perPage: 2,
      };
      mockSerializer.deserialize.mockReturnValue(parameters);

      initUrlManager('page=1&perPage=2');

      expect(mockParameterManagerBuilder).toHaveBeenCalledWith(
        engine,
        expect.objectContaining({
          initialState: {
            parameters,
          },
        })
      );
    });

    it.each([
      ['omitted', {}, undefined],
      ['false', {excludeDefaultParameters: false}, false],
      ['true', {excludeDefaultParameters: true}, true],
    ])(
      'when #excludeDefaultParameters is %s, forwards it as given to #parameterManagerBuilder',
      (_, props, expected) => {
        initUrlManager('', props);

        expect(mockParameterManagerBuilder).toHaveBeenLastCalledWith(
          engine,
          expect.objectContaining({excludeDefaultParameters: expected})
        );
      }
    );

    it('restores a query that is not a valid URI component as typed', () => {
      initUrlManager('q=100%', {serializer: searchSerializer});

      expect(mockParameterManagerBuilder).toHaveBeenLastCalledWith(
        engine,
        expect.objectContaining({initialState: {parameters: {q: '100%'}}})
      );
    });

    it('does not execute a search', () => {
      expect(mockExecuteSearchAction).not.toHaveBeenCalled();
    });
  });

  describe('#state', () => {
    it('contains the serialized fragment of the parameters state', () => {
      mockParameterManagerBuilder.mockReturnValue({
        state: {},
      });

      initUrlManager();

      mockSerializer.serialize.mockReturnValue('page=2');
      expect(manager.state.fragment).toBe('page=2');
    });
  });

  it('#synchronize calls #synchronize on parameter manager', () => {
    mockSerializer.deserialize.mockReturnValue({page: 0});
    const mockSynchronize = vi.fn();
    mockParameterManagerBuilder.mockReturnValue({
      synchronize: mockSynchronize,
    });

    initUrlManager();
    manager.synchronize('page=0');

    expect(mockSynchronize).toHaveBeenCalledWith({page: 0});
  });

  describe('#subscribe', () => {
    function callListener() {
      return (engine.subscribe as Mock).mock.calls.map((args) => args[0])[0]();
    }

    beforeEach(() => {
      mockParameterManagerBuilder.mockReturnValue({
        state: {},
      });
      mockSerializer.deserialize.mockImplementation((fragment: string) =>
        fragment ? {q: fragment} : {}
      );
      initUrlManager();
    });

    describe('should not call listener', () => {
      it('when initially subscribing', () => {
        const listener = vi.fn();
        manager.subscribe(listener);

        expect(listener).not.toHaveBeenCalled();
      });

      it('when only the requestId changes', () => {
        const listener = vi.fn();
        manager.subscribe(listener);

        mockRequestIdSelector.mockReturnValue('abcde');
        callListener();

        expect(listener).not.toHaveBeenCalled();
      });

      it('when only a fragment value is modified', () => {
        const listener = vi.fn();
        manager.subscribe(listener);

        mockSerializer.serialize.mockReturnValue('q=albums');
        callListener();

        expect(listener).not.toHaveBeenCalled();
      });
    });

    describe('should call listener', () => {
      it('when a fragment value is added and the requestId has changed', () => {
        mockRequestIdSelector.mockReturnValueOnce('new-request-id');
        mockSerializer.serialize.mockReturnValueOnce('q=new-fragment');

        const listener = vi.fn();
        initUrlManager('q=old-fragment');
        manager.subscribe(listener);

        callListener();

        expect(listener).toHaveBeenCalledTimes(1);
      });

      it('when a fragment value is removed and the requestId has changed', () => {
        mockRequestIdSelector.mockReturnValueOnce('new-request-id');
        mockSerializer.serialize.mockReturnValue('');

        initUrlManager('q=fragment-to-remove');

        const listener = vi.fn();
        manager.subscribe(listener);

        callListener();

        expect(listener).toHaveBeenCalledTimes(1);
      });
    });

    describe('with the commerce serializer, when the requestId has changed', () => {
      function subscribeThenChangeParameters(
        initialParameters: CommerceSearchParameters,
        newParameters: CommerceSearchParameters
      ) {
        const parameterManagerState = {parameters: initialParameters};
        mockParameterManagerBuilder.mockReturnValue({state: parameterManagerState});
        initUrlManager(searchSerializer.serialize(initialParameters), {
          serializer: searchSerializer,
        });
        const listener = vi.fn();
        manager.subscribe(listener);

        parameterManagerState.parameters = newParameters;
        mockRequestIdSelector.mockReturnValue('new-request-id');
        callListener();

        return listener;
      }

      it('calls the listener when the sort has the same fields in a different priority', () => {
        const listener = subscribeThenChangeParameters(
          {
            sortCriteria: buildFieldsSortCriterion([
              {name: 'ec_name', direction: SortDirection.Ascending},
              {name: 'ec_price', direction: SortDirection.Ascending},
            ]),
          },
          {
            sortCriteria: buildFieldsSortCriterion([
              {name: 'ec_price', direction: SortDirection.Ascending},
              {name: 'ec_name', direction: SortDirection.Ascending},
            ]),
          }
        );

        expect(listener).toHaveBeenCalledTimes(1);
      });

      it('calls the listener when a category facet has the same values in a different order', () => {
        const listener = subscribeThenChangeParameters(
          {cf: {category: ['clothing', 'shoes']}},
          {cf: {category: ['shoes', 'clothing']}}
        );

        expect(listener).toHaveBeenCalledTimes(1);
      });

      it('does not call the listener when a regular facet has the same values in a different order', () => {
        const listener = subscribeThenChangeParameters(
          {f: {brand: ['nike', 'adidas']}},
          {f: {brand: ['adidas', 'nike']}}
        );

        expect(listener).not.toHaveBeenCalled();
      });

      it('does not call the listener when a numeric facet has the same ranges in a different order', () => {
        const lowRange = buildNumericRange({start: 0, end: 10, state: 'selected'});
        const highRange = buildNumericRange({start: 10, end: 20, state: 'selected'});
        const listener = subscribeThenChangeParameters(
          {nf: {price: [lowRange, highRange]}},
          {nf: {price: [highRange, lowRange]}}
        );

        expect(listener).not.toHaveBeenCalled();
      });
    });
  });
});
