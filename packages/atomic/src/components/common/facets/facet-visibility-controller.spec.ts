import {html, LitElement} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {beforeEach, describe, expect, it} from 'vitest';
import {fixture} from '@/vitest-utils/testing-helpers/fixture';
import {FacetVisibilityController} from './facet-visibility-controller';

@customElement('test-facet-visibility')
class TestElement extends LitElement {
  @state() public error?: Error;
  @state() public facetHidden = false;
  @state() public invalid = false;

  constructor() {
    super();
    new FacetVisibilityController(this, () => this.facetHidden);
    this.addController({
      hostUpdate: () => {
        this.error = this.invalid ? new Error('invalid') : undefined;
      },
    });
  }

  render() {
    return html`<div>content</div>`;
  }
}

describe('facet-visibility-controller', () => {
  let element: TestElement;

  beforeEach(async () => {
    element = await fixture<TestElement>(html`<test-facet-visibility></test-facet-visibility>`);
  });

  it('should not have the hidden state when the facet is visible', () => {
    expect(element.matches(':state(hidden)')).toBe(false);
  });

  it('should add the hidden state when the facet is hidden', async () => {
    element.facetHidden = true;
    await element.updateComplete;

    expect(element.matches(':state(hidden)')).toBe(true);
  });

  it('should remove the hidden state when an error is set during the update of a hidden facet', async () => {
    element.facetHidden = true;
    await element.updateComplete;

    element.invalid = true;
    await element.updateComplete;

    expect(element.error).toBeDefined();
    expect(element.matches(':state(hidden)')).toBe(false);
  });

  it('should add the hidden state again when the error of a hidden facet clears during an update', async () => {
    element.facetHidden = true;
    element.invalid = true;
    await element.updateComplete;

    element.invalid = false;
    await element.updateComplete;

    expect(element.error).toBeUndefined();
    expect(element.matches(':state(hidden)')).toBe(true);
  });
});
