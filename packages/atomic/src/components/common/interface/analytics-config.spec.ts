import type {AnalyticsConfiguration} from '@coveo/headless';
import {describe, expect, it, vi} from 'vitest';
import {getNextAnalyticsConfig} from './analytics-config';

vi.mock('../../../global/environment', () => ({
  getAtomicVersion: () => '3.1.2-pre.abc',
}));

describe('analytics-config', () => {
  describe('#getNextAnalyticsConfig', () => {
    const organizationId = 'org';
    const accessToken = 'token';

    it('should merge the caller analytics options with the Atomic source', () => {
      const config = getNextAnalyticsConfig(
        {
          organizationId,
          accessToken,
          analytics: {analyticsMode: 'next', trackingId: 'tracking'},
        },
        true
      );

      expect(config).toEqual({
        enabled: true,
        documentLocation: document.location.href,
        ...(document.referrer && {originLevel3: document.referrer}),
        analyticsMode: 'next',
        trackingId: 'tracking',
        source: {'@coveo/atomic': '3.1.2'},
      });
    });

    it('should let the Atomic source override a source in the caller analytics options', () => {
      const config = getNextAnalyticsConfig(
        {
          organizationId,
          accessToken,
          analytics: {source: {'@coveo/atomic': '1.0.0'}},
        },
        true
      );

      expect(config.source).toEqual({'@coveo/atomic': '3.1.2'});
    });

    it('should leave the caller analytics options unchanged', () => {
      const analytics: AnalyticsConfiguration = {
        analyticsMode: 'next',
        trackingId: 'tracking',
      };

      getNextAnalyticsConfig({organizationId, accessToken, analytics}, true);

      expect(analytics).toEqual({analyticsMode: 'next', trackingId: 'tracking'});
    });

    it('should accept frozen caller analytics options', () => {
      const analytics = Object.freeze<AnalyticsConfiguration>({
        analyticsMode: 'next',
        trackingId: 'tracking',
      });

      const config = getNextAnalyticsConfig({organizationId, accessToken, analytics}, false);

      expect(config).toMatchObject({
        enabled: false,
        trackingId: 'tracking',
        source: {'@coveo/atomic': '3.1.2'},
      });
    });
  });
});
