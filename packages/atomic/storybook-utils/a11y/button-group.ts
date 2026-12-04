import type {StoryContext} from '@storybook/web-components-vite';
import {within} from 'shadow-dom-testing-library';
import {expect, userEvent, waitFor} from 'storybook/test';

/**
 * WCAG 2.2 AA criteria covered by button group interaction tests.
 *
 * - 2.1.1 Keyboard: every choice is a native button in the Tab order, activated with Enter
 * - 3.2.1 On Focus: focusing a choice does not change the current choice
 * - 4.1.2 Name, Role, Value: the group is named and the current choice is exposed with aria-current
 *
 * @see https://www.w3.org/TR/WCAG22/#keyboard — WCAG 2.2 SC 2.1.1 Keyboard (Level A)
 * @see https://www.w3.org/TR/WCAG22/#on-focus — WCAG 2.2 SC 3.2.1 On Focus (Level A)
 * @see https://www.w3.org/TR/WCAG22/#name-role-value — WCAG 2.2 SC 4.1.2 Name, Role, Value (Level A)
 */
export const COVERED_CRITERIA = ['2.1.1', '3.2.1', '4.1.2'] as const;

export interface ButtonGroupA11yOptions {
  /** Matches the accessible name of the group. If omitted, uses the first role="group" found. */
  groupName?: string | RegExp;
}

async function findButtonGroup(
  root: ReturnType<typeof within>,
  options?: ButtonGroupA11yOptions
): Promise<HTMLElement> {
  const queryOptions: Record<string, unknown> = {};
  if (options?.groupName !== undefined) {
    queryOptions.name = options.groupName;
  }

  const groups = await root
    .findAllByShadowRole('group', queryOptions, {timeout: 5000})
    .catch(() => [] as HTMLElement[]);

  if (groups.length === 0) {
    throw new Error(
      `[testButtonGroupA11y] No element with role="group"${
        options?.groupName ? ` and name matching "${String(options.groupName)}"` : ''
      } found.`
    );
  }

  return groups[0];
}

const getCurrentButtons = (buttons: HTMLButtonElement[]) =>
  buttons.filter((button) => button.getAttribute('aria-current') === 'true');

const getActiveElement = (element: HTMLElement) => {
  const root = element.getRootNode() as Document | ShadowRoot;
  return root.activeElement;
};

/**
 * Tests a group of buttons where one button is the current choice (e.g., results per page).
 *
 * Verifies that:
 * 1. A named group with at least 2 native buttons exists, and no radio inputs
 * 2. Exactly one button has aria-current="true"
 * 3. Every button is in the Tab order
 * 4. Focusing another button does not change the current choice
 * 5. Enter on another button makes it the current choice
 */
export async function testButtonGroupA11y(
  context: StoryContext,
  options?: ButtonGroupA11yOptions
): Promise<void> {
  const {canvasElement, step} = context;
  const root = within(canvasElement);

  let status: 'passed' | 'failed' = 'passed';

  try {
    let group!: HTMLElement;
    const getButtons = () => Array.from(group.querySelectorAll<HTMLButtonElement>('button'));

    await step('Find a named group of buttons', async () => {
      group = await findButtonGroup(root, options);
      expect(
        group.getAttribute('aria-label') ?? group.getAttribute('aria-labelledby')
      ).toBeTruthy();
      expect(getButtons().length).toBeGreaterThanOrEqual(2);
      expect(group.querySelector('input[type="radio"], [role="radio"]')).toBeNull();
    });

    await step('Exactly one button is the current choice', async () => {
      expect(getCurrentButtons(getButtons())).toHaveLength(1);
    });

    await step('Every button is in the Tab order', async () => {
      for (const button of getButtons()) {
        expect(button.disabled).toBe(false);
        expect(button.tabIndex).toBeGreaterThanOrEqual(0);
      }
    });

    await step('Focusing another button does not change the current choice', async () => {
      const buttons = getButtons();
      const [current] = getCurrentButtons(buttons);
      const other = buttons.find((button) => button !== current)!;
      other.focus();

      await waitFor(() => expect(getActiveElement(other)).toBe(other), {timeout: 3000});
      expect(getCurrentButtons(getButtons())).toEqual([current]);
    });

    await step('Enter on another button makes it the current choice', async () => {
      const buttons = getButtons();
      const target = buttons.find((button) => button.getAttribute('aria-current') !== 'true')!;
      const targetText = target.textContent?.trim();
      target.focus();
      await userEvent.keyboard('{Enter}');

      await waitFor(
        () => {
          const current = getCurrentButtons(getButtons());
          expect(current).toHaveLength(1);
          expect(current[0].textContent?.trim()).toBe(targetText);
        },
        {timeout: 5000}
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
