import {createContext, useContext, useOptimistic} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {BreadboxValuePropsSchema} from '@coveo/thermidor-schema/zod3';
import {CloseIcon} from '../icons/index.js';
import {useGesture} from '../session-request.js';
import {breadboxValueLabel} from '../Breadbox/breadbox-values.js';
import styles from '../Breadbox/Breadbox.module.css';

/** What the breadbox drawing a chip does before the chip's Action: keep focus in the breadbox. */
export interface BreadboxValueRowPresentation {
  onRemove?: () => void;
}

export const BreadboxValueRowContext = createContext<BreadboxValueRowPresentation>({});

/**
 * A2-UI component for one breadbox chip, drawn from the breadbox's `valueRows` template: every prop
 * is bound to the row's item, and `deselect` is an Action the producer wrote with the item's own
 * `filter` as its context. Removal is optimistic: the chip hides at once, until the producer's
 * answer re-sends the breadbox without it.
 */
export const BreadboxValue = createComponentImplementation(
  {name: 'BreadboxValue', schema: BreadboxValuePropsSchema},
  ({props}) => {
    const {onRemove} = useContext(BreadboxValueRowContext);
    // Keyed by the filter: a row draws whichever chip is at its position, so after the answer the
    // next chip may take this one's place while the removal is still settling.
    const [removed, setRemoved] = useOptimistic<string | null>(null);
    const startGesture = useGesture();
    const {field, displayName, filter} = props;
    const key = JSON.stringify(filter);
    if (removed === key || !field || !displayName || !filter) {
      return null;
    }
    const {label, fullLabel} = breadboxValueLabel(field, filter);
    const title = `${displayName}: ${fullLabel}`;

    return (
      <li>
        <button
          type="button"
          className={styles.breadcrumb}
          title={title}
          aria-label={`Remove filter on ${title}`}
          onClick={() => {
            onRemove?.();
            startGesture(
              () => setRemoved(key),
              () => props.deselect?.()
            );
          }}
        >
          <span className={styles.label}>{displayName}:</span>
          <span className={styles.value}>{label}</span>
          <CloseIcon className={styles.clearIcon} />
        </button>
      </li>
    );
  }
);
