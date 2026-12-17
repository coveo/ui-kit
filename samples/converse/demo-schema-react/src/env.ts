import {PUBLIC_SAMPLE_CONFIGURATION} from './public-sample-configuration.js';

type RequiredEnvKey =
  | 'VITE_COVEO_ORGANIZATION_ID'
  | 'VITE_COVEO_AGENT_CONFIGURATION_ID'
  | 'VITE_COVEO_TRACKING_ID'
  | 'VITE_COVEO_LANGUAGE'
  | 'VITE_COVEO_COUNTRY'
  | 'VITE_COVEO_CURRENCY';
type PlatformEnvironment = 'prod' | 'dev' | 'stg' | 'hipaa';

function parseBoolean(value: string | undefined): boolean | undefined {
  if (!value) {
    return undefined;
  }

  const normalized = value.trim().toLowerCase();
  if (normalized === 'true' || normalized === '1' || normalized === 'yes') {
    return true;
  }

  if (normalized === 'false' || normalized === '0' || normalized === 'no') {
    return false;
  }

  return undefined;
}

function getRequiredEnvValue(key: RequiredEnvKey): string {
  const value = import.meta.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }

  return value;
}

function getOptionalEnvValue(key: string): string | undefined {
  const value = import.meta.env[key];
  if (!value || typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed.length ? trimmed : undefined;
}

function resolvePlatformEnvironment(): PlatformEnvironment {
  const candidate = getOptionalEnvValue('VITE_COVEO_PLATFORM_ENVIRONMENT');
  if (candidate === 'prod' || candidate === 'dev' || candidate === 'stg' || candidate === 'hipaa') {
    return candidate;
  }

  return 'dev';
}

/**
 * The organization and everything bound to it: credentials, agent configuration id,
 * tracking id, locale and platform environment.
 *
 * With no `VITE_COVEO_ORGANIZATION_ID`, {@link PUBLIC_SAMPLE_CONFIGURATION} is applied
 * as a bundle and partial overrides of these keys are ignored. They are not
 * independent: the token and tracking id belong to that organization, and it exists
 * only in production — honouring a stray `VITE_COVEO_PLATFORM_ENVIRONMENT=dev` would
 * point the app at `searchuisamples.orgdev.coveo.com`, which does not exist.
 *
 * Transport settings (`VITE_COVEO_ENDPOINT`, `VITE_COVEO_USE_VITE_PROXY`) are not part
 * of the bundle and are always honoured, since `dev:mock` and `dev:agent-gateway` set
 * them without an organization.
 */
function resolveOrganizationConfiguration() {
  const organizationId = getOptionalEnvValue('VITE_COVEO_ORGANIZATION_ID');

  if (organizationId === undefined) {
    return {
      organizationId: PUBLIC_SAMPLE_CONFIGURATION.VITE_COVEO_ORGANIZATION_ID,
      accessToken: PUBLIC_SAMPLE_CONFIGURATION.VITE_COVEO_ACCESS_TOKEN,
      agentConfigurationId: PUBLIC_SAMPLE_CONFIGURATION.VITE_COVEO_AGENT_CONFIGURATION_ID,
      trackingId: PUBLIC_SAMPLE_CONFIGURATION.VITE_COVEO_TRACKING_ID,
      language: PUBLIC_SAMPLE_CONFIGURATION.VITE_COVEO_LANGUAGE,
      country: PUBLIC_SAMPLE_CONFIGURATION.VITE_COVEO_COUNTRY,
      currency: PUBLIC_SAMPLE_CONFIGURATION.VITE_COVEO_CURRENCY,
      environment: PUBLIC_SAMPLE_CONFIGURATION.VITE_COVEO_PLATFORM_ENVIRONMENT,
    };
  }

  return {
    organizationId,
    // Optional: mock mode does not use it. For a live backend, set VITE_COVEO_ACCESS_TOKEN.
    accessToken: getOptionalEnvValue('VITE_COVEO_ACCESS_TOKEN') ?? '',
    agentConfigurationId: getRequiredEnvValue('VITE_COVEO_AGENT_CONFIGURATION_ID'),
    trackingId: getRequiredEnvValue('VITE_COVEO_TRACKING_ID'),
    language: getRequiredEnvValue('VITE_COVEO_LANGUAGE'),
    country: getRequiredEnvValue('VITE_COVEO_COUNTRY'),
    currency: getRequiredEnvValue('VITE_COVEO_CURRENCY'),
    environment: resolvePlatformEnvironment(),
  };
}

/**
 * The fixed converse path the unified endpoint serves. Converse POSTs to an
 * `endpoint` verbatim, appending nothing, so the proxy and override flows
 * need the full URL.
 */
function getConverseUrl(baseUrl: string, organizationId: string): string {
  const normalizedBase = baseUrl.replace(/\/+$/, '');
  return `${normalizedBase}/api/preview/organizations/${organizationId}/converse`;
}

function shouldUseViteProxy() {
  const configured = parseBoolean(getOptionalEnvValue('VITE_COVEO_USE_VITE_PROXY'));

  if (configured !== undefined) {
    return configured;
  }

  return import.meta.env.DEV;
}

/**
 * Where the session sends its requests. Through the Vite proxy or to
 * `VITE_COVEO_ENDPOINT`, the sample builds the full converse URL; otherwise
 * it passes the platform environment and lets converse derive the URL.
 */
function resolveTransport(
  organizationId: string,
  environment: PlatformEnvironment
): {endpoint: string} | {environment: PlatformEnvironment} {
  if (shouldUseViteProxy()) {
    return {endpoint: getConverseUrl(window.location.origin, organizationId)};
  }

  const endpointOverride = getOptionalEnvValue('VITE_COVEO_ENDPOINT');
  if (endpointOverride !== undefined) {
    return {endpoint: getConverseUrl(endpointOverride, organizationId)};
  }

  return {environment};
}

export function getSampleConfiguration() {
  const {environment, ...organization} = resolveOrganizationConfiguration();

  return {
    ...organization,
    transport: resolveTransport(organization.organizationId, environment),
  };
}
