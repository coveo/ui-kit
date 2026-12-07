import {html} from 'lit';
import {userEvent} from 'storybook/test';
import {beforeAll, beforeEach, describe, expect, it, vi} from 'vitest';
import {isMacOS} from '@/src/utils/device-utils';
import {renderFunctionFixture} from '@/vitest-utils/testing-helpers/fixture';
import {createTestI18n} from '@/vitest-utils/testing-helpers/i18n-utils';
import {renderSearchBoxSuggestion, type SearchBoxSuggestionProps} from './search-box-suggestion';
import type {SearchBoxSuggestionElement} from './suggestions-types';

vi.mock('@/src/utils/device-utils', {spy: true});

describe('#renderSearchBoxSuggestion', () => {
  let i18n: Awaited<ReturnType<typeof createTestI18n>>;

  beforeAll(async () => {
    i18n = await createTestI18n();
  });

  beforeEach(() => {
    vi.mocked(isMacOS).mockReturnValue(false);
  });

  const buildContent = () => {
    const content = document.createElement('span');
    content.textContent = 'kayak';
    return content;
  };

  const renderComponent = async ({
    suggestion = {},
    ...props
  }: Partial<Omit<SearchBoxSuggestionProps, 'suggestion'>> & {
    suggestion?: Partial<SearchBoxSuggestionElement>;
  } = {}) => {
    const content = buildContent();
    const element = await renderFunctionFixture(
      html`${renderSearchBoxSuggestion({
        props: {
          i18n,
          id: 'search-box-left-suggestion-kayak',
          suggestion: {key: 'kayak', query: 'kayak', content, ...suggestion},
          isSelected: false,
          side: 'left',
          index: 0,
          lastIndex: 2,
          isDoubleList: false,
          onClick: vi.fn(),
          onMouseEnter: vi.fn(),
          ...props,
        },
      })}`
    );
    return {
      content,
      suggestion: element.querySelector<HTMLElement>('#search-box-left-suggestion-kayak')!,
    };
  };

  it('should render the content element inside the suggestion', async () => {
    const {suggestion, content} = await renderComponent();

    expect(suggestion).toContainElement(content);
    expect(suggestion).toHaveTextContent('kayak');
  });

  it('should wrap the suggestion in an element that the suggestion manager moves between', async () => {
    const {suggestion} = await renderComponent();

    expect(suggestion.parentElement).toHaveClass('contents');
    expect(suggestion.parentElement!.firstElementChild).toBe(suggestion);
  });

  describe('when the suggestion has a query', () => {
    it('should render a clickable element holding the query', async () => {
      const {suggestion} = await renderComponent();

      expect(suggestion.tagName).toBe('DIV');
      expect(suggestion).toHaveAttribute('data-query', 'kayak');
    });

    it('should have the "suggestion" and "suggestion-with-query" parts', async () => {
      const {suggestion} = await renderComponent();

      expect(suggestion).toHaveAttribute('part', 'suggestion suggestion-with-query');
    });

    it('should call onClick when clicked', async () => {
      const onClick = vi.fn();
      const {suggestion} = await renderComponent({onClick});

      await userEvent.click(suggestion);

      expect(onClick).toHaveBeenCalledOnce();
    });

    it('should call onMouseEnter when the pointer enters it', async () => {
      const onMouseEnter = vi.fn();
      const {suggestion} = await renderComponent({onMouseEnter});

      await userEvent.hover(suggestion);

      expect(onMouseEnter).toHaveBeenCalled();
    });

    it('should prevent the default mousedown behavior, to keep the focus in the search box', async () => {
      const {suggestion} = await renderComponent();
      const mousedown = new MouseEvent('mousedown', {bubbles: true, cancelable: true});

      suggestion.dispatchEvent(mousedown);

      expect(mousedown.defaultPrevented).toBe(true);
    });
  });

  describe('when the suggestion has neither a query nor an onSelect', () => {
    it('should render a non-clickable element without a query', async () => {
      const {suggestion} = await renderComponent({suggestion: {query: undefined}});

      expect(suggestion.tagName).toBe('SPAN');
      expect(suggestion).not.toHaveAttribute('data-query');
      expect(suggestion).toHaveAttribute('part', 'suggestion');
    });

    it('should not call onClick when clicked', async () => {
      const onClick = vi.fn();
      const {suggestion} = await renderComponent({suggestion: {query: undefined}, onClick});

      await userEvent.click(suggestion);

      expect(onClick).not.toHaveBeenCalled();
    });
  });

  it('should render a clickable element when the suggestion only has an onSelect', async () => {
    const {suggestion} = await renderComponent({
      suggestion: {query: undefined, onSelect: vi.fn()},
    });

    expect(suggestion.tagName).toBe('DIV');
  });

  it('should add the part of the suggestion to its parts', async () => {
    const {suggestion} = await renderComponent({suggestion: {part: 'query-suggestion-item'}});

    expect(suggestion).toHaveAttribute(
      'part',
      'suggestion suggestion-with-query query-suggestion-item'
    );
  });

  describe('when the suggestion is selected', () => {
    it('should have the "active-suggestion" part', async () => {
      const {suggestion} = await renderComponent({isSelected: true});

      expect(suggestion).toHaveAttribute(
        'part',
        'suggestion active-suggestion suggestion-with-query'
      );
    });

    it('should have the "bg-neutral-light" class', async () => {
      const {suggestion} = await renderComponent({isSelected: true});

      expect(suggestion).toHaveClass('bg-neutral-light');
    });
  });

  it('should not have the "bg-neutral-light" class when the suggestion is not selected', async () => {
    const {suggestion} = await renderComponent();

    expect(suggestion).not.toHaveClass('bg-neutral-light');
  });

  describe('aria-label', () => {
    it('should give the position of the suggestion in a single list', async () => {
      const {suggestion} = await renderComponent({index: 1, lastIndex: 2});

      expect(suggestion).toHaveAttribute('aria-label', 'kayak. 2 of 3.');
    });

    it('should give the side of the list in a double list', async () => {
      const {suggestion} = await renderComponent({isDoubleList: true, side: 'right'});

      expect(suggestion).toHaveAttribute('aria-label', 'kayak. 1 of 3. In Right list.');
    });

    it('should use the aria label of the suggestion over its query', async () => {
      const {suggestion} = await renderComponent({suggestion: {ariaLabel: 'Kayak and canoe'}});

      expect(suggestion).toHaveAttribute('aria-label', 'Kayak and canoe. 1 of 3.');
    });

    it('should say "No title" when the suggestion has neither an aria label nor a query', async () => {
      const {suggestion} = await renderComponent({suggestion: {query: undefined}});

      expect(suggestion).toHaveAttribute('aria-label', 'No title. 1 of 3.');
    });

    it('should say that the suggestion is a button on macOS', async () => {
      vi.mocked(isMacOS).mockReturnValue(true);
      const {suggestion} = await renderComponent();

      expect(suggestion).toHaveAttribute('aria-label', 'kayak. Button. 1 of 3.');
    });
  });
});
