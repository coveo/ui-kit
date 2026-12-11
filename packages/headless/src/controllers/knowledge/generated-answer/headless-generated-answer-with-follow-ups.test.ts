import * as answerAgentRunnerModule from '../../../api/knowledge/answer-generation/agents/answer-agent/answer-agent-runner.js';
import * as followUpAgentModule from '../../../api/knowledge/answer-generation/agents/follow-up-agent/follow-up-agent.js';
import * as followUpStrategyModule from '../../../api/knowledge/answer-generation/agents/follow-up-agent/follow-up-answer-strategy.js';
import {setAgentId} from '../../../features/configuration/configuration-actions.js';
import {getConfigurationInitialState} from '../../../features/configuration/configuration-state.js';
import {
  activeFollowUpStartFailed,
  createFollowUpAnswer,
  dislikeFollowUp,
  likeFollowUp,
} from '../../../features/follow-up-answers/follow-up-answers-actions.js';
import {followUpAnswersReducer} from '../../../features/follow-up-answers/follow-up-answers-slice.js';
import {getFollowUpAnswersInitialState} from '../../../features/follow-up-answers/follow-up-answers-state.js';
import {
  generatedAnswerAnalyticsClient,
  logCopyGeneratedAnswer,
  logDislikeGeneratedAnswer,
  logHoverCitation,
  logLikeGeneratedAnswer,
  logOpenGeneratedAnswerFollowUpSource,
  logOpenGeneratedAnswerSource,
} from '../../../features/generated-answer/generated-answer-analytics-actions.js';
import {getGeneratedAnswerInitialState} from '../../../features/generated-answer/generated-answer-state.js';
import type {SearchAppState} from '../../../index.js';
import {buildMockSearchEngine, type MockedSearchEngine} from '../../../test/mock-engine-v2.js';
import {createMockState} from '../../../test/mock-state.js';
import {
  buildGeneratedAnswerWithFollowUps,
  type GeneratedAnswerWithFollowUpsProps,
} from './headless-generated-answer-with-follow-ups.js';

vi.mock('../../../features/generated-answer/generated-answer-actions');
vi.mock('../../../features/follow-up-answers/follow-up-answers-actions');
vi.mock('../../../features/configuration/configuration-actions');
vi.mock('../../../features/generated-answer/generated-answer-analytics-actions');

const mockCoreLike = vi.fn();
const mockCoreDislike = vi.fn();
const mockCoreCopy = vi.fn();
const mockAnswerRunner = {
  run: vi.fn(),
};
const mockCoreCitationClick = vi.fn();
const mockCoreCitationHover = vi.fn();
const headAnswerId = 'head-id';
const followUpAnswerId = 'follow-1';
const citationId = 'citation-1';
const mockFollowUpAgent = {
  runAgent: vi.fn(),
  abortRun: vi.fn(),
};
const mockFollowUpStrategy = {};
const mockCreateAnswerRunner = vi.spyOn(answerAgentRunnerModule, 'createAnswerRunner');
const mockCreateFollowUpAgent = vi.spyOn(followUpAgentModule, 'createFollowUpAgent');
const mockCreateFollowUpStrategy = vi.spyOn(followUpStrategyModule, 'createFollowUpStrategy');
const mockCreateFollowUpAnswer = vi.mocked(createFollowUpAnswer);
const mockActiveFollowUpStartFailed = vi.mocked(activeFollowUpStartFailed);

vi.mock('../../core/generated-answer/headless-core-generated-answer.js', () => {
  return {
    buildCoreGeneratedAnswer: vi.fn(() => ({
      like: mockCoreLike,
      dislike: mockCoreDislike,
      logCopyToClipboard: mockCoreCopy,
      logCitationClick: mockCoreCitationClick,
      logCitationHover: mockCoreCitationHover,
    })),
  };
});

const exampleFollowUpAnswer = {
  question: 'What about X?',
  answer: 'Answer about X',
  citations: [],
  generationSteps: [],
  answerId: 'follow-up-1',
  isLoading: false,
  isStreaming: false,
  liked: false,
  disliked: false,
  feedbackSubmitted: false,
  isAnswerGenerated: true,
  cannotAnswer: false,
  isActive: false,
};

describe('GeneratedAnswerWithFollowUps', () => {
  let engine: MockedSearchEngine;
  const createGeneratedAnswerWithFollowUps = (
    props: GeneratedAnswerWithFollowUpsProps = {agentId: 'default-agent-id'}
  ) => buildGeneratedAnswerWithFollowUps(engine, generatedAnswerAnalyticsClient, props);

  const buildEngineWithGeneratedAnswer = (initialState: Partial<SearchAppState> = {}) => {
    const state = createMockState({
      ...initialState,
      configuration: {
        ...getConfigurationInitialState(),
        organizationId: 'org-123',
        environment: 'prod',
        accessToken: 'foo',
      },
      generatedAnswer: {
        ...getGeneratedAnswerInitialState(),
        ...initialState.generatedAnswer,
      },
      followUpAnswers: {
        ...getFollowUpAnswersInitialState(),
        ...initialState.followUpAnswers,
      },
      search: {
        ...initialState.search!,
        searchAction: {
          actionCause: 'searchboxSubmit',
        },
      },
    });
    const mockEngine = buildMockSearchEngine(state);
    // Runs the dispatched thunks, as the engine store does.
    mockEngine.dispatch.mockImplementation((action: unknown) =>
      typeof action === 'function'
        ? action(mockEngine.dispatch, () => mockEngine.state, {})
        : action
    );
    return mockEngine;
  };

  const getDispatchedThunk = () => {
    const thunkCall = engine.dispatch.mock.calls.find(([action]) => typeof action === 'function');
    return thunkCall![0] as unknown as (
      dispatch: unknown,
      getState: () => unknown,
      extra: unknown
    ) => unknown;
  };

  beforeEach(() => {
    vi.clearAllMocks();
    mockCreateAnswerRunner.mockReturnValue(mockAnswerRunner as never);
    mockCoreLike.mockClear();
    mockCoreDislike.mockClear();
    mockCoreCopy.mockClear();
    mockCoreCitationClick.mockClear();
    mockCoreCitationHover.mockClear();
    mockCreateFollowUpAgent.mockReturnValue(mockFollowUpAgent as never);
    mockCreateFollowUpStrategy.mockReturnValue(mockFollowUpStrategy as never);
    engine = buildEngineWithGeneratedAnswer();
  });

  it('initializes', () => {
    const controller = createGeneratedAnswerWithFollowUps();
    expect(controller).toBeTruthy();
  });

  it('throws an error when agentId is empty', () => {
    expect(() => createGeneratedAnswerWithFollowUps({agentId: ''})).toThrow(
      'agentId is required for GeneratedAnswerWithFollowUps'
    );
  });

  it('throws an error when agentId is whitespace', () => {
    expect(() => createGeneratedAnswerWithFollowUps({agentId: '  '})).toThrow(
      'agentId is required for GeneratedAnswerWithFollowUps'
    );
  });

  it('should not throw an error when agentId is valid', () => {
    expect(() => createGeneratedAnswerWithFollowUps({agentId: 'valid-agent-id'})).not.toThrow();
  });

  it('adds the followUpAnswers reducers to engine', () => {
    createGeneratedAnswerWithFollowUps();
    expect(engine.addReducers).toHaveBeenCalledWith({
      followUpAnswers: followUpAnswersReducer,
    });
  });

  it('should dispatch the setAgentId action', () => {
    createGeneratedAnswerWithFollowUps({agentId: 'test-agent-id'});

    expect(setAgentId).toHaveBeenCalledTimes(1);
    expect(setAgentId).toHaveBeenCalledWith('test-agent-id');
  });

  it('does not create a follow-up agent before a follow-up is asked', () => {
    createGeneratedAnswerWithFollowUps({agentId: 'agent-xyz'});

    expect(mockCreateFollowUpAgent).not.toHaveBeenCalled();
    expect(mockCreateFollowUpStrategy).not.toHaveBeenCalled();
  });

  describe('state getter', () => {
    describe('Redux client state', () => {
      it('should map isVisible from Redux state', () => {
        engine = buildEngineWithGeneratedAnswer({
          generatedAnswer: {
            ...getGeneratedAnswerInitialState(),
            isVisible: true,
          },
        });

        const controller = createGeneratedAnswerWithFollowUps();

        expect(controller.state.isVisible).toBe(true);
      });

      it('should map expanded from Redux state', () => {
        engine = buildEngineWithGeneratedAnswer({
          generatedAnswer: {
            ...getGeneratedAnswerInitialState(),
            expanded: true,
          },
        });

        const controller = createGeneratedAnswerWithFollowUps();

        expect(controller.state.expanded).toBe(true);
      });

      it('should map liked from Redux state', () => {
        engine = buildEngineWithGeneratedAnswer({
          generatedAnswer: {
            ...getGeneratedAnswerInitialState(),
            liked: true,
          },
        });

        const controller = createGeneratedAnswerWithFollowUps();

        expect(controller.state.liked).toBe(true);
      });

      it('should map disliked from Redux state', () => {
        engine = buildEngineWithGeneratedAnswer({
          generatedAnswer: {
            ...getGeneratedAnswerInitialState(),
            disliked: true,
          },
        });

        const controller = createGeneratedAnswerWithFollowUps();

        expect(controller.state.disliked).toBe(true);
      });
    });

    describe('follow-up answers state', () => {
      it('should expose follow-up answers from Redux state', () => {
        engine = buildEngineWithGeneratedAnswer({
          followUpAnswers: {
            conversationId: 'session-123',
            conversationToken: 'token-123',
            isEnabled: true,
            followUpAnswers: [exampleFollowUpAnswer],
          },
        });

        const controller = createGeneratedAnswerWithFollowUps();

        expect(controller.state.followUpAnswers).toEqual({
          conversationId: 'session-123',
          conversationToken: 'token-123',
          isEnabled: true,
          followUpAnswers: [exampleFollowUpAnswer],
        });
      });

      it('should expose empty follow-up answers when none exist', () => {
        const controller = createGeneratedAnswerWithFollowUps();

        expect(controller.state.followUpAnswers).toEqual({
          conversationId: '',
          conversationToken: '',
          isEnabled: false,
          followUpAnswers: [],
        });
      });
    });
  });

  describe('retry method', () => {
    it('should rerun the head answer generation', () => {
      const controller = createGeneratedAnswerWithFollowUps();
      controller.retry();

      expect(mockCreateAnswerRunner).toHaveBeenCalledTimes(1);
      expect(mockAnswerRunner.run).toHaveBeenCalledWith(
        engine.state,
        engine.dispatch,
        expect.any(Function)
      );
      const navigatorContextProvider = mockAnswerRunner.run.mock.calls[0][2];
      expect(navigatorContextProvider()).toBe(engine.navigatorContext);
    });

    it('reruns the head answer generation in a thunk, with the state at the time the thunk runs', () => {
      const controller = createGeneratedAnswerWithFollowUps();
      controller.retry();
      const thunkDispatch = vi.fn();
      const stateWhenThunkRuns = {
        ...engine.state,
        configuration: {...engine.state.configuration, accessToken: 'renewed-token'},
      };

      getDispatchedThunk()(thunkDispatch, () => stateWhenThunkRuns, {});

      expect(mockAnswerRunner.run).toHaveBeenLastCalledWith(
        stateWhenThunkRuns,
        thunkDispatch,
        expect.any(Function)
      );
    });

    it('drops the retry when a search starts before the thunk runs', () => {
      engine.dispatch.mockImplementation((action) => action);
      const controller = createGeneratedAnswerWithFollowUps();

      controller.retry();
      getDispatchedThunk()(
        engine.dispatch,
        () => ({
          ...engine.state,
          search: {...engine.state.search, requestId: 'new-search-request-id'},
        }),
        {}
      );

      expect(mockAnswerRunner.run).not.toHaveBeenCalled();
    });
  });

  describe('like', () => {
    beforeEach(() => {
      engine = buildEngineWithGeneratedAnswer({
        generatedAnswer: {
          ...getGeneratedAnswerInitialState(),
          answerId: 'head-id',
        },
        followUpAnswers: {
          conversationId: 'session-123',
          conversationToken: 'token-123',
          isEnabled: true,
          followUpAnswers: [exampleFollowUpAnswer],
        },
      });
    });

    it('should delegate to core like when no answerId is provided', () => {
      const controller = createGeneratedAnswerWithFollowUps();

      controller.like();

      expect(mockCoreLike).toHaveBeenCalledTimes(1);
      expect(mockCoreLike).toHaveBeenCalledWith();
      expect(likeFollowUp).not.toHaveBeenCalled();
      expect(logLikeGeneratedAnswer).not.toHaveBeenCalled();
    });

    it('should delegate to core like when answerId matches head answer', () => {
      const controller = createGeneratedAnswerWithFollowUps();

      controller.like(headAnswerId);

      expect(mockCoreLike).toHaveBeenCalledTimes(1);
      expect(mockCoreLike).toHaveBeenCalledWith();
      expect(likeFollowUp).not.toHaveBeenCalled();
      expect(logLikeGeneratedAnswer).not.toHaveBeenCalled();
    });

    it('should dispatch likeFollowUp when answerId targets a follow-up answer', () => {
      const controller = createGeneratedAnswerWithFollowUps();

      controller.like(exampleFollowUpAnswer.answerId);

      expect(likeFollowUp).toHaveBeenCalledWith({
        answerId: exampleFollowUpAnswer.answerId,
      });
      expect(mockCoreLike).not.toHaveBeenCalled();
      expect(logLikeGeneratedAnswer).toHaveBeenCalledWith(exampleFollowUpAnswer.answerId);
    });

    it('should not dispatch follow-up like actions when already liked', () => {
      engine = buildEngineWithGeneratedAnswer({
        generatedAnswer: {
          ...getGeneratedAnswerInitialState(),
          answerId: headAnswerId,
        },
        followUpAnswers: {
          conversationId: 'session-123',
          conversationToken: 'token-123',
          isEnabled: true,
          followUpAnswers: [{...exampleFollowUpAnswer, liked: true}],
        },
      });
      const controller = createGeneratedAnswerWithFollowUps();

      controller.like(exampleFollowUpAnswer.answerId);

      expect(likeFollowUp).not.toHaveBeenCalled();
      expect(logLikeGeneratedAnswer).not.toHaveBeenCalled();
      expect(mockCoreLike).not.toHaveBeenCalled();
    });

    it('should not dispatch follow-up like actions when follow up answer is not found', () => {
      engine = buildEngineWithGeneratedAnswer({
        generatedAnswer: {
          ...getGeneratedAnswerInitialState(),
          answerId: headAnswerId,
        },
        followUpAnswers: {
          conversationId: 'session-123',
          conversationToken: 'token-123',
          isEnabled: true,
          followUpAnswers: [exampleFollowUpAnswer],
        },
      });
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const controller = createGeneratedAnswerWithFollowUps();

      controller.like('non-existent-answer-id');

      expect(likeFollowUp).not.toHaveBeenCalled();
      expect(logLikeGeneratedAnswer).not.toHaveBeenCalled();
      expect(mockCoreLike).not.toHaveBeenCalled();
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        'No follow-up answer found with ID non-existent-answer-id. Cannot like.'
      );
      consoleWarnSpy.mockRestore();
    });
  });

  describe('dislike', () => {
    beforeEach(() => {
      engine = buildEngineWithGeneratedAnswer({
        generatedAnswer: {
          ...getGeneratedAnswerInitialState(),
          answerId: 'head-id',
        },
        followUpAnswers: {
          conversationId: 'session-123',
          conversationToken: 'token-123',
          isEnabled: true,
          followUpAnswers: [exampleFollowUpAnswer],
        },
      });
    });

    it('should delegate to core dislike when no answerId is provided', () => {
      const controller = createGeneratedAnswerWithFollowUps();

      controller.dislike();

      expect(mockCoreDislike).toHaveBeenCalledTimes(1);
      expect(mockCoreDislike).toHaveBeenCalledWith();
      expect(dislikeFollowUp).not.toHaveBeenCalled();
      expect(logDislikeGeneratedAnswer).not.toHaveBeenCalled();
    });

    it('should delegate to core dislike when answerId matches head answer', () => {
      const controller = createGeneratedAnswerWithFollowUps();

      controller.dislike(headAnswerId);

      expect(mockCoreDislike).toHaveBeenCalledTimes(1);
      expect(mockCoreDislike).toHaveBeenCalledWith();
      expect(dislikeFollowUp).not.toHaveBeenCalled();
      expect(logDislikeGeneratedAnswer).not.toHaveBeenCalled();
    });

    it('should dispatch dislikeFollowUp when answerId targets a follow-up answer', () => {
      const controller = createGeneratedAnswerWithFollowUps();

      controller.dislike(exampleFollowUpAnswer.answerId);

      expect(dislikeFollowUp).toHaveBeenCalledWith({
        answerId: exampleFollowUpAnswer.answerId,
      });
      expect(mockCoreDislike).not.toHaveBeenCalled();
      expect(logDislikeGeneratedAnswer).toHaveBeenCalledWith(exampleFollowUpAnswer.answerId);
    });

    it('should not dispatch follow-up dislike actions when already disliked', () => {
      engine = buildEngineWithGeneratedAnswer({
        generatedAnswer: {
          ...getGeneratedAnswerInitialState(),
          answerId: headAnswerId,
        },
        followUpAnswers: {
          conversationId: 'session-123',
          conversationToken: 'token-123',
          isEnabled: true,
          followUpAnswers: [{...exampleFollowUpAnswer, disliked: true}],
        },
      });
      const controller = createGeneratedAnswerWithFollowUps();

      controller.dislike(exampleFollowUpAnswer.answerId);

      expect(dislikeFollowUp).not.toHaveBeenCalled();
      expect(logDislikeGeneratedAnswer).not.toHaveBeenCalled();
      expect(mockCoreDislike).not.toHaveBeenCalled();
    });

    it('should not dispatch follow-up dislike actions when follow up answer is not found', () => {
      engine = buildEngineWithGeneratedAnswer({
        generatedAnswer: {
          ...getGeneratedAnswerInitialState(),
          answerId: headAnswerId,
        },
        followUpAnswers: {
          conversationId: 'session-123',
          conversationToken: 'token-123',
          isEnabled: true,
          followUpAnswers: [exampleFollowUpAnswer],
        },
      });
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const controller = createGeneratedAnswerWithFollowUps();

      controller.dislike('non-existent-answer-id');

      expect(dislikeFollowUp).not.toHaveBeenCalled();
      expect(logDislikeGeneratedAnswer).not.toHaveBeenCalled();
      expect(mockCoreDislike).not.toHaveBeenCalled();
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        'No follow-up answer found with ID non-existent-answer-id. Cannot dislike.'
      );
      consoleWarnSpy.mockRestore();
    });
  });

  describe('logCopyToClipboard', () => {
    beforeEach(() => {
      engine = buildEngineWithGeneratedAnswer({
        generatedAnswer: {
          ...getGeneratedAnswerInitialState(),
          answerId: 'head-id',
        },
      });
    });

    it('should delegate to core logCopyToClipboard when no answerId is provided', () => {
      const controller = createGeneratedAnswerWithFollowUps();

      controller.logCopyToClipboard();

      expect(mockCoreCopy).toHaveBeenCalledTimes(1);
      expect(mockCoreCopy).toHaveBeenCalledWith();
      expect(logCopyGeneratedAnswer).not.toHaveBeenCalled();
    });

    it('should delegate to core logCopyToClipboard when answerId matches head answer', () => {
      const controller = createGeneratedAnswerWithFollowUps();

      controller.logCopyToClipboard(headAnswerId);

      expect(mockCoreCopy).toHaveBeenCalledTimes(1);
      expect(mockCoreCopy).toHaveBeenCalledWith();
      expect(logCopyGeneratedAnswer).not.toHaveBeenCalled();
    });

    it('should dispatch copy analytics when answerId targets a follow-up answer', () => {
      const controller = createGeneratedAnswerWithFollowUps();

      controller.logCopyToClipboard(followUpAnswerId);

      expect(logCopyGeneratedAnswer).toHaveBeenCalledWith(followUpAnswerId);
      expect(mockCoreCopy).not.toHaveBeenCalled();
    });
  });

  describe('logCitationClick', () => {
    beforeEach(() => {
      engine = buildEngineWithGeneratedAnswer({
        generatedAnswer: {
          ...getGeneratedAnswerInitialState(),
          answerId: 'head-id',
        },
      });
      engine.state.configuration.knowledge.agentId = 'some-agent-id';
    });

    it('should dispatch logOpenGeneratedAnswerSource when no answerId is provided', () => {
      const controller = createGeneratedAnswerWithFollowUps();

      controller.logCitationClick(citationId);

      expect(logOpenGeneratedAnswerSource).toHaveBeenCalledWith(citationId, undefined);
      expect(logOpenGeneratedAnswerFollowUpSource).not.toHaveBeenCalled();
    });

    it('should dispatch logOpenGeneratedAnswerSource when answerId matches head answer', () => {
      engine = buildEngineWithGeneratedAnswer({
        generatedAnswer: {
          ...getGeneratedAnswerInitialState(),
          answerId: headAnswerId,
        },
      });
      engine.state.configuration.knowledge.agentId = 'some-agent-id';

      const controller = createGeneratedAnswerWithFollowUps();

      controller.logCitationClick(citationId, headAnswerId);

      expect(logOpenGeneratedAnswerSource).toHaveBeenCalledWith(citationId, headAnswerId);
      expect(logOpenGeneratedAnswerFollowUpSource).not.toHaveBeenCalled();
    });

    it('should dispatch logOpenGeneratedAnswerFollowUpSource when answerId targets a follow-up answer', () => {
      const controller = createGeneratedAnswerWithFollowUps();

      controller.logCitationClick(citationId, followUpAnswerId);

      expect(logOpenGeneratedAnswerFollowUpSource).toHaveBeenCalledWith(
        citationId,
        followUpAnswerId
      );
      expect(logOpenGeneratedAnswerSource).not.toHaveBeenCalled();
    });
  });

  describe('logCitationHover', () => {
    beforeEach(() => {
      engine = buildEngineWithGeneratedAnswer({
        generatedAnswer: {
          ...getGeneratedAnswerInitialState(),
          answerId: 'head-id',
        },
      });
    });

    it('should delegate to core logCitationHover when no answerId is provided', () => {
      const controller = createGeneratedAnswerWithFollowUps();

      controller.logCitationHover(citationId, 10);

      expect(mockCoreCitationHover).toHaveBeenCalledWith(citationId, 10);
      expect(logHoverCitation).not.toHaveBeenCalled();
    });

    it('should delegate to core logCitationHover when answerId matches head answer', () => {
      engine = buildEngineWithGeneratedAnswer({
        generatedAnswer: {
          ...getGeneratedAnswerInitialState(),
          answerId: headAnswerId,
        },
      });

      const controller = createGeneratedAnswerWithFollowUps();

      controller.logCitationHover(citationId, 10, headAnswerId);

      expect(mockCoreCitationHover).toHaveBeenCalledWith(citationId, 10);
      expect(logHoverCitation).not.toHaveBeenCalled();
    });

    it('should dispatch citation hover analytics when answerId targets a follow-up answer', () => {
      const controller = createGeneratedAnswerWithFollowUps();

      controller.logCitationHover(citationId, 10, followUpAnswerId);

      expect(logHoverCitation).toHaveBeenCalledWith(citationId, 10, followUpAnswerId);
      expect(mockCoreCitationHover).not.toHaveBeenCalled();
    });
  });

  describe('askFollowUp method', () => {
    const question = 'Could you elaborate?';
    const conversationId = 'conversation-123';
    const conversationToken = 'token-123';

    const buildEngineWithConversation = () =>
      buildEngineWithGeneratedAnswer({
        followUpAnswers: {
          ...getFollowUpAnswersInitialState(),
          conversationId,
          conversationToken,
          isEnabled: true,
        },
      });

    it('dispatches createFollowUpAnswer and runs the follow-up agent', () => {
      engine = buildEngineWithConversation();
      const controller = createGeneratedAnswerWithFollowUps();

      controller.askFollowUp(question);

      expect(mockFollowUpAgent.abortRun).not.toHaveBeenCalled();
      expect(mockCreateFollowUpAnswer).toHaveBeenCalledWith({question});
      expect(mockCreateFollowUpStrategy).toHaveBeenCalledWith(engine.dispatch);
      expect(mockFollowUpAgent.runAgent).toHaveBeenCalledWith(
        {
          forwardedProps: {
            q: question,
            analytics: expect.objectContaining({
              clientId: '',
              capture: false,
              originContext: 'Search',
              clientTimestamp: expect.any(String),
              source: expect.any(Array),
            }),
            conversationId,
            conversationToken,
            accessToken: 'foo',
          },
        },
        mockFollowUpStrategy
      );
    });

    it('creates the follow-up agent on the organization endpoint when no proxy is configured', () => {
      engine = buildEngineWithConversation();
      const controller = createGeneratedAnswerWithFollowUps({agentId: 'agent-xyz'});

      controller.askFollowUp(question);

      expect(mockCreateFollowUpAgent).toHaveBeenCalledWith(
        'agent-xyz',
        'org-123',
        'prod',
        undefined,
        expect.any(Function)
      );
    });

    it('creates the follow-up agent with the search proxy base URL of the engine state when the follow-up is asked', () => {
      engine = buildEngineWithConversation();
      const controller = createGeneratedAnswerWithFollowUps({agentId: 'agent-xyz'});
      engine.state.configuration.search.apiBaseUrl = 'https://search-proxy.example.com';

      controller.askFollowUp(question);

      expect(mockCreateFollowUpAgent).toHaveBeenCalledWith(
        'agent-xyz',
        'org-123',
        'prod',
        'https://search-proxy.example.com',
        expect.any(Function)
      );
    });

    it('sends the access token of the engine state when the follow-up is asked', () => {
      engine = buildEngineWithConversation();
      const controller = createGeneratedAnswerWithFollowUps();
      engine.state.configuration.accessToken = 'renewed-token';

      controller.askFollowUp(question);

      expect(mockFollowUpAgent.runAgent).toHaveBeenCalledWith(
        {
          forwardedProps: expect.objectContaining({accessToken: 'renewed-token'}),
        },
        mockFollowUpStrategy
      );
    });

    it('runs the follow-up agent in a thunk, with the access token of the state at the time the thunk runs', () => {
      engine = buildEngineWithConversation();
      engine.dispatch.mockImplementation((action) => action);
      const controller = createGeneratedAnswerWithFollowUps();

      controller.askFollowUp(question);

      expect(mockFollowUpAgent.runAgent).not.toHaveBeenCalled();

      getDispatchedThunk()(
        engine.dispatch,
        () => ({
          ...engine.state,
          configuration: {...engine.state.configuration, accessToken: 'renewed-token'},
        }),
        {}
      );

      expect(mockFollowUpAgent.runAgent).toHaveBeenCalledWith(
        {
          forwardedProps: expect.objectContaining({accessToken: 'renewed-token'}),
        },
        mockFollowUpStrategy
      );
    });

    it.each([
      ['the follow-ups are disabled', {isEnabled: false}],
      ['the conversation changed', {conversationId: 'other-conversation-id'}],
      ['the conversation token changed', {conversationToken: 'other-conversation-token'}],
    ])('drops the follow-up question when %s before the thunk runs', (_, followUpAnswersChange) => {
      engine = buildEngineWithConversation();
      engine.dispatch.mockImplementation((action) => action);
      const controller = createGeneratedAnswerWithFollowUps();

      controller.askFollowUp(question);
      getDispatchedThunk()(
        engine.dispatch,
        () => ({
          ...engine.state,
          followUpAnswers: {...engine.state.followUpAnswers, ...followUpAnswersChange},
        }),
        {}
      );

      expect(mockCreateFollowUpAnswer).not.toHaveBeenCalled();
      expect(mockFollowUpAgent.runAgent).not.toHaveBeenCalled();
    });

    it('aborts the running follow-up before asking another one', () => {
      engine = buildEngineWithConversation();
      const controller = createGeneratedAnswerWithFollowUps();

      controller.askFollowUp(question);
      controller.askFollowUp('And what about Y?');

      expect(mockFollowUpAgent.abortRun).toHaveBeenCalledTimes(1);
      expect(mockFollowUpAgent.runAgent).toHaveBeenCalledTimes(2);
    });

    it('does not run the agent when the question is empty', () => {
      engine = buildEngineWithGeneratedAnswer({
        followUpAnswers: {
          ...getFollowUpAnswersInitialState(),
          conversationId,
          conversationToken,
          isEnabled: true,
        },
      });
      const controller = createGeneratedAnswerWithFollowUps();

      controller.askFollowUp('   ');

      expect(mockCreateFollowUpAnswer).not.toHaveBeenCalled();
      expect(mockFollowUpAgent.runAgent).not.toHaveBeenCalled();
    });

    it('does not run the follow-up agent when the follow-up capability is not enabled', () => {
      engine = buildEngineWithGeneratedAnswer({
        followUpAnswers: {
          ...getFollowUpAnswersInitialState(),
          conversationId,
          conversationToken,
          isEnabled: false,
        },
      });
      const controller = createGeneratedAnswerWithFollowUps();

      controller.askFollowUp(question);

      expect(mockFollowUpAgent.abortRun).not.toHaveBeenCalled();
      expect(mockCreateFollowUpAnswer).not.toHaveBeenCalled();
      expect(mockFollowUpAgent.runAgent).not.toHaveBeenCalled();
    });

    it('does not run the agent when the conversationId is missing', () => {
      engine = buildEngineWithGeneratedAnswer({
        followUpAnswers: {
          ...getFollowUpAnswersInitialState(),
          isEnabled: true,
          conversationToken,
        },
      });
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const controller = createGeneratedAnswerWithFollowUps();

      controller.askFollowUp(question);

      expect(mockCreateFollowUpAnswer).not.toHaveBeenCalled();
      expect(mockFollowUpAgent.runAgent).not.toHaveBeenCalled();
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        'Missing conversationId when generating a follow-up answer. ' +
          'The generateFollowUpAnswer action requires an existing conversation.'
      );
      consoleWarnSpy.mockRestore();
    });

    it('does not run the agent when the conversationToken is missing', () => {
      engine = buildEngineWithGeneratedAnswer({
        followUpAnswers: {
          ...getFollowUpAnswersInitialState(),
          conversationId,
          isEnabled: true,
        },
      });
      const consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const controller = createGeneratedAnswerWithFollowUps();

      controller.askFollowUp(question);

      expect(mockCreateFollowUpAnswer).not.toHaveBeenCalled();
      expect(mockFollowUpAgent.runAgent).not.toHaveBeenCalled();
      expect(consoleWarnSpy).toHaveBeenCalledWith(
        'Missing conversationToken when generating a follow-up answer. ' +
          'The generateFollowUpAnswer action requires an existing conversation.'
      );
      consoleWarnSpy.mockRestore();
    });

    it('dispatches activeFollowUpStartFailed and logs when the agent fails to start', async () => {
      engine = buildEngineWithGeneratedAnswer({
        followUpAnswers: {
          ...getFollowUpAnswersInitialState(),
          conversationId,
          conversationToken,
          isEnabled: true,
        },
      });
      const controller = createGeneratedAnswerWithFollowUps();
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      const failureAction = {type: 'follow-up/startFailed'};
      const error = new Error('network down');
      mockActiveFollowUpStartFailed.mockReturnValue(failureAction as never);
      mockFollowUpAgent.runAgent.mockRejectedValueOnce(error);

      await controller.askFollowUp(question);

      expect(mockFollowUpAgent.runAgent).toHaveBeenCalled();
      expect(mockActiveFollowUpStartFailed).toHaveBeenCalledWith({
        message: 'An error occurred while starting the follow-up answer generation.',
      });
      expect(engine.dispatch).toHaveBeenCalledWith(failureAction);
      expect(consoleErrorSpy).toHaveBeenCalledWith('Error running the follow-up agent:', error);
      consoleErrorSpy.mockRestore();
    });
  });
});
