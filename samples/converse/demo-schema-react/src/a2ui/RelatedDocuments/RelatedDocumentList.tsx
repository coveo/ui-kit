import type {ProductResearchRelatedDocument} from '@coveo/converse-schema';
import {openHandlers} from '../analytics-actions.js';
import {FileIcon} from '../icons/index.js';
import {safeHref} from '../safe-href.js';
import styles from './RelatedDocumentList.module.css';

export const DEFAULT_MAX_LINKS = 10;

const SIZE_UNITS = ['B', 'kB', 'MB', 'GB'] as const;

/**
 * Formats a size in bytes with a decimal unit and one decimal, e.g. `333.2 kB`; `''` when invalid.
 */
export function formatDocumentSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return '';
  }
  let size = bytes;
  let unit = 0;
  while (unit < SIZE_UNITS.length - 1 && Number(size.toFixed(1)) >= 1000) {
    size /= 1000;
    unit += 1;
  }
  const rounded = unit === 0 ? size : Number(size.toFixed(1));
  return `${rounded} ${SIZE_UNITS[unit]}`;
}

/**
 * Turns a `maxLinks` option into a list length: fractions round down, and `0`, a negative number or
 * `NaN` give `0`. `Infinity` stays as is.
 */
export function toLinkLimit(maxLinks: number): number {
  return Number.isNaN(maxLinks) ? 0 : Math.max(0, Math.floor(maxLinks));
}

/**
 * The documents a list shows, in the order the agent sent them: a document with neither a title nor
 * a link has nothing to show, so it takes no slot.
 */
export function visibleDocuments(
  documents: readonly ProductResearchRelatedDocument[] | undefined,
  linkLimit: number
): ProductResearchRelatedDocument[] {
  return (documents ?? [])
    .filter((document) => document.title || document.clickUri)
    .slice(0, linkLimit);
}

/**
 * Lists related documents one row each: a file icon, the title linking to the document, and the
 * file type and size. Pass the documents through `visibleDocuments` first. `compact` drops the row
 * card and shrinks the row to fit a table cell. `onOpen` is called with a document and the URL its
 * link opens when the shopper opens it; a document drawn as plain text has no link to open.
 */
export function RelatedDocumentList({
  documents,
  compact = false,
  onOpen,
}: {
  documents: ProductResearchRelatedDocument[];
  compact?: boolean;
  onOpen?: (document: ProductResearchRelatedDocument, url: string) => void;
}) {
  return (
    <ul className={compact ? `${styles.documentRows} ${styles.compact}` : styles.documentRows}>
      {documents.map((document, index) => {
        const label = document.title || document.clickUri;
        const href = safeHref(document.clickUri);
        const meta = [
          document.filetype?.toUpperCase(),
          document.size === undefined ? '' : formatDocumentSize(document.size),
        ]
          .filter(Boolean)
          .join(' - ');
        // Documents carry no client-facing id, and the list is static per render.
        return (
          <li key={index} className={styles.documentRow}>
            <FileIcon className={styles.documentIcon} />
            <div className={styles.documentText}>
              {href ? (
                <a
                  className={styles.documentLink}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  {...(onOpen && openHandlers(() => onOpen(document, href)))}
                >
                  {label}
                </a>
              ) : (
                <span className={styles.documentTitle}>{label}</span>
              )}
              {meta && <span className={styles.documentMeta}>{meta}</span>}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
