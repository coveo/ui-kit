import {describe, expect, it} from 'vitest';
import {createSurface, mountSurface, settle, updateData} from '../../test/harness.js';

const progress = (steps: object[], status = 'running') =>
  createSurface(
    's1',
    [
      {
        id: 'root',
        component: 'ProgressBlock',
        steps: {'@path': '/state/root/steps'},
        status: {'@path': '/state/root/status'},
      },
    ],
    {state: {root: {steps, status}}}
  );

const rows = (element: Element) =>
  [...element.querySelectorAll('li')].map(
    (li) => `${li.querySelector('[data-part="label"]')?.textContent}:${li.dataset.state}`
  );

describe('converse-progress-block', () => {
  it('draws each step by its label and state', async () => {
    const {element} = await mountSurface([
      progress([
        {id: 'thinking', label: 'Thinking', status: 'done'},
        {id: 'x-unknown', label: 'Searching the catalog', status: 'active'},
      ]),
    ]);
    expect(rows(element)).toEqual(['Thinking:done', 'Searching the catalog:active']);
    expect(element.querySelector('ol')?.getAttribute('aria-label')).toBe('Agent progress');
    expect(element.querySelector('.converse-visually-hidden')?.textContent).toContain('done');
  });

  it('grows as the data model updates', async () => {
    const {element, session} = await mountSurface([
      progress([{id: 'a', label: 'A', status: 'active'}]),
    ]);
    session.push(
      updateData('s1', '/state/root', {
        steps: [
          {id: 'a', label: 'A', status: 'done'},
          {id: 'b', label: 'B', status: 'active'},
        ],
        status: 'running',
      })
    );
    await settle();
    expect(rows(element)).toEqual(['A:done', 'B:active']);
  });

  it('marks active steps failed when the block errors', async () => {
    const {element} = await mountSurface([
      progress([{id: 'a', label: 'A', status: 'active'}], 'error'),
    ]);
    expect(rows(element)).toEqual(['A:failed']);
  });

  it('marks active steps failed when the turn failed while running', async () => {
    const {element} = await mountSurface([progress([{id: 'a', label: 'A', status: 'active'}])], {
      turnFailed: true,
    });
    expect(rows(element)).toEqual(['A:failed']);
  });

  it('draws nothing without steps', async () => {
    const {element} = await mountSurface([progress([])]);
    expect(element.querySelector('ol')).toBeNull();
  });
});
