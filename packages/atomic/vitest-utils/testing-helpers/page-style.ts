import {onTestFinished} from 'vitest';

/**
 * Adds a style sheet to the page for the current test only, such as an
 * `atomic-result::part(...)` rule that checks that a field's part can be styled through its item.
 */
export function addPageStyle(cssText: string) {
  const style = document.createElement('style');
  style.textContent = cssText;
  document.head.append(style);
  onTestFinished(() => style.remove());
}
