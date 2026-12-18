/**
 * Sets the host's `exportparts` attribute, so that the parts of a field rendered in a shadow root
 * can still be styled from the item that holds it, such as `atomic-result::part(highlight)`.
 *
 * Leaves the attribute unchanged when the page already sets it.
 */
export function exportItemFieldParts(host: HTMLElement, parts: readonly string[]) {
  if (!host.hasAttribute('exportparts')) {
    host.setAttribute('exportparts', parts.join(', '));
  }
}
