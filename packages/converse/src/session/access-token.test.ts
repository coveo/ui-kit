import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type Mock,
  type MockInstance,
} from 'vitest';
import {holdAccessToken} from './access-token.js';

type Result = {success: true} | {success: false; status?: number};

const success: Result = {success: true};
const rejected = (status: number): Result => ({success: false, status});

function jwt(claims: Record<string, unknown>): string {
  const encode = (value: object) =>
    btoa(JSON.stringify(value)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  return `${encode({alg: 'HS256', typ: 'JWT'})}.${encode(claims)}.signature`;
}

const expiringIn = (seconds: number, claims: Record<string, unknown> = {}) =>
  jwt({...claims, exp: Math.floor(Date.now() / 1000) + seconds});

const passTime = (ms: number) => vi.setSystemTime(Date.now() + ms);

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return {promise, resolve, reject};
}

const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

describe('holdAccessToken', () => {
  let send: Mock<(accessToken: string) => Promise<Result>>;
  let renewAccessToken: Mock<() => Promise<string>>;
  let warn: MockInstance<typeof console.warn>;

  const sentTokens = () => send.mock.calls.map(([accessToken]) => accessToken);

  beforeEach(() => {
    send = vi.fn<(accessToken: string) => Promise<Result>>().mockResolvedValue(success);
    renewAccessToken = vi.fn<() => Promise<string>>().mockResolvedValue('token-2');
    warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.useFakeTimers({toFake: ['Date']});
  });

  afterEach(() => {
    vi.useRealTimers();
    warn.mockRestore();
  });

  it('sends the configured token, even an expiring one, and returns its rejection without renewAccessToken', async () => {
    const accessToken = expiringIn(0);
    send.mockResolvedValueOnce(rejected(401));

    await expect(holdAccessToken({accessToken})(send)).resolves.toEqual(rejected(401));

    expect(sentTokens()).toEqual([accessToken]);
  });

  it.each([401, 419])(
    'renews the token on a %i, then sends the request and every later one with the new token, never renewed ahead when already in its last minute',
    async (status) => {
      const renewed = expiringIn(30);
      renewAccessToken.mockResolvedValueOnce(renewed);
      send.mockResolvedValueOnce(rejected(status));
      const withAccessToken = holdAccessToken({accessToken: 'token-1', renewAccessToken});

      await expect(withAccessToken(send)).resolves.toBe(success);
      await withAccessToken(send);

      expect(renewAccessToken).toHaveBeenCalledTimes(1);
      expect(sentTokens()).toEqual(['token-1', renewed, renewed]);
    }
  );

  it.each([403, 500])('returns a %i without renewing the token', async (status) => {
    send.mockResolvedValueOnce(rejected(status));

    const result = await holdAccessToken({accessToken: 'token-1', renewAccessToken})(send);

    expect(result).toEqual(rejected(status));
    expect(renewAccessToken).not.toHaveBeenCalled();
    expect(sentTokens()).toEqual(['token-1']);
  });

  const [aheadToken, offline] = [expiringIn(120), () => Promise.reject(new Error('offline'))];
  it.each([
    ['rejects', 'token-1', offline, ['token-1']],
    ['resolves with a blank token', 'token-1', async () => ' ', ['token-1']],
    [
      'resolves with a token rejected too',
      'token-1',
      async () => 'token-2',
      ['token-1', 'token-2'],
    ],
    ['fails ahead of the request', aheadToken, offline, [aheadToken]],
    [
      'resolves ahead of the request with a token rejected too',
      aheadToken,
      async () => 'token-2',
      ['token-2'],
    ],
  ])(
    'returns the rejection, renewing once, when the renewal %s',
    async (_, accessToken, renewal, tokens) => {
      renewAccessToken.mockImplementationOnce(renewal);
      send.mockResolvedValue(rejected(401));
      const withAccessToken = holdAccessToken({accessToken, renewAccessToken});
      passTime(61_000);

      await expect(withAccessToken(send)).resolves.toEqual(rejected(401));

      expect(renewAccessToken).toHaveBeenCalledTimes(1);
      expect(sentTokens()).toEqual(tokens);
    }
  );

  it('shares one renewal between the requests rejected meanwhile and those sent meanwhile', async () => {
    const renewal = deferred<string>();
    renewAccessToken.mockReturnValueOnce(renewal.promise);
    send.mockResolvedValueOnce(rejected(401)).mockResolvedValueOnce(rejected(419));
    const withAccessToken = holdAccessToken({accessToken: 'token-1', renewAccessToken});

    const rejectedRequests = [withAccessToken(send), withAccessToken(send)];
    await flush();
    const sentMeanwhile = withAccessToken(send);
    await flush();
    expect(send).toHaveBeenCalledTimes(2);

    renewal.resolve('token-2');
    await Promise.all([...rejectedRequests, sentMeanwhile]);

    expect(renewAccessToken).toHaveBeenCalledTimes(1);
    expect(sentTokens()).toEqual(['token-1', 'token-1', 'token-2', 'token-2', 'token-2']);
  });

  it('resends a request rejected after another one renewed its token, without renewing again', async () => {
    const late = deferred<Result>();
    send.mockReturnValueOnce(late.promise).mockResolvedValueOnce(rejected(401));
    const withAccessToken = holdAccessToken({accessToken: 'token-1', renewAccessToken});
    const lateRequest = withAccessToken(send);
    await withAccessToken(send);

    late.resolve(rejected(401));

    await expect(lateRequest).resolves.toBe(success);
    expect(renewAccessToken).toHaveBeenCalledTimes(1);
    expect(sentTokens()).toEqual(['token-1', 'token-1', 'token-2', 'token-2']);
  });

  it('resends a request that waited for a failed renewal with a token renewed since, without renewing again', async () => {
    const failing = deferred<string>();
    renewAccessToken.mockReturnValueOnce(failing.promise);
    const late = deferred<Result>();
    send
      .mockResolvedValueOnce(rejected(401))
      .mockReturnValueOnce(late.promise)
      .mockResolvedValueOnce(rejected(401));
    const withAccessToken = holdAccessToken({accessToken: 'token-1', renewAccessToken});
    const renewing = withAccessToken(send);
    await flush();
    const waiting = withAccessToken(send);

    failing.reject(new Error('offline'));
    await expect(renewing).resolves.toEqual(rejected(401));
    await flush();
    expect(send).toHaveBeenCalledTimes(2);
    await expect(withAccessToken(send)).resolves.toBe(success);
    late.resolve(rejected(401));

    await expect(waiting).resolves.toBe(success);
    expect(renewAccessToken).toHaveBeenCalledTimes(2);
    expect(sentTokens()).toEqual(['token-1', 'token-1', 'token-1', 'token-2', 'token-2']);
  });

  it('waits for the renewal in progress when rejected, even with a token renewed since it was sent', async () => {
    const secondRenewal = deferred<string>();
    renewAccessToken.mockResolvedValueOnce('token-2').mockReturnValueOnce(secondRenewal.promise);
    const late = deferred<Result>();
    send
      .mockReturnValueOnce(late.promise)
      .mockResolvedValueOnce(rejected(401))
      .mockResolvedValueOnce(success)
      .mockResolvedValueOnce(rejected(401));
    const withAccessToken = holdAccessToken({accessToken: 'token-1', renewAccessToken});
    const lateRequest = withAccessToken(send);
    await withAccessToken(send);
    const renewing = withAccessToken(send);
    await flush();

    late.resolve(rejected(401));
    await flush();
    secondRenewal.resolve('token-3');

    await expect(lateRequest).resolves.toBe(success);
    await renewing;
    const tokens = ['token-1', 'token-1', 'token-2', 'token-2', 'token-3', 'token-3'];
    expect(sentTokens()).toEqual(tokens);
  });

  it('fails the requests waiting on a renewal that has not settled within 10 seconds, then renews again', async () => {
    vi.useFakeTimers();
    renewAccessToken.mockReturnValueOnce(new Promise(() => {}));
    send
      .mockResolvedValueOnce(rejected(401))
      .mockResolvedValueOnce(success)
      .mockResolvedValueOnce(rejected(401));
    const withAccessToken = holdAccessToken({accessToken: 'token-1', renewAccessToken});
    const stuck = withAccessToken(send);
    await vi.advanceTimersByTimeAsync(0);
    const sentMeanwhile = withAccessToken(send);

    await vi.advanceTimersByTimeAsync(9_999);
    expect(send).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);

    await expect(stuck).resolves.toEqual(rejected(401));
    await expect(sentMeanwhile).resolves.toBe(success);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('did not settle within 10 seconds'));
    await withAccessToken(send);
    expect(renewAccessToken).toHaveBeenCalledTimes(2);
    expect(sentTokens()).toEqual(['token-1', 'token-1', 'token-1', 'token-2']);
  });

  it('sends a request atOnce with a token in its last minute, without renewing it first', async () => {
    const accessToken = expiringIn(120);
    const withAccessToken = holdAccessToken({accessToken, renewAccessToken});
    passTime(61_000);

    await withAccessToken(send, {atOnce: true});

    expect(renewAccessToken).not.toHaveBeenCalled();
    expect(sentTokens()).toEqual([accessToken]);
  });

  it('joins a request that renewAccessToken makes to the renewal it runs in', async () => {
    const withAccessToken = holdAccessToken({accessToken: expiringIn(120), renewAccessToken});
    let fromCallback: Promise<Result> | undefined;
    renewAccessToken.mockImplementationOnce(() => {
      fromCallback = withAccessToken(send);
      return Promise.resolve('token-2');
    });
    passTime(61_000);

    await withAccessToken(send);
    await fromCallback;

    expect(renewAccessToken).toHaveBeenCalledTimes(1);
    expect(sentTokens()).toEqual(['token-2', 'token-2']);
  });

  it.each([
    ['a JWT that expires in more than 60 seconds as it is', expiringIn(120), 0, false],
    ['a JWT without an expiry as it is', jwt({sub: 'shopper'}), 61_000, false],
    ['a token that is not a JWT as it is', 'xx-opaque-token', 61_000, false],
    ['a JWT already in its last minute when configured as it is', expiringIn(30), 0, false],
    ['a new token once its JWT has entered its last minute', expiringIn(120), 61_000, true],
  ])('sends a request with %s', async (_, accessToken, elapsed, renewsAhead) => {
    const withAccessToken = holdAccessToken({accessToken, renewAccessToken});
    passTime(elapsed);

    await withAccessToken(send);

    expect(sentTokens()).toEqual([renewsAhead ? 'token-2' : accessToken]);
  });
});
