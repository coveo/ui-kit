import {describe, expect, it} from 'vitest';
import {PRICE_CASES} from '../test/price-cases.js';
import {resolveDisplayedPrice} from './displayed-price.js';

describe('resolveDisplayedPrice', () => {
  it.each(PRICE_CASES)('resolves $case', ({prices, price, originalPrice}) => {
    expect(resolveDisplayedPrice(prices)).toEqual({price, originalPrice});
  });
});
