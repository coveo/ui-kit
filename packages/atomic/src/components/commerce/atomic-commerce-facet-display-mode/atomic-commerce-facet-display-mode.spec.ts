import {html} from 'lit';
import {describe, expect, it} from 'vitest';
import {fixture} from '@/vitest-utils/testing-helpers/fixture';
import type {AtomicCommerceFacetDisplayMode} from './atomic-commerce-facet-display-mode';
import './atomic-commerce-facet-display-mode';

describe('atomic-commerce-facet-display-mode', () => {
  it('should set an error when it is not inside an atomic-commerce-facet-options', async () => {
    const element = await fixture<AtomicCommerceFacetDisplayMode>(
      html`<atomic-commerce-facet-display-mode mode="box"></atomic-commerce-facet-display-mode>`
    );
    await new Promise((resolve) => setTimeout(resolve));

    expect(element.error).toBeInstanceOf(Error);
  });

  it('should send its mode to its parent', async () => {
    const parent = document.createElement('div');
    let received: unknown;
    parent.addEventListener('atomic/commerceFacetOption', (event) => {
      event.preventDefault();
      received = (event as CustomEvent).detail;
    });
    document.body.append(parent);
    const element = document.createElement('atomic-commerce-facet-display-mode');
    element.mode = 'link';
    parent.append(element);
    await element.updateComplete;
    await new Promise((resolve) => setTimeout(resolve));

    expect(received).toEqual({displayValuesAs: 'link'});
    expect(element.error).toBeUndefined();
    parent.remove();
  });
});
