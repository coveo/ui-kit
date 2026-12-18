import {
  buildCommerceEngine,
  type CommerceEngine,
  getSampleCommerceEngineConfiguration,
} from '@coveo/headless/commerce';
import {loadCartItemsFromLocalStorage} from '../utils/cart-utils.js';

export const getEngine = () => {
  if (_engine !== null) {
    return _engine;
  }

  _engine = buildCommerceEngine({
    configuration: {
      // The public `searchuisamples` credentials, which renew themselves when the sample key is rotated.
      ...getSampleCommerceEngineConfiguration(),
      cart: {
        items: loadCartItemsFromLocalStorage() ?? [],
      },
    },
  });

  return _engine;
};

let _engine: CommerceEngine | null = null;
