import {vi} from 'vitest';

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
