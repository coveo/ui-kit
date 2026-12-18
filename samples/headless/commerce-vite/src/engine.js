import {buildCommerceEngine, getSampleCommerceEngineConfiguration} from '@coveo/headless/commerce';
import {loadCartItemsFromLocalStorage} from './cart-utils.js';

export const engine = buildCommerceEngine({
  configuration: {
    // The public `searchuisamples` credentials, which renew themselves when the sample key is rotated.
    ...getSampleCommerceEngineConfiguration(),
    // Restore the cart saved on the previous visit (see cart-utils.js).
    cart: {
      items: loadCartItemsFromLocalStorage() ?? [],
    },
  },
});
