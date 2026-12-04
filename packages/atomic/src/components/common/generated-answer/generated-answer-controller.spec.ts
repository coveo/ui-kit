import type {GeneratedAnswer, GeneratedAnswerState} from '@coveo/headless';
import type {ReactiveControllerHost} from 'lit';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import type {AnyBindings} from '@/src/components/common/interface/bindings';
import {type SafeStorage, StorageItems} from '@/src/utils/local-storage-utils';
import {createTestI18n} from '@/vitest-utils/testing-helpers/i18n-utils';
import {
  GeneratedAnswerController,
  type GeneratedAnswerControllerOptions,
} from './generated-answer-controller';

vi.mock('@/src/utils/local-storage-utils');

describe('GeneratedAnswerController', () => {
  let i18n: Awaited<ReturnType<typeof createTestI18n>>;
  let mockHost: ReactiveControllerHost & HTMLElement;
  let mockGeneratedAnswer: GeneratedAnswer;
  let mockBindings: AnyBindings;
  let mockStorage: Partial<SafeStorage>;

  beforeEach(async () => {
    i18n = await createTestI18n();
    mockStorage = {
      getParsedJSON: vi.fn().mockReturnValue({isVisible: true}),
      setJSON: vi.fn(),
    };

    // @ts-expect-error Test fixture with partial mock
    mockGeneratedAnswer = {
      like: vi.fn(),
      dislike: vi.fn(),
      logCopyToClipboard: vi.fn(),
      expand: vi.fn(),
      collapse: vi.fn(),
    };

    mockBindings = {
      i18n,
      engine: {
        // @ts-expect-error Test fixture with partial mock
        logger: {
          error: vi.fn(),
        },
      },
    };

    mockHost = {
      addController: vi.fn(),
      insertAdjacentElement: vi.fn(),
    } as unknown as ReactiveControllerHost & HTMLElement;
  });

  const createController = (options: Partial<GeneratedAnswerControllerOptions> = {}) => {
    const defaultOptions: GeneratedAnswerControllerOptions = {
      withToggle: false,
      getGeneratedAnswer: () => mockGeneratedAnswer,
      getGeneratedAnswerState: () => ({
        isVisible: true,
        isStreaming: false,
        answer: 'Test answer',
        citations: [],
        error: undefined,
        feedbackSubmitted: false,
        expanded: true,
      }),
      getSearchStatusState: () => ({hasError: false}),
      getBindings: () => mockBindings,
      ...options,
    };

    const controller = new GeneratedAnswerController(mockHost, defaultOptions);
    // @ts-expect-error Accessing private property for testing
    controller.storage = mockStorage;
    return controller;
  };

  it('should add itself as a controller to the host', () => {
    createController();

    expect(mockHost.addController).toHaveBeenCalledOnce();
  });

  describe('#readStoredData', () => {
    it('should return isVisible true when withToggle is false', () => {
      mockStorage.getParsedJSON = vi.fn().mockReturnValue({isVisible: false});

      const controller = createController({withToggle: false});

      expect(controller.readStoredData()).toEqual({isVisible: true});
    });

    it('should return stored isVisible value when withToggle is true', () => {
      mockStorage.getParsedJSON = vi.fn().mockReturnValue({isVisible: false});

      const controller = createController({withToggle: true});

      expect(controller.readStoredData()).toEqual({isVisible: false});
    });
  });

  describe('#getGeneratedAnswerStatus', () => {
    it('should return translated key when state is hidden', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({isVisible: false}),
      });

      const result = controller.getGeneratedAnswerStatus();

      expect(result).toBe('Generated answer is hidden');
    });

    it('should return empty string when state is undefined', () => {
      const controller = createController({
        getGeneratedAnswerState: () => undefined,
      });

      expect(controller.getGeneratedAnswerStatus()).toBe('');
    });

    it('should return correct translated key when it is generating', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({
          isVisible: true,
          isStreaming: true,
        }),
      });

      expect(controller.getGeneratedAnswerStatus()).toBe('Generating answer');
    });

    it('should return correct translated key when it has an error', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({
          isVisible: true,
          isStreaming: false,
          error: {message: 'error', code: 500},
        }),
      });

      expect(controller.getGeneratedAnswerStatus()).toBe('Answer could not be generated');
    });

    it('should return the failure status when the completed request cannot produce an answer', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({
          isVisible: true,
          isStreaming: false,
          cannotAnswer: true,
        }),
      });

      expect(controller.getGeneratedAnswerStatus()).toBe('Answer could not be generated');
    });

    it('should return correct translated key with answer when it has answer', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({
          isVisible: true,
          isStreaming: false,
          answer: 'Test answer',
        }),
      });

      expect(controller.getGeneratedAnswerStatus()).toBe(
        'AI-generated answer: Test answer AI-generated content may contain errors. Verify important information.'
      );
    });

    it('should strip markdown syntax from answer before announcing it', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({
          isVisible: true,
          isStreaming: false,
          answer: '**Bold** and *italic* with `code`',
        }),
      });

      expect(controller.getGeneratedAnswerStatus()).toBe(
        'AI-generated answer: Bold and italic with code AI-generated content may contain errors. Verify important information.'
      );
    });

    it('should announce the answer when the error wrapper has no message (Answer API success)', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({
          isVisible: true,
          isStreaming: false,
          answer: 'Test answer',
          error: {message: undefined, code: undefined},
        }),
      });

      expect(controller.getGeneratedAnswerStatus()).toBe(
        'AI-generated answer: Test answer AI-generated content may contain errors. Verify important information.'
      );
    });

    it('should return empty string when the answer only contains whitespace', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({
          isVisible: true,
          isStreaming: false,
          answer: '   ',
        }),
      });

      expect(controller.getGeneratedAnswerStatus()).toBe('');
    });

    it('should return the error message when a partial answer and error are present', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({
          isVisible: true,
          isStreaming: false,
          answer: 'Partial answer',
          error: {message: 'some error', code: 500},
        }),
      });

      expect(controller.getGeneratedAnswerStatus()).toBe('Answer could not be generated');
    });

    describe('when status conditions overlap', () => {
      it('should return the hidden status regardless of error/answer/generating combination', () => {
        const combinations: Array<{
          isStreaming?: boolean;
          answer?: string;
          error?: {message?: string; code?: number};
        }> = [
          {},
          {isStreaming: true},
          {answer: 'Test answer'},
          {error: {message: 'some error', code: 500}},
          {answer: 'Test answer', error: {message: 'some error', code: 500}},
        ];

        for (const combination of combinations) {
          const controller = createController({
            getGeneratedAnswerState: () => ({
              isVisible: false,
              ...combination,
            }),
          });

          expect(controller.getGeneratedAnswerStatus()).toBe('Generated answer is hidden');
        }
      });

      it('should return the generating status regardless of error/answer combination, as long as visible and streaming', () => {
        const combinations: Array<{
          answer?: string;
          error?: {message?: string; code?: number};
        }> = [
          {},
          {answer: 'Test answer'},
          {error: {message: 'some error', code: 500}},
          {answer: 'Test answer', error: {message: 'some error', code: 500}},
        ];

        for (const combination of combinations) {
          const controller = createController({
            getGeneratedAnswerState: () => ({
              isVisible: true,
              isStreaming: true,
              ...combination,
            }),
          });

          expect(controller.getGeneratedAnswerStatus()).toBe('Generating answer');
        }
      });
    });
  });

  describe('#isStatusAssertive', () => {
    it('should return true when there is an error and no answer', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({
          isVisible: true,
          isStreaming: false,
          answer: '',
          error: {message: 'some error', code: 500},
        }),
      });

      expect(controller.isStatusAssertive()).toBe(true);
    });

    it('should return false when streaming (error may be stale)', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({
          isVisible: true,
          isStreaming: true,
          error: {message: 'some error', code: 500},
        }),
      });

      expect(controller.isStatusAssertive()).toBe(false);
    });

    it('should return true when a partial answer is present alongside error', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({
          isVisible: true,
          isStreaming: false,
          answer: 'Test answer',
          error: {message: 'some error', code: 500},
        }),
      });

      expect(controller.isStatusAssertive()).toBe(true);
    });

    it('should return false when hidden', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({
          isVisible: false,
          error: {message: 'some error', code: 500},
        }),
      });

      expect(controller.isStatusAssertive()).toBe(false);
    });

    it('should return false when no error', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({
          isVisible: true,
          isStreaming: false,
          answer: 'Test answer',
        }),
      });

      expect(controller.isStatusAssertive()).toBe(false);
    });

    it('should return false when state is undefined', () => {
      const controller = createController({
        getGeneratedAnswerState: () => undefined,
      });

      expect(controller.isStatusAssertive()).toBe(false);
    });
  });

  describe('#hasRetryableError', () => {
    it('should return true when answer has retryable error and search has no error', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({
          error: {isRetryable: true},
        }),
        getSearchStatusState: () => ({hasError: false}),
      });

      expect(controller.hasRetryableError).toBe(true);
    });

    it('should return false when search has error', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({
          error: {isRetryable: true},
        }),
        getSearchStatusState: () => ({hasError: true}),
      });

      expect(controller.hasRetryableError).toBe(false);
    });
  });

  describe('#isAwaitingAnswer', () => {
    const createPendingController = (state: Partial<GeneratedAnswerState>) =>
      createController({
        getGeneratedAnswerState: () => ({
          answer: undefined,
          citations: [],
          isLoading: false,
          isStreaming: false,
          ...state,
        }),
      });

    it('should return true while loading with no answer', () => {
      expect(createPendingController({isLoading: true}).isAwaitingAnswer).toBe(true);
    });

    it('should return true while streaming with no answer', () => {
      expect(createPendingController({isStreaming: true}).isAwaitingAnswer).toBe(true);
    });

    it('should return true while streaming a blank answer', () => {
      expect(createPendingController({isStreaming: true, answer: '  '}).isAwaitingAnswer).toBe(
        true
      );
    });

    it('should return false when no generation is ongoing', () => {
      expect(createPendingController({}).isAwaitingAnswer).toBe(false);
    });

    it('should return false once the answer has text', () => {
      expect(createPendingController({isStreaming: true, answer: 'Text'}).isAwaitingAnswer).toBe(
        false
      );
    });

    it('should return false once citations have arrived', () => {
      expect(
        createPendingController({
          isStreaming: true,
          citations: [{id: '1', title: 'A', uri: 'https://a', permanentid: '1'}],
        }).isAwaitingAnswer
      ).toBe(false);
    });

    it('should return false when the answer cannot be generated', () => {
      expect(
        createPendingController({isStreaming: true, cannotAnswer: true}).isAwaitingAnswer
      ).toBe(false);
    });

    it('should return true when the error carries no message', () => {
      expect(createPendingController({isLoading: true, error: {}}).isAwaitingAnswer).toBe(true);
    });

    it('should return false when generation failed', () => {
      expect(
        createPendingController({isLoading: true, error: {message: 'error'}}).isAwaitingAnswer
      ).toBe(false);
    });
  });

  describe('#hasNoAnswerGenerated', () => {
    it('should return true when no answer and no citations', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({
          answer: undefined,
          citations: [],
        }),
      });

      expect(controller.hasNoAnswerGenerated).toBe(true);
    });

    it('should return false when answer exists', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({
          answer: 'Test',
        }),
      });

      expect(controller.hasNoAnswerGenerated).toBe(false);
    });

    it('should return true when answer is an empty string', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({
          answer: '',
          citations: [],
        }),
      });

      expect(controller.hasNoAnswerGenerated).toBe(true);
    });

    it('should return true when answer only contains whitespace', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({
          answer: '   ',
          citations: [],
        }),
      });

      expect(controller.hasNoAnswerGenerated).toBe(true);
    });

    it('should return true when the blank answer has a non-retryable error', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({
          answer: '   ',
          citations: [],
          error: {message: 'Internal server error.', code: 500},
        }),
      });

      expect(controller.hasNoAnswerGenerated).toBe(true);
    });

    it('should return true when the blank answer is still streaming', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({
          answer: '   ',
          citations: [],
          isStreaming: true,
        }),
      });

      expect(controller.hasNoAnswerGenerated).toBe(true);
    });
  });

  describe('#copyToClipboard', () => {
    it('should call navigator.clipboard.writeText and logCopyToClipboard on success', async () => {
      const writeTextMock = vi.fn().mockResolvedValue(undefined);
      vi.stubGlobal('navigator', {
        clipboard: {writeText: writeTextMock},
      });
      const onCopySuccess = vi.fn();
      const onCopyError = vi.fn();
      const controller = createController();

      await controller.copyToClipboard('Test answer', onCopySuccess, onCopyError);

      expect(writeTextMock).toHaveBeenCalledWith('Test answer');
      expect(onCopySuccess).toHaveBeenCalled();
      expect(mockGeneratedAnswer.logCopyToClipboard).toHaveBeenCalled();
      expect(onCopyError).not.toHaveBeenCalled();

      vi.unstubAllGlobals();
    });

    it('should call onCopyError and log error on clipboard failure', async () => {
      const error = new Error('Clipboard error');
      const writeTextMock = vi.fn().mockRejectedValue(error);
      vi.stubGlobal('navigator', {
        clipboard: {writeText: writeTextMock},
      });
      const onCopySuccess = vi.fn();
      const onCopyError = vi.fn();
      const controller = createController();

      await controller.copyToClipboard('Test answer', onCopySuccess, onCopyError);

      expect(onCopyError).toHaveBeenCalled();
      expect(mockBindings.engine.logger.error).toHaveBeenCalled();

      vi.unstubAllGlobals();
    });
  });

  describe('#insertFeedbackModal', () => {
    it('should create and insert feedback modal', () => {
      const controller = createController();

      controller.insertFeedbackModal();

      expect(mockHost.insertAdjacentElement).toHaveBeenCalledWith(
        'beforebegin',
        expect.objectContaining({
          tagName: 'ATOMIC-GENERATED-ANSWER-FEEDBACK-MODAL',
          generatedAnswer: mockGeneratedAnswer,
        })
      );
    });
  });

  describe('#isAnswerVisible', () => {
    it('should return true when state is visible', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({isVisible: true}),
      });

      expect(controller.isAnswerVisible).toBe(true);
    });

    it('should return false when state is not visible', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({isVisible: false}),
      });

      expect(controller.isAnswerVisible).toBe(false);
    });
  });

  describe('#getToggleTooltip', () => {
    it('should return "generated-answer-toggle-on" when answer is visible', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({isVisible: true}),
      });

      expect(controller.getToggleTooltip()).toBe('Generated answer ON');
    });

    it('should return "generated-answer-toggle-off" when answer is hidden', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({isVisible: false}),
      });

      expect(controller.getToggleTooltip()).toBe('Generated answer OFF');
    });
  });

  describe('#getCopyToClipboardTooltip', () => {
    it('should return error message when copyError is true', () => {
      const controller = createController();

      expect(controller.getCopyToClipboardTooltip(false, true)).toBe('Failed to copy the answer');
    });

    it('should return copied message when copied is true', () => {
      const controller = createController();

      expect(controller.getCopyToClipboardTooltip(true, false)).toBe('Copied!');
    });

    it('should return copy message when not copied and no error', () => {
      const controller = createController();

      expect(controller.getCopyToClipboardTooltip(false, false)).toBe('Copy answer');
    });
  });

  describe('data getter/setter', () => {
    it('should get and set data', () => {
      const controller = createController();
      const newData = {isVisible: false};

      controller.data = newData;

      expect(controller.data).toEqual(newData);
    });
  });

  describe('#clickOnShowButton', () => {
    it('should call collapse when answer is expanded', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({expanded: true}),
      });

      controller.clickOnShowButton();

      expect(mockGeneratedAnswer.collapse).toHaveBeenCalled();
    });

    it('should call expand when answer is collapsed', () => {
      const controller = createController({
        getGeneratedAnswerState: () => ({expanded: false}),
      });

      controller.clickOnShowButton();

      expect(mockGeneratedAnswer.expand).toHaveBeenCalled();
    });
  });

  it('should call like on generated answer', () => {
    const controller = createController();

    controller.clickLike();

    expect(mockGeneratedAnswer.like).toHaveBeenCalled();
  });

  it('should call dislike on generated answer', () => {
    const controller = createController();

    controller.clickDislike();

    expect(mockGeneratedAnswer.dislike).toHaveBeenCalled();
  });

  it('should write data to storage', () => {
    const controller = createController();

    controller.writeStoredData({isVisible: false});

    expect(mockStorage.setJSON).toHaveBeenCalledWith(StorageItems.GENERATED_ANSWER_DATA, {
      isVisible: false,
    });
  });
});
