import {buildCommerceEngine, getSampleCommerceEngineConfiguration} from '@coveo/headless/commerce';
import {loadCartItemsFromLocalStorage} from './cart-utils.js';

/**
 * The commerce engine shared by every component. It is set by `initEngine`,
 * which `main.js` awaits before it loads the components.
 */
export let engine;

export async function initEngine() {
  engine = buildCommerceEngine({
    configuration: {
      // The public `searchuisamples` credentials, fetched at runtime so that they keep working when the sample key is rotated.
      ...(await getSampleCommerceEngineConfiguration()),
      // Restore the cart saved on the previous visit (see cart-utils.js).
      cart: {
        items: loadCartItemsFromLocalStorage() ?? [],
      },
    },
  });
}
