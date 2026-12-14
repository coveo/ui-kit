import {css, type CSSResult} from 'lit';

/**
 * The styling contract, in three tiers (see the README):
 *
 * 1. **Seeds**, set by customers: `--converse-color-accent`, `--converse-color-background`,
 *    `--converse-color-text`, `--converse-color-on-accent`, `--converse-radius`,
 *    `--converse-density`, `--converse-font-family`, `--converse-font-size`, plus the standard
 *    `color-scheme` property for dark mode.
 * 2. **Roles**, derived from the seeds in CSS (`color-mix`, relative colors, `light-dark()`):
 *    `--converse-color-accent-hover`, `-accent-subtle`, `-text-muted`, `-border`,
 *    `-surface-raised`, `-success`, `-danger`. A customer may set one to override the derivation.
 * 3. **Component-local** properties where a component needs one, such as
 *    `--converse-<component>-<property>`.
 *
 * The library reads only the private `--_converse-*` properties, recomputed on every Converse
 * element, so a seed set on `<converse-surface>` (or any ancestor) reaches every derived value.
 *
 * All library CSS sits in `@layer converse.*`, so any unlayered page rule wins without
 * `!important`. Elements render in light DOM; their stable hooks are the `data-part` attributes
 * each component documents. Every other class name is private.
 */
const layerOrder = css`
  @layer converse.reset, converse.theme, converse.tokens, converse.components;
`;

const tokens = css`
  @layer converse.tokens {
    :where(converse-surface, [data-converse]) {
      --_converse-accent: var(--converse-color-accent, light-dark(#1f6feb, #4c8dff));
      --_converse-bg: var(--converse-color-background, light-dark(#ffffff, #15171c));
      --_converse-text: var(--converse-color-text, light-dark(#1f2328, #e6e8eb));
      /* Black or white, whichever reads best on the accent. */
      --_converse-on-accent: var(
        --converse-color-on-accent,
        oklch(from var(--_converse-accent) clamp(0, (0.65 - l) * 1000, 1) 0 0)
      );
      --_converse-accent-hover: var(
        --converse-color-accent-hover,
        color-mix(in oklch, var(--_converse-accent), var(--_converse-text) 18%)
      );
      --_converse-accent-subtle: var(
        --converse-color-accent-subtle,
        color-mix(in oklch, var(--_converse-accent) 14%, var(--_converse-bg))
      );
      --_converse-text-muted: var(
        --converse-color-text-muted,
        color-mix(in oklch, var(--_converse-text) 68%, var(--_converse-bg))
      );
      --_converse-border: var(
        --converse-color-border,
        color-mix(in oklch, var(--_converse-text) 20%, var(--_converse-bg))
      );
      --_converse-surface-raised: var(
        --converse-color-surface-raised,
        color-mix(in oklch, var(--_converse-text) 4%, var(--_converse-bg))
      );
      --_converse-success: var(--converse-color-success, light-dark(#1a7f37, #3fb950));
      --_converse-danger: var(--converse-color-danger, light-dark(#cf222e, #f85149));
      --_converse-shadow: color-mix(in oklch, var(--_converse-text) 16%, transparent);

      --_converse-radius: var(--converse-radius, 6px);
      --_converse-radius-sm: calc(var(--_converse-radius) * 0.5);
      --_converse-radius-lg: calc(var(--_converse-radius) * 1.5);

      --_converse-density: var(--converse-density, 1);
      --_converse-space-1: calc(4px * var(--_converse-density));
      --_converse-space-2: calc(8px * var(--_converse-density));
      --_converse-space-3: calc(12px * var(--_converse-density));
      --_converse-space-4: calc(16px * var(--_converse-density));

      --_converse-font-family: var(--converse-font-family, system-ui, sans-serif);
      --_converse-font-size: var(--converse-font-size, 14px);
      --_converse-font-size-sm: calc(var(--_converse-font-size) * 0.875);
      --_converse-font-size-lg: calc(var(--_converse-font-size) * 1.15);
    }
    @supports (color: contrast-color(red)) {
      :where(converse-surface, [data-converse]) {
        --_converse-on-accent: var(
          --converse-color-on-accent,
          contrast-color(var(--_converse-accent))
        );
      }
    }
    /* Forcing a mode: color-scheme on any ancestor, or one of these classes. */
    :where(.converse-dark) {
      color-scheme: dark;
    }
    :where(.converse-light) {
      color-scheme: light;
    }
    :where(converse-surface) {
      display: block;
      color: var(--_converse-text);
      background: var(--_converse-bg);
      font-family: var(--_converse-font-family);
      font-size: var(--_converse-font-size);
      line-height: 1.4;
    }
  }
`;

const reset = css`
  @layer converse.reset {
    :where(converse-surface, [data-converse]) :where(*, *::before, *::after) {
      box-sizing: border-box;
    }
    :where([data-converse]) :where(button, input, select) {
      font: inherit;
      color: inherit;
    }
    :where([data-converse]) :where(h1, h2, h3, h4, p, ul, ol) {
      margin: 0;
    }
    :where(.converse-controls, .converse-surface-lock) {
      display: contents;
      margin: 0;
      padding: 0;
      border: 0;
      min-width: 0;
    }
    :where([data-converse]) :where(.converse-visually-hidden) {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0 0 0 0);
      white-space: nowrap;
    }
  }
`;

/** Parts any item can show: the failure of its last action, and the dev-mode placeholder. */
const shared = css`
  @layer converse.components {
    :where(converse-surface, [data-converse]) [data-part='action-error'] {
      margin: var(--_converse-space-2) 0 0;
      color: var(--_converse-danger);
      font-size: var(--_converse-font-size-sm);
    }
    :where(converse-surface, [data-converse]) [data-part='unknown-component'] {
      padding: var(--_converse-space-2) var(--_converse-space-3);
      border: 1px dashed var(--_converse-danger);
      border-radius: var(--_converse-radius-sm);
      color: var(--_converse-danger);
      font-size: var(--_converse-font-size-sm);
      font-family: ui-monospace, monospace;
    }
  }
`;

/** The sheets every Converse element adopts first: layer order, reset, tokens, shared parts. */
export const baseStyles = [layerOrder, reset, tokens, shared];

type StyleRoot = Document | ShadowRoot;
const adopted = new WeakMap<StyleRoot, Set<CSSResult>>();

/**
 * Adds `styles` to the document or shadow root `host` lives in, once per root. Uses
 * `adoptedStyleSheets` where supported, a `<style>` element otherwise (such as in jsdom).
 */
export function adoptStyles(host: Element, styles: readonly CSSResult[]): void {
  const root = host.getRootNode();
  if (!(root instanceof Document || root instanceof ShadowRoot)) {
    return;
  }
  let done = adopted.get(root);
  if (!done) {
    done = new Set();
    adopted.set(root, done);
  }
  const fresh = [...baseStyles, ...styles].filter((style) => !done.has(style));
  if (fresh.length === 0) {
    return;
  }
  for (const style of fresh) {
    done.add(style);
  }
  const sheets = fresh.map((style) => style.styleSheet);
  if (sheets.every((sheet): sheet is CSSStyleSheet => sheet !== undefined)) {
    root.adoptedStyleSheets = [...root.adoptedStyleSheets, ...sheets];
    return;
  }
  const element = document.createElement('style');
  element.dataset.converseStyles = '';
  element.textContent = fresh.map((style) => style.cssText).join('\n');
  (root instanceof Document ? root.head : root).append(element);
}
