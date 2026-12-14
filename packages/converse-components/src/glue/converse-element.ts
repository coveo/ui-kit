import {type CSSResult, html, nothing, type ReactiveControllerHost, type TemplateResult} from 'lit';
import {ContextConsumer} from '@lit/context';
import type {ComponentApi} from '@a2ui/web_core';
import {A2uiLitElement} from '@a2ui/web_core/universal';
import {actionErrorTemplate} from './action-error.js';
import {converseEnvContext, type ConverseEnv} from './context.js';
import {reportedActionError} from './session-state.js';
import {repeat} from 'lit/directives/repeat.js';
import {DEV_MODE} from '#dev-mode';
import {adoptStyles} from './styles.js';
import {unknownComponentTemplate} from './unknown-component.js';

type ChildRef = Parameters<A2uiLitElement['renderNode']>[0];

const childKey = (child: unknown) =>
  typeof child === 'string' ? child : ((child as {id?: string}).id ?? String(child));

/**
 * An optimistic value: shown from the moment a gesture starts until its dispatch settles, when the
 * value the producer answered with takes over. The Lit counterpart of React's `useOptimistic`.
 */
export class Optimistic<T> {
  private held: {value: T} | undefined;
  private inFlight = 0;

  constructor(private readonly host: ReactiveControllerHost) {}

  /** The optimistic value while a gesture is in flight, `base` otherwise. */
  read(base: T): T {
    return this.held ? this.held.value : base;
  }

  async hold(value: T, send: () => unknown): Promise<void> {
    this.held = {value};
    this.inFlight += 1;
    this.host.requestUpdate();
    try {
      await send();
    } finally {
      this.inFlight -= 1;
      if (this.inFlight === 0) {
        this.held = undefined;
        this.host.requestUpdate();
      }
    }
  }
}

/**
 * The base of every Converse item: an `A2uiLitElement` that also reads the session through the
 * enclosing `<converse-surface>`, to know whether it is busy, read-only, or why the item's last
 * action failed.
 *
 * An item whose controls send actions to its surface (`static actsOnSurface = true`), such as a
 * facet or a sort, is disabled on an earlier turn and shows the failure of its last action right
 * after it. Items draw through `renderItem()`.
 *
 * @fires {CustomEvent<ConverseActionDetail>} converse-action - Bubbles before every action the item sends; `detail` is `{surfaceId, componentId, action}`.
 */
export abstract class ConverseElement<
  Api extends ComponentApi = ComponentApi,
> extends A2uiLitElement<Api> {
  static actsOnSurface = false;

  /**
   * The component's style name, set as the host's `data-converse` attribute. The component's CSS
   * selects on it rather than on the tag name, so a subclass under its own tag keeps the styles.
   */
  static converseName = '';

  /**
   * The component's CSS, in `@layer converse.components`, adopted once into the element's document
   * or shadow root. Light DOM: these are page styles scoped by `[data-converse=…]`.
   */
  static converseStyles: readonly CSSResult[] = [];

  protected env: ConverseEnv | undefined;
  private unsubscribeStream: (() => void) | undefined;

  constructor() {
    super();
    new ContextConsumer(this, {
      context: converseEnvContext,
      subscribe: true,
      callback: (env) => {
        this.env = env;
        this.listen();
        this.requestUpdate();
      },
    });
  }

  protected abstract renderItem(): TemplateResult | typeof nothing;

  /** The id of the component this element draws. */
  protected get componentId(): string {
    return this.node?.componentId ?? this.context?.componentModel.id ?? '';
  }

  /**
   * Renders a child, or the unknown-component placeholder (development builds only) when the
   * child has arrived but its type has no element in the catalog.
   */
  protected override renderNode(childRef?: ChildRef, customPath?: string) {
    if (childRef && !this.isChildResolved(childRef, customPath)) {
      const unknown = this.unknownChild(childRef);
      if (unknown) {
        return unknownComponentTemplate(unknown.type, unknown.id);
      }
    }
    return super.renderNode(childRef, customPath);
  }

  /**
   * Renders each child that has something to show (resolved, or an unknown type in development)
   * inside its own `<div data-part=…>`; children still pending get no wrapper, so they take no gap.
   */
  protected renderChildren(children: readonly unknown[] | undefined, part: string) {
    return repeat(
      (children ?? []).filter(
        (child) =>
          this.isChildResolved(child as ChildRef) ||
          (DEV_MODE && this.unknownChild(child as NonNullable<ChildRef>) !== undefined)
      ),
      childKey,
      (child) => html`<div data-part=${part}>${this.renderNode(child as ChildRef)}</div>`
    );
  }

  /** The child's type and id when it has arrived but no element draws its type. */
  private unknownChild(childRef: NonNullable<ChildRef>): {type: string; id: string} | undefined {
    if (typeof childRef === 'object' && 'isPlaceholder' in childRef) {
      return !childRef.isPlaceholder && !childRef.disposed && !childRef.impl
        ? {type: childRef.type, id: childRef.componentId}
        : undefined;
    }
    const id = typeof childRef === 'string' ? childRef : childRef.id;
    const model = this.context?.dataContext?.surface?.componentsModel.get(id);
    return model && !model.catalog?.components.get(model.type) ? {type: model.type, id} : undefined;
  }

  /** Whether the session has a request in flight, during which gestures are ignored. */
  protected get busy(): boolean {
    return this.env?.stream.session.getSnapshot().request !== undefined;
  }

  /**
   * Sends `action` to the surface; resolves once the session has answered it. Fires a bubbling
   * `converse-action` event first, whose `detail` is `{surfaceId, componentId, action}`.
   */
  protected dispatch(action: Record<string, unknown>): Promise<void> {
    this.dispatchEvent(
      new CustomEvent<ConverseActionDetail>('converse-action', {
        bubbles: true,
        composed: true,
        detail: {surfaceId: this.env?.surfaceId ?? '', componentId: this.componentId, action},
      })
    );
    const context = this.node?.context ?? this.context;
    return context ? context.dispatchAction(action) : Promise.resolve();
  }

  /**
   * Starts a gesture: unless a request is in flight, shows `value` through `optimistic` and sends
   * `action` until the session answers it.
   */
  protected gesture<T>(optimistic: Optimistic<T>, value: T, action: Record<string, unknown>) {
    if (this.busy) {
      return;
    }
    void optimistic.hold(value, () => this.dispatch(action));
  }

  override connectedCallback(): void {
    super.connectedCallback();
    const ctor = this.constructor as typeof ConverseElement;
    if (ctor.converseName) {
      this.dataset.converse = ctor.converseName;
    }
    adoptStyles(this, ctor.converseStyles);
    this.listen();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.unsubscribeStream?.();
    this.unsubscribeStream = undefined;
  }

  override render() {
    const item = this.renderItem();
    if (!(this.constructor as typeof ConverseElement).actsOnSurface) {
      return item;
    }
    this.dataset.converseActsOnSurface = this.componentId;
    return html`<fieldset class="converse-controls" ?disabled=${this.env?.readOnly ?? false}>
        ${item}
      </fieldset>
      ${this.renderActionError()}`;
  }

  private renderActionError() {
    const snapshot = this.env?.stream.session.getSnapshot();
    const error = snapshot && reportedActionError(snapshot);
    return error?.surfaceId === this.env?.surfaceId && error?.sourceComponentId === this.componentId
      ? actionErrorTemplate(error!.message)
      : nothing;
  }

  private listen() {
    this.unsubscribeStream?.();
    this.unsubscribeStream =
      this.isConnected && this.env
        ? this.env.stream.subscribe(() => this.requestUpdate())
        : undefined;
  }
}

declare global {
  /** The `detail` of a `converse-action` event: the action an item is about to send. */
  interface ConverseActionDetail {
    surfaceId: string;
    componentId: string;
    action: Record<string, unknown>;
  }
  interface HTMLElementEventMap {
    'converse-action': CustomEvent<ConverseActionDetail>;
  }
}
