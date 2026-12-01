import type {InferHydratedState, InferStaticState} from '@coveo/headless/ssr-commerce-next';
import type {listingEngineDefinition, searchEngineDefinition} from '../lib/engine-definition.js';

/**
 * The static state of either page, as `fetchStaticState()` returns it. Its
 * `solutionType` tells which engine definition fetched it, so narrowing on it
 * also narrows the controllers.
 */
export type AppStaticState =
  | InferStaticState<typeof searchEngineDefinition>
  | InferStaticState<typeof listingEngineDefinition>;

/**
 * Hydrated controllers available on the client, derived from the engine
 * definitions. The listing page omits the search box; every other concern is
 * shared, so callers narrow with `'searchBox' in controllers`.
 */
export type AppControllers =
  | InferHydratedState<typeof searchEngineDefinition>['controllers']
  | InferHydratedState<typeof listingEngineDefinition>['controllers'];
