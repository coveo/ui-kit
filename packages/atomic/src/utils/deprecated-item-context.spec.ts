import {afterEach, describe, expect, it, vi} from 'vitest';
import {productContext, resultContext} from './deprecated-item-context';

describe('deprecated-item-context', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    {helper: resultContext, parentName: 'atomic-result', replacement: 'fetchResultContext'},
    {helper: productContext, parentName: 'atomic-product', replacement: 'fetchProductContext'},
  ])(
    'should resolve with the item of the parent $parentName and log one warning that names $replacement',
    async ({helper, parentName, replacement}) => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const item = {};
      const parent = document.createElement(parentName);
      parent.addEventListener('atomic/resolveResult', (event) =>
        (event as CustomEvent<(item: object) => void>).detail(item)
      );
      const elements = [document.createElement('div'), document.createElement('div')];
      parent.append(...elements);

      const items = await Promise.all(elements.map((element) => helper(element)));

      expect(items).toEqual([item, item]);
      expect(warn.mock.calls).toEqual([
        [
          `[Deprecated] \`${helper.name}\` is deprecated and will be removed in Atomic v4. Use \`${replacement}\` instead.`,
        ],
      ]);
    }
  );

  it.each([
    {helper: resultContext, parentName: 'atomic-result'},
    {helper: productContext, parentName: 'atomic-product'},
  ])('should reject without a parent $parentName', async ({helper, parentName}) => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(helper(document.createElement('div'))).rejects.toThrow(parentName);
  });
});
