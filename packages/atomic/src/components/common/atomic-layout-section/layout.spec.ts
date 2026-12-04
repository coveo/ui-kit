import {describe, expect, it} from 'vitest';
import {buildCommerceLayout} from '@/src/components/commerce/atomic-commerce-layout/commerce-layout';
import {buildSearchLayout} from '@/src/components/search/atomic-search-layout/search-layout';

const mobileBreakpoint = '1024px';

function createLayoutElement(tagName: string) {
  const element = document.createElement(tagName);
  element.id = 'layout';
  for (const section of ['facets', 'main']) {
    const sectionElement = document.createElement('atomic-layout-section');
    sectionElement.setAttribute('section', section);
    element.appendChild(sectionElement);
  }
  return element;
}

function desktopRules(css: string) {
  const sheet = new CSSStyleSheet();
  sheet.replaceSync(css);
  return [...sheet.cssRules]
    .filter((rule): rule is CSSMediaRule => rule instanceof CSSMediaRule)
    .filter((rule) => rule.conditionText.includes(`min-width: ${mobileBreakpoint}`))
    .flatMap((rule) => [...rule.cssRules])
    .filter((rule): rule is CSSStyleRule => rule instanceof CSSStyleRule);
}

describe.each([
  {
    layoutTagName: 'atomic-search-layout',
    interfaceTagName: 'atomic-search-interface',
    buildLayout: buildSearchLayout,
  },
  {
    layoutTagName: 'atomic-commerce-layout',
    interfaceTagName: 'atomic-commerce-interface',
    buildLayout: buildCommerceLayout,
  },
])('#buildCommonLayout for $layoutTagName', ({layoutTagName, interfaceTagName, buildLayout}) => {
  const renderDesktopRules = () =>
    desktopRules(buildLayout(createLayoutElement(layoutTagName), mobileBreakpoint));

  it('should place the facets and main sections side by side regardless of the interface state', () => {
    const layoutRule = renderDesktopRules().find(
      (rule) => rule.selectorText === `${layoutTagName}#layout`
    );

    expect(layoutRule?.style.getPropertyValue('grid-template-areas')).toContain(
      'atomic-section-facets atomic-section-main'
    );
  });

  it('should not change the grid areas when the interface has no results or an error', () => {
    const stateRules = renderDesktopRules().filter((rule) =>
      rule.selectorText.startsWith(interfaceTagName)
    );

    expect(stateRules.length).toBeGreaterThan(0);
    for (const rule of stateRules) {
      expect(rule.style.getPropertyValue('grid-template-areas')).toBe('');
    }
  });

  it('should only show the facets section when the interface has neither no results nor an error', () => {
    const facetsRule = renderDesktopRules().find((rule) =>
      rule.selectorText.endsWith('atomic-layout-section[section="facets"]')
    );

    expect(facetsRule?.style.getPropertyValue('display')).toBe('block');
    expect(facetsRule?.selectorText).toContain(`.${interfaceTagName}-no-results`);
    expect(facetsRule?.selectorText).toContain(`.${interfaceTagName}-error`);
  });
});
