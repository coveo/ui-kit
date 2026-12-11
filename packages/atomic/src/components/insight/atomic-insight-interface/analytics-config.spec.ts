import {getSampleInsightEngineConfiguration} from '@coveo/headless/insight';
import {describe, expect, it} from 'vitest';
import {getAnalyticsConfig} from './analytics-config';

describe('#getAnalyticsConfig', () => {
  it('when #analyticsMode is not set, does not add the Atomic analytics middleware', () => {
    const config = getAnalyticsConfig(getSampleInsightEngineConfiguration(), true);

    expect(config.analyticsClientMiddleware).toBeUndefined();
    expect(config.documentLocation).toBe(document.location.href);
  });

  it('when #analyticsMode is legacy, adds the Atomic analytics middleware', () => {
    const config = getAnalyticsConfig(
      {...getSampleInsightEngineConfiguration(), analytics: {analyticsMode: 'legacy'}},
      true
    );

    expect(config.analyticsClientMiddleware).toBeInstanceOf(Function);
  });
});
