import {
  buildCommerceEngine,
  type CommerceEngine,
  getSampleCommerceEngineConfiguration,
} from '@coveo/headless/commerce';
import {useEffect, useState} from 'react';

/**
 * Returns a commerce engine built from the sample configuration, or `undefined`
 * until that configuration has been fetched.
 */
export function useSampleCommerceEngine() {
  const [engine, setEngine] = useState<CommerceEngine>();

  useEffect(() => {
    let ignore = false;
    getSampleCommerceEngineConfiguration().then((configuration) => {
      if (!ignore) {
        setEngine(buildCommerceEngine({configuration}));
      }
    });
    return () => {
      ignore = true;
    };
  }, []);

  return engine;
}
