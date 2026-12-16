type PlatformEnvironment = 'prod' | 'dev' | 'stg' | 'hipaa';

type PlatformEndpointType = 'admin' | 'analytics' | 'platform';

export interface ResolveOrganizationEndpointOptions {
  environment?: PlatformEnvironment;
  endpointType?: PlatformEndpointType;
}

export function getOrganizationEndpoint(
  organizationId: string,
  {
    // Stryker disable next-line StringLiteral: the production default and empty environment share the same suffix.
    environment = 'prod',
    endpointType = 'platform',
  }: ResolveOrganizationEndpointOptions = {}
) {
  const environmentSuffix = environment === 'prod' ? '' : environment;
  const endpointTypePart = endpointType === 'platform' ? '' : `.${endpointType}`;

  return `https://${organizationId}${endpointTypePart}.org${environmentSuffix}.coveo.com`;
}
