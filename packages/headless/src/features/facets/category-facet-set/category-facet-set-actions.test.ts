import {buildMockCategoryFacetValue} from '../../../test/mock-category-facet-value.js';
import {toggleSelectCategoryFacetValue} from './category-facet-set-actions.js';

describe('category facet set actions', () => {
  describe('#toggleSelectCategoryFacetValue', () => {
    const facetId = 'geographicalhierarchy';
    const retrieveCount = 5;

    it('has no error when the selection is valid', () => {
      const selection = buildMockCategoryFacetValue({value: 'Canada', path: ['Canada']});

      const action = toggleSelectCategoryFacetValue({facetId, selection, retrieveCount});

      expect(action.error).toBeNull();
    });

    it('has a schema validation error when the #moreValuesAvailable of the selection is null', () => {
      const selection = buildMockCategoryFacetValue({
        value: 'Canada',
        path: ['Canada'],
        moreValuesAvailable: null as unknown as boolean,
      });

      const action = toggleSelectCategoryFacetValue({facetId, selection, retrieveCount});

      expect(action.error?.name).toBe('SchemaValidationError');
    });
  });
});
