import type {PayloadAction} from '@reduxjs/toolkit';
import type {CommerceEngine} from '../../../../app/commerce-engine/commerce-engine.js';
import {withDeprecationWarning} from '../../../../utils/deprecation.js';
import {commerceFacetSetReducer as commerceFacetSet} from '../facet-set/facet-set-slice.js';
import {
  type ToggleExcludeNumericFacetValuePayload,
  type ToggleSelectNumericFacetValuePayload,
  toggleExcludeNumericFacetValue,
  toggleSelectNumericFacetValue,
  type UpdateNumericFacetValuesPayload,
  updateNumericFacetValues,
} from './numeric-facet-actions.js';

export type {
  ToggleExcludeNumericFacetValuePayload,
  ToggleSelectNumericFacetValuePayload,
  UpdateNumericFacetValuesPayload,
};

/**
 * The numeric facet action creators.
 *
 * @group Actions
 * @category NumericFacet
 */
export interface NumericFacetActionCreators {
  /**
   * Toggles the selection state of a given numeric facet value.
   *
   * @param payload - The action creator payload.
   * @returns A dispatchable action.
   */
  toggleSelectNumericFacetValue(
    payload: ToggleSelectNumericFacetValuePayload
  ): PayloadAction<ToggleSelectNumericFacetValuePayload>;

  /**
   * Toggles the exclusion state of a given numeric facet value.
   *
   * @deprecated The Commerce API doesn't support facet value exclusion and rejects any request that contains an
   * excluded value. This action creator has no replacement and will be removed in the next major version.
   *
   * @param payload - The action creator payload.
   * @returns A dispatchable action.
   */
  toggleExcludeNumericFacetValue(
    payload: ToggleExcludeNumericFacetValuePayload
  ): PayloadAction<ToggleExcludeNumericFacetValuePayload>;

  /**
   * Updates all values in a given numeric facet.
   *
   * @param payload - The action creator payload.
   * @returns A dispatchable action.
   */
  updateNumericFacetValues(
    payload: UpdateNumericFacetValuesPayload
  ): PayloadAction<UpdateNumericFacetValuesPayload>;
}

const exclusionRemovalInstruction =
  "Remove it from your interface: the Commerce API doesn't support facet value exclusion and rejects any request that contains an excluded value.";

/**
 * Loads the commerce facet set reducer and returns the available numeric facet action creators.
 *
 * @param engine - The commerce engine.
 * @returns An object holding the numeric facet action creators.
 *
 * @group Actions
 * @category NumericFacet
 */
export function loadNumericFacetActions(engine: CommerceEngine): NumericFacetActionCreators {
  engine.addReducers({commerceFacetSet});
  return {
    toggleSelectNumericFacetValue,
    toggleExcludeNumericFacetValue: withDeprecationWarning(
      engine.logger,
      toggleExcludeNumericFacetValue,
      'The commerce `toggleExcludeNumericFacetValue` action creator',
      exclusionRemovalInstruction
    ),
    updateNumericFacetValues,
  };
}
