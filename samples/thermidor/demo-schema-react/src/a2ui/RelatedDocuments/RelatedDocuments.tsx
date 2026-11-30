import type {ProductResearchRelatedDocument} from '@coveo/thermidor-schema';
import {GroupedRelatedDocumentList} from './GroupedRelatedDocumentList.js';
import {RelatedDocumentList} from './RelatedDocumentList.js';
import type {RelatedDocumentsLayout} from './related-documents-prototype.js';

/**
 * Lists related documents in the chosen layout: one row each, or in collapsible groups by
 * `metadata.document_type`.
 */
export function RelatedDocuments({
  documents,
  layout,
  compact = false,
}: {
  documents: ProductResearchRelatedDocument[];
  layout: RelatedDocumentsLayout;
  compact?: boolean;
}) {
  return layout === 'grouped' ? (
    <GroupedRelatedDocumentList documents={documents} compact={compact} />
  ) : (
    <RelatedDocumentList documents={documents} compact={compact} />
  );
}
