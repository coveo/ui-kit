import type {SearchEngineConfiguration} from '@coveo/headless/ssr-next';
import type {CommerceEngineConfiguration} from '@coveo/headless/ssr-commerce-next';

const testCredentials = {
  organizationId: 'searchuisamples',
  accessToken: 'xx-test-access-token',
};

export const buildTestSearchEngineConfiguration = (): SearchEngineConfiguration => ({
  ...testCredentials,
  search: {
    searchHub: 'default',
  },
});

export const buildTestCommerceEngineConfiguration = (): CommerceEngineConfiguration => ({
  ...testCredentials,
  analytics: {
    trackingId: 'sports-ui-samples',
  },
  context: {
    language: 'en',
    country: 'US',
    currency: 'USD',
    view: {
      url: 'https://sports.barca.group',
    },
  },
  cart: {
    items: [
      {
        productId: 'SP01057_00001',
        quantity: 1,
        name: 'Kayaker Canoe',
        price: 800,
      },
      {
        productId: 'SP00081_00001',
        quantity: 1,
        name: 'Bamboo Canoe Paddle',
        price: 120,
      },
      {
        productId: 'SP04236_00005',
        quantity: 1,
        name: 'Eco-Brave Rashguard',
        price: 33,
      },
      {
        productId: 'SP04236_00005',
        quantity: 1,
        name: 'Eco-Brave Rashguard',
        price: 33,
      },
    ],
  },
});
