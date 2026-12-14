import {html, LitElement} from 'lit';
import {customElement} from 'lit/decorators.js';
import {unsafeHTML} from 'lit/directives/unsafe-html.js';
import {describe, expect, it, vi} from 'vitest';
import {fixture} from '@/vitest-utils/testing-helpers/fixture';
import {DefaultSlotController} from './default-slot-controller';

@customElement('test-default-slot')
class TestElement extends LitElement {
  defaultSlot = new DefaultSlotController(this);

  render() {
    return html`<div>
      ${this.defaultSlot.renderDefaultSlot(html`<span class="fallback">Fallback</span>`)}
    </div>`;
  }
}

describe('DefaultSlotController', () => {
  const render = async (content: string) => {
    const element = await fixture<TestElement>(
      html`<test-default-slot>${unsafeHTML(content)}</test-default-slot>`
    );
    await element.updateComplete;
    return element;
  };

  const getSlot = (element: TestElement) => element.shadowRoot!.querySelector('slot');
  const getFallback = (element: TestElement) => element.shadowRoot!.querySelector('.fallback');

  it('should render the fallback when the host is empty', async () => {
    const element = await render('');

    expect(getSlot(element)).toBeNull();
    expect(getFallback(element)).not.toBeNull();
  });

  it('should render the fallback when the host holds only whitespace and comments', async () => {
    const element = await render('\n   <!-- comment -->\n  ');

    expect(element.defaultSlot.hasContent).toBe(false);
    expect(getFallback(element)).not.toBeNull();
  });

  it('should render the fallback when the host holds only named slot content', async () => {
    const element = await render('<a slot="attributes" target="_blank"></a>');

    expect(getFallback(element)).not.toBeNull();
  });

  it('should render a slot when the host holds an element', async () => {
    const element = await render('<span>Content</span>');

    expect(getSlot(element)).not.toBeNull();
    expect(getFallback(element)).toBeNull();
  });

  it('should render a slot when the host holds text', async () => {
    const element = await render('Content');

    expect(getSlot(element)).not.toBeNull();
  });

  it('should render the fallback once the content is removed', async () => {
    const element = await render('<span>Content</span>');

    element.querySelector('span')!.remove();

    await vi.waitFor(() => expect(getFallback(element)).not.toBeNull());
    expect(getSlot(element)).toBeNull();
  });

  it('should render a slot once content is added', async () => {
    const element = await render('');

    element.append(document.createElement('span'));

    await vi.waitFor(() => expect(getSlot(element)).not.toBeNull());
  });
});
