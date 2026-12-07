import {expect, test} from '@playwright/test';

const examplePages = [
  {name: 'search', id: 'rich-search-page--default'},
  {name: 'commerce search', id: 'search-page--default'},
  {name: 'commerce product listing', id: 'product-listing-page--default'},
  {name: 'insight', id: 'insight-page--default'},
];

const findAttributesWithSvg = () => {
  const attributes: string[] = [];
  const visit = (root: Document | ShadowRoot) => {
    for (const element of Array.from(root.querySelectorAll('*'))) {
      for (const name of element.getAttributeNames()) {
        if (element.getAttribute(name)?.includes('<svg')) {
          attributes.push(`${element.tagName.toLowerCase()}[${name}]`);
        }
      }
      if (element.shadowRoot) {
        visit(element.shadowRoot);
      }
    }
  };
  visit(document);
  return attributes;
};

test.describe('icon attributes', () => {
  for (const {name, id} of examplePages) {
    test(`should not write any SVG to an attribute on the ${name} example page`, async ({page}) => {
      await page.goto(`./iframe.html?id=${id}`);
      await expect(page.locator('atomic-icon > svg').first()).toBeAttached();
      await page.waitForLoadState('networkidle');

      expect(await page.evaluate(findAttributesWithSvg)).toEqual([]);
    });
  }
});
