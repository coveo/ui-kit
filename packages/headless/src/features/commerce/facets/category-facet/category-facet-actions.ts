import {NumberValue} from '@coveo/bueno';
import {createAction} from '@reduxjs/toolkit';
import {
  requiredNonEmptyString,
  serializeSchemaValidationError,
  validatePayload,
  validatePayloadAndThrow,
} from '../../../../utils/validate-payload.js';
import type {
  ToggleSelectCategoryFacetValueActionCreatorPayload,
  UpdateCategoryFacetNumberOfValuesActionCreatorPayload,
} from '../../../facets/category-facet-set/category-facet-set-actions.js';
import {validateCategoryFacetValue} from '../../../facets/category-facet-set/category-facet-validate-payload.js';
import type {CategoryFacetValue} from '../facet-set/interfaces/response.js';

export type UpdateCategoryFacetNumberOfValuesPayload =
  UpdateCategoryFacetNumberOfValuesActionCreatorPayload;

export const updateCategoryFacetNumberOfValues = createAction(
  'commerce/facets/categoryFacet/updateNumberOfValues',
  (payload: UpdateCategoryFacetNumberOfValuesPayload) =>
    validatePayload(payload, {
      facetId: requiredNonEmptyString,
      numberOfValues: new NumberValue({required: false, min: 1}),
    })
);

export type ToggleSelectCategoryFacetValuePayload = Omit<
  ToggleSelectCategoryFacetValueActionCreatorPayload,
  'retrieveCount' | 'selection'
> & {
  /**
   * The target category facet value.
   */
  selection: CategoryFacetValue;
};

export const toggleSelectCategoryFacetValue = createAction(
  'commerce/facets/categoryFacet/toggleSelectValue',
  (payload: ToggleSelectCategoryFacetValuePayload) => {
    try {
      validatePayloadAndThrow(payload.facetId, requiredNonEmptyString);
      validateCategoryFacetValue(payload.selection, {allowNullMoreValuesAvailable: true});
      return {payload, error: null};
    } catch (error) {
      return {payload, error: serializeSchemaValidationError(error as Error)};
    }
  }
);
