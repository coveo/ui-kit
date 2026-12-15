import {createReducer} from '@reduxjs/toolkit';
import {fetchInterface} from '../insight-interface/insight-interface-actions.js';
import {getInsightConfigurationInitialState} from './insight-configuration-state.js';

export const insightConfigurationReducer = createReducer(
  getInsightConfigurationInitialState(),
  (builder) => {
    builder.addCase(fetchInterface.pending, (state, action) => {
      state.insightId = action.meta.arg?.insightId ?? state.insightId;
    });
  }
);
