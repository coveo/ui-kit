import {createContext, useContext, useState} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {CategoryFacetValuePropsSchema} from '@coveo/thermidor-schema/zod3';
import {HighlightedText} from '../../components/HighlightedText/HighlightedText.js';
import {ChevronLeftIcon} from '../icons/index.js';
import {useSessionBusy} from '../session-request.js';
import styles from '../CategoryFacet/CategoryFacet.module.css';

const ALL_CATEGORIES_LABEL = 'All Categories';
const PATH_SEPARATOR = '/';
const PATH_ELLIPSIS = '...';
const PATH_MAX_LENGTH = 3;

/**
 * Shortens a path to at most `PATH_MAX_LENGTH` segments by keeping the first segment and the last
 * ones, with an ellipsis in between (mirrors Atomic's `hierarchicalPath` directive).
 */
const ellipsePath = (path: string[]): string[] =>
  path.length <= PATH_MAX_LENGTH
    ? path
    : [path[0], PATH_ELLIPSIS, ...path.slice(-(PATH_MAX_LENGTH - 1))];

/**
 * How the facet drawing a category row presents it: as a link back to an ancestor, as the selected
 * category, as a child to descend into, or as a facet search result.
 */
export interface CategoryFacetValueRowPresentation {
  variant: 'ancestor' | 'selected' | 'child' | 'searchResult';
  /** The facet's field, which names the rows' test ids. */
  field: string;
  /** The indentation level of a child row. */
  level: number;
  /** The facet search query a search result highlights. */
  highlight: string;
}

export const CategoryFacetValueRowContext = createContext<CategoryFacetValueRowPresentation>({
  variant: 'child',
  field: '',
  level: 0,
  highlight: '',
});

const indentStyle = (level: number) => ({paddingLeft: `calc(${level} * var(--space-4))`});

/**
 * A2-UI component for one category of a category facet, drawn from the facet's `ancestryRows`,
 * `childRows` or `searchResultRows` template: every prop is bound to the row's item, and
 * `selectPath` is an Action the producer wrote with the row's own `path` as its payload. The facet
 * tells the row how to present itself through `CategoryFacetValueRowContext`.
 *
 * The clicked row shows as pending while the session's request is in flight: the producer's answer
 * draws the new tree, so the row never models the hierarchy.
 */
export const CategoryFacetValue = createComponentImplementation(
  {name: 'CategoryFacetValue', schema: CategoryFacetValuePropsSchema},
  ({props}) => {
    const {variant, field, level, highlight} = useContext(CategoryFacetValueRowContext);
    const busy = useSessionBusy();
    const [clicked, setClicked] = useState(false);
    const {path, value, numberOfResults} = props;
    if (path === undefined || value === undefined) {
      return null;
    }
    const pathKey = path.join('/');
    const pending = busy && clicked;
    const select = () => {
      setClicked(true);
      void props.selectPath?.();
    };

    switch (variant) {
      case 'ancestor':
        return (
          <li>
            <button
              type="button"
              className={styles.backLink}
              style={indentStyle(0)}
              onClick={select}
            >
              <ChevronLeftIcon className={styles.chevron} />
              <span className={styles.valueLabel}>{value}</span>
            </button>
          </li>
        );
      case 'selected':
        return (
          <li>
            <div
              className={styles.selected}
              style={indentStyle(1)}
              aria-current="true"
              data-testid={`facet-category-selected-${field}`}
            >
              <span className={styles.valueLabel}>{value}</span>
              <span className={styles.count}>({numberOfResults})</span>
            </div>
          </li>
        );
      case 'searchResult': {
        const parentPath = path.slice(0, -1);
        const displayedPath = parentPath.length ? ellipsePath(parentPath) : [ALL_CATEGORIES_LABEL];
        const parentLabel = parentPath.length ? parentPath.join(', ') : ALL_CATEGORIES_LABEL;
        return (
          <li>
            <button
              type="button"
              className={`${styles.value} ${styles.searchResult}`}
              data-testid={`facet-search-result-${pathKey}`}
              aria-label={`${value} (${numberOfResults}) under ${parentLabel}`}
              aria-busy={pending || undefined}
              onClick={select}
            >
              <span className={styles.searchResultValue}>
                <span className={styles.valueLabel}>
                  <HighlightedText text={value} query={highlight} />
                </span>
                <span className={styles.count}>({numberOfResults})</span>
              </span>
              <span
                className={styles.searchResultPath}
                data-testid={`facet-search-result-path-${pathKey}`}
              >
                <span>in</span>
                {displayedPath.map((segment, index) => (
                  <span key={`${index}-${segment}`} className={styles.searchResultPathSegment}>
                    {index > 0 && <span aria-hidden="true">{PATH_SEPARATOR}</span>}
                    <span className={styles.valueLabel}>{segment}</span>
                  </span>
                ))}
              </span>
            </button>
          </li>
        );
      }
      default:
        return (
          <li>
            <button
              type="button"
              className={styles.value}
              style={indentStyle(level)}
              aria-busy={pending || undefined}
              onClick={select}
            >
              <span className={styles.valueLabel}>{value}</span>
              <span className={styles.count}>({numberOfResults})</span>
            </button>
          </li>
        );
    }
  }
);
