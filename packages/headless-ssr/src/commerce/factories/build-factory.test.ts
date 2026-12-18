import type {CurrencyCodeISO4217} from '@coveo/relay-event-types';
import {describe, expect, it, type Mock, type MockInstance, vi} from 'vitest';
import {buildCommerceEngine} from '@coveo/headless-src/app/commerce-engine/commerce-engine.js';
import {buildLogger} from '@coveo/headless-src/app/logger.js';
import type {NavigatorContext} from '@coveo/headless-src/app/navigator-context-provider.js';
import {buildMockCommerceState} from '@coveo/headless-src/test/mock-commerce-state.js';
import {buildMockCommerceEngine} from '@coveo/headless-src/test/mock-engine-v2.js';
import {buildMockNavigatorContext} from '@coveo/headless-src/test/mock-navigator-context.js';
import {
  defineMockCommerceController,
  defineMockCommerceControllerReadingPageFacts,
  defineMockRecommendationDefinition,
} from '../../test/mock-ssr-controller-definitions.js';
import {defineCart} from '../controllers/cart/headless-cart.ssr.js';
import {defineProductList} from '../controllers/product-list/headless-product-list.ssr.js';
import {defineSearchBox} from '../controllers/search-box/headless-search-box.ssr.js';
import type {
  CommonBuildConfig,
  ListingBuildConfig,
  SearchBuildConfig,
  SSRCommerceEngineOptions,
  StandaloneBuildConfig,
} from '../types/build.js';
import {SolutionType} from '../types/controller-constants.js';
import {validateBuildConfig} from '../utils/controller-wiring.js';
import * as augmentCommerceEngineOptions from '../utils/engine-wiring.js';
import {buildFactory} from './build-factory.js';
import {buildSampleCommerceEngineConfiguration} from '@coveo/headless-src/app/commerce-engine/commerce-engine-configuration.js';
import {testSampleCredentials} from '@coveo/headless-src/test/sample-credentials.js';

vi.mock('../utils/controller-wiring.js');
vi.mock('@coveo/headless-src/app/logger.js');
vi.mock('@coveo/headless-src/app/commerce-engine/commerce-engine.js');

describe('buildFactory', () => {
  let mockNavigatorContext: NavigatorContext;
  let mockBuildOptions: Partial<CommonBuildConfig>;
  const mockValidateBuildConfig = vi.mocked(validateBuildConfig);
  const mockBuildCommerceEngine = vi.mocked(buildCommerceEngine);

  const mockLogger = {
    warn: vi.fn(),
    debug: vi.fn(),
  };

  let mockDispatch: MockInstance;
  const mockEngineOptions: SSRCommerceEngineOptions = {
    configuration: buildSampleCommerceEngineConfiguration(testSampleCredentials),
  };

  const mockEmptyDefinition = {};

  beforeEach(() => {
    mockDispatch = vi.fn();
    vi.resetAllMocks();

    mockNavigatorContext = buildMockNavigatorContext();

    mockBuildOptions = {
      navigatorContext: mockNavigatorContext,
      context: {
        country: 'US',
        currency: 'USD' as CurrencyCodeISO4217,
        language: 'en-US',
        view: {url: 'http://example.com'},
      },
    };

    mockBuildCommerceEngine.mockReturnValue({
      ...buildMockCommerceEngine(buildMockCommerceState()),
      //@ts-expect-error: type is irrelevant here
      dispatch: mockDispatch,
    });
    (buildLogger as Mock).mockReturnValue(mockLogger);
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should validate the page facts against the schema of the solution type', async () => {
    const definition = {
      controller1: defineMockCommerceController(),
      controller2: defineMockCommerceController(),
    };

    const factory = buildFactory(definition, mockEngineOptions);
    await factory(SolutionType.listing)({
      navigatorContext: mockNavigatorContext,
      context: {
        country: 'CA',
        currency: 'USD',
        language: 'en',
        view: {url: 'https://example.com'},
      },
    });

    expect(mockValidateBuildConfig).toHaveBeenCalledOnce();
    expect(mockValidateBuildConfig.mock.calls[0][0]).toStrictEqual('listing');
    expect(mockValidateBuildConfig.mock.calls[0][1]).toStrictEqual(
      expect.objectContaining({
        controller1: expect.any(Object),
        controller2: expect.any(Object),
      })
    );
    expect(mockValidateBuildConfig.mock.calls[0][2]).toStrictEqual({
      context: {
        country: 'CA',
        currency: 'USD',
        language: 'en',
        view: {url: 'https://example.com'},
      },
      navigatorContext: mockNavigatorContext,
    });
  });

  it('should dispatch search actions and wait for request completion', async () => {
    const definition = {
      controller1: defineMockCommerceController(),
      controller2: defineMockCommerceController(),
    };

    const factory = buildFactory(definition, mockEngineOptions);

    await factory(SolutionType.listing)({
      navigatorContext: mockNavigatorContext,
      context: {
        country: 'CA',
        currency: 'USD',
        language: 'en',
        view: {url: 'https://example.com'},
      },
      searchActions: [{type: 'search-action'}],
    });

    expect(mockDispatch).toHaveBeenCalledWith({type: 'search-action'});
  });

  it('should build the parameter manager after every other controller, whatever their order in the definition', async () => {
    const definition = {
      parameterManager: defineMockCommerceController(),
      context: defineMockCommerceController(),
      controller1: defineMockCommerceController(),
    };
    const factory = buildFactory(definition, mockEngineOptions);

    await factory(SolutionType.listing)({
      navigatorContext: mockNavigatorContext,
      context: {
        country: 'CA',
        currency: 'USD',
        language: 'en',
        view: {url: 'https://example.com'},
      },
    });

    const [parameterManagerBuild] = definition.parameterManager.build.mock.invocationCallOrder;
    const [contextBuild] = definition.context.build.mock.invocationCallOrder;
    const [controller1Build] = definition.controller1.build.mock.invocationCallOrder;
    expect(parameterManagerBuild).toBeGreaterThan(contextBuild);
    expect(parameterManagerBuild).toBeGreaterThan(controller1Build);
  });

  it('should  call #augmentCommerceEngineOptions with the correct params', async () => {
    const mockedAugmentCommerceEngineOptions = vi.spyOn(
      augmentCommerceEngineOptions,
      'augmentCommerceEngineOptions'
    );
    const factory = buildFactory(mockEmptyDefinition, {
      configuration: buildSampleCommerceEngineConfiguration(testSampleCredentials),
    });
    const build = factory(SolutionType.listing);

    await build(mockBuildOptions as ListingBuildConfig);

    expect(mockedAugmentCommerceEngineOptions).toHaveBeenCalledExactlyOnceWith(
      {configuration: buildSampleCommerceEngineConfiguration(testSampleCredentials)},
      {
        context: {
          country: 'US',
          currency: 'USD',
          language: 'en-US',
          view: {
            url: 'http://example.com',
          },
        },
        navigatorContext: mockNavigatorContext,
      }
    );
  });

  it('should throw an error for unsupported solution type', async () => {
    const factory = buildFactory(mockEmptyDefinition, mockEngineOptions);
    const build = factory('unsupported' as SolutionType);

    await expect(build(mockBuildOptions as CommonBuildConfig)).rejects.toThrow(
      'Unsupported solution type'
    );
  });

  describe('page facts', () => {
    it('should hand the page facts to every controller definition', async () => {
      const factory = buildFactory(
        {reader: defineMockCommerceControllerReadingPageFacts()},
        mockEngineOptions
      );

      const {controllers} = await factory(SolutionType.listing)(
        mockBuildOptions as ListingBuildConfig
      );

      expect(controllers.reader.state).toEqual(mockBuildOptions);
    });

    it('should seed the recommendation controllers with the product ID', async () => {
      const controllerDefinition = {rec1: defineMockRecommendationDefinition('slot_1')};
      const factory = buildFactory(controllerDefinition, mockEngineOptions);

      const {controllers} = await factory(SolutionType.standalone)({
        ...mockBuildOptions,
        recommendations: ['rec1'],
        productId: 'product-123',
      } as StandaloneBuildConfig<typeof controllerDefinition>);

      expect(controllers.rec1.state).toEqual({productId: 'product-123'});
    });
  });

  describe('results flag of the definition', () => {
    it('should hand every controller definition the flag resolved per kind of request', async () => {
      const definition = {controller1: defineMockCommerceController()};
      const factory = buildFactory(definition, {
        ...mockEngineOptions,
        enableResults: {search: true},
      });

      await factory(SolutionType.search)(mockBuildOptions as SearchBuildConfig);

      expect(definition.controller1.build).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({enableResults: {listing: false, search: true}})
      );
    });

    it('should disable results for both kinds of request when the definition sets no flag', async () => {
      const definition = {controller1: defineMockCommerceController()};
      const factory = buildFactory(definition, mockEngineOptions);

      await factory(SolutionType.listing)(mockBuildOptions as ListingBuildConfig);

      expect(definition.controller1.build).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({enableResults: {listing: false, search: false}})
      );
    });
  });

  describe('per-request access token', () => {
    it('should build the engine with the per-request access token when provided', async () => {
      const factory = buildFactory(mockEmptyDefinition, mockEngineOptions);

      await factory(SolutionType.listing)({
        ...mockBuildOptions,
        accessToken: 'per-request-token',
      } as ListingBuildConfig);

      expect(mockBuildCommerceEngine.mock.calls[0][0].configuration.accessToken).toBe(
        'per-request-token'
      );
    });

    it('should isolate the token across concurrent builds', async () => {
      const factory = buildFactory(mockEmptyDefinition, mockEngineOptions);
      const build = factory(SolutionType.listing);

      await Promise.all([
        build({...mockBuildOptions, accessToken: 'token-A'} as ListingBuildConfig),
        build({...mockBuildOptions, accessToken: 'token-B'} as ListingBuildConfig),
      ]);

      const tokensUsed = mockBuildCommerceEngine.mock.calls.map(
        (call) => call[0].configuration.accessToken
      );
      expect(tokensUsed).toContain('token-A');
      expect(tokensUsed).toContain('token-B');
    });

    it('should not mutate the shared definition configuration', async () => {
      const definitionToken = mockEngineOptions.configuration.accessToken;
      const factory = buildFactory(mockEmptyDefinition, mockEngineOptions);

      await factory(SolutionType.listing)({
        ...mockBuildOptions,
        accessToken: 'per-request-token',
      } as ListingBuildConfig);

      expect(mockEngineOptions.configuration.accessToken).toBe(definitionToken);
    });
  });

  describe('when building for standalone', () => {
    const factory = buildFactory(mockEmptyDefinition, mockEngineOptions);
    const build = factory(SolutionType.standalone);

    it('should build SSRCommerceEngine with standalone solution type', async () => {
      const factory = buildFactory(mockEmptyDefinition, mockEngineOptions);
      const build = factory(SolutionType.standalone);
      const result = await build(mockBuildOptions as StandaloneBuildConfig);

      expect(result.engine).toBeDefined();
      expect(result.controllers).toBeDefined();
    });

    it('should add no middleware when no slot is requested', async () => {
      await build(mockBuildOptions as StandaloneBuildConfig);
      expect(mockBuildCommerceEngine.mock.calls[0][0].middlewares).toHaveLength(0);
    });
  });

  describe('when building for search', () => {
    const factory = buildFactory(mockEmptyDefinition, mockEngineOptions);
    const build = factory(SolutionType.search);

    it('should build SSRCommerceEngine with search solution type', async () => {
      const factory = buildFactory(mockEmptyDefinition, mockEngineOptions);
      const build = factory(SolutionType.search);
      const result = await build(mockBuildOptions as SearchBuildConfig);

      expect(result.engine).toBeDefined();
      expect(result.controllers).toBeDefined();
    });

    it('should add one middleware, for the search request, when no slot is requested', async () => {
      await build(mockBuildOptions as SearchBuildConfig);
      expect(mockBuildCommerceEngine.mock.calls[0][0].middlewares).toHaveLength(1);
    });
  });

  describe('when building for listing', () => {
    it('should build SSRCommerceEngine with listing solution type', async () => {
      const factory = buildFactory(mockEmptyDefinition, mockEngineOptions);
      const build = factory(SolutionType.listing);
      const result = await build(mockBuildOptions as ListingBuildConfig);

      expect(result.engine).toBeDefined();
      expect(result.controllers).toBeDefined();
    });

    it('should return static state from build result with product and searchbox controllers', async () => {
      const factory = buildFactory(
        {
          products: defineProductList(),
          searchBox: defineSearchBox(),
          cart: defineCart(),
        },
        mockEngineOptions
      );

      const {controllers} = await factory(SolutionType.listing)({
        ...(mockBuildOptions as ListingBuildConfig),
        cart: {items: []},
      });

      expect(Object.keys(controllers)).toHaveLength(2);
      expect(controllers.cart).not.toBeUndefined();
      expect(controllers.products).not.toBeUndefined();
      // @ts-expect-error SearchBox is not a listing controller
      expect(controllers.searchBox).toBeUndefined();
    });

    it('should add one middleware, for the listing request, when no slot is requested', async () => {
      const factory = buildFactory(
        {
          products: defineProductList(),
          searchBox: defineSearchBox(),
        },
        mockEngineOptions
      );
      await factory(SolutionType.listing)(mockBuildOptions as ListingBuildConfig);

      expect(mockBuildCommerceEngine.mock.calls[0][0].middlewares).toHaveLength(1);
    });
  });

  describe('when building with recommendation slots', () => {
    const controllerDefinition = {
      rec1: defineMockRecommendationDefinition('slot_1'),
      rec2: defineMockRecommendationDefinition('slot_2'),
    };

    const factory = buildFactory(controllerDefinition, mockEngineOptions);

    it('should add no recommendation middleware when no slot is requested', async () => {
      await factory(SolutionType.standalone)({
        ...mockBuildOptions,
        recommendations: [],
      } as StandaloneBuildConfig<typeof controllerDefinition>);

      expect(mockBuildCommerceEngine.mock.calls[0][0].middlewares).toHaveLength(0);
    });

    it('should wait for each requested slot on a standalone page', async () => {
      await factory(SolutionType.standalone)({
        ...mockBuildOptions,
        recommendations: ['rec1', 'rec2'],
      } as StandaloneBuildConfig<typeof controllerDefinition>);

      expect(mockBuildCommerceEngine.mock.calls[0][0].middlewares).toHaveLength(2);
    });

    it('should wait for the listing request and for each requested slot on a listing page', async () => {
      await factory(SolutionType.listing)({
        ...mockBuildOptions,
        recommendations: ['rec1', 'rec2'],
      } as ListingBuildConfig<typeof controllerDefinition>);

      expect(mockBuildCommerceEngine.mock.calls[0][0].middlewares).toHaveLength(3);
    });

    it('should wait for the search request and for the requested slot on a search page', async () => {
      await factory(SolutionType.search)({
        ...mockBuildOptions,
        recommendations: ['rec1'],
      } as SearchBuildConfig<typeof controllerDefinition>);

      expect(mockBuildCommerceEngine.mock.calls[0][0].middlewares).toHaveLength(2);
    });
  });
});
