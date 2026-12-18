/* oxlint-disable @typescript-eslint/no-explicit-any -- <> */
import type {EngineConfiguration} from '@coveo/headless/insight';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {getAnalyticsConfig} from './analytics-config';
import {buildTestInsightEngineConfiguration} from '@/vitest-utils/testing-helpers/fixtures/headless/sample-engine-configuration';

vi.mock('@/src/global/environment', () => ({
  getAtomicVersion: vi.fn(() => '0.0.0'),
}));

describe('analytics-config', () => {
  const originalReferrer = document.referrer;
  const setReferrer = (value: string) => {
    Object.defineProperty(document, 'referrer', {value, configurable: true});
  };
  const buildConfig = (analytics: EngineConfiguration['analytics']): EngineConfiguration => ({
    ...buildTestInsightEngineConfiguration(),
    analytics,
  });

  afterEach(() => {
    Object.defineProperty(document, 'referrer', {value: originalReferrer});
  });

  describe('#getAnalyticsConfig', () => {
    it.each([{analyticsMode: undefined}, {analyticsMode: 'next' as const}])(
      'should provide the document values and the Atomic version without a middleware when analyticsMode is $analyticsMode',
      ({analyticsMode}) => {
        setReferrer('foo');

        expect(
          getAnalyticsConfig(buildConfig({analyticsMode, trackingId: 'tracking-id'}), false)
        ).toEqual({
          analyticsMode,
          enabled: false,
          trackingId: 'tracking-id',
          documentLocation: document.location.href,
          originLevel3: 'foo',
          source: {'@coveo/atomic': '0.0.0'},
        });
      }
    );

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
