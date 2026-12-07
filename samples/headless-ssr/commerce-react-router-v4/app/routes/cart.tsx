import {data} from 'react-router';
import Cart from '@/app/components/cart';
import ContextDropdown from '@/app/components/context-dropdown';
import {StandaloneProvider} from '@/app/components/providers/providers';
import PopularRecommendations from '@/app/components/recommendations/popular-recommendations';
import StandaloneSearchBox from '@/app/components/standalone-search-box';
import {getAccessToken} from '@/lib/access-token.server';
import {standaloneEngineDefinition} from '@/lib/commerce-engine';
import {getNavigatorContext} from '@/lib/navigator-context.server';
import {shouldRevalidatePage} from '@/lib/revalidation';
import {getCart, getContext} from '@/lib/storefront.server';
import type {Route} from './+types/cart';

export const loader = async ({request, url}: Route.LoaderArgs) => {
  const {navigatorContext, headers} = getNavigatorContext(request, url);

  // One call builds the static state of the page and requests its recommendation slot.
  const staticState = await standaloneEngineDefinition.fetchStaticState({
    accessToken: getAccessToken(),
    navigatorContext,
    context: await getContext(request, '/cart'),
    cart: await getCart(request),
    recommendations: ['popularBoughtRecs'],
  });

  return data({staticState}, {headers});
};

export const shouldRevalidate = shouldRevalidatePage;

export default function CartRoute({loaderData}: Route.ComponentProps) {
  return (
    <StandaloneProvider staticState={loaderData.staticState}>
      <StandaloneSearchBox />
      <h2>Cart</h2>
      <div style={{display: 'flex', flexDirection: 'column'}}>
        <ContextDropdown />
        <Cart />
        <PopularRecommendations type="bought" />
      </div>
    </StandaloneProvider>
  );
}
