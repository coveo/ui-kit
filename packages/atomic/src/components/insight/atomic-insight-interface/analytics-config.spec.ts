/* oxlint-disable @typescript-eslint/no-explicit-any -- <> */
import {
  type EngineConfiguration,
  getSampleInsightEngineConfiguration,
} from '@coveo/headless/insight';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {getAnalyticsConfig} from './analytics-config';

vi.mock('@/src/global/environment', () => ({
  getAtomicVersion: vi.fn(() => '0.0.0'),
}));

describe('analytics-config', () => {
  const originalReferrer = document.referrer;
  const setReferrer = (value: string) => {
    Object.defineProperty(document, 'referrer', {value, configurable: true});
  };
  const buildConfig = (analytics: EngineConfiguration['analytics']): EngineConfiguration => ({
    ...getSampleInsightEngineConfiguration(),
    analytics,
  });

  afterEach(() => {
    Object.defineProperty(document, 'referrer', {value: originalReferrer});
  });

  describe('#getAnalyticsConfig', () => {
    it('should provide the document values without a middleware or an Atomic version when analyticsMode is not set', () => {
      setReferrer('foo');

      expect(getAnalyticsConfig(buildConfig({trackingId: 'tracking-id'}), true)).toEqual({
        enabled: true,
        trackingId: 'tracking-id',
        documentLocation: document.location.href,
        originLevel3: 'foo',
      });
    });

    it('should provide the document values and the Atomic version when analyticsMode is "next"', () => {
      setReferrer('foo');

      expect(getAnalyticsConfig(buildConfig({analyticsMode: 'next'}), false)).toEqual({
        analyticsMode: 'next',
        enabled: false,
        documentLocation: document.location.href,
        originLevel3: 'foo',
        source: {'@coveo/atomic': '0.0.0'},
      });
    });

    it('should add a middleware that wraps the custom one and adds the Atomic version when analyticsMode is "legacy"', () => {
      const config = getAnalyticsConfig(
        buildConfig({
          analyticsMode: 'legacy',
          analyticsClientMiddleware: (_: string, payload: any) => ({...payload, foo: 'bar'}),
        }),
        true
      );

      expect(config.analyticsClientMiddleware!('an_event', {customData: {}})).toEqual({
        customData: {coveoAtomicVersion: '0.0.0'},
        foo: 'bar',
      });
    });
  });
});
