/**
 * Configuration of the public `searchuisamples` organization — the same org the
 * other samples use through `getSampleSearchEngineConfiguration()`. This
 * organization has the commerce agent enabled, so the sample runs with no
 * configuration at all, which is what lets it be opened straight from a
 * pkg.pr.new preview link. Its intentionally-public API key is rotated, so it is
 * not bundled: {@link fetchPublicSampleAccessToken} reads it from the Coveo CDN
 * when the app starts.
 *
 * Shared between `src/env.ts` (browser) and `vite.config.ts` (dev-server proxy)
 * so both ends agree on which organization they are talking to. It deliberately
 * reads no environment variables, since `vite.config.ts` needs these values
 * before `import.meta.env` exists.
 *
 * Applied as a BUNDLE, and only when `VITE_COVEO_ORGANIZATION_ID` is unset: the
 * agent configuration id, tracking id, locale and platform environment all belong to this org, so
 * mixing them with a different organization would produce a subtly broken
 * configuration. Setting an organization therefore opts out of every default
 * here, preserving the previous behaviour for anyone with a `.env.local`.
 */
export const PUBLIC_SAMPLE_CONFIGURATION = {
  VITE_COVEO_ORGANIZATION_ID: 'searchuisamples',
  VITE_COVEO_AGENT_CONFIGURATION_ID: '45f853eb-5713-4392-bcd8-9b05ba8e38a5',
  VITE_COVEO_TRACKING_ID: 'sports-ui-samples',
  VITE_COVEO_LANGUAGE: 'en',
  VITE_COVEO_COUNTRY: 'US',
  VITE_COVEO_CURRENCY: 'USD',
  // `searchuisamples` is a production organization; it has no `dev` counterpart.
  VITE_COVEO_PLATFORM_ENVIRONMENT: 'prod',
} as const;

const PUBLIC_SAMPLE_CONFIGURATION_URL =
  'https://static.cloud.coveo.com/sample-config/v1/sample-config.json';

/**
 * Fetches the current API key of the public sample organization from the Coveo CDN.
 *
 * @throws If the CDN does not answer, or its file is not for the public sample organization.
 */
export async function fetchPublicSampleAccessToken(): Promise<string> {
  const response = await fetch(PUBLIC_SAMPLE_CONFIGURATION_URL, {cache: 'no-cache'});
  if (!response.ok) {
    throw new Error(`Unable to fetch the sample configuration (HTTP ${response.status}).`);
  }

  const {organizationId, accessToken} = (await response.json()) as Record<string, unknown>;
  if (organizationId !== PUBLIC_SAMPLE_CONFIGURATION.VITE_COVEO_ORGANIZATION_ID) {
    throw new Error(
      `The sample configuration is for organization ${String(organizationId)}, not ${PUBLIC_SAMPLE_CONFIGURATION.VITE_COVEO_ORGANIZATION_ID}.`
    );
  }
  if (typeof accessToken !== 'string' || accessToken === '') {
    throw new Error('The sample configuration holds no API key.');
  }

  return accessToken;
}
