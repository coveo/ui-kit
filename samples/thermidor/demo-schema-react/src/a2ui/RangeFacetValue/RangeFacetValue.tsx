import {createContext, useContext} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {RangeFacetValuePropsSchema} from '@coveo/thermidor-schema/zod3';
import styles from '../NumericFacet/NumericFacet.module.css';

/** How the facet drawing a range row formats the row's bounds, and what it does when one toggles. */
export interface RangeFacetValueRowPresentation {
  formatBound: (bound: number | string) => string;
  /** Called before the row's Action, so the facet can reset its own fields (a custom range). */
  onToggle?: () => void;
}

export const RangeFacetValueRowContext = createContext<RangeFacetValueRowPresentation>({
  formatBound: String,
});

/**
 * A2-UI component for one range of a numeric or date facet, drawn from the facet's `valueRows`
 * template: every prop is bound to the row's item, and `toggleSingleSelect` is an Action the
 * producer wrote with the row's own `start` and `end` as its payload. The facet formats the bounds
 * through `RangeFacetValueRowContext`.
 *
 * Toggling writes the shopper's choice into the item's `selection` through the bound prop's setter,
 * which shows it at once, then calls the Action. The producer's answer re-sends the facet's slice,
 * which also clears the ranges a single select deselects. An idle range with no results is hidden.
 */
export const RangeFacetValue = createComponentImplementation(
  {name: 'RangeFacetValue', schema: RangeFacetValuePropsSchema},
  ({props}) => {
    const {formatBound, onToggle} = useContext(RangeFacetValueRowContext);
    const {start, end, numberOfResults = 0} = props;
    const selected = props.selection === 'selected';
    if (start === undefined || end === undefined || (numberOfResults === 0 && !selected)) {
      return null;
    }
    const toggle = () => {
      onToggle?.();
      props.setSelection(selected ? 'idle' : 'selected');
      void props.toggleSingleSelect?.();
    };

    return (
      <li>
        <button
          className={`${styles.value} ${selected ? styles.selected : ''}`}
          type="button"
          aria-pressed={selected}
          onClick={toggle}
        >
          <span className={styles.valueLabel}>
            {formatBound(start)} - {formatBound(end)}
          </span>
          <span className={styles.count}>({numberOfResults})</span>
        </button>
      </li>
    );
  }
);
