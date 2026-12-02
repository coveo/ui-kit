import {buildMockCategoryFacetValue} from '../../../../test/mock-commerce-facet-value.js';
import {toggleSelectCategoryFacetValue} from './category-facet-actions.js';

describe('commerce category facet actions', () => {
  describe('#toggleSelectCategoryFacetValue', () => {
    const facetId = 'ec_category';

    it('has no error when the selection is valid', () => {
      const selection = buildMockCategoryFacetValue({value: 'shoes', path: ['shoes']});

      const action = toggleSelectCategoryFacetValue({facetId, selection});

      expect(action.error).toBeNull();
    });

    it('has no error when the #moreValuesAvailable of the selection is null', () => {
      const selection = buildMockCategoryFacetValue({
        value: 'shoes',
        path: ['shoes'],
        moreValuesAvailable: null as unknown as boolean,
      });

      const action = toggleSelectCategoryFacetValue({facetId, selection});

      expect(action.error).toBeNull();
    });

    it('has no error when the #moreValuesAvailable of a child of the selection is null', () => {
      const child = buildMockCategoryFacetValue({
        value: 'sandals',
        path: ['shoes', 'sandals'],
        moreValuesAvailable: null as unknown as boolean,
      });
      const selection = buildMockCategoryFacetValue({
        value: 'shoes',
        path: ['shoes'],
        children: [child],
      });

      const action = toggleSelectCategoryFacetValue({facetId, selection});

      expect(action.error).toBeNull();
    });

    it('has a schema validation error when the #moreValuesAvailable of the selection is not a boolean', () => {
      const selection = buildMockCategoryFacetValue({
        value: 'shoes',
        path: ['shoes'],
        moreValuesAvailable: 'yes' as unknown as boolean,
      });

      const action = toggleSelectCategoryFacetValue({facetId, selection});

      expect(action.error?.name).toBe('SchemaValidationError');
    });
  });
});
