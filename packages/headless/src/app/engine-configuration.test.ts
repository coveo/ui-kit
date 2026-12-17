import {interfaceLoad, logInterfaceLoad} from '../features/analytics/analytics-actions.js';
import {executeSearch} from '../features/search/search-actions.js';
import {getSampleCommerceEngineConfiguration} from './commerce-engine/commerce-engine-configuration.js';
import {
  fetchSampleAccessToken,
  getRenewAccessToken,
  getSampleEngineConfiguration,
} from './engine-configuration.js';
import {buildSearchEngine} from './search-engine/search-engine.js';
import {getSampleSearchEngineConfiguration} from './search-engine/search-engine-configuration.js';

const sampleConfigUrl = 'https://static.cloud.coveo.com/sample-config/v1/sample-config.json';
const rotatedAccessToken = 'xx00000000-0000-0000-0000-000000000000';

const sampleConfigResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {'Content-Type': 'application/json'},
  });

describe('sample engine configuration', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe('#fetchSampleAccessToken', () => {
    it('returns the access token of the sample config, bypassing the browser cache', async () => {
      fetchMock.mockResolvedValue(
        sampleConfigResponse({
          schemaVersion: 1,
          organizationId: 'searchuisamples',
          accessToken: rotatedAccessToken,
        })
      );

      await expect(fetchSampleAccessToken()).resolves.toBe(rotatedAccessToken);
      expect(fetchMock).toHaveBeenCalledWith(sampleConfigUrl, {cache: 'no-cache'});
    });

    it('rejects when the sample config cannot be fetched', async () => {
      fetchMock.mockResolvedValue(new Response('Not found', {status: 404}));

      await expect(fetchSampleAccessToken()).rejects.toThrow('HTTP 404');
    });

    it.each([
      ['is not an object', 'xx-token'],
      ['is null', null],
      ['is for another organization', {organizationId: 'other', accessToken: rotatedAccessToken}],
      ['has no access token', {organizationId: 'searchuisamples'}],
      ['has an empty access token', {organizationId: 'searchuisamples', accessToken: ''}],
      [
        'has an access token that is not a string',
        {organizationId: 'searchuisamples', accessToken: 1},
      ],
    ])('rejects when the sample config %s', async (_, body) => {
      fetchMock.mockResolvedValue(sampleConfigResponse(body));

      await expect(fetchSampleAccessToken()).rejects.toThrow();
    });
  });

  it.each([
    ['#getSampleEngineConfiguration', getSampleEngineConfiguration],
    ['#getSampleSearchEngineConfiguration', getSampleSearchEngineConfiguration],
    ['#getSampleCommerceEngineConfiguration', getSampleCommerceEngineConfiguration],
  ])('%s renews its access token from the sample config', (_, getConfiguration) => {
    const configuration = getConfiguration();

    expect(configuration.organizationId).toBe('searchuisamples');
    expect(configuration.accessToken).toMatch(/^xx/);
    expect(configuration.renewAccessToken).toBe(fetchSampleAccessToken);
  });

  describe('#getRenewAccessToken', () => {
    it('keeps the sample key renewal for the sample credentials', () => {
      expect(getRenewAccessToken(getSampleEngineConfiguration())).toBe(fetchSampleAccessToken);
    });

    it.each([
      ['organization', {organizationId: 'my-org'}],
      ['access token', {accessToken: 'my-token'}],
    ])('drops the sample key renewal when the %s is replaced', (_, overrides) => {
      expect(
        getRenewAccessToken({...getSampleEngineConfiguration(), ...overrides})
      ).toBeUndefined();
    });

    it('keeps a renewAccessToken function of the app', () => {
      const renewAccessToken = async () => 'renewed';

      expect(
        getRenewAccessToken({organizationId: 'my-org', accessToken: 'my-token', renewAccessToken})
      ).toBe(renewAccessToken);
    });
  });

  it('retries a search with the key of the sample config when the built-in key is rejected', async () => {
    const searchAuthorizations: (string | null)[] = [];
    fetchMock.mockImplementation(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = input instanceof Request ? input.url : input.toString();
      if (url === sampleConfigUrl) {
        return sampleConfigResponse({
          schemaVersion: 1,
          organizationId: 'searchuisamples',
          accessToken: rotatedAccessToken,
        });
      }
      if (url.includes('/rest/search/v2')) {
        const authorization = new Headers(init?.headers).get('Authorization');
        searchAuthorizations.push(authorization);
        return authorization === `Bearer ${rotatedAccessToken}`
          ? new Response(JSON.stringify({results: [], totalCount: 0}), {status: 200})
          : new Response(JSON.stringify({statusCode: 401}), {status: 401});
      }
      return new Response('{}', {status: 200});
    });
    const engine = buildSearchEngine({
      configuration: {
        ...getSampleSearchEngineConfiguration(),
        analytics: {enabled: false},
      },
      loggerOptions: {level: 'silent'},
    });

    await engine.dispatch(executeSearch({legacy: logInterfaceLoad(), next: interfaceLoad()}));

    await vi.waitFor(() =>
      expect(searchAuthorizations).toEqual([
        `Bearer ${getSampleEngineConfiguration().accessToken}`,
        `Bearer ${rotatedAccessToken}`,
      ])
    );
    expect(engine.state.configuration.accessToken).toBe(rotatedAccessToken);
  });

  it('does not fetch the sample config when an app replaces the sample credentials and its key is rejected', async () => {
    fetchMock.mockImplementation(
      async () => new Response(JSON.stringify({statusCode: 401}), {status: 401})
    );
    const engine = buildSearchEngine({
      configuration: {
        ...getSampleSearchEngineConfiguration(),
        organizationId: 'my-org',
        accessToken: 'my-token',
        analytics: {enabled: false},
      },
      loggerOptions: {level: 'silent'},
    });

    await engine.dispatch(executeSearch({legacy: logInterfaceLoad(), next: interfaceLoad()}));

    await vi.waitFor(() => expect(engine.state.search.error?.statusCode).toBe(401));
    expect(fetchMock).not.toHaveBeenCalledWith(sampleConfigUrl, expect.anything());
    expect(engine.state.configuration.accessToken).toBe('my-token');
  });
});
