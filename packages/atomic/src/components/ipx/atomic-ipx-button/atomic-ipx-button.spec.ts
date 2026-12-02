import {html, type TemplateResult} from 'lit';
import {describe, expect, it, vi} from 'vitest';
import {fixture} from '@/vitest-utils/testing-helpers/fixture';
import type {AtomicIpxButton} from './atomic-ipx-button';
import './atomic-ipx-button';

describe('atomic-ipx-button', () => {
  const renderButton = async ({
    label,
    closeIcon,
    openIcon,
    children,
  }: {
    label?: string;
    closeIcon?: string;
    openIcon?: string;
    children?: TemplateResult;
  } = {}) => {
    const element = await fixture<AtomicIpxButton>(html`
      <atomic-ipx-button .label=${label} .closeIcon=${closeIcon} .openIcon=${openIcon}
        >${children}</atomic-ipx-button
      >
    `);

    return {
      element,
      parts: {
        container: element.shadowRoot?.querySelector('[part="container"]'),
        ipxButton: element.shadowRoot?.querySelector('[part="ipx-button"]'),
        buttonIcon: element.shadowRoot?.querySelector('[part="button-icon"]'),
        buttonText: element.shadowRoot?.querySelector('[part="button-text"]'),
        closeIcon: element.shadowRoot?.querySelector('[part="ipx-close-icon"]'),
        openIcon: element.shadowRoot?.querySelector('[part="ipx-open-icon"]'),
      },
    };
  };

  describe('when rendering with default props', () => {
    it('should render successfully', async () => {
      const {element} = await renderButton();
      expect(element).toBeInTheDocument();
    });

    it('should render the container part', async () => {
      const {parts} = await renderButton();
      expect(parts.container).toBeTruthy();
    });

    it('should render the button part', async () => {
      const {parts} = await renderButton();
      expect(parts.ipxButton).toBeTruthy();
    });

    it('should render the button icon container', async () => {
      const {parts} = await renderButton();
      expect(parts.buttonIcon).toBeTruthy();
    });

    it('should render the close icon', async () => {
      const {parts} = await renderButton();
      expect(parts.closeIcon).toBeTruthy();
    });

    it('should render the open icon', async () => {
      const {parts} = await renderButton();
      expect(parts.openIcon).toBeTruthy();
    });

    it('should have isModalOpen false by default', async () => {
      const {element} = await renderButton();
      expect(element.isModalOpen).toBe(false);
    });

    it('should not render button text when no label is provided', async () => {
      const {parts} = await renderButton();
      expect(parts.buttonText).toBeFalsy();
    });
  });

  describe('when rendering with a label', () => {
    it('should render the button text element', async () => {
      const {parts} = await renderButton({label: 'Search'});
      expect(parts.buttonText).toBeTruthy();
    });

    it('should display the correct label text', async () => {
      const {parts} = await renderButton({label: 'Search'});
      expect(parts.buttonText?.textContent).toBe('Search');
    });

    it('should reflect the label property to an attribute', async () => {
      const {element} = await renderButton({label: 'Help'});
      expect(element.getAttribute('label')).toBe('Help');
    });
  });

  describe('when rendering with custom icons', () => {
    const customSvg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><circle cx="8" cy="8" r="8"></circle></svg>';

    it('should accept a custom close icon', async () => {
      const {element} = await renderButton({closeIcon: customSvg});
      expect(element.closeIcon).toBe(customSvg);
    });

    it('should accept a custom open icon', async () => {
      const {element} = await renderButton({openIcon: customSvg});
      expect(element.openIcon).toBe(customSvg);
    });

    it.each([
      {slot: 'close-icon', part: 'closeIcon'},
      {slot: 'open-icon', part: 'openIcon'},
    ] as const)(
      'should assign an <svg slot="$slot"> child to a slot inside the icon',
      async ({slot, part}) => {
        const {element, parts} = await renderButton({
          children: html`<svg slot=${slot} data-testid="custom"></svg>`,
        });
        const iconSlot = parts[part]!.querySelector<HTMLSlotElement>(`slot[name="${slot}"]`)!;

        expect(iconSlot.assignedElements()).toEqual([
          element.querySelector('[data-testid="custom"]'),
        ]);
      }
    );

    it.each([
      {property: 'closeIcon', slot: 'close-icon'},
      {property: 'openIcon', slot: 'open-icon'},
    ] as const)(
      'should log a deprecation warning once when $property is a stringified SVG',
      async ({property, slot}) => {
        const logger = {warn: vi.fn()};
        const {element} = await renderButton();
        element.bindings = {engine: {logger}} as unknown as AtomicIpxButton['bindings'];
        element[property] = customSvg;
        await element.updateComplete;
        element.requestUpdate();
        await element.updateComplete;

        expect(logger.warn).toHaveBeenCalledExactlyOnceWith(
          expect.stringContaining(`<svg slot="${slot}">`)
        );
      }
    );

    it('should not log a deprecation warning for the default icons', async () => {
      const logger = {warn: vi.fn()};
      const element = await fixture<AtomicIpxButton>(html`<atomic-ipx-button></atomic-ipx-button>`);
      element.bindings = {engine: {logger}} as unknown as AtomicIpxButton['bindings'];
      await element.updateComplete;

      expect(logger.warn).not.toHaveBeenCalled();
    });
  });

  describe('button accessibility', () => {
    it('should render a button element', async () => {
      const {element} = await renderButton();
      const button = element.shadowRoot?.querySelector('button');
      expect(button).toBeTruthy();
    });

    it('should have the button inside the ipx-button part', async () => {
      const {parts} = await renderButton();
      expect(parts.ipxButton?.tagName.toLowerCase()).toBe('button');
    });
  });
});
