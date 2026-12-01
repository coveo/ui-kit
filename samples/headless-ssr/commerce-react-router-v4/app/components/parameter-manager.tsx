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
  // The URL of the browser, in its serialized form, when this component last looked at it.
  const lastUrl = useRef<string | null>(null);
  // The URL this component navigated to, until the browser is there.
  const expectedUrl = useRef<string | null>(null);

  // Sync the `q` parameter with recent queries in localStorage
  usePersistQuery(searchParams.get('q'));

  // Runs again after each navigation (`searchParams`) and each change in Headless (`state.parameters`).
  useEffect(() => {
    if (methods === undefined) {
      return;
    }

    // The URL comes from the browser rather than from `searchParams`: React Router renders a
    // navigation as a transition, so a change in Headless can render before the URL it navigated to.
    const location = new URL(window.location.href);
    const urlParameters = deserialize(location.searchParams);
    const url = serialize(urlParameters, location);
    const headlessUrl = serialize(state.parameters, location);

    if (url !== lastUrl.current) {
      lastUrl.current = url;
      const isOwnNavigation = url === expectedUrl.current;
      expectedUrl.current = null;
      if (!isOwnNavigation && url !== headlessUrl) {
        // The visitor changed the URL, for example with the back button: Headless follows it.
        methods.synchronize(urlParameters);
        return;
      }
    }

    if (headlessUrl !== (expectedUrl.current ?? url)) {
      // Headless changed, for example after a facet selection: the URL follows it.
      expectedUrl.current = headlessUrl;
      const {pathname, search} = new URL(headlessUrl);
      navigate(`${pathname}${search}`, {preventScrollReset: true});
    }
  }, [methods, navigate, searchParams, state.parameters]);

  return null;
}
