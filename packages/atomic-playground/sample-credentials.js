import {getSampleSearchEngineConfiguration} from '@coveo/headless';

export async function getSearchCredentials() {
  const {organizationId, accessToken} = await getSampleSearchEngineConfiguration();
  return {organizationId, accessToken};
}

const SAMPLE_INSIGHT_ID = 'fc2ee6e0-8bda-4883-bfc6-ffc1b0ce34c7';

export async function getInsightCredentials() {
  return {...(await getSearchCredentials()), insightId: SAMPLE_INSIGHT_ID};
}
