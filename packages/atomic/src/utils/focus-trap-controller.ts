import type {ReactiveController, ReactiveControllerHost} from 'lit';
import {getFirstFocusableDescendant} from '@/src/utils/accessibility-utils';
import {defer, getFocusedElement, getParent, isAncestorOf} from '@/src/utils/utils';

/**
 * The elements a `FocusTrapController` works with. Each option is a getter, read when the trap activates, deactivates
 * or handles a focus change, so that it can return elements that are rendered or replaced after the controller is
 * created.
 */
export interface FocusTrapOptions {
  /**
   * Returns the element whose descendants keep the focus while the trap is active. The trap does nothing while it
   * returns `undefined`.
   */
  root: () => Element | undefined;
  /**
   * Returns the element to focus when the trap becomes inactive.
   */
  source?: () => HTMLElement | undefined;
  /**
   * Returns the element to hide from assistive technologies and the tab order when the trap becomes inactive, instead
   * of the root.
   */
  container?: () => Element | undefined;
  /**
   * Returns whether to keep the container (or the root) visible to assistive technologies and reachable with the Tab
   * key when the trap becomes inactive.
   */
  disableHideSelf?: () => boolean;
  /**
   * Returns the common ancestor of the root and of every element to hide while the trap is active. When it returns
   * `undefined`, the scope is `document.body`.
   */
  scope?: () => Element | undefined;
  /**
   * Returns whether the host wants the trap to be active. It is read on every focus change, so a host that sets
   * `active` only on its next update can still stop or start redirecting the focus right away. When omitted, the
   * trap uses `active`. Only for `atomic-focus-trap`; remove it with the element in v4 (KIT-6750).
   */
  isActive?: () => boolean;
}

/**
 * A reactive controller that traps the focus inside a root element while it is active. It hides the rest of the page,
 * up to the scope, with `aria-hidden` and `inert`, moves the focus back inside the root when it leaves, and focuses the
 * source when it becomes inactive. Live regions stay visible so that they keep announcing changes.
 *
 * The trap only acts when `active` changes, so a trap that starts inactive leaves the container visible until it is
 * first activated and deactivated.
 */
export class FocusTrapController implements ReactiveController {
  private isActive = false;
  private readonly hiddenElements: Element[] = [];
  private readonly inertElements: Element[] = [];

  constructor(
    host: ReactiveControllerHost,
    private readonly options: FocusTrapOptions
  ) {
    host.addController(this);
  }

  /**
   * Whether the trap is active. Changing it focuses the first focusable descendant of the root and hides the rest of
   * the page, or shows the page again and focuses the source. Setting the current value does nothing.
   */
  public get active() {
    return this.isActive;
  }

  public set active(value: boolean) {
    if (value === this.isActive) {
      return;
    }
    this.isActive = value;
    if (value) {
      void this.onActivated(false);
    } else {
      void this.onDeactivated(false);
    }
  }

  /**
   * Sets `active` without running the activation or deactivation sequence, for a host that is already active on its
   * first update and only redirects the focus until `active` changes. Only for `atomic-focus-trap`; remove it with the
   * element in v4 (KIT-6750).
   */
  public syncActive(value: boolean) {
    this.isActive = value;
  }

  public hostConnected() {
    document.addEventListener('focusin', this.onFocusChanged);
  }

  public hostDisconnected() {
    this.showAll();
    document.removeEventListener('focusin', this.onFocusChanged);
  }

  /**
   * Runs the activation sequence without changing `active`. Prefer setting `active`. Only for `atomic-focus-trap`;
   * remove it with the element in v4 (KIT-6750).
   *
   * @param isInitialLoad - Whether to skip moving the focus into the root.
   */
  public async onActivated(isInitialLoad: boolean) {
    this.showSelf();
    if (!isInitialLoad) {
      await defer();
      // The trap may have been deactivated while waiting, which already restored the siblings.
      if (!this.isActive) {
        return;
      }
      this.focusFirstDescendant();
    }
    const root = this.root;
    if (root) {
      this.hideSiblingsRecursively(root, root);
    }
  }

  /**
   * Runs the deactivation sequence without changing `active`. Prefer setting `active`. Only for `atomic-focus-trap`;
   * remove it with the element in v4 (KIT-6750).
   *
   * @param isInitialLoad - Whether to skip focusing the source.
   */
  public async onDeactivated(isInitialLoad: boolean) {
    this.showAll();
    if (!isInitialLoad) {
      await defer();
      this.options.source?.()?.focus();
    }
    this.hideSelf();
  }

  private get root() {
    return this.options.root();
  }

  private get scope(): Element {
    return this.options.scope?.() ?? document.body;
  }

  private get parentToHide() {
    return this.options.container?.() ?? this.root;
  }

  private get hidesSelf() {
    return !this.options.disableHideSelf?.();
  }

  private focusFirstDescendant() {
    const root = this.root;
    if (root) {
      getFirstFocusableDescendant(root)?.focus();
    }
  }

  private hide(element: Element) {
    // Live regions must stay visible to keep announcing dynamic changes.
    if (
      element.hasAttribute('aria-hidden') ||
      element.hasAttribute('aria-live') ||
      element.tagName.toLowerCase() === 'atomic-aria-live'
    ) {
      return;
    }
    element.setAttribute('aria-hidden', 'true');
    this.hiddenElements.push(element);
    // Hidden elements must not keep focusable descendants (aria-hidden-focus).
    if (!element.hasAttribute('inert')) {
      element.setAttribute('inert', '');
      this.inertElements.push(element);
    }
  }

  private showAll() {
    let hiddenElement = this.hiddenElements.pop();
    while (hiddenElement) {
      hiddenElement.removeAttribute('aria-hidden');
      hiddenElement = this.hiddenElements.pop();
    }
    let inertElement = this.inertElements.pop();
    while (inertElement) {
      inertElement.removeAttribute('inert');
      inertElement = this.inertElements.pop();
    }
  }

  private hideSiblingsRecursively(root: Element, element: Element | ShadowRoot) {
    const parent = getParent(element);
    if (parent === null) {
      return;
    }
    for (const sibling of Array.from(parent.children)) {
      if (sibling === element) {
        continue;
      }
      if (sibling.assignedSlot && isAncestorOf(root, sibling.assignedSlot)) {
        continue;
      }
      this.hide(sibling);
    }
    if (parent !== this.scope) {
      this.hideSiblingsRecursively(root, parent);
    }
  }

  private showSelf() {
    const parentToHide = this.parentToHide;
    parentToHide?.removeAttribute('aria-hidden');
    parentToHide?.removeAttribute('tabindex');
  }

  private hideSelf() {
    if (this.hidesSelf) {
      this.parentToHide?.setAttribute('aria-hidden', 'true');
      this.parentToHide?.setAttribute('tabindex', '-1');
    }
  }

  private onFocusChanged = (event: FocusEvent) => {
    const root = this.root;
    const isActive = this.options.isActive?.() ?? this.isActive;
    if (!event.target || !isActive || !root) {
      return;
    }

    const focusedElement = getFocusedElement();
    if (focusedElement && isAncestorOf(root, focusedElement)) {
      return;
    }

    getFirstFocusableDescendant(root)?.focus();
  };
}
