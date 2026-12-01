import type {SearchBoxSuggestionElement} from './suggestions-types';

/**
 * Checks if a search box suggestion element has no query.
 *
 * @param el - The search box suggestion element to check
 * @returns True if the element has no query or the query is whitespace-only
 */
export function elementHasNoQuery(el: SearchBoxSuggestionElement): boolean {
  return !el.query || el.query.trim() === '';
}

/**
 * Checks if a search box suggestion element has a query.
 *
 * @param el - The search box suggestion element to check
 * @returns True if the element has a non-empty, non-whitespace query
 */
export function elementHasQuery(el: SearchBoxSuggestionElement): boolean {
  return !!el.query && el.query.trim() !== '';
}

/**
 * Tracks the suggestion contents a provider renders and the icon clones it puts in them, so that a change to the
 * provider's slotted icon `<svg>` can replace those clones in the displayed suggestions in place, without rendering
 * them again. The displayed suggestions and the active descendant stay the same, whatever the provider would render
 * now. The `<svg>` that `atomic-icon` renders itself from its `internalIcon` property is never touched.
 */
export class SuggestionIcons {
  private readonly contents = new WeakSet<Element>();
  private readonly clones = new WeakSet<Element>();

  /**
   * Marks a suggestion content as rendered by this provider, along with the clones of `svg` in its `atomic-icon`
   * elements.
   */
  public track<T extends Element>(content: T, svg: SVGSVGElement | null | undefined) {
    this.contents.add(content);
    if (svg) {
      for (const icon of content.querySelectorAll('atomic-icon')) {
        for (const child of Array.from(icon.children)) {
          if (child.isEqualNode(svg)) {
            this.clones.add(child);
          }
        }
      }
    }
    return content;
  }

  /**
   * Replaces the clones this provider put in each `atomic-icon` of the displayed suggestions it rendered with a clone
   * of `svg`, or only removes them when there's no `svg`.
   */
  public refresh(displayed: SearchBoxSuggestionElement[], svg: SVGSVGElement | null) {
    for (const {content} of displayed) {
      if (!(content instanceof Element) || !this.contents.has(content)) {
        continue;
      }
      for (const icon of content.querySelectorAll('atomic-icon')) {
        for (const child of Array.from(icon.children)) {
          if (this.clones.has(child)) {
            child.remove();
          }
        }
        if (svg) {
          const clone = svg.cloneNode(true) as SVGSVGElement;
          this.clones.add(clone);
          icon.append(clone);
        }
      }
    }
  }
}
