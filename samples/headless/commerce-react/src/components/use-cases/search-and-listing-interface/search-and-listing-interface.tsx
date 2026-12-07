import type {
  Cart,
  ChildProduct,
  Search as HeadlessSearch,
  ProductListing,
} from '@coveo/headless/commerce';
import {useEffect, useState} from 'react';
import BreadcrumbManager from '../../breadcrumb-manager/breadcrumb-manager.js';
import FacetGenerator from '../../facets/facet-generator/facet-generator.js';
import Pagination from '../../pagination/pagination.js';
import ProductsPerPage from '../../products-per-page/products-per-page.js';
import ResultList from '../../result-list/result-list.js';
import Sort from '../../sort/sort.js';
import Summary from '../../summary/summary.js';
import './search-and-listing-interface.css';

interface ISearchAndListingInterface {
  searchOrListingController: HeadlessSearch | ProductListing;
  cartController: Cart;
}

export default function SearchAndListingInterface(props: ISearchAndListingInterface) {
  const {searchOrListingController, cartController} = props;

  const [searchOrListingState, setSearchOrListingState] = useState(searchOrListingController.state);

  useEffect(() => {
    searchOrListingController.subscribe(() =>
      setSearchOrListingState(searchOrListingController.state)
    );
  }, [searchOrListingController]);

  const summaryController = searchOrListingController.summary();
  // Build the pagination controller once. Passing `options` dispatches
  // `setPageSize`, which resets the current page to 0. Rebuilding it on every
  // render would therefore reset the page each time the state changes (e.g.
  // right after selecting a page), so we keep a single stable instance.
  const [paginationController] = useState(() =>
    searchOrListingController.pagination({
      options: {pageSize: 12},
    })
  );

  return (
    <div className="SearchAndListingInterface row">
      <div className="row">
        <Sort controller={searchOrListingController.sort()} />
        <Summary controller={summaryController} />
      </div>
      <div className="column small">
        <FacetGenerator controller={searchOrListingController.facetGenerator()} />
      </div>
      <div className="column medium">
        <BreadcrumbManager controller={searchOrListingController.breadcrumbManager()} />

        <ResultList
          results={searchOrListingState.results}
          productControllerBuilder={searchOrListingController.interactiveProduct}
          cartController={cartController}
          promoteChildToParent={(child: ChildProduct) =>
            searchOrListingController.promoteChildToParent(child)
          }
        />
        <Pagination controller={paginationController} />
        <ProductsPerPage controller={paginationController} />
      </div>
    </div>
  );
}
