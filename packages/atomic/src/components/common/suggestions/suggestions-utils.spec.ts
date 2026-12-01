import {describe, expect, it} from 'vitest';
import type {SearchBoxSuggestionElement} from './suggestions-types';
import {elementHasNoQuery, elementHasQuery, SuggestionIcons} from './suggestions-utils';

describe('suggestions-utils', () => {
  const createTestElement = (query?: string): SearchBoxSuggestionElement => ({
    key: 'test-key',
    content: document.createElement('div'),
    ...(query !== undefined && {query}),
  });

  describe('#elementHasNoQuery', () => {
    it('should return true when element has undefined query', () => {
      const element = createTestElement(undefined);
      expect(elementHasNoQuery(element)).toBe(true);
    });

    it('should return true when element has no query property', () => {
      const element = createTestElement();
      expect(elementHasNoQuery(element)).toBe(true);
    });

    it('should return true when element has empty string query', () => {
      const element = createTestElement('');
      expect(elementHasNoQuery(element)).toBe(true);
    });

    it('should return false when element has non-empty query', () => {
      const element = createTestElement('search query');
      expect(elementHasNoQuery(element)).toBe(false);
    });

    it('should return true when element has whitespace-only query', () => {
      const element = createTestElement('   ');
      expect(elementHasNoQuery(element)).toBe(true);
    });

    it('should return true when element has tab and newline characters', () => {
      const element = createTestElement('\t\n  \r');
      expect(elementHasNoQuery(element)).toBe(true);
    });
  });

  describe('#elementHasQuery', () => {
    it('should return false when element has undefined query', () => {
      const element = createTestElement(undefined);
      expect(elementHasQuery(element)).toBe(false);
    });

    it('should return false when element has no query property', () => {
      const element = createTestElement();
      expect(elementHasQuery(element)).toBe(false);
    });

    it('should return false when element has empty string query', () => {
      const element = createTestElement('');
      expect(elementHasQuery(element)).toBe(false);
    });

    it('should return true when element has non-empty query', () => {
      const element = createTestElement('search query');
      expect(elementHasQuery(element)).toBe(true);
    });

    it('should return false when element has whitespace-only query', () => {
      const element = createTestElement('   ');
      expect(elementHasQuery(element)).toBe(false);
    });

    it('should return false when element has tab and newline characters', () => {
      const element = createTestElement('\t\n  \r');
      expect(elementHasQuery(element)).toBe(false);
    });

    it('should return true when element has query with leading/trailing whitespace', () => {
      const element = createTestElement('  search query  ');
      expect(elementHasQuery(element)).toBe(true);
    });

    it('should handle numeric zero as valid query', () => {
      const element = createTestElement('0');
      expect(elementHasQuery(element)).toBe(true);
    });

    it('should handle boolean values as strings', () => {
      const element = createTestElement('false');
      expect(elementHasQuery(element)).toBe(true);
    });
  });

  describe('SuggestionIcons', () => {
    const svgNS = 'http://www.w3.org/2000/svg';
    const buildSvg = (id: string) => {
      const svg = document.createElementNS(svgNS, 'svg');
      svg.setAttribute('data-id', id);
      return svg;
    };
    const buildContent = (svgId?: string) => {
      const content = document.createElement('div');
      const icon = document.createElement('atomic-icon');
      if (svgId) {
        icon.appendChild(buildSvg(svgId));
      }
      content.appendChild(icon);
      return content;
    };
    const iconSvgIds = (content: Element) =>
      Array.from(content.querySelectorAll('atomic-icon > svg')).map((svg) =>
        svg.getAttribute('data-id')
      );

    it('should replace the icon svg of the displayed contents it tracks with a clone of the svg', () => {
      const icons = new SuggestionIcons();
      const content = icons.track(buildContent('old'));
      const svg = buildSvg('new');

      icons.refresh([{key: 'a', content}], svg);

      expect(iconSvgIds(content)).toEqual(['new']);
      expect(content.querySelector('atomic-icon > svg')).not.toBe(svg);
    });

    it('should add a clone of the svg to an icon that had none', () => {
      const icons = new SuggestionIcons();
      const content = icons.track(buildContent());

      icons.refresh([{key: 'a', content}], buildSvg('new'));

      expect(iconSvgIds(content)).toEqual(['new']);
    });

    it('should remove the icon svg when there is no svg', () => {
      const icons = new SuggestionIcons();
      const content = icons.track(buildContent('old'));

      icons.refresh([{key: 'a', content}], null);

      expect(iconSvgIds(content)).toEqual([]);
    });

    it('should not change the contents it does not track', () => {
      const icons = new SuggestionIcons();
      const content = buildContent('other');

      icons.refresh([{key: 'a', content}], buildSvg('new'));

      expect(iconSvgIds(content)).toEqual(['other']);
    });
  });
});
