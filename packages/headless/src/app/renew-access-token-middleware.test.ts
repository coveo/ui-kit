import type {Dispatch, Middleware, MiddlewareAPI} from '@reduxjs/toolkit';
import {type Logger, pino} from 'pino';
import type {Mock} from 'vitest';
import {updateBasicConfiguration} from '../features/configuration/configuration-actions.js';
import {setError} from '../features/error/error-actions.js';
import {UnauthorizedTokenError} from '../utils/errors.js';
import {
  createRenewAccessTokenMiddleware,
  renewAccessToken,
} from './renew-access-token-middleware.js';

vi.mock('../utils/jwt-utils.js', () => ({
  shouldRenewJWT: vi.fn(),
}));

describe('createRenewAccessTokenMiddleware', () => {
  let logger: Logger;
  let store: MiddlewareAPI;

  async function callMiddleware(middleware: Middleware, action: unknown) {
    return await middleware(store)(buildDispatch())(action);
  }

  function buildExpiredTokenPayload() {
    return {
      error: {
        name: new UnauthorizedTokenError().name,
        message: new UnauthorizedTokenError().message,
      },
    };
  }

  function buildDispatch() {
    return vi.fn((action: unknown) => (typeof action === 'function' ? action() : action));
  }

  function buildArrayWithLengthEqualToNumberOfRetries() {
    return Array.from({length: 5}, () => 0);
  }

  beforeEach(() => {
    logger = pino({level: 'silent'});
    store = {
      dispatch: buildDispatch(),
      getState: vi.fn().mockReturnValue({
        configuration: {
          accessToken: 'test-jwt-token',
        },
      }),
    };
    vi.clearAllMocks();
  });

  it('should return the payload when the action is not a function', async () => {
    const middleware = createRenewAccessTokenMiddleware(logger);
    const action = {a: 'a'};

    const result = await callMiddleware(middleware, action);
    expect(result).toBe(action);
  });

  it('should proactively renew token when JWT is expired', async () => {
    const {shouldRenewJWT} = await import('../utils/jwt-utils.js');
    (shouldRenewJWT as Mock).mockReturnValue(true);
    logger.debug = vi.fn();

    const renewFn = vi.fn().mockResolvedValue('new-token');
    const middleware = createRenewAccessTokenMiddleware(logger, renewFn);
    const action = vi.fn().mockResolvedValue('result');

    await callMiddleware(middleware, action);

    expect(shouldRenewJWT).toHaveBeenCalledWith('test-jwt-token');
    expect(renewFn).toHaveBeenCalled();
    expect(store.dispatch).toHaveBeenCalledWith(
      updateBasicConfiguration({accessToken: 'new-token'})
    );
    expect(logger.debug).toHaveBeenCalledWith('Access token was renewed.');
  });

  it('should not attempt renewal when JWT is not expired', async () => {
    const {shouldRenewJWT} = await import('../utils/jwt-utils.js');
    (shouldRenewJWT as Mock).mockReturnValue(false);

    const renewFn = vi.fn();
    const middleware = createRenewAccessTokenMiddleware(logger, renewFn);
    const action = vi.fn().mockResolvedValue('result');

    await callMiddleware(middleware, action);

    expect(shouldRenewJWT).toHaveBeenCalledWith('test-jwt-token');
    expect(renewFn).not.toHaveBeenCalled();
  });

  it('should apply nested RTK Query cache update thunks synchronously when JWT is not expired', async () => {
    const {configureStore} = await import('@reduxjs/toolkit');
    const {createApi} = await import('@reduxjs/toolkit/query');
    const {shouldRenewJWT} = await import('../utils/jwt-utils.js');
    (shouldRenewJWT as Mock).mockReturnValue(false);

    const renewFn = vi.fn();
    const middleware = createRenewAccessTokenMiddleware(logger, renewFn);
    const testApi = createApi({
      reducerPath: 'generatedAnswerTestApi',
      baseQuery: async () => ({data: null}),
      endpoints: (builder) => ({
        answer: builder.query<{answer: string}, void>({
          queryFn: () => ({data: {answer: ''}}),
        }),
      }),
    });
    const testStore = configureStore({
      reducer: {
        configuration: (state = {accessToken: 'test-jwt-token'}) => state,
        [testApi.reducerPath]: testApi.reducer,
      },
      middleware: (getDefaultMiddleware) =>
        getDefaultMiddleware().prepend(middleware).concat(testApi.middleware),
    });

    await testStore.dispatch(testApi.endpoints.answer.initiate());
    await vi.waitFor(() =>
      expect(testApi.endpoints.answer.select(undefined)(testStore.getState()).data).toEqual({
        answer: '',
      })
    );

    const appendAnswer = (textDelta: string) =>
      testStore.dispatch(
        testApi.util.updateQueryData('answer', undefined, (draft) => {
          draft.answer += textDelta;
        })
      );

    appendAnswer('FIRST PART ');
    appendAnswer('SECOND PART ');
    appendAnswer('THIRD PART');

    expect(testApi.endpoints.answer.select(undefined)(testStore.getState()).data?.answer).toBe(
      'FIRST PART SECOND PART THIRD PART'
    );
    expect(renewFn).not.toHaveBeenCalled();

    testStore.dispatch(testApi.util.resetApiState());
  });

  it('should handle proactive renewal failure gracefully', async () => {
    const {shouldRenewJWT} = await import('../utils/jwt-utils.js');
    (shouldRenewJWT as Mock).mockReturnValue(true);
    logger.warn = vi.fn();

    const renewFn = vi.fn().mockRejectedValue(new Error('Renewal failed'));
    const middleware = createRenewAccessTokenMiddleware(logger, renewFn);
    const action = vi.fn().mockResolvedValue('result');

    await callMiddleware(middleware, action);

    expect(logger.warn).toHaveBeenCalledWith(
      expect.any(Error),
      'Access token renewal failed. A retry will occur if necessary.'
    );
  });
  it('should only call updateBasicConfiguration once when calling the middleware multiple times in a row', async () => {
    const {shouldRenewJWT} = await import('../utils/jwt-utils.js');
    (shouldRenewJWT as Mock).mockReturnValue(true);
    logger.debug = vi.fn();

    const renewFn = vi.fn().mockResolvedValue('new-token');
    const middleware = createRenewAccessTokenMiddleware(logger, renewFn);
    const action = vi.fn().mockResolvedValue('result');

    const array = buildArrayWithLengthEqualToNumberOfRetries();
    const promises = array.map(() => callMiddleware(middleware, action));
    await Promise.all(promises);

    expect(store.dispatch).toHaveBeenCalledExactlyOnceWith(
      updateBasicConfiguration({accessToken: 'new-token'})
    );

    expect(logger.debug).toHaveBeenCalledWith('Access token was renewed.');
  });

  it('should handle empty renewal result', async () => {
    const {shouldRenewJWT} = await import('../utils/jwt-utils.js');
    (shouldRenewJWT as Mock).mockReturnValue(true);
    logger.warn = vi.fn();

    const renewFn = vi.fn().mockResolvedValue('');
    const middleware = createRenewAccessTokenMiddleware(logger, renewFn);
    const action = vi.fn().mockResolvedValue('result');

    await callMiddleware(middleware, action);

    expect(logger.warn).toHaveBeenCalledWith(
      'Access token renewal returned an empty token. Please check the #renewAccessToken function.'
    );
  });

  it('should return the payload when the action is a function that does not return an expired token error', async () => {
    const middleware = createRenewAccessTokenMiddleware(logger);
    const action = () => Promise.resolve('a');

    const result = await callMiddleware(middleware, action);
    expect(result).toBe('a');
  });

  it('should log a warning and return the payload when the action returns an expired token payload and no renew function is configured', async () => {
    const payload = buildExpiredTokenPayload();
    const action = () => Promise.resolve(payload);
    const middleware = createRenewAccessTokenMiddleware(logger);
    logger.warn = vi.fn();

    const result = await callMiddleware(middleware, action);

    expect(logger.warn).toHaveBeenCalledWith(
      expect.stringContaining('Please specify the #renewAccessToken option')
    );
    expect(result).toBe(payload);
  });

  describe('when the action returns an expired token payload and a renew function is configured', () => {
    const payload = buildExpiredTokenPayload();
    const action = () => Promise.resolve(payload);

    beforeEach(async () => {
      const renewFn = () => Promise.resolve('newToken');
      const middleware = createRenewAccessTokenMiddleware(logger, renewFn);

      await callMiddleware(middleware, action);
    });

    it('should dispatch an action to update the access token with the value returned by the renew function', () => {
      expect(store.dispatch).toHaveBeenCalledWith(
        updateBasicConfiguration({accessToken: 'newToken'})
      );
    });

    it('should dispatch the original action', () => {
      expect(store.dispatch).toHaveBeenCalledWith(action);
    });
  });

  describe('when the action returns an expired token payload, a renew function is configured, and after the retry budget is exhausted', () => {
    beforeEach(async () => {
      const payload = buildExpiredTokenPayload();
      const action = () => Promise.resolve(payload);
      const renewFn = () => Promise.resolve('newToken');
      logger.warn = vi.fn();

      const middleware = createRenewAccessTokenMiddleware(logger, renewFn);

      for (let i = 0; i < 5; i++) {
        await callMiddleware(middleware, action);
      }

      (store.dispatch as Mock).mockReset();

      await callMiddleware(middleware, action);
    });

    it('should dispatch the setError action to the store', () => {
      const error = new UnauthorizedTokenError();
      expect(store.dispatch).toHaveBeenCalledWith(
        setError({
          status: 401,
          statusCode: 401,
          message: error.message,
          type: error.name,
        })
      );
    });

    it('should log a warning to check the configured function', () => {
      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('Please check the #renewAccessToken function.')
      );
    });
  });

  it('should only call renewToken once in the reactive path when two 401s arrive concurrently', async () => {
    const {shouldRenewJWT} = await import('../utils/jwt-utils.js');
    (shouldRenewJWT as Mock).mockReturnValue(false);

    const payload = buildExpiredTokenPayload();
    const action = () => Promise.resolve(payload);

    let resolveRenewal: (token: string) => void = () => {};
    const renewalPromise = new Promise<string>((resolve) => {
      resolveRenewal = resolve;
    });

    const renewFn = vi.fn().mockReturnValue(renewalPromise);
    const middleware = createRenewAccessTokenMiddleware(logger, renewFn);

    const firstCall = callMiddleware(middleware, action);
    const secondCall = callMiddleware(middleware, action);

    // Flush microtasks so the middleware reaches the renewFn call.
    await vi.waitFor(() => expect(renewFn).toHaveBeenCalledTimes(1));

    resolveRenewal('newToken');
    await Promise.all([firstCall, secondCall]);

    expect(renewFn).toHaveBeenCalledTimes(1);
  });

  it('should not throw when renewToken rejects in the reactive path', async () => {
    const {shouldRenewJWT} = await import('../utils/jwt-utils.js');
    (shouldRenewJWT as Mock).mockReturnValue(false);

    const payload = buildExpiredTokenPayload();
    const action = () => Promise.resolve(payload);
    const renewFn = vi.fn().mockRejectedValue(new Error('renewal service down'));
    const middleware = createRenewAccessTokenMiddleware(logger, renewFn);

    await expect(callMiddleware(middleware, action)).resolves.not.toThrow();
  });

  it('should not dispatch updateBasicConfiguration when renewToken fails in the reactive path', async () => {
    const {shouldRenewJWT} = await import('../utils/jwt-utils.js');
    (shouldRenewJWT as Mock).mockReturnValue(false);

    const payload = buildExpiredTokenPayload();
    const action = () => Promise.resolve(payload);
    const renewFn = vi.fn().mockRejectedValue(new Error('renewal service down'));
    const middleware = createRenewAccessTokenMiddleware(logger, renewFn);

    await callMiddleware(middleware, action);

    expect(store.dispatch).not.toHaveBeenCalledWith(updateBasicConfiguration(expect.anything()));
  });

  it('should re-dispatch the original action when renewToken fails in the reactive path', async () => {
    const {shouldRenewJWT} = await import('../utils/jwt-utils.js');
    (shouldRenewJWT as Mock).mockReturnValue(false);

    const payload = buildExpiredTokenPayload();
    const action = () => Promise.resolve(payload);
    const renewFn = vi.fn().mockRejectedValue(new Error('renewal service down'));
    const middleware = createRenewAccessTokenMiddleware(logger, renewFn);

    await callMiddleware(middleware, action);

    expect(store.dispatch).toHaveBeenCalledWith(action);
  });

  it('should reset the retry budget after 500ms of inactivity', async () => {
    const payload = buildExpiredTokenPayload();
    const action = () => Promise.resolve(payload);
    const renewFn = () => Promise.resolve('newToken');

    const middleware = createRenewAccessTokenMiddleware(logger, renewFn);

    vi.useFakeTimers();
    for (let i = 0; i < 5; i++) {
      await callMiddleware(middleware, action);
    }

    (store.dispatch as Mock).mockReset();

    vi.advanceTimersByTime(500);
    await callMiddleware(middleware, action);

    expect(store.dispatch).toHaveBeenCalled();
  });

  it('should not exhaust retry budget when multiple 401s arrive concurrently', async () => {
    const {shouldRenewJWT} = await import('../utils/jwt-utils.js');
    (shouldRenewJWT as Mock).mockReturnValue(false);

    const payload = buildExpiredTokenPayload();
    const action = () => Promise.resolve(payload);
    const renewFn = vi.fn().mockResolvedValue('newToken');
    logger.warn = vi.fn();

    const middleware = createRenewAccessTokenMiddleware(logger, renewFn);

    const promises = Array.from({length: 5}, () => 0).map(() => callMiddleware(middleware, action));
    await Promise.all(promises);

    (store.dispatch as Mock).mockReset();
    await callMiddleware(middleware, action);

    expect(store.dispatch).toHaveBeenCalledWith(action);
    expect(store.dispatch).not.toHaveBeenCalledWith(setError(expect.anything()));
  });

  it('should not throw in the reactive path when piggybacking on a proactive renewal that rejects', async () => {
    const {shouldRenewJWT} = await import('../utils/jwt-utils.js');
    let proactiveCallCount = 0;
    (shouldRenewJWT as Mock).mockImplementation(() => {
      proactiveCallCount++;
      return proactiveCallCount === 1;
    });

    logger.warn = vi.fn();

    let rejectRenewal!: (err: Error) => void;
    const renewFn = vi.fn().mockImplementation(
      () =>
        new Promise<string>((_, reject) => {
          rejectRenewal = reject;
        })
    );

    const payload = buildExpiredTokenPayload();
    const actionA = vi.fn().mockResolvedValue('ok');
    const actionB = vi.fn().mockResolvedValue(payload);

    const middleware = createRenewAccessTokenMiddleware(logger, renewFn);

    const callA = callMiddleware(middleware, actionA);
    const callB = callMiddleware(middleware, actionB);

    await vi.waitFor(() => expect(renewFn).toHaveBeenCalledTimes(1));

    rejectRenewal(new Error('renewal service down'));

    await expect(Promise.all([callA, callB])).resolves.not.toThrow();
  });

  describe('#renewAccessToken', () => {
    let next: ReturnType<typeof buildDispatch>;

    function buildEngineDispatch(middleware: Middleware) {
      next = buildDispatch();
      return ((action: unknown) => middleware(store)(next)(action)) as Dispatch;
    }

    it('resolves with the renewed token and saves it in the configuration', async () => {
      const renewFn = vi.fn().mockResolvedValue('new-token');
      const dispatch = buildEngineDispatch(createRenewAccessTokenMiddleware(logger, renewFn));

      await expect(renewAccessToken(dispatch)).resolves.toBe('new-token');

      expect(renewFn).toHaveBeenCalledTimes(1);
      expect(store.dispatch).toHaveBeenCalledWith(
        updateBasicConfiguration({accessToken: 'new-token'})
      );
    });

    it('does not pass the renewal request to the next middleware', async () => {
      const renewFn = vi.fn().mockResolvedValue('new-token');
      const dispatch = buildEngineDispatch(createRenewAccessTokenMiddleware(logger, renewFn));

      await renewAccessToken(dispatch);

      expect(next).not.toHaveBeenCalled();
    });

    it('shares a renewal in progress', async () => {
      const renewFn = vi.fn().mockResolvedValue('new-token');
      const dispatch = buildEngineDispatch(createRenewAccessTokenMiddleware(logger, renewFn));

      const tokens = await Promise.all([renewAccessToken(dispatch), renewAccessToken(dispatch)]);

      expect(tokens).toEqual(['new-token', 'new-token']);
      expect(renewFn).toHaveBeenCalledTimes(1);
      expect(store.dispatch).toHaveBeenCalledTimes(1);
    });

    it('resolves with null and logs a warning when no renew function is configured', async () => {
      logger.warn = vi.fn();
      const dispatch = buildEngineDispatch(createRenewAccessTokenMiddleware(logger));

      await expect(renewAccessToken(dispatch)).resolves.toBeNull();

      expect(logger.warn).toHaveBeenCalledWith(
        expect.stringContaining('Please specify the #renewAccessToken option')
      );
      expect(store.dispatch).not.toHaveBeenCalled();
    });

    it('resolves with null, without dispatching an error, and logs the error when the renew function rejects', async () => {
      logger.warn = vi.fn();
      const renewalError = new Error('renewal service down');
      const renewFn = vi.fn().mockRejectedValue(renewalError);
      const dispatch = buildEngineDispatch(createRenewAccessTokenMiddleware(logger, renewFn));

      await expect(renewAccessToken(dispatch)).resolves.toBeNull();

      expect(logger.warn).toHaveBeenCalledWith(
        renewalError,
        expect.stringContaining('Please check the #renewAccessToken function')
      );
      expect(store.dispatch).not.toHaveBeenCalled();
    });

    it('resolves with null when the renew function returns an empty token', async () => {
      const renewFn = vi.fn().mockResolvedValue('');
      const dispatch = buildEngineDispatch(createRenewAccessTokenMiddleware(logger, renewFn));

      await expect(renewAccessToken(dispatch)).resolves.toBeNull();

      expect(store.dispatch).not.toHaveBeenCalled();
    });

    it('resolves with null when the dispatch function does not include the middleware', async () => {
      const dispatch = buildDispatch() as unknown as Dispatch;

      await expect(renewAccessToken(dispatch)).resolves.toBeNull();
    });
  });
});
