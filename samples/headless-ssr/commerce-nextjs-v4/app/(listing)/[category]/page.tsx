import {
  buildParameterSerializer,
  type ContextOptions,
} from '@coveo/headless-react/ssr-commerce-next';
import {notFound} from 'next/navigation';
import * as externalCartAPI from '@/actions/external-cart-api';
import BreadcrumbManager from '@/components/breadcrumb-manager';
import FacetGenerator from '@/components/facets/facet-generator';
import Pagination from '@/components/pagination';
import ParameterManager from '@/components/parameter-manager';
import ProductList from '@/components/product-list';
import {ListingProvider} from '@/components/providers/providers';
import PopularBought from '@/components/recommendations/popular-bought';
import PopularViewed from '@/components/recommendations/popular-viewed';
import Sort from '@/components/sort';
import StandaloneSearchBox from '@/components/standalone-search-box';
import Summary from '@/components/summary';
import {listingEngineDefinition} from '@/lib/commerce-engine';
import {getNavigatorContext} from '@/lib/navigator-context';
import {defaultContext} from '@/utils/context';

// Categories available in the sample merchandising hub. In a real storefront
// these would come from your catalog rather than a hardcoded list.
const categoryList = ['surf-accessories', 'paddleboards', 'toys'];

export default async function Listing({
  params,
  searchParams,
}: {
  params: Promise<{category: string}>;
  searchParams: Promise<URLSearchParams>;
}) {
  const {category} = await params;

  if (!categoryList.includes(category)) {
    notFound();
  }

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
      url: `https://sports.barca.group/browse/promotions/${category}`,
    },
  };

  // One call sends the listing request and one request per recommendation slot the page shows.
  const staticState = await listingEngineDefinition.fetchStaticState({
    navigatorContext,
    context,
    cart: {items},
    searchParams: parameters,
    recommendations: ['popularBought', 'popularViewed'],
  });

  return (
    <ListingProvider staticState={staticState}>
      <ParameterManager url={navigatorContext.location} />
      <StandaloneSearchBox />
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
      <section className="Recommendations">
        <PopularBought />
        <PopularViewed />
      </section>
    </ListingProvider>
  );
}

export const dynamic = 'force-dynamic';
