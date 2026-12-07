import type {LitElement, ReactiveController} from 'lit';

const shadowSheet = new CSSStyleSheet();
shadowSheet.replaceSync(':host(:state(empty)) { display: none }');

const lightSheet = new CSSStyleSheet();
lightSheet.replaceSync(':state(empty) { display: none }');

/**
 * A reactive controller that manages the `:state(empty)` custom state on a host element
 * using `ElementInternals`. When `isEmpty` is `true`, the host is hidden via `display: none`,
 * except while the host has an error, so its error box stays visible. It re-applies the state after each update,
 * so it sees an error that a later controller set during that update.
 *
 * @cssState empty - Hides the host element when it has no content to display.
 */
export class HiddenStateController implements ReactiveController {
  private internals: ElementInternals;
  private empty = true;

  constructor(private host: LitElement & {error?: Error}) {
    this.internals = host.attachInternals();
    this.syncState();
    host.addController(this);
  }

  hostUpdated() {
    this.syncState();
  }

  hostConnected() {
    if (!this.internals) {
      return;
    }

    const root = this.host.shadowRoot;
    if (root) {
      if (shadowSheet && !root.adoptedStyleSheets.includes(shadowSheet)) {
        root.adoptedStyleSheets.push(shadowSheet);
      }
      return;
    }

    const parent = this.host.getRootNode();
    if (
      lightSheet &&
      (parent instanceof Document || parent instanceof ShadowRoot) &&
      !parent.adoptedStyleSheets.includes(lightSheet)
    ) {
      parent.adoptedStyleSheets.push(lightSheet);
    }
  }

  set isEmpty(value: boolean) {
    this.empty = value;
    this.syncState();
  }

  get isEmpty(): boolean {
    return this.empty;
  }

  private syncState() {
    if (this.empty && !this.host.error) {
      this.internals.states.add('empty');
    } else {
      this.internals.states.delete('empty');
    }
  }
}
