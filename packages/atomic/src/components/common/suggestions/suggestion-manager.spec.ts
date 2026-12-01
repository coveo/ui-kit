import type {LitElement} from 'lit';
import {describe, expect, it, vi} from 'vitest';
import {SuggestionManager} from './suggestion-manager';
import type {SearchBoxSuggestionElement} from './suggestions-types';

describe('SuggestionManager', () => {
  const buildManager = () => {
    const logger = {warn: vi.fn()};
    const manager = new SuggestionManager<unknown>({
      getSearchBoxValue: () => '',
      updateQuery: vi.fn(),
      getSuggestionTimeout: () => 1000,
      getNumberOfSuggestionsToDisplay: () => 10,
      getSuggestionDelay: () => 0,
      getLogger: () => logger,
      getHost: () => ({requestUpdate: vi.fn()}) as unknown as LitElement,
    });
    return {manager, logger};
  };

  const registerItems = (
    manager: SuggestionManager<unknown>,
    items: SearchBoxSuggestionElement[]
  ) => {
    manager.registerSuggestions({position: 0, renderItems: () => items});
  };

  const stencilVNode = {
    $tag$: 'span',
    $children$: null,
  } as unknown as SearchBoxSuggestionElement['content'];

  describe('when the suggestions are triggered', () => {
    it('should log one deprecation warning when a suggestion has Stencil VNode content', async () => {
      const {manager, logger} = buildManager();
      registerItems(manager, [{key: 'vnode', content: stencilVNode}]);

      await manager.triggerSuggestions();
      await manager.triggerSuggestions();

      expect(logger.warn).toHaveBeenCalledExactlyOnceWith(
        '[Deprecated] Stencil `VNode` content in search box suggestions is deprecated and will be removed in Atomic v4. Use an `Element` as the `content` of each suggestion instead.'
      );
    });

    it('should not log a deprecation warning when every suggestion has Element content', async () => {
      const {manager, logger} = buildManager();
      registerItems(manager, [{key: 'element', content: document.createElement('span')}]);

      await manager.triggerSuggestions();

      expect(logger.warn).not.toHaveBeenCalled();
    });
  });

  describe('#partialSuggestionBindings.rerenderSuggestions', () => {
    const registerRenderItems = (manager: SuggestionManager<unknown>) => {
      const renderItems = vi.fn(() => [{key: 'item', content: document.createElement('span')}]);
      manager.registerSuggestions({position: 0, renderItems});
      return renderItems;
    };

    it('should render the displayed suggestions again', async () => {
      const {manager} = buildManager();
      const renderItems = registerRenderItems(manager);
      await manager.triggerSuggestions();
      const displayed = manager.leftSuggestionElements;
      renderItems.mockClear();

      manager.partialSuggestionBindings.rerenderSuggestions();

      expect(renderItems).toHaveBeenCalledOnce();
      expect(manager.leftSuggestionElements).not.toBe(displayed);
    });

    describe('when a suggestion is selected with the keyboard', () => {
      const content = (text: string) => {
        const span = document.createElement('span');
        span.textContent = text;
        return span;
      };

      const selectFirstSuggestion = async () => {
        const {manager} = buildManager();
        const renderItems = vi.fn(() => [
          {key: 'a', query: 'a', content: content('old a')},
          {key: 'b', query: 'b', content: content('old b')},
        ]);
        manager.registerSuggestions({position: 0, renderItems});
        await manager.triggerSuggestions();

        const panel = document.createElement('ul');
        for (const {key, query} of manager.leftSuggestionElements) {
          const option = document.createElement('li');
          option.id = `option-${key}`;
          option.setAttribute('data-query', query!);
          panel.appendChild(option);
        }
        manager.leftPanel = panel;
        await manager.focusValue(panel.firstElementChild as HTMLElement);
        return {manager, renderItems};
      };

      it('should draw the new content of the displayed suggestions in the selected panel', async () => {
        const {manager, renderItems} = await selectFirstSuggestion();
        renderItems.mockReturnValue([{key: 'a', query: 'a', content: content('new a')}]);

        manager.partialSuggestionBindings.rerenderSuggestions();

        expect(
          manager.leftSuggestionElements.map(({key, content}) => [
            key,
            (content as HTMLElement).textContent,
          ])
        ).toEqual([
          ['a', 'new a'],
          ['b', 'old b'],
        ]);
      });

      it('should keep the selected suggestion active', async () => {
        const {manager, renderItems} = await selectFirstSuggestion();
        renderItems.mockReturnValue([{key: 'a', query: 'a', content: content('new a')}]);

        manager.partialSuggestionBindings.rerenderSuggestions();

        expect(manager.activeDescendant).toBe('option-a');
        expect(manager.keyboardActiveDescendant).toBe('option-a');
      });
    });

    it('should not render suggestions again once they are cleared', async () => {
      const {manager} = buildManager();
      const renderItems = registerRenderItems(manager);
      await manager.triggerSuggestions();
      manager.clearSuggestions();
      renderItems.mockClear();

      manager.partialSuggestionBindings.rerenderSuggestions();

      expect(renderItems).not.toHaveBeenCalled();
      expect(manager.hasSuggestions).toBe(false);
    });
  });
});
