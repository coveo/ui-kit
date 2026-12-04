import {vi} from 'vitest';
import {EventType} from '../events';

type FetchModule = typeof import('./fetch');

describe('fetch', () => {
  let actual: FetchModule;

  beforeEach(async () => {
    actual = await vi.importActual<FetchModule>('./fetch');
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('should use the global fetch of the moment it is called, even when patched after import', async () => {
    const patchedFetch = vi.fn().mockResolvedValue(new Response('{}'));
    vi.stubGlobal('fetch', patchedFetch);

    await actual.fetch('https://analytics.example.com/rest/v15/analytics/custom', {method: 'POST'});

    expect(patchedFetch).toHaveBeenCalledWith(
      'https://analytics.example.com/rest/v15/analytics/custom',
      {method: 'POST'}
    );
  });

  it('should throw an error that names the fix when the runtime has no global fetch', () => {
    vi.stubGlobal('fetch', undefined);

    expect(() => actual.fetch('https://analytics.example.com')).toThrow(actual.missingFetchMessage);
  });
});

describe('AnalyticsFetchClient without a global fetch', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it('should log an error that names the fix and not send the event', async () => {
    const actual = await vi.importActual<FetchModule>('./fetch');
    const {fetch: mockedFetch} = await import('./fetch');
    vi.mocked(mockedFetch).mockImplementation(actual.fetch);
    const {AnalyticsFetchClient} = await import('./analyticsFetchClient');
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.stubGlobal('fetch', undefined);

    const client = new AnalyticsFetchClient({
      baseUrl: 'https://analytics.example.com/rest/v15',
      visitorIdProvider: {
        getCurrentVisitorId: async () => 'visitor',
        setCurrentVisitorId: () => {},
      },
    });

    await expect(client.sendEvent(EventType.custom, {})).resolves.toBeUndefined();
    expect(consoleError).toHaveBeenCalledWith(
      'An error has occurred when sending the event.',
      expect.objectContaining({message: actual.missingFetchMessage})
    );
  });
});
