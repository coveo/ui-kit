import {buildSearchEngine, getSampleSearchEngineConfiguration} from '@coveo/headless';

/**
 * A single shared search engine for the app. It uses the Coveo sample
 * configuration pointed at the `BarcaKnowledge` search hub (a knowledge-base
 * catalog of robotics support articles). It is set by `initEngine`, which
 * `main.js` awaits before it loads the components.
 */
export let engine;

export async function initEngine() {
  engine = buildSearchEngine({
    configuration: {
      ...(await getSampleSearchEngineConfiguration()),
      search: {
        searchHub: 'BarcaKnowledge',
      },
    },
  });
}
