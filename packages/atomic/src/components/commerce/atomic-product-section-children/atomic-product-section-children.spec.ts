import {html} from 'lit';
import {unsafeHTML} from 'lit/directives/unsafe-html.js';
import {afterEach, describe, expect, it} from 'vitest';
import {page} from 'vitest/browser';
import {fixture} from '@/vitest-utils/testing-helpers/fixture';
import './atomic-product-section-children';

describe('atomic-product-section-children', () => {
  const renderSection = async (classes: string) => {
    const element = await fixture<HTMLElement>(
      html`${unsafeHTML(
        `<atomic-product-section-children class="with-sections ${classes}"><span>child</span></atomic-product-section-children>`
      )}`
    );
    return element.localName === 'atomic-product-section-children'
      ? element
      : element.querySelector<HTMLElement>('atomic-product-section-children')!;
  };

  const childSize = (element: HTMLElement) => {
    const style = getComputedStyle(element);
    return {
      width: style.getPropertyValue('--atomic-product-child-width').trim(),
      height: style.getPropertyValue('--atomic-product-child-height').trim(),
    };
  };

  afterEach(async () => {
    await page.viewport(1280, 800);
  });

  describe('in list display on desktop', () => {
    it.each([
      ['image-large density-normal', '6.75rem'],
      ['image-large density-comfortable', '6.75rem'],
      ['image-large density-compact', '2rem'],
      ['image-small density-normal', '2rem'],
      ['image-icon density-normal', '2rem'],
    ])('should size the child products of %s to %s', async (classes, size) => {
      await page.viewport(1280, 800);
      const element = await renderSection(`display-list ${classes}`);

      expect(childSize(element)).toEqual({width: size, height: size});
    });
  });

  describe('in list display on mobile', () => {
    it('should make the child products of large images square and a sixth of the width', async () => {
      await page.viewport(600, 800);
      const element = await renderSection('display-list image-large density-normal');

      expect(childSize(element)).toEqual({width: 'calc(1 / 6 * 100%)', height: 'auto'});
      expect(
        getComputedStyle(element).getPropertyValue('--atomic-product-child-aspect-ratio').trim()
      ).toBe('1 / 1');
    });

    it('should size the child products of small images to 2rem', async () => {
      await page.viewport(600, 800);
      const element = await renderSection('display-list image-small density-normal');

      expect(childSize(element)).toEqual({width: '2rem', height: '2rem'});
    });
  });

  describe('in grid display', () => {
    it('should cap the child products of small images on mobile', async () => {
      await page.viewport(600, 800);
      const element = await renderSection('display-grid image-small density-normal');

      expect(
        getComputedStyle(element).getPropertyValue('--atomic-product-child-max-width').trim()
      ).toBe('4.75rem');
    });
  });
});
