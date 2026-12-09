import {describe, expect, it, vi} from 'vitest';
import * as atomic from './index.js';
import * as loader from './loader.js';

vi.mock('./autoloader/index.js', () => ({registerAutoloader: vi.fn()}));
vi.mock('./versions.js', () => ({atomicVersion: '0.0.0', headlessVersion: '0.0.0'}));

describe('index', () => {
  it('should export the loader of @coveo/atomic/loader', () => {
    expect(atomic.defineCustomElements).toBe(loader.defineCustomElements);
    expect(atomic.atomicVersion).toBe(loader.atomicVersion);
    expect(atomic.headlessVersion).toBe(loader.headlessVersion);
  });
});
