import {buildQueryTrigger} from '@coveo/headless/commerce';
import type {QueryTrigger} from '@coveo/headless/commerce';
import type {SearchOnlyControllerDefinition} from '../../types/controller-definitions.js';

export type {QueryTriggerState} from '@coveo/headless/commerce';
export type {QueryTrigger};
export type QueryTriggerDefinition = SearchOnlyControllerDefinition<QueryTrigger>;

/**
 * Defines the `QueryTrigger` controller for the purpose of server-side rendering.
 * @group Definers
 * @returns The `QueryTrigger` controller definition. The search it triggers fills `results` rather
 *  than `products` when the `enableResults` option of the engine definition says so.
 */
export function defineQueryTrigger(): QueryTriggerDefinition {
  return {
    search: true,
    build: (engine, {enableResults}) =>
      buildQueryTrigger(engine, {enableResults: enableResults.search}),
  };
}
