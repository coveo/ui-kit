import type {ReactComponentImplementation} from '@a2ui/react';
import {Catalog} from '@a2ui/web_core';
import {CONVERSE_CATALOG_ID} from '@coveo/thermidor-schema/zod3';

/**
 * The catalog ID of the schema version this sample renders. The session declares it to the
 * gateway, which sends every surface under it, so the catalog registers under the same ID.
 */
export {CONVERSE_CATALOG_ID};
import {ProductCarousel} from './ProductCarousel/ProductCarousel.js';
import {NextActionsBar} from './NextActionsBar/NextActionsBar.js';
import {BundleDisplay} from './BundleDisplay/BundleDisplay.js';
import {
  createComparisonTable,
  type ComparisonTableOptions,
} from './ComparisonTable/ComparisonTable.js';
import {ProductList} from './ProductList/ProductList.js';
import {ProductSummary} from './ProductSummary/ProductSummary.js';
import {
  createProductResearchCard,
  type ProductResearchCardOptions,
} from './ProductResearchCard/ProductResearchCard.js';
import {Pagination} from './Pagination/Pagination.js';
import {Sort} from './Sort/Sort.js';
import {RegularFacet} from './RegularFacet/RegularFacet.js';
import {NumericFacet} from './NumericFacet/NumericFacet.js';
import {CategoryFacet} from './CategoryFacet/CategoryFacet.js';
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

export interface ConverseCatalogOptions {
  comparisonTable?: ComparisonTableOptions;
  productResearchCard?: ProductResearchCardOptions;
}

/**
 * The A2-UI protocol version of the messages the catalog renders.
 *
 * @public `demo-multi-surface-react` imports it through a relative path.
 */
export const A2UI_PROTOCOL_VERSION = '1.0';

export function createConverseCatalog(
  options: ConverseCatalogOptions = {}
): Catalog<ReactComponentImplementation> {
  return new Catalog<ReactComponentImplementation>(CONVERSE_CATALOG_ID, A2UI_PROTOCOL_VERSION, [
    ProductCarousel,
    actsOnSurface(NextActionsBar),
    BundleDisplay,
    createComparisonTable(options.comparisonTable),
    ProductList,
    ProductSummary,
    createProductResearchCard(options.productResearchCard),
    actsOnSurface(Pagination),
    actsOnSurface(Sort),
    actsOnSurface(RegularFacet),
    actsOnSurface(NumericFacet),
    actsOnSurface(CategoryFacet),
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
