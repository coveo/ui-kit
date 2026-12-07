import {html, LitElement} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {describe, expect, it, vi} from 'vitest';
import {fixture} from '@/vitest-utils/testing-helpers/fixture';
import {
  cloneIcon,
  IconSlotController,
  isInlineSvgIcon,
  warnOnInlineSvgIcon,
} from './icon-slot-utils';

const DEFAULT_SVG = '<svg><path d="M0 0h1v1z"></path></svg>';
const CUSTOM_SVG = '<svg><circle r="1"></circle></svg>';
const buildLogger = () => ({warn: vi.fn()});
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

@customElement('test-icon-slot-element')
class TestIconSlotElement extends LitElement {
  @property({reflect: true}) icon = DEFAULT_SVG;

  logger?: ReturnType<typeof buildLogger>;
  onChange = vi.fn();

  iconSlot = new IconSlotController(this, {
    attribute: 'icon',
    slot: 'icon',
    defaultValue: DEFAULT_SVG,
    getValue: () => this.icon,
    getLogger: () => this.logger,
    onChange: () => this.onChange(),
  });

  render() {
    return html`${[0, 1].map(
      () => html`<atomic-test-icon>${cloneIcon(this.iconSlot.svg)}</atomic-test-icon>`
    )}`;
  }
}

const drawnSvgs = (element: TestIconSlotElement) =>
  Array.from(element.shadowRoot!.querySelectorAll('atomic-test-icon > svg'));

const setup = async (children = html``, logger = buildLogger()) => {
  const element = await fixture<TestIconSlotElement>(
    html`<test-icon-slot-element .logger=${logger}>${children}</test-icon-slot-element>`
  );
  await element.updateComplete;
  return {element, logger};
};

const settle = async (element: TestIconSlotElement) => {
  await tick();
  await element.updateComplete;
};

describe('icon-slot-utils', () => {
  describe('#isInlineSvgIcon', () => {
    it.each([
      'https://example.com/icon.svg',
      'http://example.com/icon.svg',
      './icon.svg',
      '../icon.svg',
      '/icon.svg',
      'data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=',
      'data:image/svg+xml,%3Csvg%3E%3C%2Fsvg%3E',
      'data:image/png;base64,iVBORw0KGgo=',
      'assets://star',
      'star',
      'icons/star.svg',
      '//cdn.example.com/icon.svg',
      'HTTPS://example.com/icon.svg',
      ' https://example.com/icon.svg',
      '',
      undefined,
    ])('should return false for %s', (value) => {
      expect(isInlineSvgIcon(value)).toBe(false);
    });

    it.each([CUSTOM_SVG, `  ${CUSTOM_SVG}`, `<?xml version="1.0" encoding="UTF-8"?>${CUSTOM_SVG}`])(
      'should return true for the markup %s',
      (value) => {
        expect(isInlineSvgIcon(value)).toBe(true);
      }
    );
  });

  describe('#warnOnInlineSvgIcon', () => {
    const host = document.createElement('atomic-test-host');
    const options = {
      attribute: 'next-button-icon',
      slot: 'next-button-icon',
      defaultValue: DEFAULT_SVG,
    };

    it('should log a warning naming the slot for a customer stringified SVG', () => {
      const logger = buildLogger();
      warnOnInlineSvgIcon(logger, host, CUSTOM_SVG, options);
      expect(logger.warn).toHaveBeenCalledWith(
        '[Deprecated] A stringified SVG in the `next-button-icon` property of `atomic-test-host` is deprecated and will be removed in Atomic v4. Pass the SVG as a child element instead, for example `<svg slot="next-button-icon">...</svg>`, or as a `data:image/svg+xml` URL.'
      );
    });

    it('should log the warning once per logger', () => {
      const logger = buildLogger();
      warnOnInlineSvgIcon(logger, host, CUSTOM_SVG, options);
      warnOnInlineSvgIcon(logger, host, `${CUSTOM_SVG} `, options);
      expect(logger.warn).toHaveBeenCalledOnce();
    });

    it.each([
      ['the built-in default', DEFAULT_SVG],
      ['a URL', 'https://example.com/icon.svg'],
      ['an assets:// value', 'assets://star'],
      ['a value that is not markup', 'star'],
      ['no value', undefined],
    ])('should not log a warning for %s', (_, value) => {
      const logger = buildLogger();
      warnOnInlineSvgIcon(logger, host, value, options);
      expect(logger.warn).not.toHaveBeenCalled();
    });
  });

  describe('IconSlotController', () => {
    it('should have no source nor svg without a slotted svg', async () => {
      const {element} = await setup();
      expect(element.iconSlot.source).toBeNull();
      expect(element.iconSlot.svg).toBeNull();
      expect(drawnSvgs(element)).toHaveLength(0);
    });

    it('should draw a clone of the slotted svg wherever the icon is drawn', async () => {
      const {element} = await setup(
        html`<svg slot="icon" data-testid="custom"><circle r="1"></circle></svg>`
      );
      const source = element.querySelector('svg')!;
      const drawn = drawnSvgs(element);
      expect(drawn).toHaveLength(2);
      for (const svg of drawn) {
        expect(svg).not.toBe(source);
        expect(svg.getAttribute('data-testid')).toBe('custom');
        expect(svg.hasAttribute('slot')).toBe(false);
        expect(svg.querySelector('circle')).not.toBeNull();
      }
    });

    it('should ignore an svg without the slot attribute', async () => {
      const {element} = await setup(html`<svg><circle r="1"></circle></svg>`);
      expect(element.iconSlot.source).toBeNull();
    });

    it('should sanitize the slotted svg before cloning it', async () => {
      const {element} = await setup(
        html`<svg slot="icon" onload="window.__iconSlotXss = true">
          <script>
            window.__iconSlotXss = true;
          </script>
          <circle r="1"></circle>
        </svg>`
      );
      const [drawn] = drawnSvgs(element);
      expect(drawn.hasAttribute('onload')).toBe(false);
      expect(drawn.querySelector('script')).toBeNull();
      expect(drawn.querySelector('circle')).not.toBeNull();
    });

    it('should keep the same clones across renders while the slotted svg does not change', async () => {
      const {element} = await setup(html`<svg slot="icon"><circle r="1"></circle></svg>`);
      const before = drawnSvgs(element);
      element.requestUpdate();
      await element.updateComplete;
      const after = drawnSvgs(element);
      expect(after).toHaveLength(before.length);
      after.forEach((svg, index) => expect(svg).toBe(before[index]));
    });

    it('should draw a slotted svg added after the first render', async () => {
      const {element} = await setup();
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('slot', 'icon');
      svg.setAttribute('data-testid', 'late');
      element.appendChild(svg);
      await settle(element);
      expect(drawnSvgs(element).map((s) => s.getAttribute('data-testid'))).toEqual([
        'late',
        'late',
      ]);
    });

    it('should stop drawing the slotted svg once it is removed', async () => {
      const {element} = await setup(html`<svg slot="icon"></svg>`);
      element.querySelector('svg')!.remove();
      await settle(element);
      expect(drawnSvgs(element)).toHaveLength(0);
    });

    it('should draw the updated content when the slotted svg changes', async () => {
      const {element} = await setup(html`<svg slot="icon"><circle r="1"></circle></svg>`);
      element.querySelector('circle')!.setAttribute('r', '2');
      await settle(element);
      for (const svg of drawnSvgs(element)) {
        expect(svg.querySelector('circle')!.getAttribute('r')).toBe('2');
      }
    });

    it('should draw an existing svg once it is assigned to the slot', async () => {
      const {element} = await setup(html`<svg data-testid="assigned"></svg>`);
      element.querySelector('svg')!.setAttribute('slot', 'icon');
      await settle(element);
      expect(element.iconSlot.source).toBe(element.querySelector('svg'));
      expect(drawnSvgs(element).map((s) => s.getAttribute('data-testid'))).toEqual([
        'assigned',
        'assigned',
      ]);
    });

    it('should stop drawing the slotted svg once its slot attribute is removed', async () => {
      const {element} = await setup(html`<svg slot="icon"></svg>`);
      element.querySelector('svg')!.removeAttribute('slot');
      await settle(element);
      expect(element.iconSlot.source).toBeNull();
      expect(drawnSvgs(element)).toHaveLength(0);
    });

    it('should stop drawing the slotted svg once it is assigned to another slot', async () => {
      const {element} = await setup(html`<svg slot="icon"></svg>`);
      element.querySelector('svg')!.setAttribute('slot', 'other');
      await settle(element);
      expect(element.iconSlot.source).toBeNull();
      expect(drawnSvgs(element)).toHaveLength(0);
    });

    describe('when the host is removed and appended again', () => {
      const reattach = async (element: TestIconSlotElement, whileDetached = () => {}) => {
        const parent = element.parentNode!;
        element.remove();
        whileDetached();
        parent.appendChild(element);
        await settle(element);
      };

      it('should draw the updated content when the slotted svg changes afterwards', async () => {
        const {element} = await setup(html`<svg slot="icon"><circle r="1"></circle></svg>`);
        await reattach(element);
        element.querySelector('circle')!.setAttribute('r', '2');
        await settle(element);
        for (const svg of drawnSvgs(element)) {
          expect(svg.querySelector('circle')!.getAttribute('r')).toBe('2');
        }
      });

      it('should draw the changes made to the slotted svg while detached', async () => {
        const {element} = await setup(html`<svg slot="icon"><circle r="1"></circle></svg>`);
        await reattach(element, () => element.querySelector('circle')!.setAttribute('r', '3'));
        for (const svg of drawnSvgs(element)) {
          expect(svg.querySelector('circle')!.getAttribute('r')).toBe('3');
        }
      });

      it('should stop drawing a slotted svg removed while detached', async () => {
        const {element} = await setup(html`<svg slot="icon"></svg>`);
        await reattach(element, () => element.querySelector('svg')!.remove());
        expect(drawnSvgs(element)).toHaveLength(0);
      });
    });

    it('should call onChange when the slotted svg changes', async () => {
      const {element} = await setup(html`<svg slot="icon"><circle r="1"></circle></svg>`);
      element.onChange.mockClear();
      element.querySelector('circle')!.setAttribute('r', '2');
      await settle(element);
      expect(element.onChange).toHaveBeenCalledOnce();
    });

    it('should call onChange when the slotted svg is removed', async () => {
      const {element} = await setup(html`<svg slot="icon"></svg>`);
      element.onChange.mockClear();
      element.querySelector('svg')!.remove();
      await settle(element);
      expect(element.onChange).toHaveBeenCalledOnce();
    });

    it('should log a deprecation warning when the property holds a customer stringified SVG', async () => {
      const {element, logger} = await setup();
      element.icon = CUSTOM_SVG;
      await element.updateComplete;
      expect(logger.warn).toHaveBeenCalledOnce();
    });

    it('should not log a deprecation warning for the built-in default', async () => {
      const {logger} = await setup();
      expect(logger.warn).not.toHaveBeenCalled();
    });
  });
});
