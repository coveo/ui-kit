/* oxlint-disable @typescript-eslint/no-explicit-any -- <> */
import {buildSearchEngine, type SearchEngineConfiguration} from '@coveo/headless';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {getAnalyticsConfig} from './analytics-config';
import {createSearchStore} from './store';
import {buildTestSearchEngineConfiguration} from '@/vitest-utils/testing-helpers/fixtures/headless/sample-engine-configuration';

vi.mock('@/src/global/environment', () => ({
  getAtomicVersion: vi.fn(() => '0.0.0'),
}));

describe('analyticsConfig', () => {
  let config: SearchEngineConfiguration;
  let store: ReturnType<typeof createSearchStore>;
  const originalReferrer = document.referrer;
  const setReferrer = (value: string) => {
    Object.defineProperty(document, 'referrer', {value, configurable: true});
  };

  const customAnalyticsClientMiddleware = (_: string, payload: any) => {
    payload.foo = 'bar';
    return payload;
  };

  const getLegacyConfig = (): SearchEngineConfiguration => ({
    ...buildTestSearchEngineConfiguration(),
    analytics: {analyticsMode: 'legacy'},
  });

  const getConfigWithCustomAnalyticsClientMiddleware = () => {
    const config = getLegacyConfig();
    config.analytics = {
      ...config.analytics,
      analyticsClientMiddleware: customAnalyticsClientMiddleware,
    };
    return config;
  };

  describe('when #analyticsMode is not set', () => {
    beforeEach(() => {
      store = createSearchStore();
    });

    it('does not add the Atomic analytics middleware, and keeps the other out of the box values', () => {
      const resultingConfig = getAnalyticsConfig(buildTestSearchEngineConfiguration(), true, store);

      expect(resultingConfig.analyticsClientMiddleware).toBeUndefined();
      expect(resultingConfig.documentLocation).toBe(document.location.href);
      expect(resultingConfig.source?.['@coveo/atomic']).toBe('0.0.0');
    });

    it('keeps the custom analytics middleware as is', () => {
      const resultingConfig = getAnalyticsConfig(
        {
          ...buildTestSearchEngineConfiguration(),
          analytics: {analyticsClientMiddleware: customAnalyticsClientMiddleware},
        },
        true,
        store
      );

      expect(resultingConfig.analyticsClientMiddleware).toBe(customAnalyticsClientMiddleware);
    });

    it('builds a search engine that logs no Coveo UA-only analytics option warning', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const engineConfig = buildTestSearchEngineConfiguration();

      buildSearchEngine({
        configuration: {...engineConfig, analytics: getAnalyticsConfig(engineConfig, true, store)},
      });

      expect(
        warn.mock.calls
          .flat()
          .filter((arg) => JSON.stringify(arg)?.includes('Event Protocol ignores'))
      ).toEqual([]);
      warn.mockRestore();
    });
  });

  describe.each([
    {
      describeName:
        'when #analyticsMode is legacy and there is no custom analyticsClientMiddleware',
      getSearchEngineConfig: getLegacyConfig,
    },
    {
      describeName: 'when #analyticsMode is legacy and there is a custom analyticsClientMiddleware',
      getSearchEngineConfig: getConfigWithCustomAnalyticsClientMiddleware,
    },
  ])('$describeName', ({getSearchEngineConfig}) => {
    beforeEach(() => {
      config = getSearchEngineConfig();
      store = createSearchStore();
    });

    afterEach(() => {
      Object.defineProperty(document, 'referrer', {value: originalReferrer});
    });

    it('should provide out of the box values for analytics config', () => {
      setReferrer('foo');
      const resultingConfig = getAnalyticsConfig(config, true, store);
      expect(resultingConfig.analyticsClientMiddleware).toBeDefined();
      expect(resultingConfig.originLevel3).toBe('foo');
      expect(resultingConfig.source?.['@coveo/atomic']).toBe('0.0.0');
    });

    it('merges provided engine analytics config', () => {
      setReferrer('foo');
      config.analytics = {
        enabled: true,
        originContext: 'something',
        originLevel3: 'bar',
        source: {
          '@coveo/atomic': '3.4.5',
        },
      };
      const resultingConfig = getAnalyticsConfig(config, false, store);
      expect(resultingConfig.enabled).toBe(true);
      expect(resultingConfig.originContext).toBe('something');
      expect(resultingConfig.originLevel3).toBe('bar');
      expect(resultingConfig.source?.['@coveo/atomic']).toBe('0.0.0');
    });

    it('use the existing analytic middleware if available', () => {
      const resultingConfig = getAnalyticsConfig(config, true, store);
      const out = resultingConfig.analyticsClientMiddleware!('an_event', {
        buzz: 'bazz',
      }) as any;

      expect(out.foo).toBe(config.analytics?.analyticsClientMiddleware ? 'bar' : undefined);
    });

    it('augments analytics payload with Atomic version', () => {
      const resultingConfig = getAnalyticsConfig(config, true, store);
      const out = resultingConfig.analyticsClientMiddleware!('an_event', {
        customData: {},
      }) as any;
      expect(out.customData).toHaveProperty('coveoAtomicVersion');
    });

    it('augments analytics payload with facet title, with any type of facet registered to the store', () => {
      const resultingConfig = getAnalyticsConfig(config, true, store);
      (['facets', 'numericFacets', 'dateFacets', 'categoryFacets'] as const).forEach(
        (typeOfFacet) => {
          store.registerFacet(typeOfFacet, {
            facetId: 'some_id',
            label: () => 'This is a label',
            element: document.createElement('div'),
            isHidden: () => false,
          });

          const out = resultingConfig.analyticsClientMiddleware!('an_event', {
            customData: {
              facetId: 'some_id',
              facetTitle: 'some_title',
            },
            facetState: [{title: 'some_title', id: 'some_id'}],
          }) as any;
          expect(out.customData.facetTitle).toBe('This is a label');
          expect(out.facetState[0].title).toBe('This is a label');
        }
      );
    });

    it('does not augment analytics payload with a facet title when a facet is unavailable from the store', () => {
      const result = getAnalyticsConfig(config, true, store);
      const out = result.analyticsClientMiddleware!('an_event', {
        customData: {
          facetId: 'some_id',
          facetTitle: 'some_title',
        },
        facetState: [{title: 'some_title', id: 'some_id'}],
      }) as any;
      expect(out.customData.facetTitle).toBe('some_title');
      expect(out.facetState[0].title).toBe('some_title');
    });
  });
});
