import type {UnknownAction} from '@reduxjs/toolkit';
import type {CoreEngine} from '@coveo/headless';
import type {CoreEngineNext} from '@coveo/headless/commerce';
import type {Controller} from '@coveo/headless';
import {clone, mapObject} from '../common/utils.js';
import type {BuildConfig} from './types/build.js';
import type {ControllerDefinitionsMap} from './types/controller-definition.js';
import type {InferControllersMapFromDefinition} from './types/controller-inference.js';
import type {SearchControllerDefinitionsMap} from './types/engine.js';
import type {SearchStaticState} from './types/fetch-static-state.js';

/**
 * Builds every controller of the definition with the page facts of the request.
 */
export function buildControllerDefinitions<
  TControllerDefinitionsMap extends ControllerDefinitionsMap<
    CoreEngine | CoreEngineNext,
    Controller
  >,
  TEngine extends CoreEngine | CoreEngineNext,
>({
  definitionsMap,
  engine,
  buildConfig,
}: {
  definitionsMap: TControllerDefinitionsMap;
  engine: TEngine;
  buildConfig: BuildConfig;
}): InferControllersMapFromDefinition<TControllerDefinitionsMap> {
  return mapObject(definitionsMap, (definition) =>
    definition.build(engine, {buildConfig})
  ) as InferControllersMapFromDefinition<TControllerDefinitionsMap>;
}

export function createStaticState<TControllerDefinitions extends SearchControllerDefinitionsMap>({
  searchActions,
  controllers,
}: {
  searchActions: UnknownAction[];
  controllers: Record<string, Controller>;
}) {
  return {
    controllers: mapObject(controllers, (controller) => ({
      state: clone(controller.state),
    })) as SearchStaticState<TControllerDefinitions>['controllers'],
    searchActions: clone(searchActions),
  };
}
