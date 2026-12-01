import {buildParameterSerializer} from '@coveo/headless-react/ssr-commerce-next';
import {useEffect, useRef} from 'react';
import {useNavigate, useSearchParams} from 'react-router';
import {usePersistQuery} from '@/app/hooks/use-recent-queries';
import {useParameterManager} from '@/lib/commerce-engine';

const {serialize, deserialize} = buildParameterSerializer();

/**
 * Keeps the URL and the search parameters of the page (query, facets, sort, page) in sync.
 *
 * React Router owns the URL. When the URL changes, for example with the back button, Headless takes
 * the parameters of the URL. When the parameters change in Headless, for example when the visitor
 * selects a facet value, this component navigates to the URL that holds them. Neither runs the loader
 * of the page again (see `lib/revalidation.ts`): Headless fetches the products in the browser.
 */
export default function ParameterManager() {
  const {state, methods} = useParameterManager();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  // The URL, in its serialized form, on which the URL and Headless last agreed.
  const syncedUrl = useRef<string | null>(null);

  // Sync the `q` parameter with recent queries in localStorage
  usePersistQuery(searchParams.get('q'));

  useEffect(() => {
    if (methods === undefined) {
      return;
    }

    const location = new URL(window.location.href);
    const urlParameters = deserialize(searchParams);
    const url = serialize(urlParameters, location);
    const headlessUrl = serialize(state.parameters, location);

    if (url === headlessUrl) {
      syncedUrl.current = url;
    } else if (url !== syncedUrl.current) {
      // The URL changed, for example with the back button: Headless follows it.
      syncedUrl.current = url;
      methods.synchronize(urlParameters);
    } else {
      // Headless changed, for example after a facet selection: the URL follows it.
      syncedUrl.current = headlessUrl;
      const {pathname, search} = new URL(headlessUrl);
      navigate(`${pathname}${search}`, {preventScrollReset: true});
    }
  }, [methods, navigate, searchParams, state.parameters]);

  return null;
}
