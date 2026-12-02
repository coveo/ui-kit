import {resolve} from 'node:path';
import {test as base, expect} from '@playwright/test';
import {defineNetworkFixture, type NetworkFixture} from '@msw/playwright';
import {MockMachineLearningApi, MockSearchApi} from '@coveo/platform-mock-api';
import {HttpResponse, http} from 'msw';

interface Fixtures {
  network: NetworkFixture;
}

const packages = resolve(import.meta.dirname, '../../../../packages');

// The real API returns a stream ID with every search, and the stream for the empty query that
// the page sends on load generates no answer. The mock's stream always answers, so only a
// submitted question gets a stream ID here.
const searchApi = new MockSearchApi();
searchApi.searchEndpoint.addRequestTransformer((body, response) =>
  (body as {q?: string}).q
    ? {
        ...response,
        extendedResults: {generativeQuestionAnsweringId: 'fbc64016-5f04-4a47-aad1-0bccaa2c0616'},
      }
    : response
);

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
      // The page loads Headless and Atomic from the CDN. Headless, and the Bueno module it
      // imports, come from the workspace builds, so the test runs this branch's code.
      // The page renders no Atomic element, so Atomic's script and theme are answered empty.
      await context.route('https://static.cloud.coveo.com/headless/*/headless.esm.js', (route) =>
        route.fulfill({path: resolve(packages, 'headless/cdn/headless.esm.js')})
      );
      await context.route('https://static.cloud.coveo.com/bueno/*/bueno.esm.js', (route) =>
        route.fulfill({path: resolve(packages, 'bueno/cdn/bueno.esm.js')})
      );
      await context.route('https://static.cloud.coveo.com/atomic/*/atomic.esm.js', (route) =>
        route.fulfill({contentType: 'text/javascript', body: ''})
      );
      await context.route('https://static.cloud.coveo.com/atomic/*/themes/coveo.css', (route) =>
        route.fulfill({contentType: 'text/css', body: ''})
      );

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
