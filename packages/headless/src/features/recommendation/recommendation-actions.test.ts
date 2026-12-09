import {getVisitorID} from '../../api/analytics/coveo-analytics-utils.js';
import type {NavigatorContext} from '../../app/navigator-context-provider.js';
import type {RecommendationAppState} from '../../state/recommendation-app-state.js';
import {buildMockNavigatorContextProvider} from '../../test/mock-navigator-context-provider.js';
import {createMockRecommendationState} from '../../test/mock-recommendation-state.js';
import {buildRecommendationRequest} from './recommendation-actions.js';

vi.mock('../../api/analytics/coveo-analytics-utils.js', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../api/analytics/coveo-analytics-utils.js')>()),
  getVisitorID: vi.fn(),
}));

describe('#buildRecommendationRequest', () => {
  const coveoAnalyticsVisitorId = 'coveo-analytics-visitor-id';
  const originLevel3 = 'https://example.com/origin-level-3';
  let state: RecommendationAppState;
  let navigatorContext: NavigatorContext;

  const setNavigatorContext = (context?: Partial<NavigatorContext>) => {
    navigatorContext = buildMockNavigatorContextProvider({
      clientId: 'navigator-context-client-id',
      referrer: 'https://example.com/navigator-context-referrer',
      location: 'https://example.com/navigator-context-location',
      userAgent: 'navigator-context-user-agent',
      ...context,
    })();
  };

  beforeEach(() => {
    vi.mocked(getVisitorID).mockResolvedValue(coveoAnalyticsVisitorId);
    state = createMockRecommendationState();
    state.configuration.analytics.originLevel3 = originLevel3;
    setNavigatorContext();
  });

  describe('when the analytics mode is next', () => {
    beforeEach(() => {
      state.configuration.analytics.analyticsMode = 'next';
    });

    it('takes the client ID, referrer and location from the navigator context', async () => {
      const request = await buildRecommendationRequest(state, navigatorContext);

      expect(request.referrer).toBe(navigatorContext.referrer);
      expect(request.analytics).toMatchObject({
        clientId: navigatorContext.clientId,
        documentReferrer: navigatorContext.referrer,
        documentLocation: navigatorContext.location,
        actionCause: 'recommendationInterfaceLoad',
        capture: true,
      });
    });

    it('sets #capture to false when the navigator context sets capture to false', async () => {
      setNavigatorContext({capture: false});

      const request = await buildRecommendationRequest(state, navigatorContext);

      expect(request.analytics?.capture).toBe(false);
    });

    it('sets #capture to false when the navigator context sets capture to true without a client ID', async () => {
      setNavigatorContext({clientId: '', capture: true});

      const request = await buildRecommendationRequest(state, navigatorContext);

      expect(request.analytics?.capture).toBe(false);
    });
  });

  describe('when the analytics mode is legacy', () => {
    beforeEach(() => {
      state.configuration.analytics.analyticsMode = 'legacy';
    });

    it('takes the client ID from coveo.analytics and the referrer from originLevel3', async () => {
      const request = await buildRecommendationRequest(state, navigatorContext);

      expect(request.referrer).toBe(originLevel3);
      expect(request.analytics).toMatchObject({
        clientId: coveoAnalyticsVisitorId,
        documentReferrer: originLevel3,
        capture: false,
      });
      expect(request.analytics?.documentLocation).toBeUndefined();
    });
  });

  it('sends no analytics section when analytics are disabled', async () => {
    state.configuration.analytics.enabled = false;

    const request = await buildRecommendationRequest(state, navigatorContext);

    expect(request.analytics).toBeUndefined();
  });
});
