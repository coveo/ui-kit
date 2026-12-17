const sampleConfigUrl = 'https://static.cloud.coveo.com/sample-config/v1/sample-config.json';

let sampleAccessToken: Promise<string> | undefined;

/**
 * Fetches the current public sample API key from the sample config file on the CDN.
 *
 * Tests use this key so they keep working after the key is rotated, while the released
 * packages keep the key returned by `getSampleEngineConfiguration`.
 */
export function fetchSampleAccessToken(): Promise<string> {
  sampleAccessToken ??= fetchSampleConfig().catch((error) => {
    sampleAccessToken = undefined;
    throw error;
  });
  return sampleAccessToken;
}

async function fetchSampleConfig(): Promise<string> {
  const response = await fetch(sampleConfigUrl, {cache: 'no-cache'});
  if (!response.ok) {
    throw new Error(`Could not fetch the sample config: HTTP ${response.status}`);
  }
  const config: unknown = await response.json();
  if (
    typeof config !== 'object' ||
    config === null ||
    !('accessToken' in config) ||
    typeof config.accessToken !== 'string' ||
    !config.accessToken
  ) {
    throw new Error('The sample config has no access token');
  }
  return config.accessToken;
}
