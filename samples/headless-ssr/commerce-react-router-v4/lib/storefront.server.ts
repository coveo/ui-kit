import type {CartInitialState, ContextOptions} from '@coveo/headless-react/ssr-commerce-next';
import externalCartService from '@/external-services/external-cart-service';
import externalContextService from '@/external-services/external-context-service';
import {toCoveoCartItem} from '@/utils/external-api-conversions';
import {findStorefrontContext, storefrontContexts, toStorefrontKey} from './storefront-contexts';

/**
 * Returns the visitor's cart, as the external cart system has it, for `fetchStaticState()`.
 */
export async function getCart(request: Request): Promise<CartInitialState> {
  const items = await externalCartService.getItems(request);
  return {items: items.map(toCoveoCartItem)};
}

/**
 * Returns the commerce context of a page for `fetchStaticState()`: the storefront the visitor chose,
 * and the URL of the page on the storefront. The merchandising rules of the sample organization target
 * the storefront's URLs, not the ones of this sample.
 */
export async function getContext(request: Request, pathname: string): Promise<ContextOptions> {
  const information = await externalContextService.getContextInformation(request);
  const storefrontContext =
    (information && findStorefrontContext(toStorefrontKey(information))) ?? storefrontContexts[0];

  return {...storefrontContext, view: {url: `https://sports.barca.group${pathname}`}};
}
