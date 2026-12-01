import {defineSearchEngine} from '@coveo/headless-react/ssr-next';
import {config} from '../search-engine-config';

export const {
  searchEngineDefinition,
  useHydration,
  controllers: {
    useAuthorFacet,
    useParameterManager,
    useResultList,
    useSearchBox,
    useTabAll,
    useTabCountries,
    useTabVideos,
  },
} = defineSearchEngine(config);
