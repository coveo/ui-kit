import type {SearchEngine} from '@coveo/headless';
import {buildQuickview, type Quickview, type QuickviewProps} from '@coveo/headless';
import type {ControllerDefinition} from '../../types/controller-definition.js';

export type {
  CoreQuickview,
  CoreQuickviewState,
  QuickviewOptions,
  QuickviewProps,
  QuickviewState,
  Quickview,
} from '@coveo/headless';

export interface QuickviewDefinition extends ControllerDefinition<SearchEngine, Quickview> {}

/**
 * Defines a `Quickview` controller instance.
 * @group Definers
 *
 * @param props - The configurable `Quickview` properties.
 * @returns The `Quickview` controller definition.
 * */
export function defineQuickview(props: QuickviewProps): QuickviewDefinition {
  return {
    build: (engine) => buildQuickview(engine, props),
  };
}
