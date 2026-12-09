import {
  buildMockCommerceEngine,
  buildMockSearchEngine,
} from '@coveo/headless-src/test/mock-engine-v2.js';
import {vi} from 'vitest';
import type {SSRCommerceEngine} from '../commerce/factories/build-factory.js';
import type {SSRSearchEngine} from '../search/types/build.js';

export function buildMockSSRSearchEngine(
  initialState: Parameters<typeof buildMockSearchEngine>[0]
): SSRSearchEngine {
  return {
    ...buildMockSearchEngine(initialState),
    waitForSearchCompletedAction: vi.fn(),
  };
}

export function buildMockSSRCommerceEngine(
  initialState: Parameters<typeof buildMockCommerceEngine>[0]
): SSRCommerceEngine {
  return {
    ...buildMockCommerceEngine(initialState),
    waitForRequestCompletedAction: vi.fn(),
  };
}
