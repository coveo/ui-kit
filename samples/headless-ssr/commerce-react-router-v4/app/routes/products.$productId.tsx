import {data} from 'react-router';
import ContextDropdown from '@/app/components/context-dropdown';
import ProductView from '@/app/components/product-view';
import {StandaloneProvider} from '@/app/components/providers/providers';
import StandaloneSearchBox from '@/app/components/standalone-search-box';
import externalCatalogService from '@/external-services/external-catalog-service';
import {getAccessToken} from '@/lib/access-token.server';
import {standaloneEngineDefinition} from '@/lib/commerce-engine';
import {getNavigatorContext} from '@/lib/navigator-context.server';
import {shouldRevalidatePage} from '@/lib/revalidation';
import {getCart, getContext} from '@/lib/storefront.server';
import type {Route} from './+types/products.$productId';

export const loader = async ({params, request, url}: Route.LoaderArgs) => {
  const {navigatorContext, headers} = getNavigatorContext(request, url);
  const catalogItem = await externalCatalogService.getItem(params.productId, url);

  const staticState = await standaloneEngineDefinition.fetchStaticState({
    accessToken: getAccessToken(),
    navigatorContext,
    context: await getContext(request, url.pathname),
    cart: await getCart(request),
  });

  return data({staticState, catalogItem}, {headers});
};

export const shouldRevalidate = shouldRevalidatePage;

export default function ProductRoute({loaderData}: Route.ComponentProps) {
  const {staticState, catalogItem} = loaderData;

  return (
    <StandaloneProvider staticState={staticState}>
      <StandaloneSearchBox />
      <ContextDropdown />
      <ProductView catalogItem={catalogItem} />
    </StandaloneProvider>
  );
}
