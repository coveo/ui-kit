import {test as base, expect} from '@playwright/test';
import {defineNetworkFixture, type NetworkFixture} from '@msw/playwright';
import {commercePaginationTransformer, MockCommerceApi} from '@coveo/platform-mock-api/commerce';

interface Fixtures {
  network: NetworkFixture;
}

const commerceApi = new MockCommerceApi();
commerceApi.searchEndpoint.addRequestTransformer(commercePaginationTransformer);
commerceApi.productListingEndpoint.addRequestTransformer(commercePaginationTransformer);

export const test = base.extend<Fixtures>({
  network: [
    async ({context}, use) => {
      const network = defineNetworkFixture({
        context,
        handlers: [...commerceApi.handlers],
      });
      await network.enable();
      await use(network);
      await network.disable();
    },
    {auto: true},
  ],
});

export {expect};
