import {describe, expect, it, vi} from 'vitest';
import {
  DATA_URL_ICON,
  displaySuggestionIcons,
  iconSvgs,
  waitForIconSvgs,
} from '@/vitest-utils/testing-helpers/testing-utils/suggestion-icons';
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
    const buildContent = ({svg, icon}: {svg?: SVGSVGElement; icon?: string} = {}) => {
      const content = document.createElement('div');
      const atomicIcon = document.createElement('atomic-icon');
      if (icon) {
        atomicIcon.setAttribute('icon', icon);
      }
      if (svg) {
        atomicIcon.appendChild(svg.cloneNode(true));
      }
      content.appendChild(atomicIcon);
      return content;
    };
    const iconSvgIds = (content: Element) =>
      iconSvgs(content.querySelector('atomic-icon')!).map((svg) => svg.getAttribute('data-id'));

    it('should replace the clones it tracks with a clone of the new svg', () => {
      const icons = new SuggestionIcons();
      const old = buildSvg('old');
      const content = icons.track(buildContent({svg: old}), old);
      const svg = buildSvg('new');

      icons.refresh([{key: 'a', content}], svg);

      expect(iconSvgIds(content)).toEqual(['new']);
      expect(content.querySelector('atomic-icon > svg')).not.toBe(svg);
    });

    it('should add a clone of the svg to an icon that had none', () => {
      const icons = new SuggestionIcons();
      const content = icons.track(buildContent(), null);

      icons.refresh([{key: 'a', content}], buildSvg('new'));

      expect(iconSvgIds(content)).toEqual(['new']);
    });

    it('should remove the clones it tracks when there is no svg', () => {
      const icons = new SuggestionIcons();
      const old = buildSvg('old');
      const content = icons.track(buildContent({svg: old}), old);

      icons.refresh([{key: 'a', content}], null);

      expect(iconSvgIds(content)).toEqual([]);
    });

    it('should remove the clones it added itself on a later refresh', () => {
      const icons = new SuggestionIcons();
      const content = icons.track(buildContent(), null);
      icons.refresh([{key: 'a', content}], buildSvg('first'));

      icons.refresh([{key: 'a', content}], buildSvg('second'));

      expect(iconSvgIds(content)).toEqual(['second']);
    });

    it('should not remove an svg that is not one of its clones', () => {
      const icons = new SuggestionIcons();
      const content = icons.track(buildContent({svg: buildSvg('other')}), buildSvg('tracked'));

      icons.refresh([{key: 'a', content}], null);

      expect(iconSvgIds(content)).toEqual(['other']);
    });

    it('should not change the contents it does not track', () => {
      const icons = new SuggestionIcons();
      const content = buildContent({svg: buildSvg('other')});

      icons.refresh([{key: 'a', content}], buildSvg('new'));

      expect(iconSvgIds(content)).toEqual(['other']);
    });

    describe.each([
      ['an inline svg', '<svg data-testid="inline-icon"><circle r="1"></circle></svg>'],
      ['a URL', DATA_URL_ICON],
    ])('with connected atomic-icon elements that render the icon from %s', (_, icon) => {
      const display = async () => {
        const icons = new SuggestionIcons();
        const displayed = [
          {key: 'a', content: icons.track(buildContent({icon}), null)},
          {key: 'b', content: icons.track(buildContent({icon}), null)},
        ];
        const atomicIcons = await displaySuggestionIcons(displayed);
        const ownSvgs = atomicIcons.map((atomicIcon) => iconSvgs(atomicIcon)[0]);
        return {icons, displayed, atomicIcons, ownSvgs};
      };

      it('should keep the svg that atomic-icon renders when there is no svg', async () => {
        const {icons, displayed, atomicIcons, ownSvgs} = await display();

        icons.refresh(displayed, null);
        await new Promise((resolve) => setTimeout(resolve, 0));

        expect(atomicIcons.map((atomicIcon) => iconSvgs(atomicIcon)[0])).toEqual(ownSvgs);
      });

      it('should let atomic-icon render its icon again once the svg is removed', async () => {
        const {icons, displayed, atomicIcons} = await display();
        icons.refresh(displayed, buildSvg('custom'));
        await vi.waitFor(() => {
          for (const atomicIcon of atomicIcons) {
            expect(iconSvgs(atomicIcon).map((svg) => svg.getAttribute('data-id'))).toEqual([
              'custom',
            ]);
          }
        });

        icons.refresh(displayed, null);

        await waitForIconSvgs(atomicIcons);
        for (const atomicIcon of atomicIcons) {
          expect(iconSvgs(atomicIcon)[0].hasAttribute('data-id')).toBe(false);
        }
      });
    });
  });
});
