import {html, type LitElement} from 'lit';
import {beforeAll, describe, expect, it, vi} from 'vitest';
import {renderFunctionFixture} from '@/vitest-utils/testing-helpers/fixture';
import {createTestI18n} from '@/vitest-utils/testing-helpers/i18n-utils';
import {renderSearchBoxSuggestion} from './search-box-suggestion';
import {SuggestionManager} from './suggestion-manager';
import type {SearchBoxSuggestionElement} from './suggestions-types';

describe('suggestion-manager', () => {
  let i18n: Awaited<ReturnType<typeof createTestI18n>>;

  beforeAll(async () => {
    i18n = await createTestI18n();
  });

  const buildSuggestion = (query: string): SearchBoxSuggestionElement => {
    const content = document.createElement('span');
    content.textContent = query;
    return {key: query, query, content};
  };

  const renderPanel = (side: 'left' | 'right', items: SearchBoxSuggestionElement[]) =>
    renderFunctionFixture(
      html`${items.map((item, index) =>
        renderSearchBoxSuggestion({
          props: {
            i18n,
            id: `${side}-suggestion-${item.key}`,
            suggestion: item,
            isSelected: false,
            side,
            index,
            lastIndex: items.length - 1,
            isDoubleList: false,
            onClick: vi.fn(),
            onMouseEnter: vi.fn(),
          },
        })
      )}`
    );

  const setup = async (
    leftItems: SearchBoxSuggestionElement[],
    rightItems: SearchBoxSuggestionElement[] = []
  ) => {
    const manager = new SuggestionManager<unknown>({
      getSearchBoxValue: () => '',
      updateQuery: vi.fn(),
      getSuggestionTimeout: () => 1000,
      getNumberOfSuggestionsToDisplay: () => 10,
      getSuggestionDelay: () => 0,
      getLogger: () => ({warn: vi.fn()}),
      getHost: () => ({requestUpdate: vi.fn()}) as unknown as LitElement,
    });
    manager.registerSuggestions({position: 0, renderItems: () => leftItems});
    manager.registerSuggestions({position: 1, panel: 'right', renderItems: () => rightItems});
    await manager.triggerSuggestions();

    manager.leftPanel = await renderPanel('left', leftItems);
    if (rightItems.length) {
      manager.rightPanel = await renderPanel('right', rightItems);
    }
    return manager;
  };

  describe('#focusNextValue', () => {
    it('should move to the first suggestion, then to the next one', async () => {
      const manager = await setup([buildSuggestion('kayak'), buildSuggestion('canoe')]);

      await manager.focusNextValue();
      expect(manager.activeDescendant).toBe('left-suggestion-kayak');

      await manager.focusNextValue();
      expect(manager.activeDescendant).toBe('left-suggestion-canoe');
    });

    it('should loop back to the first suggestion after the last one', async () => {
      const manager = await setup([buildSuggestion('kayak'), buildSuggestion('canoe')]);

      await manager.focusNextValue();
      await manager.focusNextValue();
      await manager.focusNextValue();

      expect(manager.activeDescendant).toBe('left-suggestion-kayak');
    });
  });

  describe('#focusPreviousValue', () => {
    it('should move to the last suggestion when none is active', async () => {
      const manager = await setup([buildSuggestion('kayak'), buildSuggestion('canoe')]);

      await manager.focusPreviousValue();

      expect(manager.activeDescendant).toBe('left-suggestion-canoe');
    });

    it('should move to the previous suggestion', async () => {
      const manager = await setup([buildSuggestion('kayak'), buildSuggestion('canoe')]);

      await manager.focusPreviousValue();
      await manager.focusPreviousValue();

      expect(manager.activeDescendant).toBe('left-suggestion-kayak');
    });
  });

  describe('#focusPanel', () => {
    it('should move to the first suggestion of the other panel', async () => {
      const manager = await setup([buildSuggestion('kayak')], [buildSuggestion('paddle')]);

      await manager.focusNextValue();
      manager.focusPanel('right');

      expect(manager.activeDescendant).toBe('right-suggestion-paddle');
    });
  });
});
