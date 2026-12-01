import {LitElement} from 'lit';
import {customElement, property} from 'lit/decorators.js';
import {booleanConverter, createBooleanConverter} from '@/src/converters/boolean-converter';
import {watch} from '@/src/decorators/watch';
import {LightDomMixin} from '@/src/mixins/light-dom';
import {warnDeprecatedOnce} from '@/src/utils/deprecation-utils';
import {FocusTrapController} from '@/src/utils/focus-trap-controller';

/**
 * The `atomic-focus-trap` component manages focus within a modal or dialog,
 * ensuring keyboard navigation stays within the trap when active. When active,
 * it hides sibling elements from assistive technologies and restricts tab focus
 * to its descendants.
 *
 * @deprecated Will be removed in Atomic v4. Use the native `<dialog>` element opened with `showModal()`, or set the
 * `inert` attribute on the content to hide, instead.
 */
@customElement('atomic-focus-trap')
export class AtomicFocusTrap extends LightDomMixin(LitElement) {
  /**
   * Whether the focus trap is active.
   */
  @property({type: Boolean, converter: booleanConverter}) active = false;

  /**
   * The source element to focus when the focus trap becomes inactive.
   */
  @property({type: Object}) source?: HTMLElement;

  /**
   * The container to hide (instead of the focus trap element itself) from the tabindex and accessibility DOM
   * when the focus trap becomes inactive and `shouldHideSelf` is true.
   */
  @property({type: Object}) container?: HTMLElement;

  /**
   * Whether the element should be hidden from screen readers & not interactive with the tab, when not active.
   * @deprecated - Use `disable-hide-self` instead (this defaults to `true`, while the replacement defaults to `false`).
   */
  @property({
    type: Boolean,
    attribute: 'should-hide-self',
    converter: createBooleanConverter('disable-hide-self'),
  })
  shouldHideSelf = true;

  /**
   * Whether to keep the element visible to screen readers and reachable with the Tab key when the focus trap is inactive.
   */
  @property({type: Boolean, attribute: 'disable-hide-self', reflect: true})
  public disableHideSelf = false;

  /**
   * The common ancestor of the focus trap and of all the elements that should be inaccessible when inside the focus trap.
   */
  @property({type: Object}) scope: Element = document.body;

  private readonly focusTrap = new FocusTrapController(this, {
    root: () => this,
    source: () => this.source,
    container: () => this.container,
    disableHideSelf: () => !this.shouldHideSelf || this.disableHideSelf,
    scope: () => this.scope,
    isActive: () => this.active,
  });

  connectedCallback() {
    super.connectedCallback();
    warnDeprecatedOnce(
      console,
      'The `atomic-focus-trap` component',
      'Use the native `<dialog>` element opened with `showModal()`, or set the `inert` attribute on the content to hide, instead.'
    );
  }

  protected firstUpdated() {
    this.focusTrap.syncActive(this.active);
  }

  async onDeactivated(isInitialLoad: boolean) {
    await this.focusTrap.onDeactivated(isInitialLoad);
  }

  async onActivated(isInitialLoad: boolean) {
    await this.focusTrap.onActivated(isInitialLoad);
  }

  @watch('active', {waitUntilFirstUpdate: true})
  async handleActiveChange(_prev?: boolean, next?: boolean) {
    this.focusTrap.active = !!next;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'atomic-focus-trap': AtomicFocusTrap;
  }
}
