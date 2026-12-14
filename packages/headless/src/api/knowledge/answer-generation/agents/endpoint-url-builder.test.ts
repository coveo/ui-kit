import {describe, expect, it} from 'vitest';
import type {PlatformEnvironment} from '../../../../utils/url-utils.js';
import {buildBaseAnswerGenerationUrl} from './endpoint-url-builder.js';

describe('buildBaseAnswerGenerationUrl', () => {
  const environment: PlatformEnvironment = 'prod';
  const organizationId = 'my-test-org';
  const agentId = 'agent-123';
  const proxyBaseUrl = 'https://search-proxy.example.com';
  const expectedError = 'Missing required parameters for answer endpoint';

  it('builds the agent URL on the organization endpoint using a trimmed agent ID', () => {
    const url = buildBaseAnswerGenerationUrl(`  ${agentId}  `, organizationId, environment);

    expect(url).toBe(
      `https://my-test-org.org.coveo.com/api/v1/organizations/${organizationId}/agents/${agentId}`
    );
  });

  it('builds the agent URL on the organization endpoint of the given environment', () => {
    const url = buildBaseAnswerGenerationUrl(agentId, organizationId, 'dev');

    expect(url).toBe(
      `https://my-test-org.orgdev.coveo.com/api/v1/organizations/${organizationId}/agents/${agentId}`
    );
  });

  it('builds the agent URL on the organization endpoint when the API base URL is undefined', () => {
    const url = buildBaseAnswerGenerationUrl(agentId, organizationId, environment, undefined);

    expect(url).toBe(
      `https://my-test-org.org.coveo.com/api/v1/organizations/${organizationId}/agents/${agentId}`
    );
  });

  it('appends the agent path to the API base URL (proxy) when one is provided', () => {
    const url = buildBaseAnswerGenerationUrl(agentId, organizationId, environment, proxyBaseUrl);

    expect(url).toBe(`${proxyBaseUrl}/api/v1/organizations/${organizationId}/agents/${agentId}`);
  });

  it('throws when organization ID is missing', () => {
    expect(() => buildBaseAnswerGenerationUrl('agent', '', environment)).toThrow(expectedError);
  });

  it('throws when organization ID is missing even with an API base URL', () => {
    expect(() => buildBaseAnswerGenerationUrl('agent', '', environment, proxyBaseUrl)).toThrow(
      expectedError
    );
  });

  it('throws when agent ID is blank after trimming', () => {
    expect(() => buildBaseAnswerGenerationUrl('   ', organizationId, environment)).toThrow(
      expectedError
    );
  });

  it('throws when the API base URL is empty', () => {
    expect(() => buildBaseAnswerGenerationUrl(agentId, organizationId, environment, '')).toThrow(
      expectedError
    );
  });
});
