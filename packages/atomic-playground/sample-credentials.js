import {getSampleSearchEngineConfiguration} from '@coveo/headless';

export async function getSearchCredentials() {
  const {organizationId, accessToken} = await getSampleSearchEngineConfiguration();
  return {organizationId, accessToken};
}

export const insightCredentials = {
  organizationId: 'searchuisamples',
  // This API key is intentionally public. It belongs to a sample organization used for samples/docs.
  accessToken: 'xx9446b04d-45d4-44a6-880c-22c6c04573ff',
  insightId: 'fc2ee6e0-8bda-4883-bfc6-ffc1b0ce34c7',
};
