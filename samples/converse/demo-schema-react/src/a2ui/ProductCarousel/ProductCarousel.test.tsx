import {cleanup, screen} from '@testing-library/react';
import {afterEach, describe, expect, it} from 'vitest';
import {expectDisplayedPrices, PRICE_CASES} from '../../test/price-cases.js';
import {mountSurface} from '../mount-surface.harness.js';

afterEach(() => cleanup());

function mountCarousel(prices: object) {
  mountSurface({
    component: {
      component: 'ProductCarousel',
      products: {'@path': '/state/root/products'},
      heading: {'@path': '/state/root/heading'},
    },
    dataModel: [
      {path: '/state/root/heading', value: 'Boards'},
      {
        path: '/state/root/products',
        value: [{permanentid: 'p1', ec_name: 'Board', additionalFields: {}, ...prices}],
      },
    ],
  });
}

describe('ProductCarousel', () => {
  it.each(PRICE_CASES)('shows the displayed price for $case', async (priceCase) => {
    mountCarousel(priceCase.prices);

    const track = await screen.findByRole('region', {name: 'Boards'});
    expectDisplayedPrices(track, priceCase);
  });
});
