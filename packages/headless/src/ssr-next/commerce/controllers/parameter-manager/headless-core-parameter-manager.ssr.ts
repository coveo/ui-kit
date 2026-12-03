import type {
  ParameterManager,
  ParameterManagerProps,
  ParameterManagerState,
} from '../../../../controllers/commerce/core/parameter-manager/headless-core-parameter-manager.js';
import {buildProductListing} from '../../../../controllers/commerce/product-listing/headless-product-listing.js';
import {buildSearch} from '../../../../controllers/commerce/search/headless-search.js';
import type {Parameters} from '../../../../features/commerce/parameters/parameters-actions.js';
import type {ProductListingParameters} from '../../../../features/commerce/product-listing-parameters/product-listing-parameters-actions.js';
import {loadProductListingParametersActions} from '../../../../features/commerce/product-listing-parameters/product-listing-parameters-actions-loader.js';
import type {CommerceSearchParameters} from '../../../../features/commerce/search-parameters/search-parameters-actions.js';
import {loadSearchParametersActions} from '../../../../features/commerce/search-parameters/search-parameters-actions-loader.js';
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
