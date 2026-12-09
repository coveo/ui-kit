import type {Controller} from '@coveo/headless';
import {vi} from 'vitest';

function buildMockController(): Controller {
  return {
    subscribe: vi.fn(() => vi.fn()),
    state: {},
  } as Controller;
}

export function defineMockSearchController() {
  return {
    build: vi.fn((_engine) => {
      return buildMockController();
    }),
  };
}
