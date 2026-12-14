import {buildContext, type Context, type ContextState} from '@coveo/headless/commerce';
import {html} from 'lit';
import {describe, expect, it, vi} from 'vitest';
import {renderInAtomicProduct} from '@/vitest-utils/testing-helpers/fixtures/atomic/commerce/atomic-product-fixture';
import {buildFakeContext} from '@/vitest-utils/testing-helpers/fixtures/headless/commerce/context-controller';
import {buildFakeCommerceEngine} from '@/vitest-utils/testing-helpers/fixtures/headless/commerce/engine';
import {buildFakeProduct} from '@/vitest-utils/testing-helpers/fixtures/headless/commerce/product';
import type {AtomicProductPrice} from './atomic-product-price';
import './atomic-product-price';
import {addPageStyle} from '@/vitest-utils/testing-helpers/page-style';

vi.mock('@coveo/headless/commerce', {spy: true});

describe('atomic-product-price', () => {
  const mockedEngine = buildFakeCommerceEngine();
  const mockedContext = buildFakeContext({});
  const renderProductPrice = async (
    props: {ecPrice?: number | null; ecPromoPrice?: number; context?: Context} = {}
  ) => {
    const mockedProduct = buildFakeProduct({
      ec_price: props.ecPrice === undefined ? 100 : props.ecPrice,
      ec_promo_price: props.ecPromoPrice ?? null,
    });

    vi.mocked(buildContext).mockReturnValue(props.context ?? mockedContext);

    const {element, atomicProduct} = await renderInAtomicProduct<AtomicProductPrice>({
      template: html`<atomic-product-price></atomic-product-price>`,
      selector: 'atomic-product-price',
      product: mockedProduct,
      bindings: (bindings) => {
        bindings.engine = mockedEngine;
        return bindings;
      },
    });

    return {
      element,
      atomicProduct,
      firstPrice: element.shadowRoot!.querySelector<HTMLElement>('[part="price"]'),
      originalPrice: element.shadowRoot!.querySelector<HTMLElement>('[part="original-price"]'),
    };
  };

  it('should call buildContext', async () => {
    const {element} = await renderProductPrice();
    expect(buildContext).toHaveBeenCalledWith(mockedEngine);
    expect(element.context).toBe(mockedContext);
  });

  it('should render the main price in a normal color when ec_promo_price is not set', async () => {
    const {firstPrice} = await renderProductPrice();
    expect(firstPrice).not.toHaveClass('text-error');
    expect(firstPrice).toHaveTextContent('100');
  });

  it('should render the main price in a normal color when ec_promo_price is set but equal or higher to ec_price', async () => {
    const {firstPrice} = await renderProductPrice({
      ecPrice: 100,
      ecPromoPrice: 100,
    });
    expect(firstPrice).not.toHaveClass('text-error');
    expect(firstPrice).toHaveTextContent('100');
  });

  it('should render the main price in red when ec_promo_price is lower than ec_price', async () => {
    const {firstPrice} = await renderProductPrice({
      ecPrice: 100,
      ecPromoPrice: 80,
    });
    expect(firstPrice).toHaveClass('text-error');
    expect(firstPrice).toHaveTextContent('80');
  });

  it('should render the original price in a line-through style when ec_promo_price is lower than ec_price', async () => {
    const {originalPrice} = await renderProductPrice({
      ecPrice: 100,
      ecPromoPrice: 80,
    });
    expect(originalPrice).toHaveClass('line-through');
    expect(originalPrice).toHaveTextContent('100');
  });

  it('should render the prices in the correct currency format', async () => {
    const {firstPrice, originalPrice} = await renderProductPrice({
      ecPrice: 100,
      ecPromoPrice: 80,
    });
    expect(firstPrice).toHaveTextContent('$80.00');
    expect(originalPrice).toHaveTextContent('$100.00');
  });

  it('should keep the original price invisible when there is no promotional price', async () => {
    const {originalPrice} = await renderProductPrice({ecPrice: 100});
    expect(originalPrice).toHaveClass('invisible');
  });

  it('should make the original price visible when ec_promo_price is lower than ec_price', async () => {
    const {originalPrice} = await renderProductPrice({
      ecPrice: 100,
      ecPromoPrice: 80,
    });
    expect(originalPrice).not.toHaveClass('invisible');
  });

  it('should render an empty main price when ec_price is null', async () => {
    const {element, firstPrice} = await renderProductPrice({ecPrice: null});
    expect(element.error).toBeUndefined();
    expect(firstPrice).toBeInTheDocument();
    expect(firstPrice!.textContent?.trim()).toBe('');
  });

  it('should set an error and render the raw price when the currency is invalid', async () => {
    const {element, firstPrice} = await renderProductPrice({
      ecPrice: 100,
      context: buildFakeContext({
        state: {currency: 'INVALID' as ContextState['currency']},
      }),
    });
    expect(element.error).toBeInstanceOf(RangeError);
    expect(firstPrice).toHaveTextContent('100');
    expect(firstPrice).not.toHaveTextContent('$');
  });

  describe('in the shadow DOM', () => {
    it('should render the prices in its shadow root with their parts', async () => {
      const {element, firstPrice, originalPrice} = await renderProductPrice({
        ecPrice: 100,
        ecPromoPrice: 80,
      });

      expect(element.querySelector('div')).toBeNull();
      expect(firstPrice).not.toBeNull();
      expect(originalPrice).not.toBeNull();
      expect(element.getAttribute('exportparts')).toBe('price, original-price');
    });

    it('should let the item style the original price part', async () => {
      addPageStyle('atomic-product::part(original-price) { color: rgb(255, 0, 0); }');
      const {originalPrice} = await renderProductPrice({ecPrice: 100, ecPromoPrice: 80});

      expect(getComputedStyle(originalPrice!).color).toBe('rgb(255, 0, 0)');
    });

    it('should keep the prices on one row, and stack them in grid display', async () => {
      const {element, firstPrice} = await renderProductPrice({ecPrice: 100, ecPromoPrice: 80});
      const container = firstPrice!.parentElement!;

      expect(getComputedStyle(element).display).toBe('inline');
      expect(getComputedStyle(container).flexDirection).toBe('row');

      element.classList.add('display-grid');

      expect(getComputedStyle(container).flexDirection).toBe('column');
    });
  });
});
