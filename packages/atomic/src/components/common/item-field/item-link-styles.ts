import {unsafeCSS} from 'lit';

/**
 * Styles of the link rendered by `atomic-result-link`, `atomic-product-link` and
 * `atomic-ipx-result-link`, with custom properties prefixed by the component name, such as
 * `--atomic-result-link-color`.
 *
 * The defaults match the `link-style` Tailwind utility these links used in light DOM.
 *
 * The rules are a plain string, not a Lit tagged template: the build runs every tagged template
 * through PostCSS, which can't parse the interpolated property names.
 */
export function itemLinkStyles(componentName: string, {underline = false} = {}) {
  const prefix = `--${componentName}`;
  const decoration = underline ? 'inherit' : 'none';

  return unsafeCSS(`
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
  `);
}
