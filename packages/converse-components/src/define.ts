import type {ConverseItem} from './catalog.js';
import {progressBlock} from './components/progress-block/progress-block.js';
import './glue/converse-surface.js';

/** Every item the package ships, for `createConverseCatalog(converseItems)`. */
export const converseItems: readonly ConverseItem[] = [progressBlock];

// Registers every element up front (A2-UI would otherwise register each on its first render), so
// frameworks that set properties at commit time, such as React, find them upgraded.
for (const {element} of converseItems) {
  if (!customElements.get(element.tagName)) {
    customElements.define(element.tagName, element);
  }
}
