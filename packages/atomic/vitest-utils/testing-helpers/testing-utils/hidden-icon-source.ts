import {html} from 'lit';
import {expect} from 'vitest';
import {page} from 'vitest/browser';

/**
 * An icon `<svg>` filled with a red gradient it defines itself, and made focusable, labelled and sized inline, to check
 * that a host hides it from view, focus and assistive technologies while its copies still paint the gradient.
 */
export const gradientIconChild = html`<svg
  slot="icon"
  data-testid="custom"
  viewBox="0 0 10 10"
  tabindex="0"
  role="img"
  aria-label="Custom icon"
  style="width: 24px; height: 24px"
>
  <defs>
    <linearGradient id="icon-slot-test-gradient">
      <stop offset="0" stop-color="rgb(255, 0, 0)"></stop>
      <stop offset="1" stop-color="rgb(255, 0, 0)"></stop>
    </linearGradient>
  </defs>
  <rect width="10" height="10" fill="url(#icon-slot-test-gradient)"></rect>
</svg>`;

/**
 * Expects the icon `<svg>` child of a host to take no space, to be invisible and not focusable.
 */
export const expectHiddenIconSource = (source: Element) => {
  const {width, height} = source.getBoundingClientRect();
  expect({width, height}).toEqual({width: 0, height: 0});
  expect(getComputedStyle(source).visibility).toBe('hidden');
  (source as SVGSVGElement).focus();
  expect(document.activeElement).not.toBe(source);
};

/**
 * The color painted at the center of an element, read from a screenshot.
 */
export const paintedCenterColor = async (element: Element) => {
  const base64 = await page.screenshot({element, save: false});
  const image = new Image();
  image.src = `data:image/png;base64,${base64}`;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.width;
  canvas.height = image.height;
  const context = canvas.getContext('2d')!;
  context.drawImage(image, 0, 0);
  const [red, green, blue] = context.getImageData(
    Math.floor(image.width / 2),
    Math.floor(image.height / 2),
    1,
    1
  ).data;
  return {red, green, blue};
};
