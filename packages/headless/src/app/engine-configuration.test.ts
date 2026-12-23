import {getSampleCommerceEngineConfiguration} from './commerce-engine/commerce-engine-configuration.js';
import {fetchSampleCredentials} from './engine-configuration.js';
import {getSampleInsightEngineConfiguration} from './insight-engine/insight-engine-configuration.js';
import {getSampleRecommendationEngineConfiguration} from './recommendation-engine/recommendation-engine-configuration.js';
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

  describe('#fetchSampleCredentials', () => {
    it('returns the organization ID and access token of the sample config, bypassing the browser cache', async () => {
      fetchMock.mockResolvedValue(
        sampleConfigResponse({
          schemaVersion: 1,
          organizationId: 'searchuisamples',
          accessToken: rotatedAccessToken,
        })
      );

      await expect(fetchSampleCredentials()).resolves.toEqual({
        organizationId: 'searchuisamples',
        accessToken: rotatedAccessToken,
      });
      expect(fetchMock).toHaveBeenCalledWith(sampleConfigUrl, {cache: 'no-cache'});
    });

    it('fetches the sample config on every call', async () => {
      fetchMock.mockImplementation(() =>
        Promise.resolve(
          sampleConfigResponse({organizationId: 'searchuisamples', accessToken: rotatedAccessToken})
        )
      );

      await fetchSampleCredentials();
      await fetchSampleCredentials();

      expect(fetchMock).toHaveBeenCalledTimes(2);
    });

    it('rejects when the sample config cannot be fetched', async () => {
      fetchMock.mockResolvedValue(new Response('Not found', {status: 404}));

      await expect(fetchSampleCredentials()).rejects.toThrow('HTTP 404');
    });

    it.each([
      ['is not an object', 'xx-token'],
      ['is null', null],
      ['has no organization ID', {accessToken: rotatedAccessToken}],
      ['has an empty organization ID', {organizationId: '', accessToken: rotatedAccessToken}],
      ['has no access token', {organizationId: 'searchuisamples'}],
      ['has an empty access token', {organizationId: 'searchuisamples', accessToken: ''}],
      [
        'has an access token that is not a string',
        {organizationId: 'searchuisamples', accessToken: 1},
      ],
    ])('rejects when the sample config %s', async (_, body) => {
      fetchMock.mockResolvedValue(sampleConfigResponse(body));

      await expect(fetchSampleCredentials()).rejects.toThrow();
    });
  });

  it.each([
    ['#getSampleSearchEngineConfiguration', getSampleSearchEngineConfiguration],
    ['#getSampleRecommendationEngineConfiguration', getSampleRecommendationEngineConfiguration],
    ['#getSampleInsightEngineConfiguration', getSampleInsightEngineConfiguration],
    ['#getSampleCommerceEngineConfiguration', getSampleCommerceEngineConfiguration],
  ])('%s uses the credentials of the sample config', async (_, getConfiguration) => {
    fetchMock.mockResolvedValue(
      sampleConfigResponse({organizationId: 'searchuisamples', accessToken: rotatedAccessToken})
    );

    const configuration = await getConfiguration();

    expect(configuration.organizationId).toBe('searchuisamples');
    expect(configuration.accessToken).toBe(rotatedAccessToken);
    expect(fetchMock).toHaveBeenCalledWith(sampleConfigUrl, {cache: 'no-cache'});
  });

  it('#getSampleSearchEngineConfiguration rejects when the sample config cannot be fetched', async () => {
    fetchMock.mockResolvedValue(new Response('Server error', {status: 500}));

    await expect(getSampleSearchEngineConfiguration()).rejects.toThrow('HTTP 500');
  });
});
