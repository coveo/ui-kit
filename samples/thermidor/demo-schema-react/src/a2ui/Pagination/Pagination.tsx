import {useRef} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {PaginationPropsSchema} from '@coveo/thermidor-schema/zod3';
import {useSessionBusy} from '../session-request.js';
import {usePageChangeFocus} from '../use-page-change-focus.js';
import styles from './Pagination.module.css';

const NUMBER_OF_PAGES = 5;

/**
 * A2-UI component for the `pagination` controls. A page change writes the page into the component's
 * own state through the bound prop's setter, which shows it at once, and calls the producer's
 * `selectPage` Action, which reads that state: the optimistic page is the payload. The producer's
 * answer re-sends the slice, and a failed action re-applies the producer's last one.
 */
export const Pagination = createComponentImplementation(
  {name: 'Pagination', schema: PaginationPropsSchema},
  ({props}) => {
    const {totalPages} = props;

    const busy = useSessionBusy();
    const navigation = useRef<HTMLElement>(null);
    const markPageChange = usePageChangeFocus(navigation, 'Pagination', 'selectPage');

    // An unresolved `totalPages` would slip past the `<= 1` guard and send a NaN `selectPage`.
    if (props.page === undefined || totalPages === undefined) {
      return null;
    }

    if (totalPages <= 1) {
      return null;
    }

    // The producer can answer with fewer pages than the held one (e.g. a larger page size).
    const page = Math.min(Math.max(props.page, 0), totalPages - 1);

    const firstPage = Math.max(
      0,
      Math.min(page - Math.floor(NUMBER_OF_PAGES / 2), totalPages - NUMBER_OF_PAGES)
    );
    const pages = Array.from(
      {length: Math.min(NUMBER_OF_PAGES, totalPages)},
      (_, i) => firstPage + i
    );

    const handlePageChange = (newPage: number) => {
      // The session sends one gesture at a time, and restores the page of one it withholds; the
      // results get focus only for a change it will send.
      if (!busy) {
        markPageChange();
      }
      props.setPage(newPage);
      void props.selectPage?.();
    };

    return (
      <nav ref={navigation} className={styles.pagination} aria-label="Pagination">
        <button
          className={styles.navButton}
          onClick={() => handlePageChange(page - 1)}
          disabled={page <= 0}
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
              type="button"
            >
              {i + 1}
            </button>
          ))}
        </div>

        <button
          className={styles.navButton}
          onClick={() => handlePageChange(page + 1)}
          disabled={page >= totalPages - 1}
          aria-label="Next page"
          type="button"
        >
          &#8250;
        </button>
      </nav>
    );
  }
);
