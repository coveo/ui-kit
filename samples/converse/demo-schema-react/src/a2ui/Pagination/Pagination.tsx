import {useOptimistic, useRef} from 'react';
import type {PaginationAction} from '@coveo/converse-schema';
import {PaginationPropsSchema} from '@coveo/converse-schema/zod3';
import {useGesture, useSessionBusy} from '../session-request.js';
import {usePageChangeFocus} from '../use-page-change-focus.js';
import styles from './Pagination.module.css';
import {createSurfaceView} from '../surface-view.js';

const NUMBER_OF_PAGES = 5;

/** A2-UI component for the `pagination` controls. */
export const Pagination = createSurfaceView(
  {name: 'Pagination', schema: PaginationPropsSchema},
  ({props, dispatch}) => {
    const {totalPages} = props;

    const [heldPage, addOptimisticPage] = useOptimistic(props.page);
    const startGesture = useGesture();
    const busy = useSessionBusy();
    const navigation = useRef<HTMLElement>(null);
    const markPageChange = usePageChangeFocus(navigation, 'Pagination', 'selectPage');

    // An unresolved `totalPages` would slip past the `<= 1` guard and send a NaN `selectPage`.
    if (heldPage === undefined || totalPages === undefined) {
      return null;
    }

    if (totalPages <= 1) {
      return null;
    }

    // The producer can answer with fewer pages than the held one (e.g. a larger page size).
    const page = Math.min(Math.max(heldPage, 0), totalPages - 1);

    const firstPage = Math.max(
      0,
      Math.min(page - Math.floor(NUMBER_OF_PAGES / 2), totalPages - NUMBER_OF_PAGES)
    );
    const pages = Array.from(
      {length: Math.min(NUMBER_OF_PAGES, totalPages)},
      (_, i) => firstPage + i
    );

    const handlePageChange = (newPage: number) => {
      const selectPageAction: PaginationAction = {
        event: {name: 'selectPage', context: {page: newPage}},
      };
      startGesture(
        () => {
          markPageChange();
          addOptimisticPage(newPage);
        },
        () => dispatch(selectPageAction)
      );
    };

    return (
      <nav ref={navigation} className={styles.pagination} aria-label="Pagination">
        <button
          className={styles.navButton}
          onClick={() => handlePageChange(page - 1)}
          disabled={busy || page <= 0}
          aria-label="Previous page"
          type="button"
        >
          &#8249;
        </button>

        <div className={styles.pages}>
          {pages.map((i) => (
            <button
              key={i}
              className={`${styles.pageButton} ${i === page ? styles.active : ''}`}
              onClick={() => handlePageChange(i)}
              aria-label={`Page ${i + 1}`}
              aria-current={i === page ? 'page' : undefined}
              disabled={busy}
              type="button"
            >
              {i + 1}
            </button>
          ))}
        </div>

        <button
          className={styles.navButton}
          onClick={() => handlePageChange(page + 1)}
          disabled={busy || page >= totalPages - 1}
          aria-label="Next page"
          type="button"
        >
          &#8250;
        </button>
      </nav>
    );
  }
);
