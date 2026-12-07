import type {FacetValueState} from '../../../facets/facet-api/value.js';
import {
  toggleSelectNumericFacetValue,
  updateManualNumericFacetRange,
  updateNumericFacetValues,
} from '../numeric-facet/numeric-facet-actions.js';
import {toggleSelectFacetValue} from '../regular-facet/regular-facet-actions.js';

describe('commerce facet value state validation', () => {
  const range = {start: 0, end: 10, endInclusive: true};

  const actionBuilders = [
    {
      name: 'toggleSelectFacetValue',
      build: (state: FacetValueState) =>
        toggleSelectFacetValue({
          facetId: 'brand',
          selection: {value: 'acme', state, numberOfResults: 3},
        }),
    },
    {
      name: 'toggleSelectNumericFacetValue',
      build: (state: FacetValueState) =>
        toggleSelectNumericFacetValue({facetId: 'price', selection: {...range, state}}),
    },
    {
      name: 'updateNumericFacetValues',
      build: (state: FacetValueState) =>
        updateNumericFacetValues({facetId: 'price', values: [{...range, state}]}),
    },
    {
      name: 'updateManualNumericFacetRange',
      build: (state: FacetValueState) =>
        updateManualNumericFacetRange({facetId: 'price', ...range, state}),
    },
  ];

  const validationErrorOf = (build: () => object) => {
    try {
      const action = build();
      return 'error' in action ? action.error : null;
    } catch (error) {
      return error;
    }
  };

  it.each(actionBuilders)('#$name rejects the "excluded" state', ({build}) => {
    expect(validationErrorOf(() => build('excluded'))).toMatchObject({
      name: 'SchemaValidationError',
    });
  });

  it.each(actionBuilders)('#$name accepts the "selected" state', ({build}) => {
    expect(validationErrorOf(() => build('selected'))).toBeNull();
  });
});
