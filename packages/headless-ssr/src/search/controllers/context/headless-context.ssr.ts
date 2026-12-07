import type {SearchEngine} from '@coveo/headless';
import {buildContext, type Context} from '@coveo/headless';
import type {ControllerDefinition} from '../../types/controller-definition.js';

export {
  type Context,
  type ContextInitialState,
  type ContextPayload,
  type ContextProps,
  type ContextState,
  type ContextValue,
} from '@coveo/headless';

export interface ContextDefinition extends ControllerDefinition<SearchEngine, Context> {}

/**
 * Defines the `Context` controller that every search engine definition includes. It is fed by the
 * `context` option of `fetchStaticState()`.
 *
 * @internal
 */
export function defineContext(): ContextDefinition {
  return {
    build: (engine, {buildConfig}) =>
      buildContext(engine, {initialState: {values: buildConfig.context ?? {}}}),
  };
}
