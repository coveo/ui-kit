import type {PayloadAction} from '@reduxjs/toolkit';
import type {CommerceEngine} from '../../../../app/commerce-engine/commerce-engine.js';
import {withDeprecationWarning} from '../../../../utils/deprecation.js';
import {commerceFacetSetReducer as commerceFacetSet} from '../facet-set/facet-set-slice.js';
import {
  type ToggleExcludeFacetValuePayload,
  type ToggleSelectFacetValuePayload,
  toggleExcludeFacetValue,
  toggleSelectFacetValue,
} from './regular-facet-actions.js';

export type {ToggleExcludeFacetValuePayload, ToggleSelectFacetValuePayload};

/**
 * The regular facet action creators.
 *
 * @group Actions
 * @category RegularFacet
 */
export interface RegularFacetActionCreators {
  /**
   * Toggles the exclusion of a given regular facet value.
   *
   * @deprecated The Commerce API doesn't support facet value exclusion and rejects any request that contains an
   * excluded value. This action creator has no replacement and will be removed in the next major version.
   *
   * @param payload - The action creator payload.
   * @returns A dispatchable action.
   */
  toggleExcludeFacetValue(
    payload: ToggleExcludeFacetValuePayload
  ): PayloadAction<ToggleExcludeFacetValuePayload>;

  /**
   * Toggles the selection of a given regular facet value.
   *
   * @param payload - The action creator payload.
   * @returns A dispatchable action.
   */
  toggleSelectFacetValue(
    payload: ToggleSelectFacetValuePayload
  ): PayloadAction<ToggleSelectFacetValuePayload>;
}

const exclusionRemovalInstruction =
  "Remove it from your interface: the Commerce API doesn't support facet value exclusion and rejects any request that contains an excluded value.";

/**
 * Loads the commerce facet set reducer and returns the available regular facet action creators.
 *
 * @param engine - The commerce engine.
 * @returns An object holding the regular facet action creators.
 *
 * @group Actions
 * @category RegularFacet
 */
export function loadRegularFacetActions(engine: CommerceEngine): RegularFacetActionCreators {
  engine.addReducers({commerceFacetSet});
  return {
    toggleExcludeFacetValue: withDeprecationWarning(
      engine.logger,
      toggleExcludeFacetValue,
      'The commerce `toggleExcludeFacetValue` action creator',
      exclusionRemovalInstruction
    ),
    toggleSelectFacetValue,
  };
}
