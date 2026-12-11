/**
 * Facet response builder for the facet manager example page
 * (`exampleQuanticFacetManager.html`), which registers three facets:
 * a `language` facet, a `date` timeframe facet, and an `objecttype` facet.
 */
const facetManagerData = [
  {
    facetId: 'language',
    field: 'language',
    moreValuesAvailable: false,
    values: [{value: 'English', state: 'idle', numberOfResults: 100}],
    indexScore: 0.3,
  },
  {
    facetId: 'date',
    field: 'date',
    moreValuesAvailable: false,
    values: [
      {
        start: 'past-1-week',
        end: 'now',
        endInclusive: false,
        state: 'idle',
        numberOfResults: 10,
      },
      {
        start: 'past-1-month',
        end: 'now',
        endInclusive: false,
        state: 'idle',
        numberOfResults: 20,
      },
      {
        start: 'past-6-month',
        end: 'now',
        endInclusive: false,
        state: 'idle',
        numberOfResults: 30,
      },
      {
        start: 'past-1-year',
        end: 'now',
        endInclusive: false,
        state: 'idle',
        numberOfResults: 40,
      },
    ],
    indexScore: 0.2,
  },
  {
    facetId: 'objecttype',
    field: 'objecttype',
    moreValuesAvailable: false,
    values: [{value: 'People', state: 'idle', numberOfResults: 50}],
    indexScore: 0.1,
  },
];

export const updatedFacetManagerData = facetManagerData.map((facet) => ({
  ...facet,
  values: facet.values.map((value) => ({
    ...value,
    numberOfResults: value.numberOfResults + 100,
  })),
}));

export default facetManagerData;

/**
 * Returns the facet manager data with the facets in the given order, so that
 * the facet manager moves the facets in the DOM when it receives it.
 */
export function reorderFacetManagerData(
  facetIds: string[]
): typeof facetManagerData {
  return facetIds.map((facetId, index) => ({
    ...facetManagerData.find((facet) => facet.facetId === facetId)!,
    indexScore: 1 - index * 0.1,
  }));
}
