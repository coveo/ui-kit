import {css, unsafeCSS} from 'lit';

/**
 * Styles of the link rendered by `atomic-result-link`, `atomic-product-link` and
 * `atomic-ipx-result-link`, with custom properties prefixed by the component name, such as
 * `--atomic-result-link-color`.
 *
 * The defaults match the `link-style` Tailwind utility these links used in light DOM.
 */
export function itemLinkStyles(componentName: string, {underline = false} = {}) {
  const prefix = unsafeCSS(`--${componentName}`);
  const decoration = unsafeCSS(underline ? 'inherit' : 'none');

  return css`
    a {
      color: var(${prefix}-color, var(--atomic-on-background));
      text-decoration: ${decoration};
    }

    a:hover,
    a:focus-visible {
      text-decoration: underline;
      color: var(${prefix}-hover-color, var(--atomic-primary));
    }

    a:focus {
      outline: none;
    }

    a:visited {
      color: var(${prefix}-visited-color, var(--atomic-visited));
    }
  `;
}
