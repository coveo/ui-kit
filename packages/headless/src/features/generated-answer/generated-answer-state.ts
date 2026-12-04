import type {GeneratedAnswerCitation} from '../../api/generated-answer/generated-answer-event-payload.js';
import type {AnswerApiQueryParams} from '../../features/generated-answer/generated-answer-request.js';
import type {GeneratedContentFormat, GeneratedResponseFormat} from './generated-response-format.js';

type GenerationStepStatus = 'active' | 'completed';
export type GenerationStepName = (typeof GENERATION_STEP_NAMES)[number];
export const GENERATION_STEP_NAMES = ['searching', 'thinking', 'answering'] as const;

export function normalizeGenerationStepName(name: string): GenerationStepName {
  return name.toLowerCase() as GenerationStepName;
}

type GenerationToolCallStatus = 'active' | 'completed';
export type GenerationToolCallType = (typeof GENERATION_TOOL_CALL_TYPES)[number];
export const GENERATION_TOOL_CALL_TYPES = ['search', 'generic'] as const;

export interface GenerationToolCallArgsGeneric {
  raw: string;
}

export interface GenerationToolCallArgsSearch {
  q: string;
}

export interface GenerationToolCall {
  toolCallName: string;
  toolCallId: string;
  startedAt: number;
  finishedAt?: number;
  status: GenerationToolCallStatus;
  type?: GenerationToolCallType;
  toolCallArgs?: GenerationToolCallArgsSearch | GenerationToolCallArgsGeneric;
}

export interface GenerationStep {
  name: GenerationStepName;
  status: GenerationStepStatus;
  startedAt: number;
  finishedAt?: number;
  toolCalls?: Array<GenerationToolCall>;
}

/**
 * Base interface for generated answer structures.
 * Contains core properties shared across different generated answer implementations.
 */
export interface GeneratedAnswerBase {
  /** The unique identifier of the answer returned by the backend. */
  answerId?: string;
  /**
   * Determines if the generated answer is loading.
   */
  isLoading: boolean;
  /**
   * Determines if the generated answer is streaming.
   */
  isStreaming: boolean;
  /**
   * The generated answer.
   */
  answer?: string;
  /**
   * The content format of the generated answer. Possible values are:
   * - `text/plain`
   * - `text/markdown`
   */
  answerContentFormat?: GeneratedContentFormat;
  /**
   * The document snippets retrieved to generate the answer.
   */
  citations: GeneratedAnswerCitation[];
  /**
   * The generated answer error.
   */
  error?: {
    message?: string;
    code?: number;
    isRetryable?: boolean;
    isMaxDurationExceededError?(): boolean;
    isFollowupNotSupportedError?(): boolean;
    isConversationNotFoundError?(): boolean;
    isSseModelNotAvailableError?(): boolean;
    isSseInternalError?(): boolean;
    isSseTurnLimitReachedError?(): boolean;
  };
  /**
   * Whether an answer cannot be generated after a query is executed.
   */
  cannotAnswer: boolean;
  /**
   * Determines if the generated answer is liked, or upvoted by the end user.
   */
  liked: boolean;
  /**
   * Determines if the generated answer is disliked, or downvoted by the end user.
   */
  disliked: boolean;
  /**
   * Determines if the generated answer feedback was submitted.
   */
  feedbackSubmitted: boolean;
  /**
   * The list of steps involved in generating the answer, along with their status and timestamps.
   */
  generationSteps: GenerationStep[];
}

/**
 * A scoped and simplified part of the headless state that is relevant to the `GeneratedAnswer` component.
 *
 * @group Controllers
 * @category GeneratedAnswer
 */
export interface GeneratedAnswerState extends GeneratedAnswerBase {
  id: string;
  /**
   * Determines if the generated answer is visible.
   * @deprecated The generated answer is always shown in v4. Use `expanded` instead to track whether it is shortened.
   */
  isVisible: boolean;
  /**
   * Determines if the generated answer is enabled.
   */
  isEnabled: boolean;
  /**
   * The desired format options for the generated answer.
   */
  responseFormat: GeneratedResponseFormat;
  /**
   * Determines if the feedback modal is currently opened.
   */
  feedbackModalOpen: boolean;
  /**
   * A list of indexed fields to include in the citations returned with the generated answer.
   */
  fieldsToIncludeInCitations: string[];
  /**
   * Whether the answer is expanded.
   */
  expanded: boolean;
  /**
   * The answer configuration unique identifier.
   */
  answerConfigurationId?: string;
  /**
   * The query parameters used for the answer API request cache key
   */
  answerApiQueryParams?: AnswerApiQueryParams;
  /** The current mode of answer generation. */
  answerGenerationMode: 'automatic' | 'manual';
  /**
   * Determines if the answer is generated.
   */
  isAnswerGenerated: boolean;
}

export function getGeneratedAnswerInitialState(): GeneratedAnswerState {
  return {
    id: '',
    isVisible: true,
    isEnabled: true,
    isLoading: false,
    isStreaming: false,
    citations: [],
    liked: false,
    disliked: false,
    responseFormat: {
      contentFormat: ['text/plain'],
    },
    feedbackModalOpen: false,
    feedbackSubmitted: false,
    fieldsToIncludeInCitations: [],
    isAnswerGenerated: false,
    expanded: false,
    cannotAnswer: false,
    answerApiQueryParams: undefined,
    answerId: undefined,
    answerGenerationMode: 'automatic',
    generationSteps: [],
  };
}
