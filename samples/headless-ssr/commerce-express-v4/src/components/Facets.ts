import type {FacetGenerator as FacetGeneratorController} from '@coveo/headless/ssr-commerce-next';
import {escapeHtml, getElement} from '../common/utils.js';

type FacetStates = FacetGeneratorController['state'];
type FacetState = FacetStates[number];

// Facets intentionally kept out of the facet rail (surfaced elsewhere / noisy).
const EXCLUDED_FACET_IDS = new Set(['ec_price', 'ec_rating']);

const FACET_CLASS: Record<string, string> = {
  regular: 'RegularFacet',
  numericalRange: 'NumericFacet',
  hierarchical: 'CategoryFacet',
};

/**
 * The label of each value of a facet, read from the value shape of its type
 * (regular and category values have `value`; range values have `start`/`end`),
 * or `undefined` for a facet the rail skips.
 */
function getValueLabels(facet: FacetState): string[] | undefined {
  if (EXCLUDED_FACET_IDS.has(facet.facetId)) {
    return undefined;
  }
  switch (facet.type) {
    case 'regular':
    case 'hierarchical':
      return facet.values.map((value) => value.value);
    case 'numericalRange':
      return facet.values.map((value) => `${value.start} – ${value.end}`);
    default:
      return undefined;
  }
}

function hasVisibleFacets(states: FacetStates): boolean {
  return states.some((facet) => (getValueLabels(facet)?.length ?? 0) > 0);
}

function renderFacet(facet: FacetState): string {
  const labels = getValueLabels(facet);
  if (!labels || labels.length === 0) {
    return '';
  }

  const displayName = facet.displayName ?? facet.facetId;
  const values = facet.values
    .map((value, index) => {
      const id = `facet-${facet.facetId}-${index}`;
      const checked = value.state !== 'idle' ? ' checked' : '';
      return `
        <li class="FacetValue">
          <input
            type="checkbox"
            class="FacetValueCheckbox"
            id="${escapeHtml(id)}"
            data-facet-id="${escapeHtml(facet.facetId)}"
            data-facet-type="${facet.type}"
            data-value-index="${index}"${checked}
          />
          <label class="FacetValueLabel" for="${escapeHtml(id)}">
            <span class="FacetValueName">${escapeHtml(labels[index] ?? '')}</span>
            <span class="FacetValueCount">${value.numberOfResults}</span>
          </label>
        </li>`;
    })
    .join('');

  return `
    <fieldset class="${FACET_CLASS[facet.type] ?? 'RegularFacet'}">
      <legend class="FacetHeader">
        <span class="FacetDisplayName">${escapeHtml(displayName)}</span>
      </legend>
      <ul class="FacetValues">${values}</ul>
    </fieldset>`;
}

/** The visible facets. Assumes at least one is visible. */
function renderFacetList(states: FacetStates): string {
  return states.map(renderFacet).join('');
}

export function renderFacets(states: FacetStates): string {
  const visible = hasVisibleFacets(states);
  return `<nav id="facets" class="Facets" aria-label="Filters" style="display: ${
    visible ? 'flex' : 'none'
  };">${visible ? renderFacetList(states) : ''}</nav>`;
}

export function hydrateFacets(facetGenerator: FacetGeneratorController) {
  const container = getElement('facets', HTMLElement);
  if (!container) return;

  const update = () => {
    const states = facetGenerator.state;
    // While a request runs, the facets still hold the values of the previous response, so redrawing
    // now would uncheck the box the visitor just checked until the response lands.
    if (states.some((facet) => facet.isLoading)) return;
    const visible = hasVisibleFacets(states);
    container.style.display = visible ? 'flex' : 'none';
    container.innerHTML = visible ? renderFacetList(states) : '';
  };

  facetGenerator.subscribe(update);
  update();

  // Event delegation keeps the handler stable across re-renders.
  container.addEventListener('change', (event) => {
    const input = event.target;
    if (!(input instanceof HTMLInputElement) || !input.classList.contains('FacetValueCheckbox')) {
      return;
    }

    const {facetId, facetType} = input.dataset;
    const index = Number(input.dataset.valueIndex);
    if (!facetId || !facetType || Number.isNaN(index)) return;

    toggleFacetValue(facetGenerator, facetId, facetType, index);
  });
}

// Toggling is done per facet type so each controller receives its own value
// shape (keeps everything type-safe without casts).
function toggleFacetValue(
  facetGenerator: FacetGeneratorController,
  facetId: string,
  facetType: string,
  index: number
) {
  switch (facetType) {
    case 'regular': {
      const facet = facetGenerator.getFacetController(facetId, 'regular');
      const value = facet?.state.values[index];
      if (facet && value) facet.toggleSelect(value);
      break;
    }
    case 'numericalRange': {
      const facet = facetGenerator.getFacetController(facetId, 'numericalRange');
      const value = facet?.state.values[index];
      if (facet && value) facet.toggleSelect(value);
      break;
    }
    case 'hierarchical': {
      const facet = facetGenerator.getFacetController(facetId, 'hierarchical');
      const value = facet?.state.values[index];
      if (facet && value) facet.toggleSelect(value);
      break;
    }
    default:
      break;
  }
}
