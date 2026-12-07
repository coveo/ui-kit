import {test as base, expect} from '@playwright/test';
import {defineNetworkFixture, type NetworkFixture} from '@msw/playwright';
import {MockMachineLearningApi, MockSearchApi} from '@coveo/platform-mock-api';
import {HttpResponse, http} from 'msw';

interface Fixtures {
  network: NetworkFixture;
}

// A stream ID in the search response makes Headless open the generated answer stream.
const searchApi = new MockSearchApi();
searchApi.searchEndpoint.mock((response) => ({
  ...response,
  extendedResults: {
    generativeQuestionAnsweringId: 'fbc64016-5f04-4a47-aad1-0bccaa2c0616',
  },
}));

const machineLearningApi = new MockMachineLearningApi();

// The shared mock does not cover analytics. The events sent at the end of the
// answer stream are acknowledged here, so they never reach the sample organization.
const analyticsHandler = http.post(
  'https://:orgId.analytics.org.coveo.com/rest/organizations/:orgId/events/v1',
  () => new HttpResponse(null, {status: 202})
);

export const test = base.extend<Fixtures>({
  network: [
    async ({context}, use) => {
      const network = defineNetworkFixture({
        context,
        handlers: [...searchApi.handlers, ...machineLearningApi.handlers, analyticsHandler],
      });
      await network.enable();
      await use(network);
      await network.disable();
    },
    {auto: true},
  ],
});

export {expect};
