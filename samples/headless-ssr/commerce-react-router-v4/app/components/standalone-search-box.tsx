import {useEffect, useState} from 'react';
import {useNavigate} from 'react-router';
import {
  useInstantProducts,
  useRecentQueriesList,
  useStandaloneSearchBox,
} from '@/lib/commerce-engine';
import InstantProducts from './instant-product';
import RecentQueries from './recent-queries';

export default function StandaloneSearchBox() {
  const {state, methods} = useStandaloneSearchBox();
  const {state: recentQueriesState} = useRecentQueriesList();
  const {state: instantProductsState, methods: instantProductsController} = useInstantProducts();

  const [isPanelOpen, setIsPanelOpen] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    if (state.redirectTo === '/search') {
      const url = `${state.redirectTo}?q=${encodeURIComponent(state.value)}`;
      navigate(url, {preventScrollReset: true});
      methods?.afterRedirection();
    } else if (state.redirectTo !== '') {
      // This handles query pipeline redirect triggers.
      window.location.assign(state.redirectTo);
    }
  }, [state.redirectTo, state.value, navigate, methods]);

  const onSearchBoxInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    methods?.updateText(e.target.value);
    instantProductsController?.updateQuery(e.target.value);
  };

  // The panel stays open while the focus is anywhere in the search box, its buttons included.
  const onBlur = (e: React.FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget)) {
      setIsPanelOpen(false);
    }
  };

  return (
    <div onFocus={() => setIsPanelOpen(true)} onBlur={onBlur}>
      <input
        type="search"
        aria-label="searchbox"
        placeholder="search"
        value={state.value}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            methods?.submit();
          }
        }}
        onChange={(e) => onSearchBoxInputChange(e)}
      ></input>
      {state.value !== '' && (
        <span>
          <button type="button" onClick={methods?.clear}>
            X
          </button>
        </span>
      )}
      <button type="button" onClick={() => methods?.submit()}>
        Search
      </button>

      {isPanelOpen && (
        // Keeps the focus in the search box when the visitor clicks in the panel: some browsers do not
        // focus a button they click.
        <div onMouseDown={(e) => e.preventDefault()}>
          {recentQueriesState.queries.length > 0 && <RecentQueries />}
          {state.suggestions.length > 0 && (
            <ul>
              Suggestions :
              {state.suggestions.map((suggestion) => (
                <li key={suggestion.rawValue}>
                  <button
                    type="button"
                    onMouseEnter={() => instantProductsController?.updateQuery(suggestion.rawValue)}
                    onClick={() => methods?.selectSuggestion(suggestion.rawValue)}
                    dangerouslySetInnerHTML={{
                      __html: suggestion.highlightedValue,
                    }}
                  ></button>
                </li>
              ))}
            </ul>
          )}
          {instantProductsState.products.length > 0 && <InstantProducts />}
        </div>
      )}
    </div>
  );
}
