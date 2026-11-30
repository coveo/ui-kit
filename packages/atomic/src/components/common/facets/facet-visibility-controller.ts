import type {ReactiveController, ReactiveControllerHost} from 'lit';

/**
 * Sets the `hidden` custom state on a facet while `isHidden` returns `true`, except while the facet has an error,
 * so its error box stays visible.
 */
export class FacetVisibilityController implements ReactiveController {
  private readonly internals: ElementInternals;

  constructor(
    private readonly host: ReactiveControllerHost & HTMLElement & {error?: Error},
    private readonly isHidden: () => boolean
  ) {
    this.internals = host.attachInternals();
    host.addController(this);
  }

  public hostUpdate() {
    if (!this.host.error && this.isHidden()) {
      this.internals.states.add('hidden');
    } else {
      this.internals.states.delete('hidden');
    }
  }
}
