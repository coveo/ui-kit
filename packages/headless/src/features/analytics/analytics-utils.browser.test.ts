/**
 * @vitest-environment jsdom
 */

import type {NavigatorContext} from '../../app/navigator-context-provider.js';
import {buildSearchEngine, type SearchEngine} from '../../app/search-engine/search-engine.js';
import {makeAnalyticsAction} from './analytics-utils.js';

describe('makeAnalyticsAction in a browser', () => {
  const navigatorContext: NavigatorContext = {
    clientId: '11111111-1111-4111-8111-111111111111',
    location: 'https://example.com/custom-location',
    referrer: 'https://example.com/custom-referrer',
    userAgent: 'custom-user-agent',
  };
  let fetchMock: ReturnType<typeof vi.fn>;
  let engine: SearchEngine;

  function getSentEvents() {
    return fetchMock.mock.calls
      .filter(([url]) => String(url).includes('/events/'))
      .flatMap(([, init]) => JSON.parse((init as RequestInit).body as string));
  }

  beforeEach(() => {
    localStorage.clear();
    fetchMock = vi.fn().mockResolvedValue(new Response(null, {status: 202}));
    vi.stubGlobal('fetch', fetchMock);
    engine = buildSearchEngine({
      configuration: {
        organizationId: 'some-org',
        accessToken: 'some-token',
        analytics: {analyticsMode: 'next', trackingId: 'some-tracking-id'},
      },
      navigatorContextProvider: () => navigatorContext,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('sends next events with the context of the custom navigatorContextProvider', async () => {
    const action = makeAnalyticsAction({
      prefix: 'analytics/test',
      __legacy__getBuilder: () => Promise.resolve(null),
      analyticsType: 'Search.custom',
      analyticsPayloadBuilder: () => ({}),
    });

    await engine.dispatch(action());

    const [event] = getSentEvents();
    expect(event.meta).toMatchObject({
      clientId: navigatorContext.clientId,
      location: navigatorContext.location,
      referrer: navigatorContext.referrer,
      userAgent: navigatorContext.userAgent,
    });
  });
});
