/**
 * Client-side hydration for the Coveo Headless Commerce SSR sample.
 *
 * On load it:
 * 1. Reads the static state the server embedded in a JSON data island (`#static-state`).
 * 2. Passes it, as is, to the `hydrateStaticState()` of the engine definition that
 *    fetched it (search or listing). The static state carries the page facts the
 *    server used (navigator context, context, cart, search parameters), so the
 *    hydrated state matches the server render.
 * 3. Wires each UI concern to its hydrated controller (the search box only
 *    exists on the search page).
 *
 * See server.ts for the server side, and each components/*.ts for the render
 * function paired with these hydrate functions.
 */
import {SolutionType} from '@coveo/headless/ssr-commerce-next';
import {hydrateCart} from './components/Cart.js';
import {ErrorMessage} from './components/ErrorMessage.js';
import {hydrateFacets} from './components/Facets.js';
import {hydratePagination} from './components/Pagination.js';
import {hydrateParameterManager} from './components/ParameterManager.js';
import {hydrateProductGrid} from './components/ProductGrid.js';
import {hydrateSummary} from './components/QuerySummary.js';
import {hydrateSearch} from './components/Search.js';
import {hydrateSort} from './components/Sort.js';
import {listingEngineDefinition, searchEngineDefinition} from './lib/engine-definition.js';
import type {AppControllers, AppStaticState} from './common/types.js';

function wireControllers(controllers: AppControllers) {
  const {currency} = controllers.context.state;
  // The search box (and its query suggestions / instant products) only exists
  // on the search page.
  if ('searchBox' in controllers) {
    hydrateSearch(controllers.searchBox, controllers.instantProducts, currency);
  }
  hydrateProductGrid(controllers.productList, controllers.cart, currency);
  hydrateSummary(controllers.summary);
  hydrateFacets(controllers.facetGenerator);
  hydrateSort(controllers.sort);
  hydratePagination(controllers.pagination);
  hydrateParameterManager(controllers.parameterManager);
  hydrateCart(controllers.cart, currency);
}

/** Reads the static state from the JSON data island the server injected. */
function readStaticState(): AppStaticState | undefined {
  const json = document.getElementById('static-state')?.textContent;
  if (!json) {
    return undefined;
  }
  try {
    return JSON.parse(json);
  } catch {
    return undefined;
  }
}

async function initApp() {
  const staticState = readStaticState();
  if (!staticState) return;

  try {
    const {controllers} =
      staticState.solutionType === SolutionType.listing
        ? await listingEngineDefinition.hydrateStaticState(staticState)
        : await searchEngineDefinition.hydrateStaticState(staticState);

    wireControllers(controllers);
  } catch {
    showError();
  }
}

/** Injects a generic error banner if hydration fails and none is shown yet. */
function showError() {
  if (document.getElementById('query-error')) return;
  const container = document.createElement('div');
  container.innerHTML = ErrorMessage('Something went wrong. Please try again.');
  const node = container.firstElementChild;
  if (node) {
    document.body.appendChild(node);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}
