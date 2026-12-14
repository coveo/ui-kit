import type {ReactiveController, ReactiveControllerHost} from 'lit';
import type {AtomicAriaLive} from '@/src/components/common/atomic-aria-live/atomic-aria-live';
import type {AnyBindings} from '@/src/components/common/interface/bindings';
import {buildCustomEvent} from './event-utils';
import {defer} from './utils';

export interface FindAriaLiveEventArgs {
  element?: AtomicAriaLive;
}

export class AriaLiveRegionController implements ReactiveController {
  private host: ReactiveControllerHost;
  private regionName: string;
  private assertive: boolean;
  private preserveQueuedMessages: boolean;

  constructor(
    host: ReactiveControllerHost,
    regionName: string,
    assertive = false,
    preserveQueuedMessages = false
  ) {
    this.host = host;
    this.regionName = regionName;
    this.assertive = assertive;
    this.preserveQueuedMessages = preserveQueuedMessages;

    this.host.addController(this);
  }

  private getAriaLiveElement() {
    const event = buildCustomEvent<FindAriaLiveEventArgs>('atomic/accessibility/findAriaLive', {});
    document.dispatchEvent(event);
    const {element} = event.detail;
    return element;
  }

  private dispatchMessage(message: string) {
    const ariaLiveElement = this.getAriaLiveElement();
    if (this.preserveQueuedMessages) {
      ariaLiveElement?.updateMessage(this.regionName, message, this.assertive, true);
      return;
    }

    ariaLiveElement?.updateMessage(this.regionName, message, this.assertive);
  }

  set message(msg: string) {
    this.dispatchMessage(msg);
  }

  hostUpdate() {
    this.getAriaLiveElement()?.registerRegion(this.regionName, this.assertive);
  }
}

export class FocusTargetController implements ReactiveController {
  private bindings: AnyBindings;
  private lastSearchId?: string;
  private element?: HTMLElement;
  private internalOnFocusCallback?: Function;
  private publicOnFocusCallbacks: Function[] = [];
  private doFocusAfterSearch = false;
  private doFocusOnNextTarget = false;

  constructor(
    private host: ReactiveControllerHost,
    bindings: AnyBindings
  ) {
    this.bindings = bindings;
    this.host.addController(this);
  }

  public registerFocusCallback(callback: Function): void {
    this.publicOnFocusCallbacks.push(callback);
  }

  private clearFocusCallbacks() {
    this.internalOnFocusCallback?.();
    while (this.publicOnFocusCallbacks.length) {
      this.publicOnFocusCallbacks.pop()?.();
    }
  }

  private focusElement(element?: HTMLElement) {
    if (!element) {
      return;
    }
    element.focus({preventScroll: true});
    element.scrollIntoView({block: 'nearest', inline: 'nearest'});
  }

  public async setTarget(el?: HTMLElement) {
    if (!el) {
      return;
    }
    this.element = el;
    if (this.doFocusOnNextTarget) {
      this.doFocusOnNextTarget = false;
      await this.focus();
    }
  }

  public async focus() {
    // Not sure why this is needed; should be investigated after Lit Migration (KIT-4235)
    await defer();
    this.focusElement(this.element);
    this.clearFocusCallbacks();
  }

  public focusAfterSearch() {
    this.lastSearchId = this.bindings.store.getUniqueIDFromEngine(this.bindings.engine);
    this.doFocusAfterSearch = true;
    return new Promise((resolve) => {
      this.internalOnFocusCallback = resolve;
    });
  }

  public focusOnNextTarget() {
    this.doFocusOnNextTarget = true;
    return new Promise((resolve) => {
      this.internalOnFocusCallback = resolve;
    });
  }

  public disableForCurrentSearch() {
    if (this.bindings.store.getUniqueIDFromEngine(this.bindings.engine) !== this.lastSearchId) {
      this.doFocusAfterSearch = false;
    }
  }

  async hostUpdated() {
    if (
      this.doFocusAfterSearch &&
      this.bindings.store.getUniqueIDFromEngine(this.bindings.engine) !== this.lastSearchId
    ) {
      this.doFocusAfterSearch = false;
      if (this.element) {
        const el = this.element;
        // The focus seems to be flaky without deferring, especially on iOS; should be investigated after Lit Migration (KIT-4235)
        await defer().then(() => {
          this.focusElement(el);
          this.clearFocusCallbacks();
        });
      }
    }
  }
}

function isFocusable(element: Element) {
  // Source: https://stackoverflow.com/a/30753870
  if (element.getAttribute('tabindex') === '-1') {
    return false;
  }
  if (element.hasAttribute('tabindex')) {
    return true;
  }
  if (element.getAttribute('contentEditable') === 'true') {
    return true;
  }
  switch (element.tagName) {
    case 'A':
    case 'AREA':
      return element.hasAttribute('href');
    case 'INPUT':
    case 'SELECT':
    case 'TEXTAREA':
    case 'BUTTON':
      return !element.hasAttribute('disabled');
    case 'IFRAME':
      return true;
    default:
      return false;
  }
}

function* getFocusableDescendants(element: Element): Generator<HTMLElement> {
  if (isFocusable(element)) {
    yield element as HTMLElement;
  }
  let children = Array.from(element.children);
  if (element instanceof HTMLSlotElement) {
    children = element.assignedElements({flatten: true});
  } else if (element.shadowRoot) {
    children = Array.from(element.shadowRoot.children);
  }
  for (const child of children) {
    yield* getFocusableDescendants(child);
  }
}

export function getFirstFocusableDescendant(element: Element): HTMLElement | null {
  return getFocusableDescendants(element).next().value ?? null;
}
