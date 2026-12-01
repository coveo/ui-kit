import {defineCommerceEngine} from '@coveo/headless-react/ssr-commerce-next';
import engineConfig from './commerce-engine-config';

const engineDefinition = defineCommerceEngine(engineConfig);

export const {
  listingEngineDefinition,
  searchEngineDefinition,
  standaloneEngineDefinition,
  useEngine,
} = engineDefinition;

export const {
  useBreadcrumbManager,
  useCart,
  useCommerceContext,
  useDidYouMean,
  useFacetGenerator,
  useInstantProducts,
  useNotifyTrigger,
  usePagination,
  useParameterManager,
  usePopularBoughtRecs,
  usePopularViewedRecs,
  useProductList,
  useProductView,
  useQueryTrigger,
  useRecentQueriesList,
  useSearchBox,
  useSort,
  useStandaloneSearchBox,
  useSummary,
} = engineDefinition.controllers;
