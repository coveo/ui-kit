import type {SearchEngineConfiguration} from '@coveo/headless';
import type {CommerceEngineConfiguration} from '@coveo/headless/commerce';
import type {InsightEngineConfiguration} from '@coveo/headless/insight';
import type {RecommendationEngineConfiguration} from '@coveo/headless/recommendation';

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

export const buildTestRecommendationEngineConfiguration =
  (): RecommendationEngineConfiguration => ({
    ...testCredentials,
    searchHub: 'default',
  });

export const buildTestInsightEngineConfiguration = (): InsightEngineConfiguration => ({
  ...testCredentials,
  insightId: '2729db39-d7fd-4504-a06e-668c64968c95',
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
