import {MockCommerceApi, MockSearchApi} from '@coveo/platform-mock-api';
import {defineNetworkFixture, type NetworkFixture} from '@msw/playwright';
import {test as base, expect} from '@playwright/test';
import {HttpResponse, http} from 'msw';

interface Fixtures {
  network: NetworkFixture;
}

const searchApi = new MockSearchApi();
const commerceApi = new MockCommerceApi();

// The search pages use the legacy analytics mode, whose Usage Analytics events the shared
// mock does not cover. They are answered here like the real API does, so none leaves the test run.
const usageAnalyticsHandler = http.post(
  'https://:orgId.analytics.org.coveo.com/rest/v15/analytics/:eventType',
  ({request}) =>
    HttpResponse.json({
      visitId: crypto.randomUUID(),
      visitorId: new URL(request.url).searchParams.get('visitor') ?? crypto.randomUUID(),
    })
);

export const test = base.extend<Fixtures>({
  network: [
    async ({context}, use) => {
      const network = defineNetworkFixture({
        context,
        handlers: [...searchApi.handlers, ...commerceApi.handlers, usageAnalyticsHandler],
      });
      await network.enable();
      await use(network);
      await network.disable();
    },
    {auto: true},
  ],
});

export {expect};
