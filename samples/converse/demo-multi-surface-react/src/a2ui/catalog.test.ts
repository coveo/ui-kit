import {describe, expect, it} from 'vitest';
import {createStorefrontCatalog} from './catalog.js';

describe('createStorefrontCatalog', () => {
  it('declares A2-UI 1.0, so the renderer applies the 1.0 identifier checks', () => {
    expect(createStorefrontCatalog().protocolVersion).toBe('1.0');
  });
});
