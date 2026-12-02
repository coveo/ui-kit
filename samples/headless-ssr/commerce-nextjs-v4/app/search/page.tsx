import {
  buildParameterSerializer,
  type ContextOptions,
} from '@coveo/headless-react/ssr-commerce-next';
import * as externalCartAPI from '@/actions/external-cart-api';
import BreadcrumbManager from '@/components/breadcrumb-manager';
import DidYouMean from '@/components/did-you-mean';
import FacetGenerator from '@/components/facets/facet-generator';
import Pagination from '@/components/pagination';
import ParameterManager from '@/components/parameter-manager';
import ProductList from '@/components/product-list';
import {SearchProvider} from '@/components/providers/providers';
import SearchBox from '@/components/search-box';
import Sort from '@/components/sort';
import Summary from '@/components/summary';
import {searchEngineDefinition} from '@/lib/commerce-engine';
import {getNavigatorContext} from '@/lib/navigator-context';
import {defaultContext} from '@/utils/context';

export default async function Search({searchParams}: {searchParams: Promise<URLSearchParams>}) {
  const navigatorContext = await getNavigatorContext();

  const {deserialize} = buildParameterSerializer();
  const parameters = deserialize(await searchParams);

  // Fetch the cart items from the external service.
  const items = await externalCartAPI.getCart();

  // `view.url` defaults to the page URL of the navigator context; this sample sets it because the
  // merchandising rules of the sample organization target the storefront URL, not localhost.
  const context: ContextOptions = {
    language: defaultContext.language,
    country: defaultContext.country,
    currency: defaultContext.currency,
    view: {
      url: 'https://sports.barca.group/search',
    },
  };

  const staticState = await searchEngineDefinition.fetchStaticState({
    navigatorContext,
    context,
    cart: {items},
    searchParams: parameters,
  });

  return (
    <SearchProvider staticState={staticState}>
      <ParameterManager url={navigatorContext.location} />
      <SearchBox />
      <DidYouMean />
      <div className="PageLayout">
        <aside className="Sidebar">
          <FacetGenerator />
        </aside>
        <div className="Results">
          <div className="Toolbar">
            <Summary />
            <Sort />
          </div>
          <BreadcrumbManager />
          <ProductList />
          <Pagination />
        </div>
      </div>
    </SearchProvider>
  );
}

export const dynamic = 'force-dynamic';
