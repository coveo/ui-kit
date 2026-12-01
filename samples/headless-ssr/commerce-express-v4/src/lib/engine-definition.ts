import {defineCommerceEngine} from '@coveo/headless/ssr-commerce-next';
import {engineConfig} from './engine-config.js';

export const {searchEngineDefinition, listingEngineDefinition} = defineCommerceEngine(engineConfig);
