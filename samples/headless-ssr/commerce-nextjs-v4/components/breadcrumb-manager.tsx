'use client';

import type {BreadcrumbManagerState} from '@coveo/headless-react/ssr-commerce-next';
import {useBreadcrumbManager} from '@/lib/commerce-engine';

type FacetBreadcrumbValue =
  BreadcrumbManagerState['facetBreadcrumbs'][number]['values'][number]['value'];

// A breadcrumb's `type` does not narrow the type of its values, so the value's own shape does.
function renderBreadcrumbValue(value: FacetBreadcrumbValue) {
  if ('path' in value) {
    return value.path.join(' > ');
  }
  if ('start' in value) {
    return `${value.start} - ${value.end}`;
  }
  return value.value;
}

export default function BreadcrumbManager() {
  const {state, methods} = useBreadcrumbManager();

  // Only render the breadcrumbs (and "Clear all filters") when filters are applied.
  if (state.facetBreadcrumbs.length === 0) {
    return null;
  }

  return (
    <div className="Breadcrumbs">
      <div>
        <button type="button" onClick={methods?.deselectAll}>
          Clear all filters
        </button>
      </div>
      <ul>
        {state.facetBreadcrumbs.map((facetBreadcrumb) => {
          return (
            <li key={`${facetBreadcrumb.facetId}-breadcrumbs`}>
              {facetBreadcrumb.values.map((value, index) => {
                return (
                  <button
                    type="button"
                    key={`${facetBreadcrumb.facetId}-breadcrumb-${index}`}
                    onClick={() => value.deselect()}
                  >
                    {facetBreadcrumb.facetDisplayName}: {renderBreadcrumbValue(value.value)} X
                  </button>
                );
              })}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
