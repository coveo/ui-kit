import type {Mock} from 'vitest';
import {buildMockCommerceState} from '../../../../test/mock-commerce-state.js';
import {
  buildMockCommerceEngine,
  type MockedCommerceEngine,
} from '../../../../test/mock-engine-v2.js';
import {buildCoreUrlManager, type UrlManager} from './headless-core-url-manager.js';

describe('core url manager', () => {
  let engine: MockedCommerceEngine;
  let manager: UrlManager;
  const mockRequestIdSelector = vi.fn();
  const mockResponseIdSelector = vi.fn();
  const mockExecuteSearchAction = vi.fn();
  const mockParameterManagerBuilder = vi.fn();
  const mockSerializer = {
    serialize: vi.fn(),
    deserialize: vi.fn(),
  };

  function initEngine(preloadedState = buildMockCommerceState()) {
    engine = buildMockCommerceEngine(preloadedState);
  }

  function initUrlManager(fragment = '') {
    manager = buildCoreUrlManager(engine, {
      initialState: {
        fragment,
      },
      requestIdSelector: mockRequestIdSelector,
      responseIdSelector: mockResponseIdSelector,
      parameterManagerBuilder: mockParameterManagerBuilder,
      serializer: mockSerializer,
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

      it('when only the responseId changes', () => {
        const listener = vi.fn();
        manager.subscribe(listener);

        mockResponseIdSelector.mockReturnValue('new-response-id');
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

      it('when a response arrives and the fragment was already notified', () => {
        mockSerializer.deserialize.mockImplementation((fragment) => fragment);
        mockSerializer.serialize.mockReturnValue('page=2');
        mockRequestIdSelector.mockReturnValue('new-request-id');
        const listener = vi.fn();
        manager.subscribe(listener);
        callListener();
        listener.mockClear();

        mockResponseIdSelector.mockReturnValue('new-response-id');
        callListener();

        expect(listener).not.toHaveBeenCalled();
      });
    });

    describe('should call listener', () => {
      it('when a fragment value is added and the requestId has changed', () => {
        mockRequestIdSelector.mockReturnValueOnce('new-request-id');
        mockSerializer.serialize.mockReturnValueOnce('q=new-fragment');
        mockSerializer.deserialize.mockImplementation((fragment) => fragment);

        const listener = vi.fn();
        initUrlManager('q=old-fragment');
        manager.subscribe(listener);

        callListener();

        expect(listener).toHaveBeenCalledTimes(1);
      });

      it('when a fragment value is modified and a response arrives', () => {
        mockSerializer.deserialize.mockImplementation((fragment) => fragment);
        mockResponseIdSelector.mockReturnValue('first-response-id');
        initUrlManager();
        const listener = vi.fn();
        manager.subscribe(listener);

        mockResponseIdSelector.mockReturnValue('second-response-id');
        mockSerializer.serialize.mockReturnValue('page=2');
        callListener();

        expect(listener).toHaveBeenCalledTimes(1);
      });

      it('when each of two overlapping responses modifies a fragment value', () => {
        mockSerializer.deserialize.mockImplementation((fragment) => fragment);
        mockResponseIdSelector.mockReturnValue('first-response-id');
        initUrlManager();
        const listener = vi.fn();
        manager.subscribe(listener);

        mockResponseIdSelector.mockReturnValue('second-response-id');
        mockSerializer.serialize.mockReturnValue('page=2');
        callListener();
        mockResponseIdSelector.mockReturnValue('third-response-id');
        mockSerializer.serialize.mockReturnValue('page=3');
        callListener();

        expect(listener).toHaveBeenCalledTimes(2);
      });

      it('when a fragment value is removed and the requestId has changed', () => {
        mockRequestIdSelector.mockReturnValueOnce('new-request-id');
        mockSerializer.serialize.mockReturnValue('');
        mockSerializer.deserialize.mockImplementation((fragment) => fragment);

        initUrlManager('q=fragment-to-remove');

        const listener = vi.fn();
        manager.subscribe(listener);

        callListener();

        expect(listener).toHaveBeenCalledTimes(1);
      });
    });
  });
});
