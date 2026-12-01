import {buildParameterSerializer} from '@coveo/headless-react/ssr-commerce-next';
import {data} from 'react-router';
import BreadcrumbManager from '@/app/components/breadcrumb-manager';
import ContextDropdown from '@/app/components/context-dropdown';
import FacetGenerator from '@/app/components/facets/facet-generator';
import Pagination from '@/app/components/pagination';
import ParameterManager from '@/app/components/parameter-manager';
import ProductList from '@/app/components/product-list';
import {ListingProvider} from '@/app/components/providers/providers';
import PopularRecommendations from '@/app/components/recommendations/popular-recommendations';
import Sort from '@/app/components/sort';
import StandaloneSearchBox from '@/app/components/standalone-search-box';
import Summary from '@/app/components/summary';
import NotifyTrigger from '@/app/components/triggers/notify-trigger';
import {getAccessToken} from '@/lib/access-token.server';
import {listingEngineDefinition} from '@/lib/commerce-engine';
import {getNavigatorContext} from '@/lib/navigator-context.server';
import {shouldRevalidatePage} from '@/lib/revalidation';
import {getCart, getContext} from '@/lib/storefront.server';
import type {Route} from './+types/listings.$listingId';

export const loader = async ({params, request, url}: Route.LoaderArgs) => {
  const {navigatorContext, headers} = getNavigatorContext(request, url);
  const {deserialize} = buildParameterSerializer();

  // One call sends the listing request, and one request per recommendation slot that the page shows.
  const staticState = await listingEngineDefinition.fetchStaticState({
    accessToken: getAccessToken(),
    navigatorContext,
    context: await getContext(request, `/browse/promotions/${params.listingId}`),
    cart: await getCart(request),
    searchParams: deserialize(url.searchParams),
    recommendations: ['popularBoughtRecs', 'popularViewedRecs'],
  });

  return data({staticState}, {headers});
};

export const shouldRevalidate = shouldRevalidatePage;

export default function ListingRoute({loaderData, params}: Route.ComponentProps) {
  const title = params.listingId
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');

  return (
    <ListingProvider staticState={loaderData.staticState}>
      <ParameterManager />
      <StandaloneSearchBox />
      <h2>{title}</h2>
      <NotifyTrigger />
      <ContextDropdown useCase="listing" />
      <div style={{display: 'flex', flexDirection: 'row'}}>
        <div style={{flex: 1}}>
          <FacetGenerator />
        </div>
        <div style={{flex: 2}}>
          <BreadcrumbManager />
          <Summary />
          <Sort />
          <ProductList />
          {/* The search page uses ShowMore instead: the two components showcase two frequent ways to
              implement pagination. */}
          <Pagination />
        </div>
        <div style={{flex: 4}}>
          <PopularRecommendations type="bought" />
          <PopularRecommendations type="viewed" />
        </div>
      </div>
    </ListingProvider>
  );
}
