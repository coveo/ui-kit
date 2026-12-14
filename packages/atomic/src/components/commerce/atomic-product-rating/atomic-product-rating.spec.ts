import type {Product} from '@coveo/headless/commerce';
import type {i18n} from 'i18next';
import {html, type TemplateResult} from 'lit';
import {ifDefined} from 'lit/directives/if-defined.js';
import {beforeEach, describe, expect, it, vi} from 'vitest';
import {renderInAtomicProduct} from '@/vitest-utils/testing-helpers/fixtures/atomic/commerce/atomic-product-fixture';
import {
  gradientIconChild,
  paintedCenterColor,
} from '@/vitest-utils/testing-helpers/testing-utils/hidden-icon-source';
import {buildFakeProduct} from '@/vitest-utils/testing-helpers/fixtures/headless/commerce/product';
import {createTestI18n} from '@/vitest-utils/testing-helpers/i18n-utils';
import {AtomicProductRating} from './atomic-product-rating';
import './atomic-product-rating';
import {addPageStyle} from '@/vitest-utils/testing-helpers/page-style';

vi.mock('@coveo/headless/commerce', {spy: true});

describe('atomic-product-rating', () => {
  let i18n: i18n;
  let mockProduct: Product;

  const locators = {
    getRatingContainer: (element: AtomicProductRating) =>
      element?.shadowRoot?.querySelector('[part="value-rating"]') ?? null,
    getRatingIcons: (element: AtomicProductRating) =>
      element?.shadowRoot?.querySelectorAll('atomic-icon[part="value-rating-icon"]') ?? [],
    getRatingDetails: (element: AtomicProductRating) =>
      element?.shadowRoot?.querySelector('[part="rating-details"]') ?? null,
    getFilledIconsContainer: (element: AtomicProductRating) =>
      element?.shadowRoot?.querySelector('.z-1') ?? null,
  };

  beforeEach(async () => {
    console.error = vi.fn();

    i18n = await createTestI18n();

    mockProduct = buildFakeProduct({
      ec_rating: 4.0,
      additionalFields: {
        custom_rating: 3.5,
        invalid_rating: 'not-a-number',
        zero_rating: 0,
        null_rating: null,
      },
    });
  });

  const renderComponent = async (
    options: {
      field?: string;
      ratingDetailsField?: string;
      maxValueInIndex?: number;
      icon?: string;
      iconChild?: TemplateResult;
      product?: Product | null;
    } = {}
  ) => {
    const productToUse = 'product' in options ? options.product : mockProduct;
    const {element} = await renderInAtomicProduct<AtomicProductRating>({
      template: html`<atomic-product-rating
        field=${ifDefined(options.field)}
        rating-details-field=${ifDefined(options.ratingDetailsField)}
        max-value-in-index=${ifDefined(options.maxValueInIndex)}
        icon=${ifDefined(options.icon)}
        >${options.iconChild}</atomic-product-rating
      >`,
      selector: 'atomic-product-rating',
      product: productToUse === null ? undefined : productToUse,
      bindings: (bindings) => {
        bindings.interfaceElement.type = 'product-listing';
        bindings.i18n = i18n;
        bindings.engine.logger = {warn: vi.fn(), error: vi.fn()} as never;
        bindings.store = {
          ...bindings.store,
          onChange: vi.fn(),
          state: {
            ...bindings.store?.state,
            loadingFlags: [],
          },
        };
        return bindings;
      },
    });

    return element;
  };

  it('should be defined', async () => {
    const el = await renderComponent();
    expect(el).toBeInstanceOf(AtomicProductRating);
  });

  describe('with default properties', () => {
    it('should render rating with default field ec_rating', async () => {
      const element = await renderComponent();
      const ratingContainer = locators.getRatingContainer(element);

      expect(element).toBeDefined();
      expect(ratingContainer).toBeInTheDocument();
    });

    it('should use default maxValueInIndex of 5', async () => {
      const element = await renderComponent();
      const icons = locators.getRatingIcons(element);

      expect(icons).toHaveLength(10); // 5 empty + 5 filled icons
    });

    it('should display rating for ec_rating field', async () => {
      const element = await renderComponent(); // ec_rating: 4.0, maxValueInIndex: 5
      const ratingContainer = locators.getRatingContainer(element);

      expect(ratingContainer).toBeInTheDocument();
      expect(ratingContainer).toHaveAttribute('aria-label', '4 stars out of 5');
    });
  });

  describe('with custom field', () => {
    it('should render rating using custom field', async () => {
      const element = await renderComponent({field: 'custom_rating'});
      const ratingContainer = locators.getRatingContainer(element);

      expect(ratingContainer).toBeInTheDocument();
      expect(ratingContainer).toHaveAttribute('aria-label', '3.5 stars out of 5');
    });

    it('should render nothing when field value is null', async () => {
      const element = await renderComponent({field: 'null_rating'});
      const ratingContainer = locators.getRatingContainer(element);

      expect(ratingContainer).toBeNull();
      expect(element.shadowRoot?.textContent?.trim()).toBe('');
    });

    it('should handle zero rating', async () => {
      const element = await renderComponent({field: 'zero_rating'});
      const ratingContainer = locators.getRatingContainer(element);

      expect(ratingContainer).toBeInTheDocument();
      expect(ratingContainer).toHaveAttribute('aria-label', '0 stars out of 5');
    });
  });

  describe('with rating details field', () => {
    it('should display rating details when field is provided', async () => {
      const element = await renderComponent({
        ratingDetailsField: 'ec_rating',
      });
      const ratingDetails = locators.getRatingDetails(element);

      expect(ratingDetails).toBeInTheDocument();
      expect(ratingDetails).toHaveTextContent('(4)');
    });

    it('should not display rating details when field is not provided', async () => {
      const element = await renderComponent();
      const ratingDetails = locators.getRatingDetails(element);

      expect(ratingDetails).toBeNull();
    });

    it('should not display rating details when field value is null', async () => {
      const element = await renderComponent({
        ratingDetailsField: 'null_rating',
      });
      const ratingDetails = locators.getRatingDetails(element);

      expect(ratingDetails).toBeNull();
    });
  });

  describe('with custom maxValueInIndex', () => {
    it('should render correct number of icons for custom max value', async () => {
      const element = await renderComponent({maxValueInIndex: 10});
      const icons = locators.getRatingIcons(element);

      expect(icons).toHaveLength(20); // 10 empty + 10 filled icons
    });

    it('should display rating with custom max value', async () => {
      const element = await renderComponent({maxValueInIndex: 10});
      const ratingContainer = locators.getRatingContainer(element);

      expect(ratingContainer).toBeInTheDocument();
      expect(ratingContainer).toHaveAttribute('aria-label', '4 stars out of 10');
    });
  });

  describe('with custom icon', () => {
    it('should use custom icon when provided', async () => {
      const customIcon = 'https://example.com/star.svg';
      const element = await renderComponent({icon: customIcon});
      const icons = locators.getRatingIcons(element);

      icons?.forEach((icon) => {
        expect(icon).toHaveProperty('internalIcon', customIcon);
      });
    });
  });

  describe('accessibility', () => {
    it('should have correct aria-label for rating', async () => {
      const element = await renderComponent();
      const ratingContainer = locators.getRatingContainer(element);

      expect(ratingContainer).toHaveAttribute('aria-label', '4 stars out of 5');
    });

    it('should have role="img" for rating container', async () => {
      const element = await renderComponent();
      const ratingContainer = locators.getRatingContainer(element);

      expect(ratingContainer).toHaveAttribute('role', 'img');
    });
  });

  describe('error handling', () => {
    it('should handle invalid field values gracefully', async () => {
      const element = await renderComponent({field: 'invalid_rating'});
      const ratingContainer = locators.getRatingContainer(element);

      // Should not render when there's an error
      expect(ratingContainer).toBeNull();
      expect(element.error).toBeDefined();
    });

    it('should handle missing product gracefully', async () => {
      const element = await renderComponent({product: null});
      const ratingContainer = locators.getRatingContainer(element);

      expect(ratingContainer).toBeNull();
      expect(element.shadowRoot?.textContent?.trim()).toBe('');
    });
  });

  describe('property reflection', () => {
    it('should reflect field property to attribute', async () => {
      const element = await renderComponent({field: 'custom_field'});

      expect(element).toHaveAttribute('field', 'custom_field');
    });

    it('should reflect rating-details-field property to attribute', async () => {
      const element = await renderComponent({ratingDetailsField: 'reviews'});

      expect(element).toHaveAttribute('rating-details-field', 'reviews');
    });

    it('should reflect max-value-in-index property to attribute', async () => {
      const element = await renderComponent({maxValueInIndex: 10});

      expect(element).toHaveAttribute('max-value-in-index', '10');
    });

    it('should reflect icon property to attribute', async () => {
      const customIcon = 'assets://custom-icon';
      const element = await renderComponent({icon: customIcon});

      expect(element).toHaveAttribute('icon', customIcon);
    });
  });

  describe('component lifecycle', () => {
    it('should initialize correctly', async () => {
      const element = await renderComponent();

      expect(element.bindings).toBeDefined();
    });

    it('should update when properties change', async () => {
      const element = await renderComponent();

      // Change the field property
      element.field = 'custom_rating';
      await element.updateComplete;

      const ratingContainer = locators.getRatingContainer(element);
      expect(ratingContainer).toHaveAttribute('aria-label', '3.5 stars out of 5');
    });

    it('should update when maxValueInIndex changes', async () => {
      const element = await renderComponent();

      // Change the maxValueInIndex property
      element.maxValueInIndex = 10;
      await element.updateComplete;

      const ratingContainer = locators.getRatingContainer(element);
      expect(ratingContainer).toHaveAttribute('aria-label', '4 stars out of 10');
    });
  });

  describe('outline', () => {
    const getIconPath = async (root: ParentNode, state: 'active' | 'inactive') => {
      const selector = `.text-rating-icon-${state} svg path`;
      await expect.poll(() => root.querySelector(selector)).not.toBeNull();
      return root.querySelector(selector)!;
    };

    it.each(['--atomic-rating-icon-outline', '--atomic-rating-icon-outline-color'])(
      'should set the stroke of the active and inactive icons to %s',
      async (variable) => {
        const element = await renderComponent();
        element.style.setProperty(variable, 'rgb(255, 0, 0)');

        for (const state of ['active', 'inactive'] as const) {
          const path = await getIconPath(element.shadowRoot!, state);
          expect(getComputedStyle(path).stroke).toBe('rgb(255, 0, 0)');
        }
      }
    );

    it('should give --atomic-rating-icon-outline-color precedence over --atomic-rating-icon-outline', async () => {
      const element = await renderComponent();
      element.style.setProperty('--atomic-rating-icon-outline', 'rgb(255, 0, 0)');
      element.style.setProperty('--atomic-rating-icon-outline-color', 'rgb(0, 0, 255)');

      const path = await getIconPath(element.shadowRoot!, 'active');
      expect(getComputedStyle(path).stroke).toBe('rgb(0, 0, 255)');
    });

    it('should not outline the icons when no outline variable is set', async () => {
      const element = await renderComponent();

      const path = await getIconPath(element.shadowRoot!, 'active');
      expect(getComputedStyle(path).stroke).toBe('none');
    });
  });

  describe('with an <svg slot="icon"> child', () => {
    it('should draw a clone of the svg in every rating icon', async () => {
      const element = await renderComponent({
        iconChild: html`<svg slot="icon" data-testid="custom"></svg>`,
      });
      const source = element.querySelector(':scope > [data-testid="custom"]');
      const svgs = Array.from(locators.getRatingIcons(element)).map((icon) =>
        icon.querySelector(':scope > svg')
      );

      expect(svgs).toHaveLength(10);
      for (const svg of svgs) {
        expect(svg).toHaveAttribute('data-testid', 'custom');
        expect(svg).not.toBe(source);
      }
    });

    it('should hide the svg itself', async () => {
      const element = await renderComponent({
        iconChild: html`<svg slot="icon" data-testid="custom"></svg>`,
      });

      expect(element.querySelector(':scope > [data-testid="custom"]')).not.toBeVisible();
    });

    it('should hide a focusable, labelled and inline-sized svg from view, focus and assistive technologies', async () => {
      const element = await renderComponent({iconChild: gradientIconChild});

      const source = element.querySelector<SVGSVGElement>(':scope > [data-testid="custom"]')!;
      const {width, height} = source.getBoundingClientRect();

      expect(source.assignedSlot).toBeNull();
      expect({width, height}).toEqual({width: 0, height: 0});
      source.focus();
      expect(document.activeElement).not.toBe(source);
    });

    it('should not make the copies of a focusable svg focusable', async () => {
      const element = await renderComponent({iconChild: gradientIconChild});
      const copies = Array.from(locators.getRatingIcons(element)).map((icon) =>
        icon.querySelector(':scope > svg')!
      );

      for (const copy of copies) {
        expect(copy).not.toHaveAttribute('tabindex');
      }
    });

    it('should paint the gradients the svg defines in its copies', async () => {
      const element = await renderComponent({iconChild: gradientIconChild});

      expect(await paintedCenterColor(locators.getRatingIcons(element)[0])).toEqual({
        red: 255,
        green: 0,
        blue: 0,
      });
    });

    it('should keep an svg appended after the first render when the rendered content changes', async () => {
      const element = await renderComponent();
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('slot', 'icon');
      element.append(svg);
      await element.updateComplete;

      element.error = new Error('error');
      await element.updateComplete;

      expect(svg.parentNode).toBe(element);
    });
  });

  it('should log an error once when icon is a stringified SVG', async () => {
    const element = await renderComponent({icon: '<svg>custom</svg>'});

    expect(element.bindings.engine.logger.error).toHaveBeenCalledExactlyOnceWith(
      expect.stringContaining('<svg slot="icon">')
    );
  });

  it('should not log an error for the default icon', async () => {
    const element = await renderComponent();

    expect(element.bindings.engine.logger.error).not.toHaveBeenCalled();
  });

  describe('in the shadow DOM', () => {
    it('should export its parts', async () => {
      const element = await renderComponent();

      expect(element.querySelector('[part="value-rating"]')).toBeNull();
      expect(element.getAttribute('exportparts')).toBe(
        'value-rating, value-rating-icon, rating-details'
      );
    });

    it('should let the item style the rating details part', async () => {
      addPageStyle('atomic-product::part(rating-details) { color: rgb(255, 0, 0); }');
      const element = await renderComponent({ratingDetailsField: 'ec_rating'});

      expect(getComputedStyle(locators.getRatingDetails(element)!).color).toBe('rgb(255, 0, 0)');
    });
  });
});
