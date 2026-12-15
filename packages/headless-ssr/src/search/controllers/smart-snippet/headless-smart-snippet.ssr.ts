import type {SearchEngine} from '@coveo/headless';
import {buildSmartSnippet, type SmartSnippet, type SmartSnippetProps} from '@coveo/headless';
import type {ControllerDefinition} from '../../types/controller-definition.js';

export type {
  QuestionAnswerDocumentIdentifier,
  SmartSnippet,
  SmartSnippetCore,
  SmartSnippetOptions,
  SmartSnippetProps,
  SmartSnippetState,
} from '@coveo/headless';

export interface SmartSnippetDefinition extends ControllerDefinition<SearchEngine, SmartSnippet> {}

/**
 * Defines a `SmartSnippet` controller instance.
 * @group Definers
 *
 * @param props - The configurable `SmartSnippet` properties.
 * @returns The `SmartSnippet` controller definition.
 * */
export function defineSmartSnippet(props?: SmartSnippetProps): SmartSnippetDefinition {
  return {
    build: (engine) => buildSmartSnippet(engine, props),
  };
}
