import {buildSearchEngine, getSampleSearchEngineConfiguration} from '@coveo/headless';

/**
 * Builds the single shared search engine, using the public `searchuisamples` sample
 * credentials pointed at the `BarcaKnowledge` knowledge-base search hub (richer,
 * more relevant results). To use this sample as an MRE, replace the
 * configuration with your own `organizationId`/`accessToken` and hub/pipeline.
 */
export async function buildEngine() {
  return buildSearchEngine({
    configuration: {
      ...(await getSampleSearchEngineConfiguration()),
      search: {
        searchHub: 'BarcaKnowledge',
      },
    },
  });
}
