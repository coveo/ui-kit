import {css} from 'lit';

/**
 * Host styles shared by the result and product field components that render in a shadow root.
 *
 * `withTailwindStyles` makes every host a block with the base font, while these fields used to
 * render in light DOM, as inline elements inheriting the item's font. These rules keep that
 * layout, restate the hidden states, and keep links and buttons above the grid item's click area.
 */
export const itemFieldStyles = css`
  :host {
    display: inline;
    font: inherit;
  }

  :host([hidden]),
  :host(.atomic-hidden) {
    display: none !important;
  }

  a,
  button {
    position: relative;
  }
`;
