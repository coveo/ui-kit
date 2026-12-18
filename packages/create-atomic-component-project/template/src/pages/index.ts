import {waitForAtomic} from '../utils/atomic';

async function fetchSampleCredentials() {
  const response = await fetch(
    'https://static.cloud.coveo.com/sample-config/v1/sample-config.json',
    {cache: 'no-cache'}
  );
  if (!response.ok) {
    throw new Error(`Unable to fetch the sample configuration (HTTP ${response.status}).`);
  }
  const {organizationId, accessToken} = await response.json();
  return {organizationId, accessToken};
}

async function main() {
  await waitForAtomic();
  await customElements.whenDefined('atomic-search-interface');
  const searchInterface: HTMLAtomicSearchInterfaceElement =
    document.querySelector('atomic-search-interface')!;
  // The public sample organization's API key is rotated, so it is fetched from the Coveo CDN.
  await searchInterface.initialize(await fetchSampleCredentials());

  searchInterface.executeFirstSearch();
}

export default main;
