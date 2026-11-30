import {html, LitElement} from 'lit';
import {customElement, state} from 'lit/decorators.js';
import {beforeEach, describe, expect, it} from 'vitest';
import {fixture} from '@/vitest-utils/testing-helpers/fixture';
import {FacetVisibilityController} from './facet-visibility-controller';

@customElement('test-facet-visibility')
class TestElement extends LitElement {
  @state() public error?: Error;
  @state() public facetHidden = false;

  constructor() {
    super();
    new FacetVisibilityController(this, () => this.facetHidden);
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

  it('should not add the hidden state when the hidden facet has an error', async () => {
    element.facetHidden = true;
    element.error = new Error('invalid');
    await element.updateComplete;

    expect(element.matches(':state(hidden)')).toBe(false);
  });

  it('should add the hidden state again once the error of a hidden facet clears', async () => {
    element.facetHidden = true;
    element.error = new Error('invalid');
    await element.updateComplete;

    element.error = undefined;
    await element.updateComplete;

    expect(element.matches(':state(hidden)')).toBe(true);
  });
});
