import {html, nothing} from 'lit';
import {DEV_MODE} from '#dev-mode';

const warned = new Set<string>();

/**
 * What a container draws for a child whose component type has no element in the catalog: in a
 * development build, a visible placeholder (part `unknown-component`) and one console warning per
 * type; in production, nothing.
 */
export function unknownComponentTemplate(type: string, componentId: string) {
  if (!DEV_MODE) {
    return nothing;
  }
  if (!warned.has(type)) {
    warned.add(type);
    console.warn(
      `[converse] No element for component type "${type}" (first seen as "${componentId}"). ` +
        'Add an item for it to createConverseCatalog(). This placeholder shows in development builds only.'
    );
  }
  return html`<div data-part="unknown-component" data-component-type=${type} role="note">
    Converse: no element for <strong>${type}</strong> (${componentId})
  </div>`;
}

/** Forgets the types already warned about. For tests. */
export function resetUnknownComponentWarnings() {
  warned.clear();
}
