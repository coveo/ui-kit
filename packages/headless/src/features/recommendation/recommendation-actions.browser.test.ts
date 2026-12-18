/**
 * @vitest-environment jsdom
 */

import type {NavigatorContext} from '../../app/navigator-context-provider.js';
import {
  buildRecommendationEngine,
  type RecommendationEngine,
} from '../../app/recommendation-engine/recommendation-engine.js';

import {buildMockRaw} from '../../test/mock-raw.js';
import {buildMockResult} from '../../test/mock-result.js';
import {buildMockSearchResponse} from '../../test/mock-search-response.js';
import {getRecommendations} from './recommendation-actions.js';
import {logRecommendationOpen} from './recommendation-analytics-actions.js';

import {buildSampleRecommendationEngineConfiguration} from '../../app/recommendation-engine/recommendation-engine-configuration.js';
import {testSampleCredentials} from '../../test/sample-credentials.js';
describe('recommendation request and click in a browser', () => {
  const navigatorContext: NavigatorContext = {
    clientId: '11111111-1111-4111-8111-111111111111',
    location: 'https://example.com/custom-location',
    referrer: 'https://example.com/custom-referrer',
    userAgent: 'custom-user-agent',
  };
  let fetchMock: ReturnType<typeof vi.fn>;
  let engine: RecommendationEngine;

  function getSentBodies(urlPart: string) {
    return fetchMock.mock.calls
      .filter(([url]) => String(url).includes(urlPart))
      .map(([, init]) => JSON.parse((init as RequestInit).body as string));
  }

  beforeEach(() => {
    localStorage.clear();
    const recommendation = buildMockResult({
      uniqueId: 'recommendation-1',
      title: 'Recommendation 1',
      uri: 'https://example.com/recommendation-1',
      clickUri: 'https://example.com/recommendation-1',
      raw: buildMockRaw({urihash: 'urihash-1', permanentid: 'permanentid-1'}),
    });
    fetchMock = vi.fn(async (url: string) =>
      url.includes('/events/')
        ? new Response(null, {status: 202})
        : new Response(JSON.stringify(buildMockSearchResponse({results: [recommendation]})), {
            status: 200,
          })
    );
    vi.stubGlobal('fetch', fetchMock);
    engine = buildRecommendationEngine({
      configuration: {
        ...buildSampleRecommendationEngineConfiguration(testSampleCredentials),
        analytics: {analyticsMode: 'next', trackingId: 'some-tracking-id'},
      },
      navigatorContextProvider: () => navigatorContext,
      loggerOptions: {level: 'silent'},
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends the request and the click with the client ID of the custom navigatorContextProvider', async () => {
    await engine.dispatch(getRecommendations());
    const [recommendation] = engine.state.recommendation.recommendations;
    await engine.dispatch(logRecommendationOpen(recommendation));

    const [request] = getSentBodies('/rest/search/v2');
    const [click] = getSentBodies('/events/').flat();
    expect(click.meta.type).toBe('itemClick');
    expect(request.analytics.clientId).toBe(navigatorContext.clientId);
    expect(click.meta.clientId).toBe(navigatorContext.clientId);
  });
});
