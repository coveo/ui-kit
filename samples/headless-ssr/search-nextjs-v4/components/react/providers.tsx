'use client';

import {buildProviderWithDefinition} from '@coveo/headless-react/ssr-next';
import {searchEngineDefinition} from '@/lib/react/engine';

// Renders the static state fetched on the server, hydrates it in the browser and serves the controller hooks.
export const SearchProvider = buildProviderWithDefinition(searchEngineDefinition);
