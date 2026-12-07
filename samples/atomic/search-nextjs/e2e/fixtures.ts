import {MockSearchApi} from '@coveo/platform-mock-api';
import {defineNetworkFixture, type NetworkFixture} from '@msw/playwright';
import {test as base, expect} from '@playwright/test';

interface Fixtures {
  network: NetworkFixture;
}

export const query = 'tivo';

const searchApi = new MockSearchApi();
// Only a search for `query` gets results, so results on the page show the query reached the API.
searchApi.searchEndpoint.addRequestTransformer((body, response) =>
  (body as {q?: string}).q === query
    ? response
    : {...response, results: [], totalCount: 0, totalCountFiltered: 0}
);

export const test = base.extend<Fixtures>({
  network: [
    async ({context}, use) => {
      const network = defineNetworkFixture({
        context,
        handlers: [...searchApi.handlers],
      });
      await network.enable();
      await use(network);
      await network.disable();
    },
    {auto: true},
  ],
});

export {expect};
