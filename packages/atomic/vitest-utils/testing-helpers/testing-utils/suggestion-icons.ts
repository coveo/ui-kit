import '@/src/components/common/atomic-icon/atomic-icon';
import {html} from 'lit';
import {expect, vi} from 'vitest';
import type {SearchBoxSuggestionElement} from '@/src/components/common/suggestions/suggestions-types';
import {renderInAtomicSearchInterface} from '../fixtures/atomic/search/atomic-search-interface-fixture';

/**
 * An `atomic-icon` value that `atomic-icon` decodes locally, without a network request, rather than displaying it as inline markup.
 */
export const DATA_URL_ICON = `data:image/svg+xml,${encodeURIComponent(
  '<svg data-testid="url-icon"><rect width="1" height="1"></rect></svg>'
)}`;

/**
 * The `<svg>` children of an `atomic-icon`, whether it rendered them from its `internalIcon` property or they're custom content.
 */
export const iconSvgs = (icon: Element) => Array.from(icon.querySelectorAll(':scope > svg'));

/**
 * Connects suggestion contents inside an Atomic interface, as the search box displays them, and waits until each of
 * their `atomic-icon` elements has rendered an `<svg>`.
 */
export const displaySuggestionIcons = async (displayed: SearchBoxSuggestionElement[]) => {
  const {atomicInterface} = await renderInAtomicSearchInterface({
    template: html`<div>${displayed.map(({content}) => content)}</div>`,
    bindings: (bindings) => ({
      ...bindings,
      store: {
        ...bindings.store,
        state: {...bindings.store?.state, iconAssetsPath: './assets'},
      } as typeof bindings.store,
    }),
  });
  const icons = Array.from(atomicInterface.querySelectorAll('atomic-icon'));
  expect(icons.length).toBeGreaterThan(0);
  await waitForIconSvgs(icons);
  return icons;
};

/**
 * Waits until each `atomic-icon` has rendered an `<svg>`.
 */
export const waitForIconSvgs = (icons: Element[]) =>
  vi.waitFor(() => {
    for (const icon of icons) {
      expect(iconSvgs(icon)).toHaveLength(1);
    }
  });
