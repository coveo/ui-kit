const sampleConfigUrl = 'https://static.cloud.coveo.com/sample-config/v1/sample-config.json';

/**
 * Fetches the organization ID and public API key of the Coveo sample organization from the Coveo
 * CDN. The key is rotated, so it is fetched at runtime instead of being hard-coded.
 */
export async function fetchSampleCredentials(): Promise<{
  organizationId: string;
  accessToken: string;
}> {
  const response = await fetch(sampleConfigUrl, {cache: 'no-cache'});
  if (!response.ok) {
    throw new Error(`Unable to fetch the sample configuration (HTTP ${response.status}).`);
  }
  const {organizationId, accessToken} = await response.json();
  return {organizationId, accessToken};
}
