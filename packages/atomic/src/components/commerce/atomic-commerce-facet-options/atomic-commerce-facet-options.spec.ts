import {buildContext, type Context} from '@coveo/headless/commerce';
import {html} from 'lit';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {renderInAtomicCommerceInterface} from '@/vitest-utils/testing-helpers/fixtures/atomic/commerce/atomic-commerce-interface-fixture';
import '@/src/components/search/atomic-format-currency/atomic-format-currency';
import '@/src/components/search/atomic-format-unit/atomic-format-unit';
import {type CommerceStore, createCommerceStore} from '../atomic-commerce-interface/store';
import type {AtomicCommerceFacetOptions} from './atomic-commerce-facet-options';
import './atomic-commerce-facet-options';

vi.mock('@coveo/headless/commerce', {spy: true});

describe('atomic-commerce-facet-options', () => {
  const facet = {facetId: 'pack_price', field: 'ec_pack_price'};
  let store: CommerceStore;

  beforeEach(() => {
    store = createCommerceStore('search');
    vi.mocked(buildContext).mockReturnValue({
      state: {currency: 'EUR'},
    } as unknown as Context);
  });

  const renderFacetOptions = async (
    template = html`<atomic-commerce-facet-options
      field="ec_pack_price"
    ></atomic-commerce-facet-options>`
  ) => {
    const {element} = await renderInAtomicCommerceInterface<AtomicCommerceFacetOptions>({
      template,
      selector: 'atomic-commerce-facet-options',
      bindings: (bindings) => ({...bindings, store}),
    });
    await element.updateComplete;
    await new Promise((resolve) => setTimeout(resolve));
    return element;
  };

  const format = (value: number) => store.getFacetOptions(facet).numberFormat?.(value, ['en-US']);

  it('should register options for its field', async () => {
    await renderFacetOptions();

    expect(store.state.facetOptions).toEqual([
      expect.objectContaining({field: 'ec_pack_price', facetId: undefined}),
    ]);
  });

  it('should register options for its facet ID', async () => {
    await renderFacetOptions(
      html`<atomic-commerce-facet-options facet-id="pack_price"></atomic-commerce-facet-options>`
    );

    expect(store.state.facetOptions).toEqual([expect.objectContaining({facetId: 'pack_price'})]);
  });

  it('should use the formatter of an atomic-format-currency child with a currency', async () => {
    await renderFacetOptions(
      html`<atomic-commerce-facet-options field="ec_pack_price">
        <atomic-format-currency currency="CAD"></atomic-format-currency>
      </atomic-commerce-facet-options>`
    );

    expect(format(12)).toBe('CA$12.00');
  });

  it('should use the context currency for an atomic-format-currency child without a currency', async () => {
    await renderFacetOptions(
      html`<atomic-commerce-facet-options field="ec_pack_price">
        <atomic-format-currency></atomic-format-currency>
      </atomic-commerce-facet-options>`
    );

    expect(format(12)).toBe('€12.00');
  });

  it('should use the formatter of an atomic-format-unit child', async () => {
    await renderFacetOptions(
      html`<atomic-commerce-facet-options field="ec_pack_price">
        <atomic-format-unit unit="kilogram"></atomic-format-unit>
      </atomic-commerce-facet-options>`
    );

    expect(format(12)).toBe('12 kg');
  });

  it('should remove its options when disconnected', async () => {
    const element = await renderFacetOptions();

    element.remove();

    expect(store.state.facetOptions).toEqual([]);
  });

  it('should register its options again when reconnected', async () => {
    const element = await renderFacetOptions();
    const parent = element.parentElement!;

    element.remove();
    parent.append(element);

    expect(store.state.facetOptions).toHaveLength(1);
  });

  it('should set an error when it has neither a field nor a facet ID', async () => {
    const element = await renderFacetOptions(
      html`<atomic-commerce-facet-options></atomic-commerce-facet-options>`
    );

    expect(element.error).toBeInstanceOf(Error);
    expect(store.state.facetOptions).toEqual([]);
  });
});
