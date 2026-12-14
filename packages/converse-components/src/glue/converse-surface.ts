import {html, LitElement, nothing, type PropertyValues} from 'lit';
import {ContextProvider} from '@lit/context';
import {A2uiSurface} from '@a2ui/lit';
import {actionErrorTemplate} from './action-error.js';
import {converseEnvContext} from './context.js';
import type {ConverseStream} from './converse-stream.js';
import {isBlocking, reportedActionError} from './session-state.js';
import {adoptStyles} from './styles.js';
import {unknownComponentTemplate} from './unknown-component.js';

// Importing `@a2ui/lit` registers `<a2ui-surface>`; keep the import from being dropped.
void A2uiSurface;

/**
 * A boolean attribute that also reads `"false"` as false: Vue (and other frameworks that bind
 * unknown kebab-case props as attributes) writes `read-only="false"`, which plain HTML boolean
 * semantics would read as true.
 */
const booleanAttribute = {
  fromAttribute: (value: string | null) => value !== null && value !== 'false',
  toAttribute: (value: boolean) => (value ? '' : null),
};

/**
 * Draws one surface of a {@link ConverseStream}, once its root component has arrived:
 *
 * ```html
 * <converse-surface surface-id="ui-commerce-1"></converse-surface>
 * <script>surfaceElement.stream = stream;</script>
 * ```
 *
 * While the session sends a blocking request, the surface's controls are disabled. A read-only
 * surface (an earlier or restored turn) keeps its controls that act on the surface disabled.
 * Renders into the light DOM, like `<a2ui-surface>`, so page CSS reaches the items.
 *
 * Theme it with the seeds below, on the surface or any ancestor; every other color, radius,
 * spacing and font size is derived from them in CSS. Set `color-scheme: dark` (or the class
 * `converse-dark`) for dark mode, `color-scheme: light dark` to follow the OS.
 *
 * @tag converse-surface
 * @fires {CustomEvent<ConverseActionDetail>} converse-action - Bubbles from any item before it sends an action; `detail` is `{surfaceId, componentId, action}`.
 * @cssprop [--converse-color-accent=#1f6feb] - Seed. Brand color: buttons, links, selection, focus.
 * @cssprop [--converse-color-background=#ffffff] - Seed. Background of the surface and its boxes.
 * @cssprop [--converse-color-text=#1f2328] - Seed. Body text; muted text and borders derive from it.
 * @cssprop [--converse-color-on-accent] - Seed. Text on the accent. Defaults to black or white, whichever contrasts.
 * @cssprop [--converse-radius=6px] - Seed. Base corner radius; small and large radii derive from it.
 * @cssprop [--converse-density=1] - Seed. Spacing multiplier: 0.8 compact, 1 normal, 1.2 roomy.
 * @cssprop [--converse-font-family=system-ui, sans-serif] - Seed. Font of every component.
 * @cssprop [--converse-font-size=14px] - Seed. Base font size; the small and large sizes derive from it.
 * @cssprop [--converse-color-accent-hover] - Role. Accent on hover. Derived: accent mixed 18% toward text.
 * @cssprop [--converse-color-accent-subtle] - Role. Tinted background for selected items. Derived: 14% accent on background.
 * @cssprop [--converse-color-text-muted] - Role. Secondary text. Derived: 68% text on background.
 * @cssprop [--converse-color-border] - Role. Borders. Derived: 20% text on background.
 * @cssprop [--converse-color-surface-raised] - Role. Image wells and hovered rows. Derived: 4% text on background.
 * @cssprop [--converse-color-success] - Role. Done steps.
 * @cssprop [--converse-color-danger] - Role. Errors and failed steps.
 * @dataPart action-error - The failure of an action that no item reports itself.
 * @dataPart unknown-component - Development builds only: a component type the catalog has no element for.
 */
export class ConverseSurfaceElement extends LitElement {
  static override properties = {
    stream: {attribute: false},
    surfaceId: {attribute: 'surface-id'},
    readOnly: {type: Boolean, attribute: 'read-only', converter: booleanAttribute},
    turnFailed: {type: Boolean, attribute: 'turn-failed', converter: booleanAttribute},
  };

  declare stream: ConverseStream | undefined;
  declare surfaceId: string;
  declare readOnly: boolean;
  declare turnFailed: boolean;

  private readonly provider = new ContextProvider(this, {context: converseEnvContext});
  private unsubscribe: (() => void) | undefined;

  constructor() {
    super();
    this.surfaceId = '';
    this.readOnly = false;
    this.turnFailed = false;
  }

  protected override createRenderRoot() {
    return this;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    adoptStyles(this, []);
    this.listen();
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.unsubscribe?.();
    this.unsubscribe = undefined;
  }

  protected override willUpdate(changed: PropertyValues<this>): void {
    if (changed.has('stream')) {
      this.listen();
    }
    if (this.stream) {
      const {stream, surfaceId, readOnly, turnFailed} = this;
      const current = this.provider.value;
      if (
        current?.stream !== stream ||
        current.surfaceId !== surfaceId ||
        current.readOnly !== readOnly ||
        current.turnFailed !== turnFailed
      ) {
        this.provider.setValue({stream, surfaceId, readOnly, turnFailed});
      }
    }
  }

  protected override render() {
    const surface = this.stream?.getSurface(this.surfaceId);
    if (!this.stream || !surface?.componentsModel.has('root')) {
      return nothing;
    }
    const root = surface.componentsModel.get('root')!;
    if (!root.catalog?.components.get(root.type)) {
      return unknownComponentTemplate(root.type, 'root');
    }
    const snapshot = this.stream.session.getSnapshot();
    const locked = !this.readOnly && isBlocking(snapshot.request);
    return html`<fieldset
        class="converse-surface-lock"
        ?disabled=${locked}
        aria-busy=${locked ? 'true' : nothing}
      >
        <a2ui-surface .surface=${surface}></a2ui-surface>
      </fieldset>
      ${this.renderBlockError(snapshot)}`;
  }

  /**
   * Says, under the surface, that its last action failed when the item that dispatched it does not
   * say so itself, such as an item not marked `actsOnSurface`.
   */
  private renderBlockError(snapshot: ReturnType<ConverseStream['session']['getSnapshot']>) {
    const error = reportedActionError(snapshot);
    if (error?.surfaceId !== this.surfaceId) {
      return nothing;
    }
    const shownByItem = [
      ...this.querySelectorAll<HTMLElement>('[data-converse-acts-on-surface]'),
    ].some((element) => element.dataset.converseActsOnSurface === error.sourceComponentId);
    return shownByItem ? nothing : actionErrorTemplate(error.message);
  }

  private listen() {
    this.unsubscribe?.();
    this.unsubscribe =
      this.isConnected && this.stream
        ? this.stream.subscribe(() => this.requestUpdate())
        : undefined;
  }
}

if (!customElements.get('converse-surface')) {
  customElements.define('converse-surface', ConverseSurfaceElement);
}

declare global {
  interface HTMLElementTagNameMap {
    'converse-surface': ConverseSurfaceElement;
  }
}
