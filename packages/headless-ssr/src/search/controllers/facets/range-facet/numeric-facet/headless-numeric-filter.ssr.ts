import type {SearchEngine} from '@coveo/headless';
import {buildNumericFilter, type NumericFilter, type NumericFilterProps} from '@coveo/headless';
import type {ControllerDefinition} from '../../../../types/controller-definition.js';

export type {
  NumericFilter,
  NumericFilterInitialState,
  NumericFilterOptions,
  NumericFilterProps,
  NumericFilterRange,
  NumericFilterState,
} from '@coveo/headless';

export interface NumericFilterDefinition extends ControllerDefinition<
  SearchEngine,
  NumericFilter
> {}

/**
 * Defines a `NumericFilter` controller instance.
 * @group Definers
 *
 * @param props - The configurable `NumericFilter` properties.
 * @returns The `NumericFilter` controller definition.
 * */
export function defineNumericFilter(props: NumericFilterProps): NumericFilterDefinition {
  return {
    build: (engine) => buildNumericFilter(engine, props),
  };
}
