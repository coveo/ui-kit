import type {StoryContext} from '@storybook/web-components-vite';
import {within} from 'shadow-dom-testing-library';
import {expect, userEvent, waitFor} from 'storybook/test';

/**
 * WCAG 2.2 AA criteria covered by combobox/search-box interaction tests.
 *
 * - 2.1.1 Keyboard: Arrow keys navigate suggestions, Escape dismisses
 *
 * NOTE: Atomic's search box renders a `<textarea>` (implicit role `textbox`,
 * not `combobox`) with `aria-haspopup`, `aria-autocomplete="both"`,
 * `aria-controls`, and `aria-activedescendant`. The suggestion popup uses
 * `role="application"`, not `role="listbox"`. These tests assert the actual
 * Atomic implementation rather than the WAI-ARIA APG combobox pattern.
 *
 * @see https://www.w3.org/TR/WCAG22/#keyboard — WCAG 2.2 SC 2.1.1 Keyboard (Level A)
 */
export const COVERED_CRITERIA = ['2.1.1'] as const;

/**
 * Tracks the next search the search box runs, through its loading spinner, so
 * the play can wait for the response. A search response resets the query to
 * the executed one, so a late response would overwrite text typed afterwards
 * and the story would end in a different state from one run to the next.
 */
function trackNextSearch(root: Document | ShadowRoot) {
  const isLoading = () => root.querySelector('[part="loading"]') !== null;
  let started = false;
  let completed = false;
  const observer = new MutationObserver(() => {
    if (isLoading()) {
      started = true;
    } else if (started) {
      completed = true;
    }
  });
  observer.observe(root, {childList: true, subtree: true});

  return {isCompleted: () => completed, stop: () => observer.disconnect()};
}

export async function testComboboxA11y(context: StoryContext): Promise<void> {
  const {canvasElement, step} = context;
  const root = within(canvasElement);

  let status: 'passed' | 'failed' = 'passed';
  try {
    const input = await root.findByShadowRole('textbox', {}, {timeout: 5000});
    const inputRoot = input.getRootNode() as Document | ShadowRoot;

    await step('ArrowDown activates suggestion navigation (aria-activedescendant)', async () => {
      input.focus();
      await userEvent.keyboard('test');

      const popupId = input.getAttribute('aria-controls');
      await waitFor(
        () => {
          const popup = inputRoot.getElementById(popupId!);
          expect(popup).toBeTruthy();
          expect(popup!.classList.contains('hidden')).toBe(false);
        },
        {timeout: 5000}
      );

      await userEvent.keyboard('{ArrowDown}');

      await waitFor(
        () => {
          const activeDescendant = input.getAttribute('aria-activedescendant');
          expect(activeDescendant).toBeTruthy();
        },
        {timeout: 3000}
      );
    });

    await step('ArrowDown again advances active descendant', async () => {
      const first = input.getAttribute('aria-activedescendant');

      await userEvent.keyboard('{ArrowDown}');

      await waitFor(
        () => {
          const second = input.getAttribute('aria-activedescendant');
          expect(second).toBeTruthy();
          expect(second).not.toBe(first);
        },
        {timeout: 3000}
      );
    });

    await step('Enter closes suggestion popup (2.1.1)', async () => {
      const search = trackNextSearch(inputRoot);
      try {
        await userEvent.keyboard('{Enter}');
        await waitFor(
          () => expect(search.isCompleted(), 'The submitted search should complete').toBe(true),
          {timeout: 5000}
        );
      } finally {
        search.stop();
      }

      const popupId = input.getAttribute('aria-controls');
      await waitFor(
        () => {
          const popup = inputRoot.getElementById(popupId!);
          const isHidden = !popup || popup.classList.contains('hidden');
          expect(isHidden, 'Popup should be hidden after Enter').toBe(true);
        },
        {timeout: 3000}
      );
    });

    await step('Escape dismisses popup and focus stays on input (2.1.1)', async () => {
      // Re-open popup (Enter closed it above), replacing the submitted query
      await userEvent.type(input, 'test', {
        skipClick: true,
        initialSelectionStart: 0,
        initialSelectionEnd: (input as HTMLTextAreaElement).value.length,
      });

      const popupId = input.getAttribute('aria-controls');
      await waitFor(
        () => {
          const popup = inputRoot.getElementById(popupId!);
          expect(popup).toBeTruthy();
          expect(popup!.classList.contains('hidden')).toBe(false);
        },
        {timeout: 5000}
      );

      await userEvent.keyboard('{Escape}');

      await waitFor(
        () => {
          const popup = inputRoot.getElementById(popupId!);
          const isHidden = !popup || popup.classList.contains('hidden');
          expect(isHidden, 'Popup should be hidden after Escape').toBe(true);
        },
        {timeout: 3000}
      );

      await waitFor(
        () => {
          let active: Element | null = canvasElement.ownerDocument.activeElement;
          while (active?.shadowRoot?.activeElement) {
            active = active.shadowRoot.activeElement;
          }
          expect(active === input, 'Focus should remain on the input').toBe(true);
        },
        {timeout: 3000}
      );

      // The live region writes its messages after a delay: wait for the last one
      // so the story ends in the same state every time.
      await waitFor(
        () => {
          const messages = Array.from(
            canvasElement.querySelectorAll('[aria-live]'),
            (region) => region.textContent?.trim() ?? ''
          );
          expect(
            messages.some((message) => message.endsWith('suggestions are available for test.')),
            'The suggestions for the retyped query should be announced'
          ).toBe(true);
        },
        {timeout: 3000}
      );
    });
  } catch (error) {
    status = 'failed';
    throw error;
  } finally {
    context.reporting?.addReport?.({
      type: 'a11y-interactive',
      version: 1,
      status,
      result: {criteriaCovered: [...COVERED_CRITERIA]},
    });
  }
}
