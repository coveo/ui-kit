import {buildProviderWithDefinition} from '@coveo/headless-react/ssr-commerce-next';
import {
  listingEngineDefinition,
  searchEngineDefinition,
  standaloneEngineDefinition,
} from '@/lib/commerce-engine';

// Wraps listing pages to provide context for listing-specific hooks
export const ListingProvider = buildProviderWithDefinition(listingEngineDefinition);

// Wraps search pages to provide context for search-specific hooks
export const SearchProvider = buildProviderWithDefinition(searchEngineDefinition);

// Wraps the pages that send no search or listing request (for example, the cart and product pages)
export const StandaloneProvider = buildProviderWithDefinition(standaloneEngineDefinition);
