import type {ReactComponentImplementation} from '@a2ui/react';
import {Catalog} from '@a2ui/web_core';
import {THERMIDOR_CATALOG_ID} from '@coveo/thermidor-schema/zod3';
export {THERMIDOR_CATALOG_ID};
import {ProductCarousel} from './ProductCarousel/ProductCarousel.js';
import {NextActionsBar} from './NextActionsBar/NextActionsBar.js';
import {BundleDisplay} from './BundleDisplay/BundleDisplay.js';
import {
  createComparisonTable,
  type ComparisonTableOptions,
} from './ComparisonTable/ComparisonTable.js';
import {ProductList} from './ProductList/ProductList.js';
import {ProductCard} from './ProductCard/ProductCardRow.js';
import {ProductSummary} from './ProductSummary/ProductSummary.js';
import {
  createProductResearchCard,
  type ProductResearchCardOptions,
} from './ProductResearchCard/ProductResearchCard.js';
import {Pagination} from './Pagination/Pagination.js';
import {Sort} from './Sort/Sort.js';
import {RegularFacet} from './RegularFacet/RegularFacet.js';
import {FacetValue} from './FacetValue/FacetValue.js';
import {NumericFacet} from './NumericFacet/NumericFacet.js';
import {RangeFacetValue} from './RangeFacetValue/RangeFacetValue.js';
import {BreadboxValue} from './BreadboxValue/BreadboxValue.js';
import {SuggestedAction} from './SuggestedAction/SuggestedAction.js';
import {RecentQuery} from './RecentQuery/RecentQuery.js';
import {QueryCompletion} from './QueryCompletion/QueryCompletion.js';
import {CategoryFacet} from './CategoryFacet/CategoryFacet.js';
import {CategoryFacetValue} from './CategoryFacetValue/CategoryFacetValue.js';
import {FacetManager} from './FacetManager/FacetManager.js';
import {CommerceSearch} from './CommerceSearch/CommerceSearch.js';
import {LayoutStack} from './LayoutStack/LayoutStack.js';
import {QuerySummary} from './QuerySummary/QuerySummary.js';
import {PageSize} from './PageSize/PageSize.js';
import {Breadbox} from './Breadbox/Breadbox.js';
import {SessionShell} from './SessionShell/SessionShell.js';
import {SearchBox} from './SearchBox/SearchBox.js';
import {QuerySuggestions} from './QuerySuggestions/QuerySuggestions.js';
import {InstantProducts} from './InstantProducts/InstantProducts.js';
import {ProgressBlock} from './ProgressBlock/ProgressBlock.js';
import {actsOnSurface} from './surface-controls.js';

export interface ThermidorCatalogOptions {
  comparisonTable?: ComparisonTableOptions;
  productResearchCard?: ProductResearchCardOptions;
}

/**
 * The A2-UI protocol version of the messages the catalog renders.
 *
 * @public `demo-multi-surface-react` imports it through a relative path.
 */
export const A2UI_PROTOCOL_VERSION = '1.0';

export function createThermidorCatalog(
  options: ThermidorCatalogOptions = {}
): Catalog<ReactComponentImplementation> {
  return new Catalog<ReactComponentImplementation>(THERMIDOR_CATALOG_ID, A2UI_PROTOCOL_VERSION, [
    ProductCarousel,
    actsOnSurface(NextActionsBar),
    BundleDisplay,
    createComparisonTable(options.comparisonTable),
    ProductList,
    ProductCard,
    ProductSummary,
    createProductResearchCard(options.productResearchCard),
    actsOnSurface(Pagination),
    actsOnSurface(Sort),
    actsOnSurface(RegularFacet),
    FacetValue,
    actsOnSurface(NumericFacet),
    RangeFacetValue,
    BreadboxValue,
    SuggestedAction,
    RecentQuery,
    QueryCompletion,
    actsOnSurface(CategoryFacet),
    CategoryFacetValue,
    FacetManager,
    CommerceSearch,
    LayoutStack,
    actsOnSurface(QuerySummary),
    actsOnSurface(PageSize),
    actsOnSurface(Breadbox),
    SessionShell,
    SearchBox,
    actsOnSurface(QuerySuggestions),
    InstantProducts,
    ProgressBlock,
  ]);
}
