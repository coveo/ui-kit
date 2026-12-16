import {expect} from 'vitest';
import priceStyles from '../a2ui/product-price.module.css';

/**
 * The regular and promotional price combinations every price display handles, with the price it
 * shows and, when discounted, the regular price it strikes through.
 */
export const PRICE_CASES: Array<{
  case: string;
  prices: {ec_price?: number | null; ec_promo_price?: number | null};
  price: number;
  originalPrice?: number;
}> = [
  {
    case: 'a lower promotional price',
    prices: {ec_price: 100, ec_promo_price: 80},
    price: 80,
    originalPrice: 100,
  },
  {case: 'an equal promotional price', prices: {ec_price: 100, ec_promo_price: 100}, price: 100},
  {case: 'a higher promotional price', prices: {ec_price: 100, ec_promo_price: 120}, price: 100},
  {case: 'no promotional price', prices: {ec_price: 100}, price: 100},
  {case: 'no regular price', prices: {ec_promo_price: 80}, price: 80},
  {case: 'a null promotional price', prices: {ec_price: 100, ec_promo_price: null}, price: 100},
  {case: 'a null regular price', prices: {ec_price: null, ec_promo_price: 80}, price: 80},
];

export const formatUsd = (value: number) => `$${value.toFixed(2)}`;

/** The prices `element` shows, in order. */
export const pricesShown = (element: Element) =>
  element.textContent?.match(/\$[\d,]+\.\d\d/g) ?? [];

/** Expect `element` to show the case's price, then strike through its regular price, if any. */
export function expectDisplayedPrices(
  element: Element,
  {price, originalPrice}: (typeof PRICE_CASES)[number]
) {
  const struck = element.querySelector(`.${priceStyles.originalPrice}`);
  expect(pricesShown(element)).toEqual(
    [price, originalPrice].filter((value) => value !== undefined).map(formatUsd)
  );
  expect(struck?.textContent).toBe(
    originalPrice === undefined ? undefined : formatUsd(originalPrice)
  );
}
