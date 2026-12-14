import {html} from 'lit';
import {CONVERSE_CATALOG_ID, ProgressBlockPropsSchema} from '@coveo/converse-schema/zod3';
import {afterEach, describe, expect, it, vi} from 'vitest';
import {ConverseProgressBlock} from '../components/progress-block/progress-block.js';
import {createSurface, mountSurface} from '../test/harness.js';
import {ConverseElement} from './converse-element.js';
import {resetUnknownComponentWarnings} from './unknown-component.js';

const progressBlockRoot = {
  id: 'root',
  component: 'ProgressBlock',
  steps: [{id: 'a', label: 'Searching', status: 'active'}],
  status: 'running',
};

describe('converse-surface', () => {
  afterEach(() => {
    resetUnknownComponentWarnings();
    vi.restoreAllMocks();
  });

  it('draws the root component of its surface', async () => {
    const {element} = await mountSurface([createSurface('s1', [progressBlockRoot])]);
    expect(element.querySelector('converse-progress-block [data-part="label"]')?.textContent).toBe(
      'Searching'
    );
  });

  it('draws nothing for another surface id', async () => {
    const {element} = await mountSurface([createSurface('s2', [progressBlockRoot])]);
    expect(element.querySelector('converse-progress-block')).toBeNull();
  });

  it('draws a surface that names the versioned Converse catalog id too', async () => {
    const message = createSurface('s1', [progressBlockRoot]);
    message.createSurface.catalogId = CONVERSE_CATALOG_ID;
    const {element} = await mountSurface([message]);
    expect(element.querySelector('converse-progress-block li')).not.toBeNull();
  });

  it('adopts the library CSS in cascade layers', async () => {
    await mountSurface([createSurface('s1', [progressBlockRoot])]);
    const css = [...document.querySelectorAll('style[data-converse-styles]')]
      .map((style) => style.textContent)
      .join('\n');
    expect(css).toContain(
      '@layer converse.reset, converse.theme, converse.tokens, converse.components'
    );
    expect(css).toContain("[data-converse='progress-block']");
  });

  it('shows a placeholder and warns once for a component type it has no element for', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const {element} = await mountSurface([
      createSurface('s1', [{id: 'root', component: 'Breadbox'}]),
    ]);
    const placeholder = element.querySelector('[data-part="unknown-component"]');
    expect(placeholder?.getAttribute('data-component-type')).toBe('Breadbox');
    expect(warn).toHaveBeenCalledOnce();
  });

  it('reads read-only="false" as false, as Vue writes it', async () => {
    const {element} = await mountSurface([]);
    element.setAttribute('read-only', 'false');
    expect(element.readOnly).toBe(false);
    element.setAttribute('read-only', '');
    expect(element.readOnly).toBe(true);
  });
});

// Replace a shipped component: a subclass under its own tag name, passed after the shipped items.
class MyProgressBlock extends ConverseProgressBlock {
  static override readonly tagName: string = 'my-progress-block';
  protected override renderItem() {
    return html`<div class="mine">${super.renderItem()}</div>`;
  }
}

// Draw a component the package doesn't ship (here under a made-up name), from the base class.
class MyStatus extends ConverseElement<{
  name: 'MyStatus';
  schema: typeof ProgressBlockPropsSchema;
}> {
  static readonly tagName: string = 'my-status';
  protected override renderItem() {
    return html`<p class="status">${this.controller.props?.status}</p>`;
  }
}

describe('customization', () => {
  it('replaces a shipped component through the catalog items', async () => {
    const {element} = await mountSurface([createSurface('s1', [progressBlockRoot])], {
      items: [
        {api: {name: 'ProgressBlock', schema: ProgressBlockPropsSchema}, element: MyProgressBlock},
      ],
    });
    expect(element.querySelector('my-progress-block .mine li')).not.toBeNull();
    expect(element.querySelector('converse-progress-block')).toBeNull();
  });

  it('adds a component from the base class', async () => {
    const {element} = await mountSurface(
      [createSurface('s1', [{...progressBlockRoot, component: 'MyStatus'}])],
      {items: [{api: {name: 'MyStatus', schema: ProgressBlockPropsSchema}, element: MyStatus}]}
    );
    expect(element.querySelector('my-status .status')?.textContent).toBe('running');
  });
});
