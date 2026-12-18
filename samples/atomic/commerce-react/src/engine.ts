import {
  buildCommerceEngine,
  type CommerceEngine,
  getSampleCommerceEngineConfiguration,
} from '@coveo/headless/commerce';
import {useEffect, useState} from 'react';

/**
 * Builds a commerce engine bound to a given catalog `view` URL, using the
 * public `barca` sample commerce configuration (safe to share). The `view.url`
 * identifies the current page: for a product listing it selects which listing
 * to load; for search it identifies the commerce-search page.
 */
export async function buildEngine(viewUrl: string) {
  const {context, ...rest} = await getSampleCommerceEngineConfiguration();
  return buildCommerceEngine({
    configuration: {
      ...rest,
      context: {
        ...context,
        view: {url: viewUrl},
      },
    },
  });
}

/**
 * Returns the engine for a given catalog `view` URL, or `undefined` until the
 * sample configuration has been fetched.
 */
export function useEngine(viewUrl: string) {
  const [engine, setEngine] = useState<CommerceEngine>();

  useEffect(() => {
    let ignore = false;
    buildEngine(viewUrl).then((builtEngine) => {
      if (!ignore) {
        setEngine(builtEngine);
      }
    });
    return () => {
      ignore = true;
    };
  }, [viewUrl]);

  return engine;
}
