import type {BaseFacetSearchResult} from '@coveo/headless/ssr-internal';
import type {CategoryFacetSearchResult} from '@coveo/headless/commerce';
import type {CommerceEngine} from '@coveo/headless/commerce';
import type {CategoryFacet, CategoryFacetState} from '@coveo/headless/commerce';
import type {
  FacetGenerator as CSRFacetGenerator,
  MappedGeneratedFacetController,
} from '@coveo/headless/commerce';
import type {CategoryFacetValue, FacetType} from '@coveo/headless/commerce';
import type {CoreCommerceFacet} from '@coveo/headless/ssr-internal';
import type {NumericFacet, NumericFacetState, NumericFacetValue} from '@coveo/headless/commerce';
import type {RegularFacet, RegularFacetState} from '@coveo/headless/commerce';
import {buildProductListing} from '@coveo/headless/commerce';
import {buildSearch} from '@coveo/headless/commerce';
import type {RegularFacetValue} from '@coveo/headless/commerce';
import type {ResolvedEnableResults} from '../../types/build.js';
import {SolutionType} from '../../types/controller-constants.js';
import type {SearchAndListingControllerDefinition} from '../../types/controller-definitions.js';

export type {
  BaseFacetSearchResult,
  CategoryFacet,
  CategoryFacetSearchResult,
  CategoryFacetState,
  CategoryFacetValue,
  CoreCommerceFacet,
  MappedGeneratedFacetController,
  NumericFacet,
  NumericFacetState,
  NumericFacetValue,
  RegularFacet,
  RegularFacetState,
  RegularFacetValue,
};

export type FacetGeneratorState = MappedFacetStates;

export type MappedFacetStates = Array<MappedFacetState[FacetType]>;

export type {FacetType};

export type MappedFacetState = {
  [T in FacetType]: T extends 'numericalRange'
    ? NumericFacetState
    : T extends 'regular'
      ? RegularFacetState
      : T extends 'hierarchical'
        ? CategoryFacetState
        : never;
};

export type FacetGeneratorDefinition = SearchAndListingControllerDefinition<FacetGenerator>;

/**
 * @group Definers
 */
export function defineFacetGenerator(): FacetGeneratorDefinition {
  return {
    listing: true,
    search: true,
    build: (engine, {solutionType, enableResults}) =>
      buildFacetGenerator(engine, {props: {solutionType, enableResults}}),
  };
}

/**
 * The `FacetGenerator` headless sub-controller creates commerce facet sub-controllers from the Commerce API search or
 * product listing response.
 *
 * Commerce facets are not requested by the implementer, but rather pre-configured through the Coveo Merchandising Hub
 * (CMH). The implementer is only responsible for leveraging the facet controllers created by this sub-controller to
 * properly render facets in their application.
 */
export interface FacetGenerator extends Omit<CSRFacetGenerator, 'state' | 'facets'> {
  /**
   * The state of each every facet returned by the Commerce API.
   *
   * In a server-side rendering (SSR) scenario, use this state to render the facet UI components before the
   * facet controller is hydrated on the client side.
   *
   * Once the facet generator controller has been hydrated, use the `getFacetController` method to retrieve
   * the individual facet controllers and subscribe to their respective states.
   */
  state: FacetGeneratorState;

  /**
   * Builds a facet controller for the specified facet ID.
   *
   * @param facetId The unique identifier of the facet.
   * @param facetType The type of facet to build.
   * @returns A facet controller of the specified type, or `undefined` if the facet does not exist in the state.
   */
  getFacetController: <T extends FacetType>(
    facetId: string,
    facetType: T
  ) => MappedGeneratedFacetController[T] | undefined;
}

export interface FacetGeneratorOptions {
  props: FacetGeneratorProps;
}

interface FacetGeneratorProps {
  solutionType: SolutionType;
  enableResults: ResolvedEnableResults;
}

/**
 * Creates a `FacetGenerator` sub-controller for server-side rendering purposes (SSR).
 *
 * @param engine - The SSR commerce engine.
 * @param options - The facet generator options used internally.
 * @returns A `FacetGenerator` sub-controller.
 */
export function buildFacetGenerator(
  engine: CommerceEngine,
  options: FacetGeneratorOptions
): FacetGenerator {
  const {solutionType, enableResults} = options.props;

  const baseController =
    solutionType === SolutionType.listing
      ? buildProductListing(engine, {enableResults: enableResults.listing}).facetGenerator()
      : buildSearch(engine, {enableResults: enableResults.search}).facetGenerator();

  const {state: _state, ...restOfBaseController} = baseController;

  // Building a regular or category facet registers its facet search, and the subscription reads
  // `state` on every dispatch, so a read during a build returns the last state instead of
  // building the same facet again.
  let isBuildingFacets = false;
  let lastState: FacetGeneratorState = [];

  const getFacets = () => {
    const wasBuildingFacets = isBuildingFacets;
    isBuildingFacets = true;
    try {
      return baseController.facets;
    } finally {
      isBuildingFacets = wasBuildingFacets;
    }
  };

  return {
    ...restOfBaseController,

    getFacetController: <T extends FacetType>(facetId: string, facetType: T) => {
      const controller = getFacets().find(
        (f) => f.state.facetId === facetId && f.type === facetType
      );

      return controller as MappedGeneratedFacetController[T] | undefined;
    },

    get state() {
      if (!isBuildingFacets) {
        lastState = getFacets().map((facet) => facet.state);
      }
      return lastState;
    },
  };
}
