import type {FieldSuggestionsOrderSection} from '../../../../state/state-sections.js';
import type {CoreStateNeededForFacetSearch} from './commerce-facet-search-state.js';

const commerceFieldSuggestionNamespace = 'field_suggestion:';

export function getFacetIdWithoutCommerceFieldSuggestionNamespace(facetId: string) {
  return facetId.startsWith(commerceFieldSuggestionNamespace)
    ? facetId.slice(commerceFieldSuggestionNamespace.length)
    : facetId;
}

export function getFacetIdWithCommerceFieldSuggestionNamespace(facetId: string): string {
  return facetId.startsWith(commerceFieldSuggestionNamespace)
    ? facetId
    : `${commerceFieldSuggestionNamespace}${facetId}`;
}

export function getFacetSearchField(
  facetId: string,
  state: CoreStateNeededForFacetSearch & Partial<FieldSuggestionsOrderSection>
): string {
  const facetIdWithoutNamespace = getFacetIdWithoutCommerceFieldSuggestionNamespace(facetId);
  // The Commerce API's facet value search has always read `facetId` as the field name
  // (CCRE-4358), so the ID stands in for the field once the facet has left the state.
  return (
    state.commerceFacetSet[facetIdWithoutNamespace]?.request.field ||
    state.fieldSuggestionsOrder?.find((facet) => facet.facetId === facetIdWithoutNamespace)
      ?.field ||
    facetIdWithoutNamespace
  );
}
