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
    rightItems: SearchBoxSuggestionElement[] = [],
    logger = {warn: vi.fn()}
  ) => {
    const manager = new SuggestionManager<unknown>({
      getSearchBoxValue: () => '',
      updateQuery: vi.fn(),
      getSuggestionTimeout: () => 1000,
      getNumberOfSuggestionsToDisplay: () => 10,
      getSuggestionDelay: () => 0,
      getLogger: () => logger,
      getHost: () => ({requestUpdate: vi.fn()}) as unknown as LitElement,
    });
    manager.registerSuggestions({position: 0, renderItems: () => leftItems});
    manager.registerSuggestions({position: 1, panel: 'right', renderItems: () => rightItems});
    await manager.triggerSuggestions();

    manager.leftPanel = await renderPanel('left', manager.leftSuggestionElements);
    if (manager.rightSuggestionElements.length) {
      manager.rightPanel = await renderPanel('right', manager.rightSuggestionElements);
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

    it('should leave the suggestions when the first suggestion is active', async () => {
      const manager = await setup([buildSuggestion('kayak'), buildSuggestion('canoe')]);
      await manager.focusNextValue();

      await manager.focusPreviousValue();

      expect(manager.activeDescendant).toBe('');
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

  describe('when the content of a suggestion is not an element', () => {
    const buildStencilSuggestion = (query: string): SearchBoxSuggestionElement => ({
      key: query,
      query,
      content: {$tag$: 'span', $text$: query} as unknown as Element,
    });

    it('should leave the suggestion out', async () => {
      const manager = await setup([buildSuggestion('kayak'), buildStencilSuggestion('canoe')]);

      expect(manager.leftSuggestionElements.map(({key}) => key)).toEqual(['kayak']);
    });

    it('should log a warning once', async () => {
      const logger = {warn: vi.fn()};
      const manager = await setup(
        [buildStencilSuggestion('canoe'), buildStencilSuggestion('paddle')],
        [],
        logger
      );

      await manager.triggerSuggestions();

      expect(logger.warn.mock.calls).toEqual([
        ['The "canoe" search box suggestion was not rendered: its `content` must be an `Element`.'],
      ]);
    });
  });
});
