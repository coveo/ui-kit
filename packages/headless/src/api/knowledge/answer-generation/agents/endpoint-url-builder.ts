import type {PlatformEnvironment} from '../../../../utils/url-utils.js';
import {getApiBaseUrlOrOrganizationEndpoint} from '../../../platform-client.js';

/**
 * Builds the base URL for answer generation requests based on the agent ID, organization ID, and environment.
 * When an API base URL (proxy) is provided, it replaces the organization endpoint.
 */
export const buildBaseAnswerGenerationUrl = (
  agentId: string,
  organizationId: string,
  environment: PlatformEnvironment,
  apiBaseUrl?: string
): string => {
  const platformEndpoint = getApiBaseUrlOrOrganizationEndpoint(
    apiBaseUrl,
    organizationId,
    environment
  );

  const trimmedAgentId = agentId?.trim();
  if (!platformEndpoint || !organizationId || !trimmedAgentId) {
    throw new Error('Missing required parameters for answer endpoint');
  }
  const basePath = `/api/v1/organizations/${organizationId}/agents`;
  return `${platformEndpoint}${basePath}/${trimmedAgentId}`;
};
