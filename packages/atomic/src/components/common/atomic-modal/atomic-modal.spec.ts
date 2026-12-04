import {html, nothing} from 'lit';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {page, userEvent} from 'vitest/browser';
import {updateBreakpoints} from '@/src/utils/replace-breakpoint-utils';
import {renderInAtomicSearchInterface} from '@/vitest-utils/testing-helpers/fixtures/atomic/search/atomic-search-interface-fixture';
import {buildFakeSearchEngine} from '@/vitest-utils/testing-helpers/fixtures/headless/search/engine';
import {AtomicModal} from './atomic-modal';
import './atomic-modal';
import '@/src/components/common/atomic-component-error/atomic-component-error';

vi.mock('@coveo/headless', {spy: true});
vi.mock('@/src/utils/replace-breakpoint-utils', {spy: true});
vi.mock('@/src/mixins/bindings-mixin', () => ({
  InitializeBindingsMixin: vi.fn().mockImplementation((superClass) => {
    return class extends superClass {
      // oxlint-disable-next-line no-useless-constructor -- <mocking the mixin for testing>
      constructor(...args: unknown[]) {
        super(...args);
      }
    };
  }),
}));

describe('atomic-modal', () => {
  const mockedEngine = buildFakeSearchEngine();
  beforeEach(async () => {
    console.error = vi.fn();
  });

  const renderModal = async (
    options: {
      isOpen?: boolean;
      fullscreen?: boolean;
      boundary?: 'page' | 'element';
      source?: HTMLElement;
      scope?: HTMLElement;
      container?: HTMLElement;
      headerContent?: string;
      bodyContent?: string;
      footerContent?: string;
      close?: () => void;
      withCloseButton?: boolean;
    } = {}
  ) => {
    const {element} = await renderInAtomicSearchInterface<AtomicModal>({
      template: html`<atomic-modal
        .isOpen=${options.isOpen ?? false}
        .fullscreen=${options.fullscreen ?? false}
        .boundary=${options.boundary ?? 'page'}
        .source=${options.source}
        .container=${options.container}
        .scope=${options.scope}
        .close=${options.close}
      >
        <div slot="header">${options.headerContent ?? 'Modal Header'}</div>
        ${
          options.withCloseButton
            ? html`<button slot="header-actions" aria-label="Close">Close</button>`
            : nothing
        }
        <div slot="body">${options.bodyContent ?? 'Modal Body Content'}</div>
        <div slot="footer">${options.footerContent ?? 'Modal Footer'}</div>
      </atomic-modal>`,
      selector: 'atomic-modal',
      bindings: (bindings) => {
        bindings.engine = mockedEngine;
        return bindings;
      },
    });

    return {
      element,
      parts: (element: AtomicModal) => {
        const qs = (part: string) => element?.shadowRoot?.querySelector(`[part="${part}"]`);
        const dialog = element?.shadowRoot?.querySelector('[role="dialog"]');
        const labelledById = dialog?.getAttribute('aria-labelledby');
        return {
          dialog,
          backdrop: qs('backdrop'),
          container: qs('container'),
          headerWrapper: qs('header-wrapper'),
          header: qs('header'),
          headerRuler: qs('header-ruler'),
          bodyWrapper: qs('body-wrapper'),
          body: qs('body'),
          footerWrapper: qs('footer-wrapper'),
          footer: qs('footer'),
          headerSlot: element?.shadowRoot?.querySelector<HTMLSlotElement>('slot[name="header"]'),
          headerActionsSlot: element?.shadowRoot?.querySelector<HTMLSlotElement>(
            'slot[name="header-actions"]'
          ),
          labelledByTarget:
            labelledById && element?.shadowRoot
              ? element.shadowRoot.getElementById(labelledById)
              : null,
        };
      },
    };
  };

  describe('#constructor (when created)', () => {
    it('should create an AtomicModal instance', () => {
      const element = document.createElement('atomic-modal');

      expect(element).toBeInstanceOf(AtomicModal);
    });
  });

  describe('#connectedCallback (when added to the DOM)', () => {
    it('should add a "keyup" event listener to the document body', async () => {
      const addEventListenerSpy = vi.spyOn(document.body, 'addEventListener');

      await renderModal();

      expect(addEventListenerSpy).toHaveBeenCalledWith('keyup', expect.any(Function));
    });

    describe('when a "keyup" event is dispatched with the "Escape" key', () => {
      it('should dispatch a "close" custom event when isOpen is true', async () => {
        const {element} = await renderModal({isOpen: true});
        const closeEventSpy = vi.fn();
        element.addEventListener('close', closeEventSpy);

        await userEvent.keyboard('{Escape}');

        expect(closeEventSpy).toHaveBeenCalledOnce();
      });

      it('should not dispatch a "close" custom event when isOpen is false', async () => {
        const {element} = await renderModal({isOpen: false});
        const closeEventSpy = vi.fn();
        element.addEventListener('close', closeEventSpy);

        await userEvent.keyboard('{Escape}');

        expect(closeEventSpy).not.toHaveBeenCalled();
      });

      it('should call the close function when provided', async () => {
        const closeSpy = vi.fn();
        await renderModal({close: closeSpy});

        await userEvent.keyboard('{Escape}');

        expect(closeSpy).toHaveBeenCalledOnce();
      });

      it('should set isOpen to false', async () => {
        const {element} = await renderModal({isOpen: true});
        expect(element.isOpen).toBe(true);

        await userEvent.keyboard('{Escape}');

        expect(element.isOpen).toBe(false);
      });
    });

    it('should add a "touchmove" event listener to the document body', async () => {
      const addEventListenerSpy = vi.spyOn(document.body, 'addEventListener');

      await renderModal({isOpen: false});

      expect(addEventListenerSpy).toHaveBeenCalledWith('touchmove', expect.any(Function), {
        passive: false,
      });
    });

    describe('when a "touchmove" event is dispatched', () => {
      it('should call preventDefault on the event when isOpen is true', async () => {
        await renderModal({isOpen: true});
        const touchEvent = new Event('touchmove');
        const preventDefaultSpy = vi.spyOn(touchEvent, 'preventDefault');

        document.body.dispatchEvent(touchEvent);

        expect(preventDefaultSpy).toHaveBeenCalledOnce();
      });

      it('should not call preventDefault on the event when isOpen is false', async () => {
        await renderModal({isOpen: false});
        const touchEvent = new Event('touchmove');
        const preventDefaultSpy = vi.spyOn(touchEvent, 'preventDefault');

        document.body.dispatchEvent(touchEvent);

        expect(preventDefaultSpy).not.toHaveBeenCalled();
      });
    });
  });

  describe('#render (when rendering)', () => {
    it('should call the updateBreakpoints util upon the first render only', async () => {
      const {element} = await renderModal();

      expect(updateBreakpoints).toHaveBeenCalledOnce();

      element.requestUpdate();
      await element.updateComplete;

      expect(updateBreakpoints).toHaveBeenCalledOnce();
    });

    it('should not render when isOpen is false', async () => {
      const {element, parts} = await renderModal({isOpen: false});

      expect(parts(element).backdrop).toBeFalsy();
      expect(parts(element).container).toBeFalsy();
      expect(parts(element).dialog).toBeFalsy();
    });

    describe('when isOpen is true', async () => {
      it('should render a backdrop with the correct part', async () => {
        const {element, parts} = await renderModal({
          isOpen: true,
        });

        expect(parts(element).backdrop).toBeTruthy();
        expect(parts(element).backdrop?.getAttribute('part')).toBe('backdrop');
      });

      it('should apply the "fixed" class to the backdrop when boundary is "page"', async () => {
        const {element, parts} = await renderModal({
          isOpen: true,
          boundary: 'page',
        });

        const backdrop = parts(element).backdrop;
        expect(backdrop?.classList.contains('fixed')).toBe(true);
      });

      it('should apply the "absolute" class to the backdrop when boundary is "element"', async () => {
        const {element, parts} = await renderModal({
          isOpen: true,
          boundary: 'element',
        });

        const backdrop = parts(element).backdrop;
        expect(backdrop?.classList.contains('absolute')).toBe(true);
      });

      it('should call the close function when the backdrop is clicked', async () => {
        const closeSpy = vi.fn();
        const {element, parts} = await renderModal({
          isOpen: true,
          close: closeSpy,
        });

        const backdrop = parts(element).backdrop;
        expect(backdrop).toBeTruthy();

        // The modal box slides in over the backdrop centre; wait for it to settle before clicking.
        await Promise.all(
          (parts(element).container as HTMLElement).getAnimations().map((a) => a.finished)
        );
        await userEvent.click(backdrop!);

        expect(closeSpy).toHaveBeenCalledOnce();
      });

      it('should render a dialog element with the correct ARIA attributes', async () => {
        const {element, parts} = await renderModal({isOpen: true});

        const {dialog} = parts(element);
        expect(dialog?.tagName).toBe('DIV');
        expect(dialog?.getAttribute('aria-modal')).toBe('true');
        expect(dialog?.getAttribute('aria-labelledby')).toContain('atomic-modal-header-');
      });

      it('should point aria-labelledby to an element that wraps only the header slot', async () => {
        const {element, parts} = await renderModal({isOpen: true});

        const {labelledByTarget} = parts(element);
        expect(labelledByTarget).toBeTruthy();
        expect(labelledByTarget?.querySelector('slot[name="header"]')).toBeTruthy();
        expect(labelledByTarget?.querySelector('slot[name="header-actions"]')).toBeFalsy();
      });

      it('should render a header-actions slot in the header but outside the aria-labelledby target', async () => {
        const {element, parts} = await renderModal({isOpen: true});

        const {header, headerActionsSlot, labelledByTarget} = parts(element);
        expect(headerActionsSlot).toBeTruthy();
        expect(header?.contains(headerActionsSlot!)).toBe(true);
        expect(labelledByTarget?.contains(headerActionsSlot!)).toBe(false);
      });

      it('should compute the dialog accessible name from the title only, excluding header-actions content', async () => {
        await renderModal({
          isOpen: true,
          headerContent: 'Sort & Filter',
          withCloseButton: true,
        });

        await expect
          .element(page.getByRole('dialog', {name: 'Sort & Filter', exact: true}))
          .toBeInTheDocument();
        await expect.element(page.getByRole('button', {name: 'Close'})).toBeInTheDocument();
      });

      describe('focus trap', () => {
        let opener: HTMLButtonElement;
        let contentBehind: HTMLButtonElement;

        const openFrom = async (element: AtomicModal, focused: HTMLElement) => {
          focused.focus();
          element.isOpen = true;
          // The unit tests don't run the open animation, which the modal waits for before trapping the focus.
          await vi.waitFor(() => {
            element.shadowRoot?.querySelector('article')?.dispatchEvent(new Event('animationend'));
            expect(element.contains(document.activeElement)).toBe(true);
            expect(contentBehind.hasAttribute('inert')).toBe(true);
          });
        };

        const renderWithBodyButton = async (
          options: {source?: HTMLElement; container?: HTMLElement} = {}
        ) => {
          const result = await renderModal(options);
          result.element.querySelector('[slot="body"]')!.innerHTML = '<button>Inside</button>';
          result.element.before(contentBehind);
          return result;
        };

        beforeEach(() => {
          opener = document.createElement('button');
          contentBehind = document.createElement('button');
          document.body.prepend(opener);
        });

        afterEach(() => {
          opener.remove();
        });

        it('should not make the content behind the closed modal inert', async () => {
          await renderWithBodyButton();

          expect(contentBehind.hasAttribute('inert')).toBe(false);
          expect(contentBehind.hasAttribute('aria-hidden')).toBe(false);
        });

        it('should make the content behind the open modal inert and hidden from assistive technologies', async () => {
          const {element} = await renderWithBodyButton();

          await openFrom(element, opener);

          expect(contentBehind.hasAttribute('inert')).toBe(true);
          expect(contentBehind.getAttribute('aria-hidden')).toBe('true');
        });

        it('should not hide the content outside the interface element while the modal is open', async () => {
          const outside = document.createElement('button');
          document.body.append(outside);
          const {element} = await renderWithBodyButton();

          await openFrom(element, opener);

          expect(outside.hasAttribute('inert')).toBe(false);
          expect(outside.hasAttribute('aria-hidden')).toBe(false);
          outside.remove();
        });

        it('should hide the container when the modal closes, when specified', async () => {
          const container = document.createElement('div');
          document.body.append(container);
          const {element} = await renderWithBodyButton({container});
          await openFrom(element, opener);

          element.isOpen = false;

          await vi.waitFor(() => {
            expect(container.getAttribute('aria-hidden')).toBe('true');
            expect(container.getAttribute('tabindex')).toBe('-1');
          });
          expect(element.hasAttribute('aria-hidden')).toBe(false);
          container.remove();
        });

        it('should restore the content behind the open modal when the modal renders an error', async () => {
          const {element} = await renderWithBodyButton();
          await openFrom(element, opener);

          element.error = new Error('Test error');
          await element.updateComplete;

          expect(contentBehind.hasAttribute('inert')).toBe(false);
          expect(contentBehind.hasAttribute('aria-hidden')).toBe(false);
          await vi.waitFor(() => expect(document.activeElement).toBe(opener));
          expect(element.hasAttribute('aria-hidden')).toBe(false);
        });

        it('should trap the focus again when the open modal recovers from an error', async () => {
          const {element} = await renderWithBodyButton();
          await openFrom(element, opener);
          element.error = new Error('Test error');
          await element.updateComplete;
          await vi.waitFor(() => expect(document.activeElement).toBe(opener));

          element.error = undefined;

          await vi.waitFor(() => {
            element.shadowRoot?.querySelector('article')?.dispatchEvent(new Event('animationend'));
            expect(contentBehind.hasAttribute('inert')).toBe(true);
            expect(element.contains(document.activeElement)).toBe(true);
          });
        });

        it('should trap the focus when a modal opened with an error recovers from it', async () => {
          const {element} = await renderWithBodyButton();
          element.error = new Error('Test error');
          await element.updateComplete;
          opener.focus();
          element.isOpen = true;
          await element.updateComplete;
          // Let the opening sequence finish while the error is rendered.
          await new Promise((resolve) => setTimeout(resolve, 50));
          expect(contentBehind.hasAttribute('inert')).toBe(false);

          element.error = undefined;

          await vi.waitFor(() => {
            element.shadowRoot?.querySelector('article')?.dispatchEvent(new Event('animationend'));
            expect(contentBehind.hasAttribute('inert')).toBe(true);
            expect(element.contains(document.activeElement)).toBe(true);
          });
        });

        it('should return the focus to the element focused when the modal opened, when it closes', async () => {
          const {element} = await renderWithBodyButton();
          await openFrom(element, opener);

          element.isOpen = false;

          await vi.waitFor(() => expect(document.activeElement).toBe(opener));
        });

        it('should focus the source when it closes, when specified', async () => {
          const source = document.createElement('button');
          document.body.append(source);
          const {element} = await renderWithBodyButton({source});
          await openFrom(element, opener);

          element.isOpen = false;

          await vi.waitFor(() => expect(document.activeElement).toBe(source));
          source.remove();
        });

        it('should not return the focus to the element focused on a previous open', async () => {
          const {element} = await renderWithBodyButton();
          await openFrom(element, opener);
          element.isOpen = false;
          await vi.waitFor(() => expect(document.activeElement).toBe(opener));
          const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
          svg.setAttribute('tabindex', '0');
          document.body.appendChild(svg);
          await openFrom(element, svg as unknown as HTMLElement);
          const focusSpy = vi.spyOn(opener, 'focus');

          element.isOpen = false;
          await new Promise((resolve) => setTimeout(resolve, 100));

          expect(focusSpy).not.toHaveBeenCalled();
          svg.remove();
        });

        it('should not return the focus to an element focused inside the shadow root of a slotted element', async () => {
          const {element} = await renderWithBodyButton();
          const slotted = document.createElement('div');
          slotted.slot = 'footer';
          const innerButton = document.createElement('button');
          slotted.attachShadow({mode: 'open'}).appendChild(innerButton);
          element.appendChild(slotted);
          await openFrom(element, opener);
          innerButton.focus();
          element.isOpen = false;
          await vi.waitFor(() => expect(document.activeElement).toBe(opener));
          await openFrom(element, innerButton);
          const focusSpy = vi.spyOn(innerButton, 'focus');

          element.isOpen = false;
          await new Promise((resolve) => setTimeout(resolve, 100));

          expect(focusSpy).not.toHaveBeenCalled();
        });
      });
    });

    it('should render a container with the correct part', async () => {
      const {element, parts} = await renderModal({
        isOpen: true,
      });

      expect(parts(element).container).toBeTruthy();
      expect(parts(element).container?.getAttribute('part')).toBe('container');
    });

    it('should render the container with the "animate-close" class when isOpen goes from true to false', async () => {
      const {element, parts} = await renderModal({
        isOpen: true,
      });

      element.isOpen = false;
      await element.updateComplete;

      expect(parts(element).container?.classList).not.toContain('animate-open');
      expect(parts(element).container?.classList).toContain('animate-close');
    });

    it('should render the container with the "animate-open" class when isOpen goes from false to true', async () => {
      const {element, parts} = await renderModal({
        isOpen: false,
      });

      element.isOpen = true;
      await element.updateComplete;

      expect(parts(element).container?.classList).not.toContain('animate-close');
      expect(parts(element).container?.classList).toContain('animate-open');
    });

    it('should render a header wrapper with the correct part', async () => {
      const {element, parts} = await renderModal({
        isOpen: true,
      });

      expect(parts(element).headerWrapper).toBeTruthy();
      expect(parts(element).headerWrapper?.getAttribute('part')).toBe('header-wrapper');
    });

    it('should render a header with the correct part', async () => {
      const {element, parts} = await renderModal({
        isOpen: true,
      });

      expect(parts(element).header).toBeTruthy();
      expect(parts(element).header?.getAttribute('part')).toBe('header');
    });

    it('should render a header ruler with the correct part', async () => {
      const {element, parts} = await renderModal({
        isOpen: true,
      });

      expect(parts(element).headerRuler).toBeTruthy();
      expect(parts(element).headerRuler?.getAttribute('part')).toBe('header-ruler');
    });

    it('should render a body wrapper with the correct part', async () => {
      const {element, parts} = await renderModal({
        isOpen: true,
      });

      expect(parts(element).bodyWrapper).toBeTruthy();
      expect(parts(element).bodyWrapper?.getAttribute('part')).toBe('body-wrapper');
    });

    it('should render a body with the correct part', async () => {
      const {element, parts} = await renderModal({
        isOpen: true,
      });

      expect(parts(element).body).toBeTruthy();
      expect(parts(element).body?.getAttribute('part')).toBe('body');
    });

    it('should call preventDefault when a touchmove event is dispatched on the body', async () => {
      await renderModal({isOpen: true});

      const touchEvent = new Event('touchmove');
      const preventDefaultSpy = vi.spyOn(touchEvent, 'preventDefault');

      document.body.dispatchEvent(touchEvent);

      expect(preventDefaultSpy).toHaveBeenCalled();
    });

    it('should render a footer wrapper with the correct part', async () => {
      const {element, parts} = await renderModal({
        isOpen: true,
      });

      expect(parts(element).footerWrapper).toBeTruthy();
      expect(parts(element).footerWrapper?.getAttribute('part')).toBe('footer-wrapper');
    });

    it('should render slotted content', async () => {
      const {element} = await renderModal({
        isOpen: true,
        headerContent: 'Test Header',
        bodyContent: 'Test Body',
        footerContent: 'Test Footer',
      });

      const headerSlot = element.querySelector('[slot="header"]');
      const bodySlot = element.querySelector('[slot="body"]');
      const footerSlot = element.querySelector('[slot="footer"]');

      expect(headerSlot?.textContent).toBe('Test Header');
      expect(bodySlot?.textContent).toBe('Test Body');
      expect(footerSlot?.textContent).toBe('Test Footer');
    });

    it('should render an atomic-component-error when error occurs', async () => {
      const {element} = await renderModal({isOpen: true});
      element.initialize();
      element.error = new Error('Test error');

      await element.updateComplete;
      const errorComponent = element.shadowRoot?.querySelector('atomic-component-error');

      expect(errorComponent).toBeTruthy();
    });
  });

  describe('#disconnectedCallback (when removed from the DOM)', () => {
    it('should remove the keyup event listener from the document body', async () => {
      const {element} = await renderModal({isOpen: true});
      const removeEventListenerSpy = vi.spyOn(document.body, 'removeEventListener');

      element.remove();

      expect(removeEventListenerSpy).toHaveBeenCalledWith('keyup', expect.any(Function));
    });

    it('should remove the touchmove event listener from the document body', async () => {
      const {element} = await renderModal({isOpen: true});
      const removeEventListenerSpy = vi.spyOn(document.body, 'removeEventListener');

      element.remove();

      expect(removeEventListenerSpy).toHaveBeenCalledWith('touchmove', expect.any(Function));
    });
  });

  describe('#initialize', () => {
    describe('when isOpen is true', () => {
      it('should add the "atomic-modal-opened" class to the body', async () => {
        const {element} = await renderModal({isOpen: true});

        element.initialize();

        expect(document.body.className).toContain('atomic-modal-opened');
      });

      it('should add the "atomic-modal-opened" class to the interface element', async () => {
        const {element} = await renderModal({isOpen: true});

        element.initialize();

        expect(element.bindings.interfaceElement.className).toContain('atomic-modal-opened');
      });
    });
  });

  describe('#watchToggleOpen (when isOpen changes after the first update)', () => {
    let element: AtomicModal;

    beforeEach(async () => {
      ({element} = await renderModal({isOpen: true}));
    });

    describe('when isOpen goes from false to true', () => {
      it('should add the "atomic-modal-opened" class to the body', async () => {
        element.isOpen = false;
        await element.updateComplete;
        expect(document.body.className).not.toContain('atomic-modal-opened');

        element.isOpen = true;
        await element.updateComplete;

        expect(document.body.className).toContain('atomic-modal-opened');
      });

      it('should add the "atomic-modal-opened" class to the interface element', async () => {
        element.isOpen = false;
        await element.updateComplete;
        expect(element.bindings.interfaceElement.className).not.toContain('atomic-modal-opened');

        element.isOpen = true;
        await element.updateComplete;

        expect(element.bindings.interfaceElement.className).toContain('atomic-modal-opened');
      });
    });

    describe('when isOpen goes from true to false', () => {
      it('should remove the "atomic-modal-opened" class from the body', async () => {
        element.isOpen = true;
        await element.updateComplete;
        expect(document.body.className).toContain('atomic-modal-opened');

        element.isOpen = false;
        await element.updateComplete;

        expect(document.body.className).not.toContain('atomic-modal-opened');
      });

      it('should remove the "atomic-modal-opened" class from the interface element', async () => {
        element.isOpen = true;
        await element.updateComplete;
        expect(element.bindings.interfaceElement.className).toContain('atomic-modal-opened');

        element.isOpen = false;
        await element.updateComplete;

        expect(element.bindings.interfaceElement.className).not.toContain('atomic-modal-opened');
      });
    });
  });
});
