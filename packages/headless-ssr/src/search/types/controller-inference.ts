import type {CoreEngine} from '@coveo/headless';
import type {CoreEngineNext} from '@coveo/headless/commerce';
import type {Controller} from '@coveo/headless';
import type {ControllerDefinition, ControllerDefinitionsMap} from './controller-definition.js';

export type InferControllerFromDefinition<
  TDefinition extends ControllerDefinition<CoreEngine | CoreEngineNext, Controller>,
> = TDefinition extends ControllerDefinition<infer _, infer TController> ? TController : never;

export type InferControllersMapFromDefinition<
  TControllers extends ControllerDefinitionsMap<CoreEngine | CoreEngineNext, Controller>,
> = {[K in keyof TControllers]: InferControllerFromDefinition<TControllers[K]>};
