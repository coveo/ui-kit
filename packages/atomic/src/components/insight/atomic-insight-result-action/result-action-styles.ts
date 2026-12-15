import {css} from 'lit';

/**
 * Styles of the button rendered by `atomic-insight-result-action`.
 */
export const insightResultActionStyles = css`
  [part='result-action-button'] {
    display: flex;
    align-items: center;
    justify-content: center;
    width: var(--atomic-insight-result-action-size, 2rem);
    height: var(--atomic-insight-result-action-size, 2rem);
  }
`;

/**
 * Styles of the button rendered by `atomic-insight-result-attach-to-case-action` and
 * `atomic-insight-result-quickview-action`, which keep the size of an icon button until an
 * `atomic-insight-result-action` in the same result gives them its own size.
 */
export const insightResultSiblingActionStyles = css`
  [part='result-action-button'] {
    width: var(--atomic-insight-result-action-size, 2.6rem);
    height: var(--atomic-insight-result-action-size, 2.6rem);
  }
`;

const siblingActionSizingStyles = css`
  @layer atomic-insight-result-action {
    atomic-insight-result-attach-to-case-action::part(result-action-button),
    atomic-insight-result-quickview-action::part(result-action-button) {
      display: flex;
      align-items: center;
      justify-content: center;
      width: var(--atomic-insight-result-action-size, 2rem);
      height: var(--atomic-insight-result-action-size, 2rem);
    }
  }
`;

/**
 * Gives the attach-to-case and quickview actions of the result that holds `host` the size of an
 * `atomic-insight-result-action`, as the light-DOM style of `atomic-insight-result-action` did
 * once it was injected into the result.
 *
 * The rules sit in a cascade layer, so that the result template's own CSS on these parts wins.
 */
export function adoptSiblingActionSizing(host: HTMLElement) {
  const root = host.getRootNode();
  if (!(root instanceof Document || root instanceof ShadowRoot)) {
    return;
  }
  const siblingActionSizingSheet = siblingActionSizingStyles.styleSheet;
  if (siblingActionSizingSheet && !root.adoptedStyleSheets.includes(siblingActionSizingSheet)) {
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, siblingActionSizingSheet];
  }
}

export const insightResultActionParts = [
  'result-action-container',
  'result-action-button',
  'result-action-icon',
] as const;
