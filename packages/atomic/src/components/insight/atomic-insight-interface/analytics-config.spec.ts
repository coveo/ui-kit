import {describe, expect, it} from 'vitest';
import {getAnalyticsConfig} from './analytics-config';
import {buildTestInsightEngineConfiguration} from '@/vitest-utils/testing-helpers/fixtures/headless/sample-engine-configuration';

describe('#getAnalyticsConfig', () => {
  it('when #analyticsMode is not set, does not add the Atomic analytics middleware', () => {
    const config = getAnalyticsConfig(buildTestInsightEngineConfiguration(), true);

    expect(config.analyticsClientMiddleware).toBeUndefined();
    expect(config.documentLocation).toBe(document.location.href);
  });

  it('when #analyticsMode is legacy, adds the Atomic analytics middleware', () => {
    const config = getAnalyticsConfig(
      {...buildTestInsightEngineConfiguration(), analytics: {analyticsMode: 'legacy'}},
      true
    );

    expect(config.analyticsClientMiddleware).toBeInstanceOf(Function);
  });
});
