import {defineCommerceEngine} from '@coveo/headless-react/ssr-commerce-next';
import engineConfig from './commerce-engine-config';

const engineDefinition = defineCommerceEngine(engineConfig);

export const {listingEngineDefinition, searchEngineDefinition, standaloneEngineDefinition} =
  engineDefinition;

export const {
  useCart,
  useCommerceContext,
  useProductList,
  useDidYouMean,
  useInstantProducts,
  usePagination,
  usePopularBought,
  usePopularViewed,
  useViewedTogether,
  useProductView,
  useSearchBox,
  useSort,
  useStandaloneSearchBox,
  useSummary,
  useFacetGenerator,
  useBreadcrumbManager,
  useParameterManager,
  useProductEnrichment,
} = engineDefinition.controllers;
