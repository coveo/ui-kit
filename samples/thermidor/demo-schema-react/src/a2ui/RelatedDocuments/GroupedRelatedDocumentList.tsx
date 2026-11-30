import {useState} from 'react';
import type {ProductResearchRelatedDocument} from '@coveo/thermidor-schema';
import {RelatedDocumentList} from './RelatedDocumentList.js';
import styles from './RelatedDocumentList.module.css';

export const GROUPING_KEY = 'document_type';
export const OTHER_GROUP_LABEL = 'Other';

export interface RelatedDocumentGroup {
  label: string;
  documents: ProductResearchRelatedDocument[];
}

/**
 * Groups documents by their `metadata.document_type`, by convention only: the contract reserves no
 * metadata key. Groups keep the order in which their first document arrived, so the agent's ranking
 * still decides which group comes first; documents without a string type go to a last "Other"
 * group. Documents keep their order inside a group.
 */
export function groupRelatedDocuments(
  documents: readonly ProductResearchRelatedDocument[]
): RelatedDocumentGroup[] {
  const groups = new Map<string, ProductResearchRelatedDocument[]>();
  const other: ProductResearchRelatedDocument[] = [];
  for (const document of documents) {
    const value = document.metadata?.[GROUPING_KEY];
    if (typeof value === 'string' && value.trim() !== '') {
      const group = groups.get(value);
      if (group) {
        group.push(document);
      } else {
        groups.set(value, [document]);
      }
    } else {
      other.push(document);
    }
  }
  const result = [...groups].map(([label, grouped]) => ({label, documents: grouped}));
  return other.length > 0 ? [...result, {label: OTHER_GROUP_LABEL, documents: other}] : result;
}

function RelatedDocumentGroupSection({
  group,
  compact,
}: {
  group: RelatedDocumentGroup;
  compact: boolean;
}) {
  const [open, setOpen] = useState(false);
  // A closed group renders no rows, so collapsed groups cost one summary each.
  return (
    <details
      className={styles.group}
      open={open}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className={styles.groupSummary}>
        <span className={styles.groupLabel}>{group.label}</span>
        <span className={styles.groupCount}>{group.documents.length}</span>
      </summary>
      {open && <RelatedDocumentList documents={group.documents} compact={compact} />}
    </details>
  );
}

/**
 * Lists related documents in collapsible groups, one per `metadata.document_type`, all closed at
 * first. Pass the documents through `visibleDocuments` first.
 */
export function GroupedRelatedDocumentList({
  documents,
  compact = false,
}: {
  documents: ProductResearchRelatedDocument[];
  compact?: boolean;
}) {
  return (
    <div className={compact ? `${styles.groups} ${styles.compactGroups}` : styles.groups}>
      {groupRelatedDocuments(documents).map((group) => (
        <RelatedDocumentGroupSection key={group.label} group={group} compact={compact} />
      ))}
    </div>
  );
}
