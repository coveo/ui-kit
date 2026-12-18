import {useId, useOptimistic} from 'react';
import {SortPropsSchema, type SortAction, type SortCriterion} from '@coveo/converse-schema/zod3';
import {useGesture, useSessionBusy} from '../session-request.js';
import styles from './Sort.module.css';
import {createSurfaceView} from '../surface-view.js';

// Relevance is built into the Commerce API and carries no label, not even in the merchant's
// configuration: the UI names it, as Atomic does. A field sort is named by its fields'
// displayName, localized by the Commerce API.
function sortLabel(sort: SortCriterion): string {
  if (sort.sortCriteria === 'relevance') {
    return 'Relevance';
  }
  return sort.fields.flatMap(({displayName}) => displayName ?? []).join(', ');
}

/** A2-UI component for the `sort` selector. */
export const Sort = createSurfaceView(
  {name: 'Sort', schema: SortPropsSchema},
  ({props, dispatch}) => {
    const selectId = useId();
    const availableSorts = props.availableSorts ?? [];

    const [appliedSort, addOptimisticSort] = useOptimistic(props.appliedSort);
    const startGesture = useGesture();
    const busy = useSessionBusy();

    const handleSortChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
      const selectedIndex = Number(event.target.value);
      const selected = availableSorts[selectedIndex];
      if (selected) {
        const selectSortAction: SortAction = {
          event: {name: 'selectSort', context: {sort: selected}},
        };
        startGesture(
          () => addOptimisticSort(selected),
          () => dispatch(selectSortAction)
        );
      }
    };

    // The applied sort comes back as the available sort it matches, label included.
    const selectedIndex = appliedSort
      ? availableSorts.findIndex((sort) => JSON.stringify(sort) === JSON.stringify(appliedSort))
      : -1;

    return (
      <div className={styles.container}>
        <label className={styles.label} htmlFor={selectId}>
          <strong>Sort by:</strong>
        </label>
        <select
          id={selectId}
          className={styles.select}
          value={selectedIndex >= 0 ? selectedIndex : 0}
          disabled={busy}
          onChange={handleSortChange}
        >
          {availableSorts.map((sort, index) => (
            <option key={index} value={index}>
              {sortLabel(sort)}
            </option>
          ))}
        </select>
      </div>
    );
  }
);
