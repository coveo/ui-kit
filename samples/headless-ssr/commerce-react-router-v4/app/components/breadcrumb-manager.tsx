import type {BreadcrumbManagerState} from '@coveo/headless-react/ssr-commerce-next';
import {useBreadcrumbManager} from '@/lib/commerce-engine';

type FacetValue = BreadcrumbManagerState['facetBreadcrumbs'][number]['values'][number]['value'];

function formatFacetValue(value: FacetValue) {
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

  return (
    <div>
      <div>
        <button type="button" disabled={!methods} onClick={methods?.deselectAll}>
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
                    // The static state has no `deselect()`: wait for the hydrated controller.
                    disabled={!methods}
                    onClick={() => value.deselect()}
                  >
                    {facetBreadcrumb.facetDisplayName}: {formatFacetValue(value.value)} X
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
