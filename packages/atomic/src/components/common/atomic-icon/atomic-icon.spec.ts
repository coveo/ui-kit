import DOMPurify from 'dompurify';
import {html, type LitElement} from 'lit';
import {beforeEach, describe, expect, it, type MockInstance, vi} from 'vitest';
import {page} from 'vitest/browser';
import * as assetPathUtils from '@/src/utils/asset-path-utils';
import {fixture} from '@/vitest-utils/testing-helpers/fixture';
import {AtomicIcon} from './atomic-icon';
import {clearIconCache} from './fetch-icon';
import './atomic-icon';

// Hoist fetch mock to ensure it's in place before the following import chains:
//  [atomic-icon.spec.ts]─►[atomic-icon.ts]─┐
//  [atomic-icon.spec.ts]─►[atomic-icon.ts]─┴─►[fetch-icon.ts]
// Because [fetch-icon.ts] uses fetch during its initialization to create the exported memoized function.
const fetchMock = vi.hoisted(() => vi.spyOn(window, 'fetch'));

vi.mock('@/src/utils/asset-path-utils', {spy: true});
vi.mock('@/src/mixins/bindings-mixin', () => ({
  InitializeBindingsMixin: vi.fn().mockImplementation((superClass) => {
    return class extends superClass {
      constructor(...args: unknown[]) {
        super(...args);
        this.bindings = {
          engine: {logger: {warn: vi.fn(), error: vi.fn()}},
          store: {
            state: {
              iconAssetsPath: './assets',
            },
          },
        };
      }

      connectedCallback() {
        super.connectedCallback();
        void this.initialize?.();
      }
    };
  }),
}));

const toDataURL = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

describe('atomic-icon', () => {
  let parseAssetURLMock: MockInstance;
  let sanitizeMock: MockInstance;
  const locators = {
    get svg() {
      return page.getByTestId('mocked-icon');
    },
  };
  const successfulResponse = {
    ok: true,
    status: 200,
    text: async () => '<svg data-testid="mocked-icon"><circle cx="50" cy="50" r="40" /></svg>',
  } as Response;

  beforeEach(() => {
    parseAssetURLMock = vi.mocked(assetPathUtils.parseAssetURL);
    sanitizeMock = vi.spyOn(DOMPurify, 'sanitize');
    fetchMock.mockClear();
    fetchMock.mockRejectedValue(new Error('fetch not mocked'));
    clearIconCache();
  });

  const setupElement = async (icon: string) => {
    const element = await fixture<AtomicIcon>(html` <atomic-icon icon=${icon}></atomic-icon>`);

    await element.initialize();
    // The atomic-icon runs asynchronous operation behind a guard, meaning the first render is _not_ the one we ought to assert on
    await new Promise((resolve) => setTimeout(resolve, 0));
    return element;
  };

  it('is defined', async () => {
    const el = await setupElement('assets://user.svg');
    expect(el).toBeInstanceOf(AtomicIcon);
  });

  it('renders with default values', async () => {
    parseAssetURLMock.mockReturnValue('/assets/user.svg');
    fetchMock.mockResolvedValue(successfulResponse);
    await setupElement('assets://user.svg');

    expect(fetchMock).toHaveBeenCalledWith('/assets/user.svg');

    await expect.element(locators.svg).toBeInTheDocument();
    await expect.element(locators.svg).toContainHTML('<circle cx="50" cy="50" r="40" />');
  });

  it('should sanitizes the SVG content', async () => {
    await setupElement(
      toDataURL(
        "<svg data-testid='mocked-icon'><script data-testid=\"script\" role>alert('xss')</script><circle cx='50' cy='50' r='40' /></svg>"
      )
    );

    await expect.element(locators.svg).toBeInTheDocument();
    await expect.element(locators.svg.getByTestId('script')).not.toBeInTheDocument();
  });

  it('fetches and renders the SVG icon from a URL', async () => {
    parseAssetURLMock.mockReturnValue('http://example.com/icon.svg');
    fetchMock.mockResolvedValue(successfulResponse);

    await setupElement('http://example.com/icon.svg');

    expect(fetchMock).toHaveBeenCalledWith('http://example.com/icon.svg');
    await expect.element(locators.svg).toContainHTML('<circle cx="50" cy="50" r="40" />');
  });

  it('calls parseAssetURL with the correct arguments', async () => {
    parseAssetURLMock.mockReturnValue('/assets/icon.svg');
    await setupElement('assets://icon.svg');
    expect(parseAssetURLMock).toHaveBeenCalledWith('assets://icon.svg', './assets');
  });

  it('handles fetch errors gracefully', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    parseAssetURLMock.mockReturnValue('http://example.com/icon.svg');
    fetchMock.mockRejectedValue(new Error('Network error'));

    await setupElement('http://example.com/icon.svg');

    await expect.element(page.getByText('atomic-icon component error')).toBeInTheDocument();
  });

  it('does not fetch a data URL', async () => {
    parseAssetURLMock.mockReturnValue(null);
    await setupElement(toDataURL("<svg><circle cx='50' cy='50' r='40' /></svg>"));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('calls DOMPurify.sanitize with the correct arguments', async () => {
    await setupElement(toDataURL("<svg><circle cx='50' cy='50' r='40' /></svg>"));
    expect(sanitizeMock).toHaveBeenCalledWith("<svg><circle cx='50' cy='50' r='40' /></svg>", {
      USE_PROFILES: {svg: true, svgFilters: true},
    });
  });

  describe('when neither icon nor internalIcon is set', () => {
    it('renders nothing without an error', async () => {
      const element = await fixture<AtomicIcon>(html`<atomic-icon></atomic-icon>`);
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(parseAssetURLMock).not.toHaveBeenCalled();
      expect(fetchMock).not.toHaveBeenCalled();
      expect(element.error).toBeUndefined();
      expect(element.querySelector('svg')).toBeNull();
      expect(element.querySelector('atomic-component-error')).toBeNull();
    });
  });

  it.each([
    ['a data URL that fails to decode', 'data:image/svg+xml,%E0%A4%A'],
    ['a data URL that is not an SVG', 'data:image/png;base64,iVBORw0KGgo='],
  ])('renders nothing for %s', async (_, icon) => {
    const element = await setupElement(icon);

    expect(element.querySelector('svg')).toBeNull();
    expect(element.textContent).not.toContain('data:');
    expect(sanitizeMock).not.toHaveBeenCalled();
  });

  describe('when icon is not a URL nor an assets:// value', () => {
    const inlineSvg = '<svg data-testid="inline-icon"><circle r="1"></circle></svg>';
    const getLogger = (element: AtomicIcon) =>
      (element.bindings.engine as unknown as {logger: {error: MockInstance}}).logger;

    it('renders nothing', async () => {
      const element = await setupElement(inlineSvg);

      expect(element.querySelector('svg')).toBeNull();
      expect(sanitizeMock).not.toHaveBeenCalled();
    });

    it('logs one error that names the child svg', async () => {
      const element = await setupElement(inlineSvg);
      element.icon = 'star';
      await element.updateComplete;
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(getLogger(element).error).toHaveBeenCalledExactlyOnceWith(
        expect.stringContaining('a child `<svg>` element')
      );
    });

    it('does not display the internal icon instead', async () => {
      const element = await fixture<AtomicIcon>(
        html`<atomic-icon
          icon=${inlineSvg}
          .internalIcon=${'<svg data-testid="internal-icon"></svg>'}
        ></atomic-icon>`
      );
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(element.querySelector('svg')).toBeNull();
    });

    it.each([
      'https://example.com/icon.svg',
      './icon.svg',
      '/icon.svg',
      'assets://user',
      toDataURL('<svg></svg>'),
    ])('does not log an error for %s', async (icon) => {
      fetchMock.mockResolvedValue(successfulResponse);
      const element = await setupElement(icon);

      expect(getLogger(element).error).not.toHaveBeenCalled();
    });
  });

  describe('#internalIcon', () => {
    const setupElementWithInternalIcon = async (internalIcon: string, icon?: string) => {
      const element = await fixture<AtomicIcon>(
        html`<atomic-icon .internalIcon=${internalIcon} .icon=${icon}></atomic-icon>`
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
      return element;
    };

    it('renders a sanitized inline SVG', async () => {
      parseAssetURLMock.mockReturnValue(null);
      await setupElementWithInternalIcon(
        "<svg data-testid='mocked-icon'><script data-testid=\"script\" role>alert('xss')</script><circle cx='50' cy='50' r='40' /></svg>"
      );

      await expect.element(locators.svg).toBeInTheDocument();
      await expect.element(locators.svg).toContainHTML('<circle cx="50" cy="50" r="40" />');
      await expect.element(locators.svg.getByTestId('script')).not.toBeInTheDocument();
    });

    it('does not write the icon to an attribute', async () => {
      parseAssetURLMock.mockReturnValue(null);
      const element = await setupElementWithInternalIcon(
        "<svg data-testid='mocked-icon'><circle cx='50' cy='50' r='40' /></svg>"
      );

      await expect.element(locators.svg).toBeInTheDocument();
      expect(element.hasAttribute('icon')).toBe(false);
      expect(
        element.getAttributeNames().some((name) => element.getAttribute(name)?.includes('<svg'))
      ).toBe(false);
    });

    it('fetches and renders the SVG icon from an asset URL', async () => {
      parseAssetURLMock.mockReturnValue('/assets/user.svg');
      fetchMock.mockResolvedValue(successfulResponse);

      await setupElementWithInternalIcon('assets://user.svg');

      expect(parseAssetURLMock).toHaveBeenCalledWith('assets://user.svg', './assets');
      expect(fetchMock).toHaveBeenCalledWith('/assets/user.svg');
      await expect.element(locators.svg).toContainHTML('<circle cx="50" cy="50" r="40" />');
    });

    it('re-renders when it changes', async () => {
      parseAssetURLMock.mockReturnValue(null);
      const element = await setupElementWithInternalIcon('<svg data-testid="first-icon"></svg>');
      await expect.element(page.getByTestId('first-icon')).toBeInTheDocument();

      element.internalIcon = '<svg data-testid="second-icon"></svg>';

      await expect.element(page.getByTestId('second-icon')).toBeInTheDocument();
      await expect.element(page.getByTestId('first-icon')).not.toBeInTheDocument();
    });

    it('uses the icon property instead when both are set', async () => {
      parseAssetURLMock.mockReturnValue(null);
      await setupElementWithInternalIcon(
        '<svg data-testid="internal-icon"></svg>',
        toDataURL('<svg data-testid="public-icon"></svg>')
      );

      await expect.element(page.getByTestId('public-icon')).toBeInTheDocument();
      await expect.element(page.getByTestId('internal-icon')).not.toBeInTheDocument();
    });
  });

  describe('caching', () => {
    it('should cache fetch requests for the same URL', async () => {
      parseAssetURLMock.mockReturnValue('/assets/star.svg');
      fetchMock.mockResolvedValue(successfulResponse);

      await setupElement('assets://star.svg');
      await setupElement('assets://star.svg');
      await setupElement('assets://star.svg');

      expect(fetchMock).toHaveBeenCalledTimes(1);
      expect(fetchMock).toHaveBeenCalledWith('/assets/star.svg');
    });

    it('should make separate fetch requests for different URLs', async () => {
      const response1 = {
        ok: true,
        status: 200,
        text: async () => '<svg data-testid="icon1"></svg>',
      } as Response;

      const response2 = {
        ok: true,
        status: 200,
        text: async () => '<svg data-testid="icon2"></svg>',
      } as Response;

      parseAssetURLMock.mockReturnValueOnce('/assets/icon1.svg');
      parseAssetURLMock.mockReturnValueOnce('/assets/icon2.svg');
      fetchMock.mockResolvedValueOnce(response1);
      fetchMock.mockResolvedValueOnce(response2);

      await setupElement('assets://icon1.svg');
      await setupElement('assets://icon2.svg');

      expect(fetchMock).toHaveBeenCalledTimes(2);
      expect(fetchMock).toHaveBeenCalledWith('/assets/icon1.svg');
      expect(fetchMock).toHaveBeenCalledWith('/assets/icon2.svg');
    });

    it('should not cache failed fetch requests and allow retry', async () => {
      vi.spyOn(console, 'error').mockImplementation(() => {});
      parseAssetURLMock.mockReturnValue('http://example.com/icon.svg');
      fetchMock
        .mockRejectedValueOnce(new Error('Network error'))
        .mockResolvedValueOnce(successfulResponse);

      await setupElement('http://example.com/icon.svg');
      await expect.element(page.getByText('atomic-icon component error')).toBeInTheDocument();

      await setupElement('http://example.com/icon.svg');

      expect(fetchMock).toHaveBeenCalledTimes(2);
      await expect.element(locators.svg).toBeInTheDocument();
    });

    it('should allow cache clearing and re-fetching', async () => {
      parseAssetURLMock.mockReturnValue('/assets/icon.svg');
      fetchMock.mockResolvedValue(successfulResponse);

      await setupElement('assets://icon.svg');
      expect(fetchMock).toHaveBeenCalledTimes(1);

      clearIconCache();

      await setupElement('assets://icon.svg');
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
  });

  describe('with the actual parseAssetURL', () => {
    beforeEach(async () => {
      const actual = await vi.importActual<typeof assetPathUtils>('@/src/utils/asset-path-utils');
      parseAssetURLMock.mockImplementation(actual.parseAssetURL);
    });

    it('should decode and render an svg data url without fetching it', async () => {
      const el = await setupElement(
        `data:image/svg+xml,${encodeURIComponent('<svg data-testid="mocked-icon"><circle cx="50" cy="50" r="40" /></svg>')}`
      );

      expect(fetchMock).not.toHaveBeenCalled();
      expect(el.error).toBeUndefined();
      await expect.element(locators.svg).toContainHTML('<circle cx="50" cy="50" r="40" />');
    });

    it('should decode and render a base64 svg data url without fetching it', async () => {
      await setupElement(
        `data:image/svg+xml;base64,${btoa('<svg data-testid="mocked-icon"><circle cx="50" cy="50" r="40" /></svg>')}`
      );

      expect(fetchMock).not.toHaveBeenCalled();
      await expect.element(locators.svg).toContainHTML('<circle cx="50" cy="50" r="40" />');
    });

    it('should fetch and render an icon from a root-relative url', async () => {
      fetchMock.mockResolvedValue(successfulResponse);

      await setupElement('/icons/icon.svg');

      expect(fetchMock).toHaveBeenCalledWith('/icons/icon.svg');
      await expect.element(locators.svg).toContainHTML('<circle cx="50" cy="50" r="40" />');
    });
  });

  describe('when it has a child svg', () => {
    const ATTR_SVG = toDataURL(
      '<svg data-testid="attr" viewBox="0 0 10 10"><rect width="10" height="10"/></svg>'
    );
    const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

    const renderedSvgs = (el: Element) =>
      Array.from(el.querySelectorAll(':scope > svg')).map((s) => s.getAttribute('data-testid'));

    const createSvg = (testId: string) => {
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.setAttribute('data-testid', testId);
      return svg;
    };

    const settle = async (el: AtomicIcon) => {
      await tick();
      await el.updateComplete;
      await tick();
    };

    const setup = async (template: ReturnType<typeof html>) => {
      const el = await fixture<AtomicIcon>(template);
      await settle(el);
      return el;
    };

    beforeEach(async () => {
      const actual = await vi.importActual<typeof assetPathUtils>('@/src/utils/asset-path-utils');
      parseAssetURLMock.mockImplementation(actual.parseAssetURL);
    });

    it('should render the child svg when there is no icon', async () => {
      const el = await setup(html`<atomic-icon><svg data-testid="child"></svg></atomic-icon>`);
      expect(renderedSvgs(el)).toEqual(['child']);
      expect(el.error).toBeUndefined();
    });

    it('should render only the child svg when the icon is also set', async () => {
      const el = await setup(
        html`<atomic-icon icon=${ATTR_SVG}><svg data-testid="child"></svg></atomic-icon>`
      );
      expect(renderedSvgs(el)).toEqual(['child']);
    });

    it('should render nothing and not throw when there is neither a child svg nor an icon', async () => {
      const el = await setup(html`<atomic-icon></atomic-icon>`);
      await expect(el.initialize()).resolves.toBeUndefined();
      await settle(el);
      expect(el.querySelectorAll('svg')).toHaveLength(0);
      expect(el.error).toBeUndefined();
    });

    it('should render only the child svg when the internal icon is also set', async () => {
      const el = await setup(
        html`<atomic-icon .internalIcon=${ATTR_SVG}><svg data-testid="child"></svg></atomic-icon>`
      );
      expect(renderedSvgs(el)).toEqual(['child']);
    });

    it('should fall back to the internal icon when the child svg is removed', async () => {
      const el = await setup(
        html`<atomic-icon .internalIcon=${ATTR_SVG}><svg data-testid="child"></svg></atomic-icon>`
      );
      el.querySelector('[data-testid="child"]')!.remove();
      await settle(el);
      expect(renderedSvgs(el)).toEqual(['attr']);
    });

    it('should render a child svg added after the first render', async () => {
      const el = await setup(html`<atomic-icon icon=${ATTR_SVG}></atomic-icon>`);
      expect(renderedSvgs(el)).toEqual(['attr']);
      el.appendChild(createSvg('late'));
      await settle(el);
      expect(renderedSvgs(el)).toEqual(['late']);
    });

    it('should render the new child svg when the child svg is replaced', async () => {
      const el = await setup(
        html`<atomic-icon icon=${ATTR_SVG}><svg data-testid="child"></svg></atomic-icon>`
      );
      el.querySelector('[data-testid="child"]')!.replaceWith(createSvg('replacement'));
      await settle(el);
      expect(renderedSvgs(el)).toEqual(['replacement']);
    });

    it('should fall back to the icon when the child svg is removed', async () => {
      const el = await setup(
        html`<atomic-icon icon=${ATTR_SVG}><svg data-testid="child"></svg></atomic-icon>`
      );
      el.querySelector('[data-testid="child"]')!.remove();
      await settle(el);
      expect(renderedSvgs(el)).toEqual(['attr']);
    });

    it('should keep the child svg when the icon changes', async () => {
      const el = await setup(
        html`<atomic-icon icon=${ATTR_SVG}><svg data-testid="child"></svg></atomic-icon>`
      );
      const child = el.querySelector('[data-testid="child"]')!;
      el.icon = '<svg data-testid="attr2"><rect/></svg>';
      await settle(el);
      expect(renderedSvgs(el)).toEqual(['child']);
      expect(child.isConnected).toBe(true);
    });

    describe('when the content is replaced before the first update', () => {
      let wrapper: LitElement;

      const connectIcon = () => {
        const el = document.createElement('atomic-icon');
        el.icon = ATTR_SVG;
        wrapper.appendChild(el);
        return el;
      };

      beforeEach(async () => {
        wrapper = await fixture<LitElement>(html`<div></div>`);
      });

      it('should render the new svg when innerHTML replaces the content', async () => {
        const el = connectIcon();
        el.innerHTML = '<svg data-testid="inner"></svg>';
        await expect(el.updateComplete).resolves.toBe(true);
        await settle(el);
        expect(renderedSvgs(el)).toEqual(['inner']);
      });

      it('should render the new svg when replaceChildren replaces the content', async () => {
        const el = connectIcon();
        el.replaceChildren(createSvg('replaced'));
        await expect(el.updateComplete).resolves.toBe(true);
        await settle(el);
        expect(renderedSvgs(el)).toEqual(['replaced']);
      });

      it('should render the icon when replaceChildren empties the content', async () => {
        const el = connectIcon();
        el.replaceChildren();
        await expect(el.updateComplete).resolves.toBe(true);
        await settle(el);
        expect(renderedSvgs(el)).toEqual(['attr']);
      });
    });

    it('should render the new content when innerHTML replaces the host content', async () => {
      const el = await setup(html`<atomic-icon icon=${ATTR_SVG}></atomic-icon>`);
      el.innerHTML = '<svg data-testid="inner"></svg>';
      await settle(el);
      expect(renderedSvgs(el)).toEqual(['inner']);

      el.innerHTML = '';
      await settle(el);
      expect(renderedSvgs(el)).toEqual(['attr']);
    });

    it('should render a child svg added while the element was detached', async () => {
      const el = await setup(html`<atomic-icon icon=${ATTR_SVG}></atomic-icon>`);
      const parent = el.parentNode!;
      el.remove();
      el.appendChild(createSvg('detached'));
      parent.appendChild(el);
      await settle(el);
      expect(renderedSvgs(el)).toEqual(['detached']);
    });

    it('should fall back to the icon when the child svg was removed while the element was detached', async () => {
      const el = await setup(
        html`<atomic-icon icon=${ATTR_SVG}><svg data-testid="child"></svg></atomic-icon>`
      );
      const parent = el.parentNode!;
      el.remove();
      el.querySelector('[data-testid="child"]')!.remove();
      parent.appendChild(el);
      await settle(el);
      expect(renderedSvgs(el)).toEqual(['attr']);
    });

    it('should not treat the copied render output of a cloned icon as a child svg', async () => {
      const el = await setup(html`<atomic-icon icon=${ATTR_SVG}></atomic-icon>`);
      const clone = el.cloneNode(true) as AtomicIcon;
      el.parentNode!.appendChild(clone);
      await settle(clone);
      expect(renderedSvgs(clone)).toEqual(['attr']);

      clone.icon = toDataURL('<svg data-testid="attr2"><rect/></svg>');
      await settle(clone);
      expect(renderedSvgs(clone)).toEqual(['attr2']);
    });

    it('should not treat the previous render output as a child svg when innerHTML is appended to', async () => {
      const el = await setup(html`<atomic-icon icon=${ATTR_SVG}></atomic-icon>`);
      el.innerHTML += '<svg data-testid="appended"></svg>';
      await settle(el);
      expect(renderedSvgs(el)).toEqual(['appended']);

      el.querySelector('[data-testid="appended"]')!.remove();
      await settle(el);
      expect(renderedSvgs(el)).toEqual(['attr']);
    });

    it('should hide the icon while a forwarded slot has an assigned svg', async () => {
      const host = await fixture<LitElement>(html`<div></div>`);
      const shadowRoot = host.attachShadow({mode: 'open'});
      shadowRoot.innerHTML = `<atomic-icon icon='${ATTR_SVG}'><slot name="icon"></slot></atomic-icon>`;
      const el = shadowRoot.querySelector('atomic-icon')!;
      await settle(el);
      expect(renderedSvgs(el)).toEqual(['attr']);

      const slotted = createSvg('slotted');
      slotted.setAttribute('slot', 'icon');
      host.appendChild(slotted);
      await settle(el);
      expect(el.querySelector('slot')!.assignedElements()).toEqual([slotted]);
      expect(renderedSvgs(el)).toEqual([]);

      slotted.remove();
      await settle(el);
      expect(renderedSvgs(el)).toEqual(['attr']);
    });

    it('should size a forwarded slot svg like an icon svg', async () => {
      const host = await fixture<LitElement>(html`<div></div>`);
      const shadowRoot = host.attachShadow({mode: 'open'});
      shadowRoot.innerHTML =
        '<atomic-icon style="width: 40px"><slot name="icon"></slot></atomic-icon>';
      const el = shadowRoot.querySelector('atomic-icon')!;
      const slotted = createSvg('slotted');
      slotted.setAttribute('slot', 'icon');
      slotted.setAttribute('width', '64');
      slotted.setAttribute('height', '64');
      slotted.setAttribute('viewBox', '0 0 10 10');
      host.appendChild(slotted);
      await settle(el);
      const {width, height} = slotted.getBoundingClientRect();
      expect({width, height}).toEqual({width: 40, height: 40});
    });

    it('should size and color the child svg like an icon svg', async () => {
      const wrapper = await fixture<LitElement>(
        html`<div style="color: rgb(255, 0, 0)">
          <atomic-icon style="width: 40px" icon=${ATTR_SVG}></atomic-icon>
          <atomic-icon style="width: 40px"
            ><svg data-testid="child" width="64" height="64" viewBox="0 0 10 10">
              <circle cx="5" cy="5" r="5" /></svg
          ></atomic-icon>
        </div>`
      );
      const [attrIcon, childIcon] = Array.from(wrapper.querySelectorAll('atomic-icon'));
      await settle(attrIcon);
      await settle(childIcon);
      const attrSvg = attrIcon.querySelector('svg')!.getBoundingClientRect();
      const childSvg = childIcon.querySelector('svg')!.getBoundingClientRect();
      expect({width: childSvg.width, height: childSvg.height}).toEqual({
        width: attrSvg.width,
        height: attrSvg.height,
      });
      expect(childSvg.width).toBe(40);
      expect(getComputedStyle(childIcon.querySelector('circle')!).fill).toBe('rgb(255, 0, 0)');
    });
  });
});
