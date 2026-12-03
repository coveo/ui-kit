import {createComponentImplementation} from '@a2ui/react';
import {RegularFacetPropsSchema} from '@coveo/thermidor-schema/zod3';
import {renderChildList} from '../child-list.js';
import {FacetSearchMoreMatches} from '../FacetSearchMoreMatches/FacetSearchMoreMatches.js';
import {FacetValueRowContext} from '../FacetValue/FacetValue.js';
import {SearchIcon} from '../icons/index.js';
import styles from './RegularFacet.module.css';

/**
 * A2-UI component for the `regular-facet` (multi-select). The generic binder resolves the facet
 * state from `RegularFacetPropsSchema`. The search field is bound to the facet's `inputQuery`:
 * typing writes it and calls `search`, which reads it, and the session collapses typing during a
 * request into one follow-up search. The producer clears the field when it clears the facet's search.
 *
 * Its values and its facet search results are `FacetValue` rows, drawn from the template child lists
 * the producer wrote (`valueRows`, `searchResultRows`): each row binds to its own item and carries
 * its own `toggleSelect` Action, so the facet never names a value. It tells a row which list it
 * belongs to and what to highlight through `FacetValueRowContext`.
 *
 * Every other gesture calls an Action the producer wrote on the node (`props.showMoreValues()`);
 * a payload field the shopper chooses (the query) is written through its input binding's setter
 * first (`props.setInputQuery(query)`). The component never builds an action, and never reads the
 * deprecated `context`.
 */
export const RegularFacet = createComponentImplementation(
  {name: 'RegularFacet', schema: RegularFacetPropsSchema},
  ({props, buildChild}) => {
    const searchQuery = props.inputQuery ?? '';
    const typeSearchQuery = (next: string) => {
      props.setInputQuery(next);
      void props.search?.();
    };
    const clearSearchQuery = () => {
      props.setInputQuery('');
      void props.clearSearch?.();
    };
    const values = props.values ?? [];
    const clearAll = () => {
      props.setValues(values.map((candidate) => ({...candidate, selection: 'idle' as const})));
      void props.clearAllActiveValues?.();
    };

    const {displayName, hasActiveValues, canShowMoreValues, canShowLessValues} = props;
    const facetSearch = props.facetSearch ?? {query: '', results: [], canShowMoreResults: false};
    const searchResults = facetSearch.results ?? [];
    const showResults = (facetSearch.query ?? '').length > 0 || searchResults.length > 0;

    return (
      <section
        className={styles.container}
        data-testid={`facet-${props.field}`}
        aria-label={displayName}
      >
        <header className={styles.header}>
          <h3 className={styles.title}>{displayName}</h3>
          {hasActiveValues && (
            <button
              type="button"
              className={styles.clearButton}
              onClick={clearAll}
              aria-label={`Clear ${displayName} selections`}
            >
              Clear
            </button>
          )}
        </header>

        <div className={styles.search}>
          <div className={styles.searchField}>
            <SearchIcon className={styles.searchIcon} />
            <input
              type="text"
              className={styles.searchInput}
              data-testid={`facet-search-input-${props.field}`}
              value={searchQuery}
              placeholder="Search"
              aria-label={`Search ${displayName}`}
              onChange={(event) => typeSearchQuery(event.target.value)}
            />
            {showResults && (
              <button
                type="button"
                className={styles.searchClear}
                onClick={clearSearchQuery}
                aria-label={`Clear ${displayName} search`}
              >
                ×
              </button>
            )}
          </div>
        </div>

        {showResults ? (
          <>
            <ul className={styles.valueList}>
              <FacetValueRowContext.Provider
                value={{testIdPrefix: 'facet-search-result', highlight: facetSearch.query ?? ''}}
              >
                {renderChildList(props.searchResultRows, buildChild)}
              </FacetValueRowContext.Provider>
            </ul>
            {facetSearch.canShowMoreResults && (
              <FacetSearchMoreMatches
                query={facetSearch.query ?? ''}
                testId={`facet-search-show-more-${props.field}`}
                onShowMore={() => void props.showMoreSearchResults?.()}
              />
            )}
          </>
        ) : (
          <>
            <ul className={styles.valueList}>
              <FacetValueRowContext.Provider value={{testIdPrefix: 'facet-value', highlight: ''}}>
                {renderChildList(props.valueRows, buildChild)}
              </FacetValueRowContext.Provider>
            </ul>

            {canShowLessValues && (
              <button
                type="button"
                className={styles.showValuesButton}
                data-testid={`facet-show-less-${props.field}`}
                onClick={() => void props.showLessValues?.()}
              >
                - Show less
              </button>
            )}
            {canShowMoreValues && (
              <button
                type="button"
                className={styles.showValuesButton}
                data-testid={`facet-show-more-${props.field}`}
                onClick={() => void props.showMoreValues?.()}
              >
                + Show more
              </button>
            )}
          </>
        )}
      </section>
    );
  }
);
