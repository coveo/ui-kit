import type {SearchEngine} from '@coveo/headless';
import {buildHistoryManager, type HistoryManager} from '@coveo/headless';
import type {ControllerDefinition} from '../../types/controller-definition.js';

export type {HistoryManager, HistoryManagerState} from '@coveo/headless';

export interface HistoryManagerDefinition extends ControllerDefinition<
  SearchEngine,
  HistoryManager
> {}

/**
 * Defines a `HistoryManager` controller instance.
 * @group Definers
 *
 * @returns The `HistoryManager` controller definition.
 * */
export function defineHistoryManager(): HistoryManagerDefinition {
  return {
    build: (engine) => buildHistoryManager(engine),
  };
}
