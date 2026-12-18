import {
  buildCommerceEngine,
  type CommerceEngine,
  getSampleCommerceEngineConfiguration,
} from '@coveo/headless/commerce';
import {loadCartItemsFromLocalStorage} from '../utils/cart-utils.js';

export const initEngine = async () => {
  if (_engine !== null) {
    return _engine;
  }

  // The public `searchuisamples` credentials, fetched at runtime so that they keep working when the sample key is rotated.
  const configuration = await getSampleCommerceEngineConfiguration();

  _engine ??= buildCommerceEngine({
    configuration: {
      ...configuration,
      cart: {
        items: loadCartItemsFromLocalStorage() ?? [],
      },
    },
  });

  return _engine;
};

export const getEngine = () => {
  if (_engine === null) {
    throw new Error('The engine is not initialized yet. Call `initEngine` first.');
  }

  return _engine;
};

let _engine: CommerceEngine | null = null;
