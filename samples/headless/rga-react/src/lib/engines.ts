/* lib/engines.ts */
import type {GeneratedAnswer, GeneratedAnswerProps, SearchEngine} from '@coveo/headless';
import {getAnswerGenerator} from './getAnswerGenerator.js';
import {getSearchEngine} from './getSearchEngine.js';

export let headlessEngine: SearchEngine;

export const initHeadlessEngine = async () => {
  headlessEngine = await getSearchEngine();
};

export const answerGenerator = (props?: GeneratedAnswerProps): GeneratedAnswer => {
  return getAnswerGenerator(headlessEngine, props);
};
