import type {AnalyticsClientSendEventHook} from 'coveo.analytics';
import {describe, expectTypeOf, it} from 'vitest';
import type {UpdateAnalyticsConfigurationPayload as CommerceUpdateAnalyticsConfigurationPayload} from '../features/commerce/configuration/configuration-actions.js';
import {
  type SharedAnalyticsConfigurationPayload,
  type UpdateAnalyticsConfigurationActionCreatorPayload,
  updateAnalyticsConfiguration,
} from '../features/configuration/configuration-actions.js';
import type {CoveoFramework} from '../utils/version.js';
import type {CaseAssistEngineConfiguration} from './case-assist-engine/case-assist-engine-configuration.js';
import type {CommerceEngineConfiguration} from './commerce-engine/commerce-engine-configuration.js';
import type {SharedAnalytics} from './engine-configuration.js';
import type {InsightEngineConfiguration} from './insight-engine/insight-engine-configuration.js';
import type {RecommendationEngineConfiguration} from './recommendation-engine/recommendation-engine-configuration.js';
import type {SearchEngineConfiguration} from './search-engine/search-engine-configuration.js';

type Modes = {
  none: {};
  next: {analyticsMode: 'next'};
  legacy: {analyticsMode: 'legacy'};
};

type AcceptedModes<Target, Options> = {
  [Mode in keyof Modes]: Options & Modes[Mode] extends Target ? Mode : never;
}[keyof Modes];

type EngineAnalytics = {
  search: NonNullable<SearchEngineConfiguration['analytics']>;
  recommendation: NonNullable<RecommendationEngineConfiguration['analytics']>;
  insight: NonNullable<InsightEngineConfiguration['analytics']>;
  caseAssist: NonNullable<CaseAssistEngineConfiguration['analytics']>;
};

type LegacyOnlyOptions = {
  analyticsClientMiddleware: {analyticsClientMiddleware: AnalyticsClientSendEventHook};
  anonymous: {anonymous: boolean};
  disableBrowserPrivacySignals: {disableBrowserPrivacySignals: boolean};
};

type CommerceAnalyticsOptions<TrackingId> = {
  enabled?: boolean;
  proxyBaseUrl?: string;
  source?: Partial<Record<CoveoFramework, string>>;
  trackingId: TrackingId;
};

const engineConfiguration = {organizationId: 'org', accessToken: 'token'};

describe('engine analytics configuration', () => {
  it('accepts each Coveo UA-only option from a variable only with analyticsMode legacy', () => {
    expectTypeOf<{
      [Engine in keyof EngineAnalytics]: {
        [Option in keyof LegacyOnlyOptions]: AcceptedModes<
          EngineAnalytics[Engine],
          LegacyOnlyOptions[Option]
        >;
      };
    }>().toEqualTypeOf<{
      [Engine in keyof EngineAnalytics]: {[Option in keyof LegacyOnlyOptions]: 'legacy'};
    }>();
  });

  it('accepts every shared option in every mode', () => {
    expectTypeOf<{
      [Engine in keyof EngineAnalytics]: AcceptedModes<
        EngineAnalytics[Engine],
        Required<SharedAnalytics>
      >;
    }>().toEqualTypeOf<{[Engine in keyof EngineAnalytics]: keyof Modes}>();
  });

  it('reports a Coveo UA-only option in an object literal without analyticsMode legacy', () => {
    const withoutMode: SearchEngineConfiguration = {
      ...engineConfiguration,
      // @ts-expect-error anonymous requires analyticsMode: 'legacy'
      analytics: {anonymous: true},
    };
    const withNextMode: SearchEngineConfiguration = {
      ...engineConfiguration,
      // @ts-expect-error anonymous requires analyticsMode: 'legacy'
      analytics: {analyticsMode: 'next', anonymous: true},
    };
    const withLegacyMode: SearchEngineConfiguration = {
      ...engineConfiguration,
      analytics: {analyticsMode: 'legacy', anonymous: true},
    };
    expectTypeOf([withoutMode, withNextMode, withLegacyMode]).toBeArray();
  });

  it('keeps the commerce engine analytics configuration unchanged', () => {
    expectTypeOf<CommerceEngineConfiguration['analytics']>().branded.toEqualTypeOf<
      CommerceAnalyticsOptions<string>
    >();
    expectTypeOf<CommerceUpdateAnalyticsConfigurationPayload>().toEqualTypeOf<
      Partial<CommerceAnalyticsOptions<string>>
    >();
  });
});

describe('#updateAnalyticsConfiguration', () => {
  it('accepts anonymous from a variable only with analyticsMode legacy, and shared options in every mode', () => {
    expectTypeOf<{
      anonymous: AcceptedModes<
        UpdateAnalyticsConfigurationActionCreatorPayload,
        {anonymous: boolean}
      >;
      shared: AcceptedModes<
        UpdateAnalyticsConfigurationActionCreatorPayload,
        Required<SharedAnalyticsConfigurationPayload>
      >;
    }>().toEqualTypeOf<{anonymous: 'legacy'; shared: keyof Modes}>();
  });

  it('reports anonymous in an object literal without analyticsMode legacy', () => {
    // @ts-expect-error anonymous requires analyticsMode: 'legacy'
    updateAnalyticsConfiguration({anonymous: true});
    // @ts-expect-error anonymous requires analyticsMode: 'legacy'
    updateAnalyticsConfiguration({analyticsMode: 'next', anonymous: true});
    updateAnalyticsConfiguration({analyticsMode: 'legacy', anonymous: true});
  });
});
