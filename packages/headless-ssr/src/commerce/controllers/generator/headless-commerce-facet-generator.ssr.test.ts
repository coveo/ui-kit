import {buildSampleCommerceEngineConfiguration} from '@coveo/headless-src/app/commerce-engine/commerce-engine-configuration.js';
import {buildCommerceEngine} from '@coveo/headless-src/app/commerce-engine/commerce-engine.js';
import type {GeneratedFacetControllers} from '@coveo/headless-src/controllers/commerce/core/facets/generator/headless-commerce-facet-generator.js';
import {buildProductListing} from '@coveo/headless-src/controllers/commerce/product-listing/headless-product-listing.js';
import {buildSearch} from '@coveo/headless-src/controllers/commerce/search/headless-search.js';
import type {AnyFacetResponse} from '@coveo/headless-src/features/commerce/facets/facet-set/interfaces/response.js';
import {fetchProductListing} from '@coveo/headless-src/features/commerce/product-listing/product-listing-actions.js';
import {executeSearch} from '@coveo/headless-src/features/commerce/search/search-actions.js';
import type {CommerceAppState} from '@coveo/headless-src/state/commerce-app-state.js';
import {buildMockCategoryFacetSearch} from '@coveo/headless-src/test/mock-category-facet-search.js';
import {buildMockCommerceFacetRequest} from '@coveo/headless-src/test/mock-commerce-facet-request.js';
import {
  buildMockCategoryFacetResponse,
  buildMockCommerceNumericFacetResponse,
  buildMockCommerceRegularFacetResponse,
} from '@coveo/headless-src/test/mock-commerce-facet-response.js';
import {buildSearchResponse} from '@coveo/headless-src/test/mock-commerce-search.js';
import {buildMockCommerceState} from '@coveo/headless-src/test/mock-commerce-state.js';
import type {MockedCommerceEngine} from '@coveo/headless-src/test/mock-engine-v2.js';
import {buildMockSSRCommerceEngine} from '../../../test/mock-ssr-engine.js';
import {buildMockFacetSearch} from '@coveo/headless-src/test/mock-facet-search.js';
import {buildFetchProductListingResponse} from '@coveo/headless-src/test/mock-product-listing.js';
import {testSampleCredentials} from '@coveo/headless-src/test/sample-credentials.js';
import {buildMockCommerceBuildContext} from '../../../test/mock-ssr-build-context.js';
import {SolutionType} from '../../types/controller-constants.js';
import {
  buildFacetGenerator,
  defineFacetGenerator,
  type FacetGenerator,
  type FacetGeneratorOptions,
  type FacetType,
} from './headless-commerce-facet-generator.ssr.js';

vi.mock('@coveo/headless-src/controllers/commerce/product-listing/headless-product-listing.js', {
  spy: true,
});
vi.mock('@coveo/headless-src/controllers/commerce/search/headless-search.js', {spy: true});

describe('SSR FacetGenerator', () => {
  let engine: MockedCommerceEngine;
  let state: CommerceAppState;
  let options: FacetGeneratorOptions;
  let facetGenerator: FacetGenerator;
  let facetsInEngineState: {facetId: string; type: FacetType}[];

  function initEngine(preloadedState = buildMockCommerceState()) {
    engine = buildMockSSRCommerceEngine({...preloadedState});
  }

  function initCommerceFacetGenerator() {
    facetGenerator = buildFacetGenerator(engine, options);
  }

  function setFacetState(config = facetsInEngineState) {
    for (const facet of config) {
      const {facetId, type} = facet;
      state.facetOrder.push(facetId);
      let response: AnyFacetResponse;
      switch (type) {
        case 'hierarchical':
          response = buildMockCategoryFacetResponse({facetId, type});
          break;
        case 'numericalRange':
          response = buildMockCommerceNumericFacetResponse({facetId, type});
          break;
        default:
          response = buildMockCommerceRegularFacetResponse({facetId, type});
      }
      if (options.props.solutionType === SolutionType.listing) {
        state.productListing.facets.push(response);
      } else {
        state.commerceSearch.facets.push(response);
      }

      state.commerceFacetSet[facet.facetId] = {
        request: buildMockCommerceFacetRequest({
          facetId: facet.facetId,
          type: facet.type,
        }),
      };
      if (type === 'regular') {
        state.facetSearchSet[facet.facetId] = buildMockFacetSearch();
      } else if (type === 'hierarchical') {
        state.categoryFacetSearchSet[facet.facetId] = buildMockCategoryFacetSearch();
      }
    }
  }

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it.each([
    {
      solutionType: SolutionType.listing,
      enableResults: {listing: true, search: false},
      buildController: buildProductListing,
    },
    {
      solutionType: SolutionType.search,
      enableResults: {listing: false, search: true},
      buildController: buildSearch,
    },
  ])(
    'should build the $solutionType facets from a controller carrying the results flag',
    ({solutionType, enableResults, buildController}) => {
      initEngine();

      defineFacetGenerator().build(
        engine,
        buildMockCommerceBuildContext({solutionType, enableResults})
      );

      expect(buildController).toHaveBeenCalledWith(engine, {enableResults: true});
    }
  );

  it.each([
    {
      solutionType: SolutionType.listing,
      buildResponseAction: (facets: AnyFacetResponse[]) =>
        fetchProductListing.fulfilled(buildFetchProductListingResponse({facets}), ''),
    },
    {
      solutionType: SolutionType.search,
      buildResponseAction: (facets: AnyFacetResponse[]) =>
        executeSearch.fulfilled(buildSearchResponse({facets}), ''),
    },
  ])(
    'should notify its subscribers of the facets that a $solutionType response adds',
    ({solutionType, buildResponseAction}) => {
      const commerceEngine = buildCommerceEngine({
        configuration: buildSampleCommerceEngineConfiguration(testSampleCredentials),
      });
      const subscribedFacetGenerator = buildFacetGenerator(commerceEngine, {
        props: {solutionType, enableResults: {listing: false, search: false}},
      });
      const listener = vi.fn();
      subscribedFacetGenerator.subscribe(listener);
      listener.mockClear();

      commerceEngine.dispatch(
        buildResponseAction([
          buildMockCommerceRegularFacetResponse({facetId: 'brand'}),
          buildMockCategoryFacetResponse({facetId: 'category'}),
        ])
      );

      expect(listener).toHaveBeenCalled();
      expect(subscribedFacetGenerator.state.map(({facetId}) => facetId)).toEqual([
        'brand',
        'category',
      ]);
    }
  );

  describe.each([
    {
      solutionType: SolutionType.listing,
      buildGeneratedCSRFacetControllersFunction: () =>
        buildProductListing(engine).facetGenerator().facets,
    },
    {
      solutionType: SolutionType.search,
      buildGeneratedCSRFacetControllersFunction: () => buildSearch(engine).facetGenerator().facets,
    },
  ])(
    'when solutionType is $solutionType',
    ({solutionType, buildGeneratedCSRFacetControllersFunction}) => {
      let generatedCSRFacetControllers: GeneratedFacetControllers;
      beforeEach(() => {
        options = {props: {solutionType, enableResults: {listing: false, search: false}}};
        facetsInEngineState = [
          {
            facetId: 'category-facet',
            type: 'hierarchical',
          },
          {
            facetId: 'numeric-facet',
            type: 'numericalRange',
          },
          {
            facetId: 'regular-facet',
            type: 'regular',
          },
        ];
        state = buildMockCommerceState();
        setFacetState(facetsInEngineState);
        initEngine(state);
        initCommerceFacetGenerator();

        generatedCSRFacetControllers = buildGeneratedCSRFacetControllersFunction();
      });

      it('initialized', () => {
        expect(facetGenerator).toBeTruthy();
      });
      it('#state is an array containing the state of each facet', () => {
        expect(facetGenerator.state.length).toBe(3);
        expect(
          facetGenerator.state.map((facet) => ({
            facetId: facet.facetId,
            type: facet.type,
          }))
        ).toEqual(facetsInEngineState);
      });

      it('#state equals the state of each client facet controller', () => {
        expect(facetGenerator.state).toEqual(
          generatedCSRFacetControllers.map((controller) => controller.state)
        );
      });

      it('#getFacetController returns facet controller for the given facet id and type', () => {
        for (const facetInEngineState of facetsInEngineState) {
          const {facetId, type} = facetInEngineState;
          const generatedSSRFacetController = facetGenerator.getFacetController(facetId, type);
          const generatedCSRFacetController = generatedCSRFacetControllers.find(
            (controller) => controller.state.facetId === facetId
          );
          expect(generatedSSRFacetController).toBeTruthy();
          expect(generatedSSRFacetController?.type).toBe(generatedCSRFacetController?.type);
          expect(generatedSSRFacetController?.state).toEqual(generatedCSRFacetController?.state);
        }
      });
    }
  );
});
