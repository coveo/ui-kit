<script setup lang="ts">
/* oxlint-disable @typescript-eslint/no-unused-vars -- <> */
import {onMounted} from 'vue';
import ResultsList from './ResultsList.vue';
import SearchPageFacets from './SearchPageFacets.vue';
import TopBar from './TopBar.vue';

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

async function initInterface() {
  await customElements.whenDefined('atomic-search-interface');
  const searchInterface = document.querySelector(
    'atomic-search-interface'
  ) as HTMLAtomicSearchInterfaceElement;

  // Initialization, with the public sample organization's API key from the Coveo CDN
  await searchInterface.initialize(await fetchSampleCredentials());

  // Trigger a first search
  searchInterface.executeFirstSearch();
}

onMounted(initInterface);
</script>

<template>
  <atomic-search-interface>
    <atomic-search-layout>
      <atomic-layout-section section="search">
        <atomic-search-box></atomic-search-box>
      </atomic-layout-section>
      <atomic-layout-section section="facets">
        <SearchPageFacets />
      </atomic-layout-section>
      <atomic-layout-section section="main">
        <atomic-layout-section section="status">
          <atomic-breadbox></atomic-breadbox>
          <TopBar />
        </atomic-layout-section>
        <atomic-layout-section section="pagination">
          <ResultsList />
        </atomic-layout-section>
      </atomic-layout-section>
    </atomic-search-layout>
  </atomic-search-interface>
</template>
