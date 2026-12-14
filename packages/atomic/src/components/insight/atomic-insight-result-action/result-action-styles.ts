import {css} from 'lit';

/**
 * Styles of the button rendered by `atomic-insight-result-action`,
 * `atomic-insight-result-attach-to-case-action` and `atomic-insight-result-quickview-action`.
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

export const insightResultActionParts = [
  'result-action-container',
  'result-action-button',
  'result-action-icon',
] as const;
