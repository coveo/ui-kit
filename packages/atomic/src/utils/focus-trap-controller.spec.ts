import {html, LitElement} from 'lit';
import {customElement} from 'lit/decorators.js';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {FocusTrapController} from './focus-trap-controller';

// The atomic-focus-trap spec covers the behavior the element reaches through this controller. This file covers what
// it can't: a shadow DOM root, getters read late, setting the current value, syncActive and an unrendered root.
@customElement('test-focus-trap-host')
class TestFocusTrapHost extends LitElement {
  source?: HTMLElement;
  container?: Element;
  scope?: Element;
  withRoot = true;

  focusTrap = new FocusTrapController(this, {
    root: () => this.shadowRoot?.querySelector<HTMLElement>('[data-root]') ?? undefined,
    source: () => this.source,
    container: () => this.container,
    scope: () => this.scope,
  });

  render() {
    if (!this.withRoot) {
      return html``;
    }
    return html`
      <span data-shadow-sibling>Shadow sibling</span>
      <div data-root>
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
    options: {container?: Element; scope?: Element; withRoot?: boolean} = {}
  ) => {
    const host = document.createElement('test-focus-trap-host') as TestFocusTrapHost;
    host.container = options.container;
    host.scope = options.scope;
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

    it('should keep the focus on an element slotted inside the root', async () => {
      const host = await renderHost({scope: wrapper});
      await activate(host);
      const slotted = host.querySelector<HTMLButtonElement>('[data-slotted]')!;

      slotted.focus();

      expect(document.activeElement).toBe(slotted);
    });
  });

  describe('when active is set to false after being true', () => {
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

  describe('#syncActive', () => {
    it('should set active without hiding the siblings', async () => {
      const host = await renderHost();

      host.focusTrap.syncActive(true);
      await settle();

      expect(host.focusTrap.active).toBe(true);
      expect(outsideButton.hasAttribute('inert')).toBe(false);
    });

    it('should let a later change to false focus the source', async () => {
      const host = await renderHost({scope: wrapper});
      host.source = outsideButton;
      host.focusTrap.syncActive(true);

      host.focusTrap.active = false;

      await vi.waitFor(() => {
        expect(document.activeElement).toBe(outsideButton);
      });
    });
  });

  describe('#onActivated', () => {
    it('should hide the siblings without moving the focus on the initial load', async () => {
      const host = await renderHost();
      outsideButton.focus();

      await host.focusTrap.onActivated(true);

      expect(outsideButton.hasAttribute('inert')).toBe(true);
      expect(shadowQuery(host, '[data-inside]').matches(':focus')).toBe(false);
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
