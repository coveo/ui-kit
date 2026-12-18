/**
 * @vitest-environment jsdom
 *
 * Regression test for a stale `clientId` with a custom `navigatorContextProvider`: a search
 * request carried `analytics.clientId: ""` with `analytics.capture: true`. The relay kept the
 * `clientId` from an earlier provider call, while `capture` came from a new one.
 */
import {getRelayInstanceFromState} from '../../api/analytics/analytics-relay-client.js';
import {interfaceLoad, logInterfaceLoad} from '../../features/analytics/analytics-actions.js';
import {executeSearch} from '../../features/search/search-actions.js';
import type {NavigatorContextProvider} from '../navigator-context-provider.js';
import {buildSearchEngine} from './search-engine.js';

import {buildSampleSearchEngineConfiguration} from './search-engine-configuration.js';
import {testSampleCredentials} from '../../test/sample-credentials.js';
describe('search engine with a custom navigatorContextProvider', () => {
  const visitorId = '11111111-2222-4333-8444-555555555555';
  let visitorCookie: string;
  let fetchMock: ReturnType<typeof vi.fn>;

  function buildProvider(): NavigatorContextProvider {
    return () => ({
      clientId: visitorCookie,
      location: 'https://example.com/search',
      referrer: 'https://example.com/',
      userAgent: 'Mozilla/5.0',
      capture: visitorCookie !== '',
    });
  }

  function buildEngine() {
    const configuration = buildSampleSearchEngineConfiguration(testSampleCredentials);
    configuration.analytics = {...configuration.analytics, enabled: true, analyticsMode: 'next'};
    return buildSearchEngine({configuration, navigatorContextProvider: buildProvider()});
  }

  // Sends a real search request through the engine and returns the body given to `fetch`.
  async function sendSearchRequest(engine: ReturnType<typeof buildEngine>) {
    fetchMock.mockClear();
    await engine.dispatch(executeSearch({legacy: logInterfaceLoad(), next: interfaceLoad()}));

    const searchCalls = fetchMock.mock.calls.filter(([url]) =>
      String(url).includes('/rest/search/v2')
    );
    expect(searchCalls).toHaveLength(1);
    const [, init] = searchCalls[0] as [string, RequestInit];
    return JSON.parse(init.body as string) as {analytics: {clientId: string; capture: boolean}};
  }

  beforeEach(() => {
    getRelayInstanceFromState.clearCache();
    visitorCookie = '';
    const emptySearchResponse = {
      results: [],
      searchUid: 'search-uid',
      totalCount: 0,
      totalCountFiltered: 0,
      duration: 0,
      facets: [],
      questionAnswer: {},
      triggers: [],
    };
    fetchMock = vi.fn(async () => new Response(JSON.stringify(emptySearchResponse)));
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('when the provider has a clientId from the start, sends #analytics.clientId with #analytics.capture true', async () => {
    visitorCookie = visitorId;
    const engine = buildEngine();

    const body = await sendSearchRequest(engine);

    expect(body.analytics.clientId).toBe(visitorId);
    expect(body.analytics.capture).toBe(true);
  });

  it('when the provider clientId changes after the first request, sends the new #analytics.clientId', async () => {
    const engine = buildEngine();

    const first = await sendSearchRequest(engine);
    expect(first.analytics.clientId).toBe('');
    expect(first.analytics.capture).toBe(false);

    visitorCookie = visitorId;
    const second = await sendSearchRequest(engine);

    expect(second.analytics.capture).toBe(true);
    expect(second.analytics.clientId).toBe(visitorId);
  });
});
