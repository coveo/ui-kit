// Related-documents prototype: lets the demo switch the related-document layout and limit from the
// URL, so the same build can render, and measure, both layouts at any document count.
//   ?relatedDocs=list|grouped  the layout (default: list)
//   ?maxLinks=<n>|all          the most documents a list shows (default: the app's own limit)
//   ?profile                   records React Profiler commits in `window.__relatedDocumentsCommits`

export type RelatedDocumentsLayout = 'list' | 'grouped';

export interface RelatedDocumentsPrototypeOptions {
  layout: RelatedDocumentsLayout;
  maxLinks?: number;
  profile: boolean;
}

export function readRelatedDocumentsPrototypeOptions(
  search: string = typeof window === 'undefined' ? '' : window.location.search
): RelatedDocumentsPrototypeOptions {
  const params = new URLSearchParams(search);
  const maxLinks = params.get('maxLinks');
  return {
    layout: params.get('relatedDocs') === 'grouped' ? 'grouped' : 'list',
    maxLinks:
      maxLinks === null ? undefined : maxLinks === 'all' ? Infinity : Number.parseInt(maxLinks, 10),
    profile: params.has('profile'),
  };
}
