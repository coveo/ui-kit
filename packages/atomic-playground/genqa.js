import './load-atomic.js';
import './nav.js';
import {getSearchCredentials} from './sample-credentials.js';

await customElements.whenDefined('atomic-search-interface');

const searchInterface = document.querySelector('atomic-search-interface');
await searchInterface.initialize({
  ...(await getSearchCredentials()),
  search: {
    pipeline: 'genqatest',
  },
});
searchInterface.executeFirstSearch();
