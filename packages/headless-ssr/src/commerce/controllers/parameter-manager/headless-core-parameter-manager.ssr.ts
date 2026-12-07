import type {
  ParameterManager,
  ParameterManagerProps,
  ParameterManagerState,
} from '@coveo/headless/commerce';
import {buildProductListing} from '@coveo/headless/commerce';
import {buildSearch} from '@coveo/headless/commerce';
import type {Parameters} from '@coveo/headless/commerce';
import type {ProductListingParameters} from '@coveo/headless/ssr-internal';
import {loadProductListingParametersActions} from '@coveo/headless/commerce';
import type {CommerceSearchParameters} from '@coveo/headless/commerce';
import {loadSearchParametersActions} from '@coveo/headless/commerce';
import {SolutionType} from '../../types/controller-constants.js';
import type {SearchAndListingControllerDefinition} from '../../types/controller-definitions.js';

export type {
  CommerceSearchParameters,
  ParameterManager,
  ParameterManagerProps,
  ParameterManagerState,
  Parameters,
  ProductListingParameters,
};

export type ParameterManagerDefinition = SearchAndListingControllerDefinition<
  ParameterManager<ProductListingParameters | CommerceSearchParameters>
>;

/**
 * Defines a `ParameterManager` controller instance.
 * @group Definers
 *
 * @returns The `ParameterManager` controller definition.
 *
 * Note: This controller is included in every search and listing engine definition and fed by the `searchParams` option of `fetchStaticState()`.
 */
export function defineParameterManager(): ParameterManagerDefinition {
  return {
    listing: true,
    search: true,
    build: (engine, {solutionType, buildConfig, enableResults}) => {
      const parameters: CommerceSearchParameters = {...buildConfig.searchParams};

      if (solutionType === SolutionType.listing) {
        loadProductListingParametersActions(engine);
        return buildProductListing(engine, {enableResults: enableResults.listing}).parameterManager(
          {
            initialState: {parameters},
            excludeDefaultParameters: true,
          }
        );
      }

      loadSearchParametersActions(engine);
      return buildSearch(engine, {enableResults: enableResults.search}).parameterManager({
        initialState: {parameters},
        excludeDefaultParameters: true,
      });
    },
  };
}
