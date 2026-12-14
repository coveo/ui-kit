import {Catalog, type ComponentApi} from '@a2ui/web_core';
import type {WebComponentImplementation} from '@a2ui/web_core/universal';
import {CONVERSE_CATALOG_ID, THERMIDOR_CATALOG_ID} from '@coveo/converse-schema/zod3';

/**
 * The catalog ids the items are registered under. `CONVERSE_CATALOG_ID` is the schema's versioned
 * id; the mock API and Agent Gateway still send the Thermidor id (until the rename lands on the
 * wire), so the same items are registered under both. Drop the Thermidor id once the mock sends the new one.
 */
export const CATALOG_IDS = [CONVERSE_CATALOG_ID, THERMIDOR_CATALOG_ID] as const;

/** The id the producers send today. */
export const CATALOG_ID = THERMIDOR_CATALOG_ID;

/** The A2-UI protocol version of the messages `@coveo/converse` emits. */
export const A2UI_PROTOCOL_VERSION = '1.0';

/** One catalog entry: a component API and the custom element that draws it. */
export interface ConverseItem {
  api: ComponentApi;
  /** A custom element class with a static `tagName`, registered on first render. */
  element: CustomElementConstructor & {readonly tagName: string};
}

export type ConverseCatalog = Catalog<WebComponentImplementation>;

/**
 * Builds the catalogs (one per id in `CATALOG_IDS`) a `ConverseStream` renders with, from the items to ship. Import only the
 * items a page needs, so a bundler drops the others:
 *
 * ```ts
 * import {progressBlock} from '@coveo/converse-components/progress-block';
 * const catalog = createConverseCatalog([progressBlock]);
 * ```
 *
 * A later item replaces an earlier one of the same component name, so a customer's subclass
 * passed after the shipped items replaces it.
 */
export function createConverseCatalog(items: readonly ConverseItem[]): ConverseCatalog[] {
  const byName = new Map(items.map((item) => [item.api.name, item]));
  const entries = [...byName.values()].map(({api, element}) => ({
    ...api,
    tagName: element.tagName,
    element,
  }));
  return CATALOG_IDS.map(
    (id) => new Catalog<WebComponentImplementation>(id, A2UI_PROTOCOL_VERSION, entries)
  );
}
