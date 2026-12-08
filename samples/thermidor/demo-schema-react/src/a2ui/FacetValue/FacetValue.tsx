import {createContext, useContext} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {FacetValuePropsSchema} from '@coveo/thermidor-schema/zod3';
import {HighlightedText} from '../../components/HighlightedText/HighlightedText.js';
import styles from '../RegularFacet/RegularFacet.module.css';

/** How the facet drawing a row presents it: the list it belongs to and the query to highlight. */
export interface FacetValueRowPresentation {
  /** The test id prefix of the row's checkbox: `facet-value` or `facet-search-result`. */
  testIdPrefix: string;
  /** The facet search query the row's label highlights. */
  highlight: string;
}

export const FacetValueRowContext = createContext<FacetValueRowPresentation>({
  testIdPrefix: 'facet-value',
  highlight: '',
});

/**
 * A2-UI component for one row of a regular facet, drawn from the facet's `valueRows` or
 * `searchResultRows` template: every prop is bound to the row's item, and `toggleSelect` is an
 * Action the producer wrote with the row's own `value` as its payload.
 *
 * Toggling writes the shopper's choice into the item's `selection` through the bound prop's setter,
 * which shows it at once, then calls the Action. The producer's answer re-sends the facet's slice,
 * and the session re-applies it when the action fails or is withheld. A facet search result has no
 * `selection` until the shopper picks it.
 */
export const FacetValue = createComponentImplementation(
  {name: 'FacetValue', schema: FacetValuePropsSchema},
  ({props}) => {
    const {testIdPrefix, highlight} = useContext(FacetValueRowContext);
    const {value, numberOfResults} = props;
    if (value === undefined) {
      return null;
    }
    const selected = props.selection === 'selected';
    const toggle = () => {
      props.setSelection(selected ? 'idle' : 'selected');
      void props.toggleSelect?.();
    };

    return (
      <li className={styles.valueItem}>
        <label className={styles.checkboxLabel}>
          <input
            type="checkbox"
            className={styles.checkbox}
            data-testid={`${testIdPrefix}-${value}`}
            checked={selected}
            onChange={toggle}
          />
          <span className={styles.valueLabel}>
            <HighlightedText text={value} query={highlight} />
          </span>
          <span className={styles.valueCount}>({numberOfResults})</span>
        </label>
      </li>
    );
  }
);
