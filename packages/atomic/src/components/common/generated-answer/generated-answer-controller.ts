import type {
  GeneratedAnswer,
  GeneratedAnswerState,
  GeneratedAnswerWithFollowUpsState,
  SearchStatusState,
} from '@coveo/headless';
import type {ReactiveController, ReactiveControllerHost} from 'lit';
import type {AnyBindings} from '@/src/components/common/interface/bindings';
import type {AtomicGeneratedAnswerFeedbackModal} from '../atomic-generated-answer-feedback-modal/atomic-generated-answer-feedback-modal';
import '@/src/components/common/atomic-generated-answer-feedback-modal/atomic-generated-answer-feedback-modal';
import {markdownToPlainText} from './generated-content/markdown-utils';

export interface GeneratedAnswerControllerOptions {
  getGeneratedAnswer: () => GeneratedAnswer | undefined;
  getGeneratedAnswerState: () => Partial<GeneratedAnswerState> | undefined;
  getSearchStatusState: () => Partial<SearchStatusState> | undefined;
  getBindings: () => AnyBindings;
}

/**
 * Reactive controller managing shared logic for generated answer components.
 * Handles modal interactions, feedback, and clipboard operations.
 */
export class GeneratedAnswerController implements ReactiveController {
  private host: ReactiveControllerHost & HTMLElement;
  private modalRef?: AtomicGeneratedAnswerFeedbackModal;
  private options: GeneratedAnswerControllerOptions;

  constructor(
    host: ReactiveControllerHost & HTMLElement,
    options: GeneratedAnswerControllerOptions
  ) {
    this.host = host;
    this.options = options;
    host.addController(this);
  }

  hostConnected(): void {
    // Controller is ready when host connects
  }

  /**
   * Creates and inserts the feedback modal element before the host element.
   */
  public insertFeedbackModal(): void {
    this.modalRef = document.createElement('atomic-generated-answer-feedback-modal');
    const generatedAnswer = this.options.getGeneratedAnswer();
    if (generatedAnswer) {
      this.modalRef.generatedAnswer = generatedAnswer;
    }
    this.host.insertAdjacentElement('beforebegin', this.modalRef);
  }

  /**
   * Generates a status message describing the current state of the generated answer.
   */
  public getGeneratedAnswerStatus(): string {
    const state = this.options.getGeneratedAnswerState();
    const bindings = this.options.getBindings();

    if (!state) {
      return '';
    }

    const isGenerating = !!state.isStreaming;
    const hasNonEmptyAnswer = !!state.answer?.trim();
    const hasError = !!state.error?.message;
    const cannotAnswer = !!state.cannotAnswer;

    if (isGenerating) {
      return bindings.i18n.t('generating-answer');
    }

    if (hasError || cannotAnswer) {
      return bindings.i18n.t('answer-could-not-be-generated');
    }

    if (hasNonEmptyAnswer) {
      const answerGenerated = bindings.i18n.t('answer-generated', {
        answer: markdownToPlainText(state.answer!),
      });
      return `${answerGenerated} ${bindings.i18n.t('generated-answer-disclaimer-announcement')}`;
    }

    return '';
  }

  /**
   * Checks if the current status message should be announced assertively.
   * Error states should interrupt any in-progress announcement (e.g. "Generating answer").
   */
  public isStatusAssertive(): boolean {
    const state = this.options.getGeneratedAnswerState();
    if (!state) return false;
    const isGenerating = !!state.isStreaming;
    const hasError = !!state.error?.message;
    return !isGenerating && hasError;
  }

  /**
   * Checks if there's a retryable error.
   */
  public get hasRetryableError(): boolean {
    const searchState = this.options.getSearchStatusState();
    const answerState = this.options.getGeneratedAnswerState();
    return !searchState?.hasError && !!answerState?.error?.isRetryable;
  }

  /**
   * Checks if no answer has been generated.
   */
  public get hasNoAnswerGenerated(): boolean {
    const {answer, citations} = this.options.getGeneratedAnswerState() ?? {};

    const isAnswerEmpty = !answer?.trim();
    const hasNoCitations = !citations?.length;
    const hasNoRetryableError = !this.hasRetryableError;

    return isAnswerEmpty && hasNoCitations && hasNoRetryableError;
  }

  public get followUpConversationId(): string | undefined {
    return (this.options.getGeneratedAnswerState() as GeneratedAnswerWithFollowUpsState)
      ?.followUpAnswers?.conversationId;
  }

  /**
   * Gets the tooltip text for the copy to clipboard button.
   */
  public getCopyToClipboardTooltip(copied: boolean, copyError: boolean): string {
    const bindings = this.options.getBindings();

    if (copyError) {
      return bindings.i18n.t('failed-to-copy-generated-answer');
    }

    return !copied
      ? bindings.i18n.t('copy-generated-answer')
      : bindings.i18n.t('generated-answer-copied');
  }

  /**
   * Copies the answer text to clipboard and logs the action.
   */
  public async copyToClipboard(
    answer: string,
    onCopySuccess: () => void,
    onCopyError: () => void
  ): Promise<void> {
    try {
      await navigator.clipboard.writeText(answer);
      onCopySuccess();
      this.options.getGeneratedAnswer()?.logCopyToClipboard();
    } catch (error) {
      onCopyError();
      this.options.getBindings().engine.logger.error(`Failed to copy to clipboard: ${error}`);
    }
  }

  /**
   * Handles clicking the show/collapse button.
   */
  public clickOnShowButton(): void {
    const state = this.options.getGeneratedAnswerState();
    const generatedAnswer = this.options.getGeneratedAnswer();

    if (state?.expanded) {
      generatedAnswer?.collapse();
    } else {
      generatedAnswer?.expand();
    }
  }

  /**
   * Handles the dislike action.
   */
  public clickDislike(): void {
    this.setIsAnswerHelpful(false);
    this.options.getGeneratedAnswer()?.dislike();
    this.openFeedbackModal();
  }

  /**
   * Handles the like action.
   */
  public clickLike(): void {
    this.setIsAnswerHelpful(true);
    this.options.getGeneratedAnswer()?.like();
    this.openFeedbackModal();
  }

  /**
   * Sets whether the answer was helpful (for the feedback modal).
   */
  private setIsAnswerHelpful(isHelpful: boolean): void {
    if (this.modalRef) {
      this.modalRef.helpful = isHelpful;
    }
  }

  /**
   * Opens the feedback modal if conditions are met.
   */
  private openFeedbackModal(): void {
    const state = this.options.getGeneratedAnswerState();
    if (this.modalRef && !state?.feedbackSubmitted) {
      this.modalRef.isOpen = true;
    }
  }
}
