import type {InteractiveProduct, Product} from '@coveo/headless/commerce';
import {html, nothing} from 'lit';
import {ifDefined} from 'lit/directives/if-defined.js';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {type Locator, page} from 'vitest/browser';
import type {InteractiveItemContextController} from '@/src/components/common/item-list/context/interactive-item-context-controller';
import type {ItemContextController} from '@/src/components/common/item-list/context/item-context-controller';
import {renderInAtomicProduct} from '@/vitest-utils/testing-helpers/fixtures/atomic/commerce/atomic-product-fixture';
import {buildFakeInteractiveProduct} from '@/vitest-utils/testing-helpers/fixtures/headless/commerce/interactive-product';
import {buildFakeProduct} from '@/vitest-utils/testing-helpers/fixtures/headless/commerce/product';
import {AtomicProductLink} from './atomic-product-link';
import './atomic-product-link';
import {addPageStyle} from '@/vitest-utils/testing-helpers/page-style';

vi.mock('@coveo/headless/commerce', {spy: true});

describe('atomic-product-link', () => {
  let mockProduct: Product;
  let mockInteractiveProduct: InteractiveProduct;

  beforeEach(async () => {
    console.error = vi.fn();

    mockProduct = buildFakeProduct({
      ec_name: 'Test Product Name',
      clickUri: 'https://example.com/product/123',
      permanentid: 'product-123',
      ec_brand: 'Test Brand',
      additionalFields: {
        custom_url_param: 'custom-value',
      },
    });
    mockInteractiveProduct = buildFakeInteractiveProduct();
  });

  const renderProductLink = async (
    options: {
      hrefTemplate?: string;
      product?: Product;
      interactiveProduct?: InteractiveProduct;
      slotContent?: string | unknown;
      attributes?: string;
    } = {}
  ) => {
    const productToUse = 'product' in options ? options.product : mockProduct;
    const interactiveProductToUse =
      'interactiveProduct' in options ? options.interactiveProduct : mockInteractiveProduct;

    const attributesSlot = options.attributes
      ? html`<a slot="attributes" target="_blank" download></a>`
      : nothing;

    const {element, atomicInterface, atomicProduct} =
      await renderInAtomicProduct<AtomicProductLink>({
        template: html`<atomic-product-link .hrefTemplate=${options.hrefTemplate}
          >${ifDefined(options.slotContent)}${attributesSlot}</atomic-product-link
        >`,
        selector: 'atomic-product-link',
        product: productToUse,
        interactiveProduct: interactiveProductToUse,
        bindings: (bindings) => {
          bindings.store.onChange = vi.fn();
          bindings.engine.logger = {warn: vi.fn()} as never;
          return bindings;
        },
      });

    await atomicInterface.updateComplete;
    await atomicProduct.updateComplete;
    await element.updateComplete;
    // Prevent navigation during tests
    page
      .getByRole('link')
      .query()
      ?.addEventListener('click', (e) => {
        e.preventDefault();
      });

    return {
      element,
      atomicProduct,
      link: page.getByRole('link'),
      productText: () => element.shadowRoot?.querySelector('atomic-product-text') ?? null,
      parts: (element: AtomicProductLink) => {
        const qs = (selector: string) => element.shadowRoot?.querySelector(selector);
        return {
          link: qs('a'),
          productText: qs('atomic-product-text'),
        };
      },
    };
  };

  it('should be defined', async () => {
    const {element} = await renderProductLink();
    expect(element).toBeInstanceOf(AtomicProductLink);
  });

  it('should render nothing when product is not available', async () => {
    const {element} = await renderProductLink({product: undefined});
    expect(element.shadowRoot?.querySelector('a')).toBeNull();
    expect(element.shadowRoot?.textContent?.trim()).toBe('');
  });

  it('should render a link with correct href from product clickUri', async () => {
    const {link} = await renderProductLink();

    expect(link).toBeInTheDocument();
    expect(link).toHaveAttribute('href', 'https://example.com/product/123');
  });

  it('should render default product text when no slot content provided', async () => {
    const {productText} = await renderProductLink();

    expect(productText()).not.toBeNull();
    expect(productText()?.getAttribute('field')).toBe('ec_name');
    expect(productText()?.getAttribute('default')).toBe('no-title');
  });

  it('should render default slot content inside the link element when provided', async () => {
    const {link} = await renderProductLink({
      slotContent: 'Custom link content',
    });

    const slot = link.first().element()?.querySelector('slot');
    const slottedText = slot
      ?.assignedNodes()
      .map((node) => node.textContent)
      .join('');
    expect(slottedText).toContain('Custom link content');
  });

  describe('#initialize', () => {
    it('should set product from controller when available', async () => {
      const {element} = await renderProductLink();

      element.product = undefined;
      expect(element.product).toBe(undefined);

      element.productController = {
        item: mockProduct,
      } as ItemContextController<Product>;

      element.initialize();
      expect(element.product).toBe(mockProduct);
    });

    it('should set interactiveProduct from controller', async () => {
      const {element} = await renderProductLink();

      element.interactiveProduct = undefined;
      expect(element.interactiveProduct).toBe(undefined);

      element.interactiveProductController = {
        interactiveItem: mockInteractiveProduct,
      } as InteractiveItemContextController<InteractiveProduct>;

      element.initialize();
      expect(element.interactiveProduct).toBe(mockInteractiveProduct);
    });

    it('should dispatch stopPropagation resolution event', async () => {
      const {element} = await renderProductLink();

      if (element) {
        const eventListener = vi.fn();
        element.addEventListener('atomic/resolveStopPropagation', eventListener);

        element.initialize();

        expect(eventListener).toHaveBeenCalled();
      }
    });
  });

  describe('#disconnectedCallback', () => {
    it('should call cleanup function when component is disconnected', async () => {
      const cleanupSpy = vi.fn();
      const {element} = await renderProductLink();

      // @ts-expect-error private property access for testing
      element.removeLinkEventHandlers = cleanupSpy;

      element?.disconnectedCallback();

      expect(cleanupSpy).toHaveBeenCalledOnce();

      // @ts-expect-error private property access for testing
      expect(element.removeLinkEventHandlers).toBeUndefined();
    });
  });

  describe('when #hrefTemplate is provided', () => {
    let link: Locator;

    const setupTemplate = async (hrefTemplate: string) => {
      const result = await renderProductLink({hrefTemplate});
      link = result.link;
    };

    it('should use template to build href with product field', async () => {
      await setupTemplate('$' + '{clickUri}?id=$' + '{permanentid}');
      const expectedHref = `https://example.com/product/123?id=product-123`;
      expect(link).toHaveAttribute('href', expectedHref);
    });

    it('should use template with additional fields', async () => {
      await setupTemplate('$' + '{clickUri}?custom=$' + '{additionalFields.custom_url_param}');
      const expectedHref = `https://example.com/product/123?custom=custom-value`;
      expect(link).toHaveAttribute('href', expectedHref);
    });
  });

  it('should apply custom attributes to link when attributes slot is provided', async () => {
    const {link} = await renderProductLink({
      attributes: 'target="_blank" download',
    });

    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('download');
  });

  it('should call #select when link is clicked', async () => {
    const {link, element} = await renderProductLink();

    await link?.click();
    expect(element.interactiveProduct?.select).toHaveBeenCalled();
  });

  it('should call #beginDelayedSelect on touchstart', async () => {
    const {link} = await renderProductLink();

    link?.element().dispatchEvent(new MouseEvent('touchstart'));

    expect(mockInteractiveProduct.beginDelayedSelect).toHaveBeenCalled();
  });

  it('should handle warning messages when available', async () => {
    mockInteractiveProduct.warningMessage = 'Test warning message';

    const {element, link} = await renderProductLink({
      interactiveProduct: mockInteractiveProduct,
    });

    await link.click();

    expect(mockInteractiveProduct.select).toHaveBeenCalled();

    expect(element.bindings?.engine.logger.warn).toHaveBeenCalledWith('Test warning message');
  });

  it('should handle #hrefTemplate property changes', async () => {
    const {element, link} = await renderProductLink();

    if (element) {
      element.hrefTemplate = '$' + '{clickUri}?updated=true';
    }

    await element?.updateComplete;
    const expectedHref = `${mockProduct.clickUri}?updated=true`;
    await expect.element(link).toHaveAttribute('href', expectedHref);
  });

  it('should handle product changes', async () => {
    const {element, link} = await renderProductLink();

    await expect.element(link).toHaveAttribute('href', mockProduct.clickUri);

    const newProduct = buildFakeProduct({
      ec_name: 'Updated Product',
      clickUri: 'https://example.com/updated-product',
    });

    element.product = newProduct;

    await element.updateComplete;
    await expect.element(link).toHaveAttribute('href', newProduct.clickUri);
  });

  it('should render error component when error occurs', async () => {
    const {element} = await renderProductLink();

    if (element) {
      element.error = new Error('Test error');
    }

    await element?.updateComplete;
    const errorComponent = element?.shadowRoot?.querySelector('atomic-component-error');
    expect(errorComponent).toBeTruthy();
  });
  describe('#clickLink', () => {
    const getRenderedAnchor = (element: HTMLElement) => element.shadowRoot!.querySelector('a')!;

    const recordClickTargets = (anchor: HTMLAnchorElement) => {
      const targets: (string | null)[] = [];
      anchor.addEventListener('click', (event) => {
        event.preventDefault();
        targets.push(anchor.getAttribute('target'));
      });
      return targets;
    };

    it('should click the rendered link', async () => {
      const {element} = await renderProductLink();
      const clickTargets = recordClickTargets(getRenderedAnchor(element));

      element.clickLink();

      expect(clickTargets).toEqual(['_self']);
    });

    it('should log the click through the link analytics', async () => {
      const {element} = await renderProductLink();
      recordClickTargets(getRenderedAnchor(element));

      element.clickLink();

      expect(mockInteractiveProduct.select).toHaveBeenCalledOnce();
    });

    it('should not click the anchor passed in the attributes slot', async () => {
      const {element} = await renderProductLink({attributes: 'true'});
      const attributesAnchor = element.querySelector<HTMLAnchorElement>('a[slot="attributes"]');
      const attributesClickSpy = vi.fn();
      attributesAnchor?.addEventListener('click', attributesClickSpy);
      const clickTargets = recordClickTargets(getRenderedAnchor(element));

      element.clickLink();

      expect(clickTargets).toEqual(['_blank']);
      expect(attributesClickSpy).not.toHaveBeenCalled();
    });

    it('should set the target to "_blank" during the click when newTab is true', async () => {
      const {element} = await renderProductLink();
      const clickTargets = recordClickTargets(getRenderedAnchor(element));

      element.clickLink({newTab: true});

      expect(clickTargets).toEqual(['_blank']);
    });

    it('should restore the previous target after the click when newTab is true', async () => {
      const {element} = await renderProductLink();
      const anchor = getRenderedAnchor(element);
      recordClickTargets(anchor);

      element.clickLink({newTab: true});

      expect(anchor.getAttribute('target')).toBe('_self');
    });

    it('should remove the target after the click when newTab is true and the link had no target', async () => {
      const {element} = await renderProductLink();
      const anchor = getRenderedAnchor(element);
      anchor.removeAttribute('target');
      recordClickTargets(anchor);

      element.clickLink({newTab: true});

      expect(anchor.hasAttribute('target')).toBe(false);
    });

    it('should not change the target when newTab is false', async () => {
      const {element} = await renderProductLink();
      const clickTargets = recordClickTargets(getRenderedAnchor(element));

      element.clickLink({newTab: false});

      expect(clickTargets).toEqual(['_self']);
    });

    it('should do nothing when the link is not rendered yet', () => {
      const element = document.createElement('atomic-product-link');

      expect(() => element.clickLink({newTab: true})).not.toThrow();
      expect(element.shadowRoot).toBeNull();
    });
  });

  describe('in the shadow DOM', () => {
    it('should render the link in its shadow root with the link part', async () => {
      const {element, parts} = await renderProductLink();

      expect(element.querySelector('a:not([slot])')).toBeNull();
      expect(parts(element).link).toHaveAttribute('part', 'link');
      expect(element.getAttribute('exportparts')).toBe('link, highlight');
    });

    it('should render the fallback name when the default slot is empty', async () => {
      const {element, parts} = await renderProductLink();

      expect(parts(element).link!.querySelector('slot')!.assignedNodes()).toHaveLength(0);
      expect(parts(element).productText).not.toBeNull();
    });

    it('should render the fallback when the default slot holds only whitespace', async () => {
      await renderProductLink({slotContent: '\n   \n'});

      await expect.element(page.getByRole('link', {name: 'Test Product Name'})).toBeInTheDocument();
    });

    it('should render the fallback next to an attributes slot written on several lines', async () => {
      const {element, parts} = await renderProductLink({
        slotContent: html` <a slot="attributes" target="_blank"></a> `,
      });

      await expect.element(page.getByRole('link', {name: 'Test Product Name'})).toBeInTheDocument();
      expect(parts(element).link).toHaveAttribute('target', '_blank');
    });

    it('should let the item style the link part', async () => {
      addPageStyle('atomic-product::part(link) { font-weight: 900; }');
      const {element, parts} = await renderProductLink();

      expect(getComputedStyle(parts(element).link!).fontWeight).toBe('900');
    });

    it('should apply --atomic-product-link-color to the link', async () => {
      addPageStyle('atomic-product { --atomic-product-link-color: rgb(1, 2, 3); }');
      const {element, parts} = await renderProductLink();

      expect(getComputedStyle(parts(element).link!).color).toBe('rgb(1, 2, 3)');
    });
  });

  // KIT-4492: a shadow DOM atomic-product-text used to reset its font and display inside the link.
  describe('with an atomic-product-text inside the link', () => {
    const assertTextMatchesLink = (text: Element, link: Element, atomicProduct: HTMLElement) => {
      expect(getComputedStyle(text).display).toBe('inline');
      expect(getComputedStyle(text).fontSize).toBe(getComputedStyle(atomicProduct).fontSize);
      expect(getComputedStyle(text).fontFamily).toBe(getComputedStyle(atomicProduct).fontFamily);
      expect(getComputedStyle(text).color).toBe(getComputedStyle(link).color);
    };

    it('should style a slotted atomic-product-text like the link', async () => {
      addPageStyle('atomic-product { font-size: 27px; font-family: serif; }');
      const {element, parts, atomicProduct} = await renderProductLink({
        slotContent: html`<atomic-product-text field="ec_name"></atomic-product-text>`,
      });
      const text = element.querySelector('atomic-product-text')!;
      await text.updateComplete;

      expect(text.assignedSlot).not.toBeNull();
      expect(getComputedStyle(text).fontSize).toBe('27px');
      assertTextMatchesLink(text, parts(element).link!, atomicProduct);
    });

    it('should style the default atomic-product-text like the link', async () => {
      addPageStyle('atomic-product { font-size: 27px; font-family: serif; }');
      const {element, parts, atomicProduct} = await renderProductLink();
      const text = parts(element).productText!;

      expect(getComputedStyle(text).fontSize).toBe('27px');
      assertTextMatchesLink(text, parts(element).link!, atomicProduct);
    });
  });
});
