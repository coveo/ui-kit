import {useId, useOptimistic, useRef} from 'react';
import type {PageSizeAction} from '@coveo/converse-schema';
import {PageSizePropsSchema} from '@coveo/converse-schema/zod3';
import {useGesture, useSessionBusy} from '../session-request.js';
import {usePageChangeFocus} from '../use-page-change-focus.js';
import styles from './PageSize.module.css';
import {createSurfaceView} from '../surface-view.js';

const DEFAULT_PAGE_SIZE_OPTIONS = [12, 24, 48];

/** A2-UI component for the `page-size` selector. */
export const PageSize = createSurfaceView(
  {name: 'PageSize', schema: PageSizePropsSchema},
  ({props, dispatch}) => {
    const selectId = useId();

    const [pageSize, addOptimisticPageSize] = useOptimistic(props.pageSize);
    const startGesture = useGesture();
    const busy = useSessionBusy();
    const container = useRef<HTMLDivElement>(null);
    const markPageChange = usePageChangeFocus(container, 'PageSize', 'setPageSize');

    // The producer's size must stay selectable while another one is held.
    const currentPageSize = typeof pageSize === 'number' ? pageSize : undefined;
    const backendPageSize = typeof props.pageSize === 'number' ? props.pageSize : undefined;
    const options = [
      ...new Set(
        [...DEFAULT_PAGE_SIZE_OPTIONS, backendPageSize, currentPageSize].filter(
          (size): size is number => size !== undefined
        )
      ),
    ].sort((a, b) => a - b);

    const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
      const newSize = Number(event.target.value);
      const setPageSizeAction: PageSizeAction = {
        event: {name: 'setPageSize', context: {pageSize: newSize}},
      };
      startGesture(
        () => {
          markPageChange();
          addOptimisticPageSize(newSize);
        },
        () => dispatch(setPageSizeAction)
      );
    };

    return (
      <div ref={container} className={styles.container}>
        <label className={styles.label} htmlFor={selectId}>
          <strong>Products per page:</strong>
        </label>
        <select
          id={selectId}
          className={styles.select}
          value={currentPageSize ?? ''}
          disabled={busy}
          onChange={handleChange}
        >
          {options.map((size) => (
            <option key={size} value={size}>
              {size}
            </option>
          ))}
        </select>
      </div>
    );
  }
);
