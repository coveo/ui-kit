import {buildParameterSerializer} from '@coveo/headless-react/ssr-commerce-next';
import {data} from 'react-router';
import BreadcrumbManager from '@/app/components/breadcrumb-manager';
import ContextDropdown from '@/app/components/context-dropdown';
import DidYouMean from '@/app/components/did-you-mean';
import FacetGenerator from '@/app/components/facets/facet-generator';
import ParameterManager from '@/app/components/parameter-manager';
import ProductList from '@/app/components/product-list';
import {SearchProvider} from '@/app/components/providers/providers';
import SearchBox from '@/app/components/search-box';
import ShowMore from '@/app/components/show-more';
import Sort from '@/app/components/sort';
import Summary from '@/app/components/summary';
import NotifyTrigger from '@/app/components/triggers/notify-trigger';
import QueryTrigger from '@/app/components/triggers/query-trigger';
import {getAccessToken} from '@/lib/access-token.server';
import {searchEngineDefinition} from '@/lib/commerce-engine';
import {getNavigatorContext} from '@/lib/navigator-context.server';
import {shouldRevalidatePage} from '@/lib/revalidation';
import {getCart, getContext} from '@/lib/storefront.server';
import type {Route} from './+types/search';

export const loader = async ({request, url}: Route.LoaderArgs) => {
  const {navigatorContext, headers} = getNavigatorContext(request, url);
  const {deserialize} = buildParameterSerializer();

  // The facts of the request: the visitor, their browser, their storefront, their cart and the
  // search parameters of the URL.
  const staticState = await searchEngineDefinition.fetchStaticState({
    accessToken: getAccessToken(),
    navigatorContext,
    context: await getContext(request, '/search'),
    cart: await getCart(request),
    searchParams: deserialize(url.searchParams),
  });

  return data({staticState}, {headers});
};

export const shouldRevalidate = shouldRevalidatePage;

export default function SearchRoute({loaderData}: Route.ComponentProps) {
  return (
    <SearchProvider staticState={loaderData.staticState}>
      <ParameterManager />
      <QueryTrigger />
      <SearchBox />
      <h2>Search</h2>
      <NotifyTrigger />
      <ContextDropdown useCase="search" />
      <div style={{display: 'flex', flexDirection: 'row'}}>
        <div style={{flex: 1}}>
          <FacetGenerator />
        </div>
        <div style={{flex: 2}}>
          <DidYouMean />
          <BreadcrumbManager />
          <Summary />
          <Sort />
          <ProductList />
          {/* The listing pages use Pagination instead: the two components showcase two frequent ways
              to implement pagination. */}
          <ShowMore />
        </div>
      </div>
    </SearchProvider>
  );
}
