import {html, LitElement} from 'lit';
import {customElement} from 'lit/decorators.js';
import {createRef, ref} from 'lit/directives/ref.js';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {userEvent} from 'vitest/browser';
import {FocusTrapController} from './focus-trap-controller';

@customElement('test-focus-trap-host')
class TestFocusTrapHost extends LitElement {
  source?: HTMLElement;
  container?: Element;
  scope?: Element;
  disableHideSelf = false;
  withRoot = true;
  rootRef = createRef<HTMLElement>();

  focusTrap = new FocusTrapController(this, {
    root: () => this.rootRef.value,
    source: () => this.source,
    container: () => this.container,
    disableHideSelf: () => this.disableHideSelf,
    scope: () => this.scope,
  });

  render() {
    if (!this.withRoot) {
      return html``;
    }
    return html`
      <span data-shadow-sibling>Shadow sibling</span>
      <div data-root ${ref(this.rootRef)}>
        <button data-inside>Inside</button>
        <slot></slot>
      </div>
    `;
  }
}

describe('FocusTrapController', () => {
  let page: HTMLDivElement;
  let outsideButton: HTMLButtonElement;
  let wrapper: HTMLDivElement;

  const shadowQuery = (host: TestFocusTrapHost, selector: string) =>
    host.shadowRoot!.querySelector<HTMLElement>(selector)!;

  const renderHost = async (
    options: {
      container?: Element;
      scope?: Element;
      disableHideSelf?: boolean;
      withRoot?: boolean;
    } = {}
  ) => {
    const host = document.createElement('test-focus-trap-host') as TestFocusTrapHost;
    host.container = options.container;
    host.scope = options.scope;
    host.disableHideSelf = options.disableHideSelf ?? false;
    host.withRoot = options.withRoot ?? true;
    host.innerHTML = '<button data-slotted>Slotted</button>';
    wrapper.appendChild(host);
    await host.updateComplete;
    return host;
  };

  const activate = async (host: TestFocusTrapHost) => {
    host.focusTrap.active = true;
    await vi.waitFor(() => {
      expect(shadowQuery(host, '[data-inside]').matches(':focus')).toBe(true);
    });
  };

  const settle = () => new Promise((resolve) => setTimeout(resolve, 50));

  beforeEach(() => {
    page = document.createElement('div');
    outsideButton = document.createElement('button');
    wrapper = document.createElement('div');
    page.append(outsideButton, wrapper);
    document.body.appendChild(page);
  });

  afterEach(() => {
    page.remove();
  });

  describe('when active is set to its current value', () => {
    it('should not hide the root', async () => {
      const host = await renderHost();

      host.focusTrap.active = false;
      await settle();

      expect(shadowQuery(host, '[data-root]').hasAttribute('aria-hidden')).toBe(false);
    });
  });

  describe('when active is set to true', () => {
    it('should hide the siblings of the root across the shadow boundary, but not its ancestors', async () => {
      const host = await renderHost();

      await activate(host);

      expect(shadowQuery(host, '[data-shadow-sibling]').hasAttribute('inert')).toBe(true);
      expect(outsideButton.hasAttribute('inert')).toBe(true);
      expect(host.hasAttribute('aria-hidden')).toBe(false);
      expect(wrapper.hasAttribute('aria-hidden')).toBe(false);
    });

    it('should not hide the elements slotted inside the root', async () => {
      const host = await renderHost();

      await activate(host);

      expect(host.querySelector('[data-slotted]')!.closest('[inert]')).toBeNull();
    });

    it('should stop at document.body when the scope is undefined', async () => {
      const host = await renderHost({scope: undefined});

      await activate(host);

      expect(outsideButton.getAttribute('aria-hidden')).toBe('true');
      expect(document.head.hasAttribute('inert')).toBe(false);
    });

    it('should hide the siblings with aria-hidden and inert', async () => {
      const host = await renderHost();

      await activate(host);

      expect(outsideButton.getAttribute('aria-hidden')).toBe('true');
      expect(outsideButton.hasAttribute('inert')).toBe(true);
    });

    it('should keep the elements inside the root interactive', async () => {
      const host = await renderHost();
      const onClick = vi.fn();
      host.querySelector('[data-slotted]')!.addEventListener('click', onClick);

      await activate(host);
      await userEvent.click(host.querySelector('[data-slotted]')!);

      expect(onClick).toHaveBeenCalledOnce();
    });

    it('should not hide the live regions', async () => {
      const liveRegion = document.createElement('div');
      liveRegion.setAttribute('aria-live', 'polite');
      const atomicAriaLive = document.createElement('atomic-aria-live');
      page.append(liveRegion, atomicAriaLive);
      const host = await renderHost();

      await activate(host);

      expect(liveRegion.hasAttribute('aria-hidden')).toBe(false);
      expect(atomicAriaLive.hasAttribute('aria-hidden')).toBe(false);
    });

    it('should only hide the siblings within the scope', async () => {
      const host = await renderHost({scope: wrapper});

      await activate(host);

      expect(outsideButton.hasAttribute('aria-hidden')).toBe(false);
      expect(outsideButton.hasAttribute('inert')).toBe(false);
    });

    it('should show the root', async () => {
      const host = await renderHost();
      await activate(host);
      host.focusTrap.active = false;
      await vi.waitFor(() => {
        expect(shadowQuery(host, '[data-root]').getAttribute('aria-hidden')).toBe('true');
      });

      await activate(host);

      expect(shadowQuery(host, '[data-root]').hasAttribute('aria-hidden')).toBe(false);
      expect(shadowQuery(host, '[data-root]').hasAttribute('tabindex')).toBe(false);
    });

    it('should not hide the siblings when set back to false before the activation completes', async () => {
      const host = await renderHost();

      host.focusTrap.active = true;
      host.focusTrap.active = false;
      await settle();

      expect(outsideButton.hasAttribute('aria-hidden')).toBe(false);
      expect(outsideButton.hasAttribute('inert')).toBe(false);
    });

    it('should do nothing while the root is not rendered', async () => {
      const host = await renderHost({withRoot: false});

      host.focusTrap.active = true;
      await settle();

      expect(outsideButton.hasAttribute('inert')).toBe(false);
    });
  });

  describe('when the focus moves outside the root', () => {
    it('should move the focus back inside the root while active', async () => {
      const host = await renderHost({scope: wrapper});
      await activate(host);

      outsideButton.focus();

      await vi.waitFor(() => {
        expect(shadowQuery(host, '[data-inside]').matches(':focus')).toBe(true);
      });
    });

    it('should move the focus back inside the root when active was just set to true', async () => {
      const host = await renderHost({scope: wrapper});

      host.focusTrap.active = true;
      outsideButton.focus();

      expect(shadowQuery(host, '[data-inside]').matches(':focus')).toBe(true);
      await settle();
    });

    it('should not move the focus when active was just set to false', async () => {
      const host = await renderHost({scope: wrapper});
      await activate(host);

      host.focusTrap.active = false;
      outsideButton.focus();
      await settle();

      expect(document.activeElement).toBe(outsideButton);
    });

    it('should keep the focus on an element slotted inside the root', async () => {
      const host = await renderHost({scope: wrapper});
      await activate(host);
      const slotted = host.querySelector<HTMLButtonElement>('[data-slotted]')!;

      slotted.focus();

      expect(document.activeElement).toBe(slotted);
    });
  });

  describe('when active is set to false after being true', () => {
    it('should restore the hidden siblings', async () => {
      const host = await renderHost();
      await activate(host);

      host.focusTrap.active = false;

      expect(outsideButton.hasAttribute('aria-hidden')).toBe(false);
      expect(outsideButton.hasAttribute('inert')).toBe(false);
    });

    it('should keep the inert attribute on siblings that already had it', async () => {
      const inertSibling = document.createElement('div');
      inertSibling.setAttribute('inert', '');
      page.appendChild(inertSibling);
      const host = await renderHost();
      await activate(host);

      host.focusTrap.active = false;

      expect(inertSibling.hasAttribute('aria-hidden')).toBe(false);
      expect(inertSibling.hasAttribute('inert')).toBe(true);
    });

    it('should hide the root from assistive technologies and the tab order', async () => {
      const host = await renderHost();
      await activate(host);

      host.focusTrap.active = false;

      await vi.waitFor(() => {
        expect(shadowQuery(host, '[data-root]').getAttribute('aria-hidden')).toBe('true');
      });
      expect(shadowQuery(host, '[data-root]').getAttribute('tabindex')).toBe('-1');
    });

    it('should keep the root visible when disableHideSelf returns true', async () => {
      const host = await renderHost({scope: wrapper, disableHideSelf: true});
      host.source = outsideButton;
      await activate(host);

      host.focusTrap.active = false;
      await vi.waitFor(() => {
        expect(document.activeElement).toBe(outsideButton);
      });

      expect(shadowQuery(host, '[data-root]').hasAttribute('aria-hidden')).toBe(false);
      expect(shadowQuery(host, '[data-root]').hasAttribute('tabindex')).toBe(false);
    });

    it('should keep the aria-hidden attribute on siblings that already had it', async () => {
      const hiddenSibling = document.createElement('div');
      hiddenSibling.setAttribute('aria-hidden', 'true');
      page.appendChild(hiddenSibling);
      const host = await renderHost();
      await activate(host);

      host.focusTrap.active = false;

      expect(hiddenSibling.getAttribute('aria-hidden')).toBe('true');
    });

    it('should hide the container instead of the root', async () => {
      const container = document.createElement('div');
      page.appendChild(container);
      const host = await renderHost({container});
      await activate(host);

      host.focusTrap.active = false;

      await vi.waitFor(() => {
        expect(container.getAttribute('aria-hidden')).toBe('true');
      });
      expect(shadowQuery(host, '[data-root]').hasAttribute('aria-hidden')).toBe(false);
    });

    it('should neither focus the source nor hide the root when set back to true before the deactivation completes', async () => {
      const host = await renderHost({scope: wrapper});
      host.source = outsideButton;
      await activate(host);

      host.focusTrap.active = false;
      host.focusTrap.active = true;
      await settle();

      expect(document.activeElement).not.toBe(outsideButton);
      expect(shadowQuery(host, '[data-root]').hasAttribute('aria-hidden')).toBe(false);
      expect(shadowQuery(host, '[data-root]').hasAttribute('tabindex')).toBe(false);
    });

    it('should focus the source read when it deactivates', async () => {
      const host = await renderHost({scope: wrapper});
      await activate(host);
      host.source = outsideButton;

      host.focusTrap.active = false;

      await vi.waitFor(() => {
        expect(document.activeElement).toBe(outsideButton);
      });
    });
  });

  describe('#hostConnected', () => {
    it('should hide the siblings again when the active host is moved in the DOM', async () => {
      const host = await renderHost();
      await activate(host);

      page.append(host);
      await Promise.resolve();

      expect(outsideButton.hasAttribute('inert')).toBe(true);
      expect(outsideButton.getAttribute('aria-hidden')).toBe('true');
      expect(wrapper.hasAttribute('inert')).toBe(true);
    });
  });

  describe('#hostDisconnected', () => {
    it('should show the hidden siblings', async () => {
      const host = await renderHost();
      await activate(host);

      host.remove();

      expect(outsideButton.hasAttribute('inert')).toBe(false);
    });
  });
});
