import type {SearchEngine} from '@coveo/headless';
import {vi} from 'vitest';

export const createMockSearchEngine = () =>
  ({
    state: {},
    subscribe: vi.fn(() => vi.fn()), // Returns unsubscribe function
    dispatch: vi.fn(),
  }) as unknown as SearchEngine;
