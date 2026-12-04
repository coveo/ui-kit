import {useOptimistic, useRef} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {BreadboxPropsSchema} from '@coveo/thermidor-schema/zod3';
import {renderChildList} from '../child-list.js';
import {BreadboxValueRowContext} from '../BreadboxValue/BreadboxValue.js';
import {useGesture} from '../session-request.js';
import {useRemovalFocus} from '../use-removal-focus.js';
import styles from './Breadbox.module.css';

/**
 * A2-UI component for the `breadbox`, laid out like the Atomic commerce breadbox: a "Filters:"
 * label, one `BreadboxValue` chip per active value, drawn from the `valueRows` template, and a
 * clear-all button. Hidden when no facet is active. Each chip removes itself through its own
 * `deselect` Action; clearing all hides the breadbox at once, until the producer's answer.
 */
export const Breadbox = createComponentImplementation(
  {
    name: 'Breadbox',
    schema: BreadboxPropsSchema,
  },
  ({props, buildChild}) => {
    const [cleared, setCleared] = useOptimistic(false);
    const startGesture = useGesture();
    const section = useRef<HTMLElement>(null);
    const keepFocusAfterRemoving = useRemovalFocus(section, props.valueRows);
    const rows = props.valueRows ?? [];

    if (cleared || rows.length === 0) {
      return null;
    }

    return (
      <section
        ref={section}
        className={styles.container}
        aria-label="Active filters"
        data-layout="full-row"
      >
        <span className={styles.heading}>Filters:</span>
        <ul className={styles.list}>
          {renderChildList(rows, buildChild, (chip, index) => (
            <BreadboxValueRowContext.Provider
              value={{onRemove: () => keepFocusAfterRemoving(index)}}
            >
              {chip}
            </BreadboxValueRowContext.Provider>
          ))}
          <li>
            <button
              type="button"
              className={styles.clearAll}
              aria-label="Clear all filters"
              onClick={() => {
                keepFocusAfterRemoving(rows.length);
                startGesture(
                  () => setCleared(true),
                  () => props.clearAll?.()
                );
              }}
            >
              Clear
            </button>
          </li>
        </ul>
      </section>
    );
  }
);
