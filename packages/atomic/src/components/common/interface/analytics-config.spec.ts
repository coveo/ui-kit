import type {EngineConfiguration} from '@coveo/headless';
import {describe, expect, it, vi} from 'vitest';
import {getNextAnalyticsConfig} from './analytics-config';
import {buildTestSearchEngineConfiguration} from '@/vitest-utils/testing-helpers/fixtures/headless/sample-engine-configuration';

vi.mock('@/src/global/environment', () => ({
  getAtomicVersion: vi.fn(() => '0.0.0'),
}));

describe('analytics-config', () => {
  describe('#getNextAnalyticsConfig', () => {
    const buildConfig = (analytics: EngineConfiguration['analytics']): EngineConfiguration => ({
      ...buildTestSearchEngineConfiguration(),
      analytics,
    });

    it('should add the Atomic version without changing the given analytics configuration', () => {
      const analytics = {trackingId: 'tracking-id', source: {'@coveo/custom': '1.0.0'}};
      const config = buildConfig(analytics);

      expect(getNextAnalyticsConfig(config, true)).toMatchObject({
        trackingId: 'tracking-id',
        source: {'@coveo/atomic': '0.0.0'},
      });
      expect(analytics).toEqual({trackingId: 'tracking-id', source: {'@coveo/custom': '1.0.0'}});
      expect(config.analytics).toBe(analytics);
    });

    it('should accept a frozen analytics configuration', () => {
      const config = buildConfig(Object.freeze({trackingId: 'tracking-id'}));

      expect(getNextAnalyticsConfig(config, false)).toMatchObject({
        enabled: false,
        trackingId: 'tracking-id',
        source: {'@coveo/atomic': '0.0.0'},
      });
    });
  });
});
