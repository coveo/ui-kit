import {useState} from 'react';
import {useInitializeRecentQueries} from '@/app/hooks/use-recent-queries';
import {useInstantProducts, useRecentQueriesList, useSearchBox} from '@/lib/commerce-engine';
import InstantProducts from './instant-product';
import RecentQueries from './recent-queries';

export default function SearchBox() {
  const {state, methods} = useSearchBox();
  const {state: recentQueriesState, methods: recentQueriesController} = useRecentQueriesList();
  const {state: instantProductsState, methods: instantProductsController} = useInstantProducts();

  const [isPanelOpen, setIsPanelOpen] = useState(false);

  // Sync recent queries from localStorage when the component loads
  useInitializeRecentQueries(recentQueriesController?.updateRecentQueries);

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
          <button
            type="button"
            onClick={() => {
              methods?.clear();
              methods?.submit();
            }}
          >
            X
          </button>
        </span>
      )}
      <button type="button" onClick={methods?.submit}>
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
