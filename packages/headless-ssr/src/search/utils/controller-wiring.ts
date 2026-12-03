import {RecordValue, Schema, StringValue} from '@coveo/bueno';
import type {BuildConfig} from '../types/build.js';

const searchDefinition = {
  searchParams: new RecordValue({
    options: {required: false},
    values: {q: new StringValue({required: false, emptyAllowed: true})},
  }),
  context: new RecordValue({
    options: {required: false},
  }),
};

export const searchDefinitionSchema = new Schema(searchDefinition);

/**
 * Validates the page facts passed to `fetchStaticState()`.
 */
export function validateBuildConfig(buildConfig: BuildConfig): void {
  searchDefinitionSchema.validate(buildConfig, 'Check the options passed to fetchStaticState().');
}
