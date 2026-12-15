import type {SearchEngine} from '@coveo/headless';
import {
  buildRelevanceInspector,
  type RelevanceInspector,
  type RelevanceInspectorProps,
} from '@coveo/headless';
import type {ControllerDefinition} from '../../types/controller-definition.js';

export type {
  DocumentWeights,
  ExecutionReport,
  ExecutionStep,
  QueryRankingExpression,
  QueryRankingExpressionWeights,
  RankingInformation,
  SecurityIdentity,
  TermWeightReport,
  RelevanceInspectorProps,
  RelevanceInspectorInitialState,
  RelevanceInspector,
  RelevanceInspectorState,
  ResultRankingInformation,
  QueryExpressions,
} from '@coveo/headless';

export interface RelevanceInspectorDefinition extends ControllerDefinition<
  SearchEngine,
  RelevanceInspector
> {}

/**
 * Defines a `RelevanceInspector` controller instance.
 * @group Definers
 *
 * @param props - The configurable `RelevanceInspector` properties.
 * @returns The `RelevanceInspector` controller definition.
 * */
export function defineRelevanceInspector(
  props?: RelevanceInspectorProps
): RelevanceInspectorDefinition {
  return {
    build: (engine) => buildRelevanceInspector(engine, props),
  };
}
