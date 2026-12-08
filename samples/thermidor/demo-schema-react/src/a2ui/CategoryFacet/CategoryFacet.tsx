import {useId} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {CategoryFacetPropsSchema} from '@coveo/thermidor-schema/zod3';
import {renderChildList} from '../child-list.js';
import {CategoryFacetValueRowContext} from '../CategoryFacetValue/CategoryFacetValue.js';
import {FacetSearchMoreMatches} from '../FacetSearchMoreMatches/FacetSearchMoreMatches.js';
import {ChevronLeftIcon, SearchIcon} from '../icons/index.js';
import styles from './CategoryFacet.module.css';

const ALL_CATEGORIES_LABEL = 'All Categories';

/**
 * A2-UI component for the `category-facet` (hierarchical). The generic binder resolves the facet
 * state from `CategoryFacetPropsSchema`. The search field is bound to
 * the facet's `inputQuery`: typing writes it and calls `search`, which reads it, and the session
 * collapses typing during a request into one follow-up search. The producer clears the field when it
 * clears the facet's search.
 * Its categories are `CategoryFacetValue` rows, drawn from the template child lists the producer
 * wrote (`ancestryRows`, `childRows`, `searchResultRows`): each row binds to its own item and
 * carries its own `selectPath` Action, so the facet never names a path. It tells a row how to
 * present itself through `CategoryFacetValueRowContext`. The session sends one gesture at a time.
 *
 * Every gesture calls an Action the producer wrote on the node, bound by the binder
 * (`props.showMoreValues()`); a payload field the shopper chooses (the query) is written through
 * its input binding's setter first (`props.setInputQuery(query)`). The component never builds
 * an action, and never reads the deprecated `context`.
 *
 * Invalidation is explicit per gesture: the facet-search gestures (search/clearSearch/
 * showMoreSearchResults) and the show-more/less value pair declare NOTHING (the producer rebuilds
 * only the facet value list), while descending, clearing the selected path and selecting an
 * ancestor rebuild the result set, so each carries `invalidates: ['results']`.
 */
export const CategoryFacet = createComponentImplementation(
  {name: 'CategoryFacet', schema: CategoryFacetPropsSchema},
  ({props, buildChild}) => {
    const labelId = useId();
    const searchInputId = useId();
    const typedQuery = props.inputQuery ?? '';
    const typeSearchQuery = (next: string) => {
      props.setInputQuery(next);
      void props.search?.();
    };
    const clearSearchQuery = () => {
      props.setInputQuery('');
      void props.clearSearch?.();
    };
    const {displayName, facetSearch, canShowMoreValues, canShowLessValues} = props;
    const {ancestry = [], selected} = props.values ?? {};
    const field = props.field ?? '';

    const searchQuery = facetSearch?.query ?? '';
    const searchResults = facetSearch?.results ?? [];
    const isSearchActive = searchQuery.length > 0 || searchResults.length > 0;

    const indentStyle = (level: number) => ({paddingLeft: `calc(${level} * var(--space-4))`});

    return (
      <section
        className={styles.container}
        data-testid={`facet-${props.field}`}
        aria-labelledby={labelId}
      >
        <div className={styles.header}>
          <h3 id={labelId} className={styles.title}>
            {displayName}
          </h3>
        </div>

        <div className={styles.search} role="search">
          <SearchIcon className={styles.searchIcon} />
          <input
            id={searchInputId}
            type="text"
            className={styles.searchInput}
            data-testid={`facet-search-input-${props.field}`}
            value={typedQuery}
            onChange={(event) => typeSearchQuery(event.target.value)}
            placeholder="Search"
            aria-label={`Search ${displayName}`}
          />
          {typedQuery.length > 0 && (
            <button
              type="button"
              className={styles.searchClear}
              onClick={clearSearchQuery}
              aria-label={`Clear ${displayName} search`}
            >
              <span aria-hidden="true">×</span>
            </button>
          )}
        </div>

        {isSearchActive ? (
          <>
            <ul className={styles.values}>
              <CategoryFacetValueRowContext.Provider
                value={{variant: 'searchResult', field, level: 0, highlight: searchQuery}}
              >
                {renderChildList(props.searchResultRows, buildChild)}
              </CategoryFacetValueRowContext.Provider>
            </ul>
            {facetSearch?.canShowMoreResults && (
              <FacetSearchMoreMatches
                query={searchQuery}
                testId={`facet-search-show-more-${props.field}`}
                onShowMore={() => void props.showMoreSearchResults?.()}
              />
            )}
          </>
        ) : (
          <>
            <ul className={styles.values}>
              {selected && (
                <li>
                  <button
                    type="button"
                    className={styles.backLink}
                    style={indentStyle(0)}
                    onClick={() => void props.clearSelectedPath?.()}
                  >
                    <ChevronLeftIcon className={styles.chevron} />
                    <span className={styles.valueLabel}>{ALL_CATEGORIES_LABEL}</span>
                  </button>
                </li>
              )}

              {renderChildList(props.ancestryRows, buildChild, (row, index) => (
                <CategoryFacetValueRowContext.Provider
                  value={{
                    variant: index === ancestry.length - 1 ? 'selected' : 'ancestor',
                    field,
                    level: 0,
                    highlight: '',
                  }}
                >
                  {row}
                </CategoryFacetValueRowContext.Provider>
              ))}

              <CategoryFacetValueRowContext.Provider
                value={{variant: 'child', field, level: selected ? 2 : 0, highlight: ''}}
              >
                {renderChildList(props.childRows, buildChild)}
              </CategoryFacetValueRowContext.Provider>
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
