import {test as base, expect} from '@playwright/test';
import {defineNetworkFixture, type NetworkFixture} from '@msw/playwright';
import {MockMachineLearningApi, MockSearchApi} from '@coveo/platform-mock-api';
import {HttpResponse, http} from 'msw';

interface Fixtures {
  network: NetworkFixture;
}

const searchApi = new MockSearchApi();
const machineLearningApi = new MockMachineLearningApi();

// The mocked stream always returns the same answer, so only a search with a question
// gets a stream ID, and the page shows no answer when it loads.
searchApi.searchEndpoint.addRequestTransformer((body, response) =>
  (body as {q?: string}).q
    ? {...response, extendedResults: {generativeQuestionAnsweringId: crypto.randomUUID()}}
    : response
);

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
