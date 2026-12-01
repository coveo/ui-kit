import type {
  CategoryFacetSearchResult,
  CategoryFacetState,
  CategoryFacetValue,
  CategoryFacet as HeadlessCategoryFacet,
} from '@coveo/headless-react/ssr-commerce-next';
import {useEffect, useRef, useState} from 'react';

export default function CategoryFacet({
  controller,
  staticState,
}: {
  controller?: HeadlessCategoryFacet;
  staticState: CategoryFacetState;
}) {
  const [state, setState] = useState(staticState);
  const [showFacetSearchResults, setShowFacetSearchResults] = useState(false);

  const facetSearchInputRef = useRef<HTMLInputElement>(null);
  const facetSearchInputId = `${state.facetId}-facet-search-input`;

  useEffect(() => controller?.subscribe(() => setState(controller.state)), [controller]);

  const focusFacetSearchInput = (): void => {
    facetSearchInputRef.current?.focus();
  };

  const onChangeFacetSearchInput = (e: React.ChangeEvent<HTMLInputElement>): void => {
    if (e.target.value === '') {
      setShowFacetSearchResults(false);
      controller?.facetSearch.clear();
      return;
    }

    controller?.facetSearch.updateText(e.target.value);
    controller?.facetSearch.search();
    setShowFacetSearchResults(true);
  };

  const onClickClearFacetSearch = (): void => {
    setShowFacetSearchResults(false);
    controller?.facetSearch.clear();
    focusFacetSearchInput();
  };

  const highlightFacetSearchResult = (displayValue: string): string => {
    const query = state.facetSearch.query;
    const regex = new RegExp(query, 'gi');
    return displayValue.replace(regex, (match) => `<mark>${match}</mark>`);
  };

  const onClickFacetSearchResult = (value: CategoryFacetSearchResult): void => {
    controller?.facetSearch.select(value);
    controller?.facetSearch.clear();
    setShowFacetSearchResults(false);
    focusFacetSearchInput();
  };

  const onClickClearSelectedFacetValues = (): void => {
    controller?.deselectAll();
    focusFacetSearchInput();
  };

  const toggleSelectFacetValue = (value: CategoryFacetValue) => {
    if (controller?.isValueSelected(value)) {
      controller.deselectAll();
      return;
    }
    controller?.toggleSelect(value);
  };

  const renderFacetSearchControls = () => {
    return (
      <search className="FacetSearch">
        <label className="FacetSearchLabel" htmlFor={facetSearchInputId}>
          Search:{' '}
        </label>
        <input
          aria-label={`Search in facet '${state.displayName ?? state.facetId}'`}
          className="FacetSearchInput"
          disabled={!controller}
          id={facetSearchInputId}
          onChange={onChangeFacetSearchInput}
          ref={facetSearchInputRef}
          value={state.facetSearch.query ?? ''}
        ></input>
        <button
          aria-label="Clear facet search query"
          className="FacetSearchClear"
          disabled={!controller || state.facetSearch.query === '' || state.facetSearch.isLoading}
          onClick={onClickClearFacetSearch}
          type="reset"
        >
          X
        </button>
        {state.facetSearch.isLoading && (
          <span className="FacetSearchLoading"> Facet search is loading...</span>
        )}
      </search>
    );
  };

  const renderFacetSearchResults = () => {
    return state.facetSearch.values.length === 0 ? (
      <span className="FacetSearchNoResults">
        No results for <strong>{state.facetSearch.query}</strong>
      </span>
    ) : (
      <ul className="FacetSearchResults">
        {state.facetSearch.values.map((value) => {
          const checkboxId = `${state.facetId}-facet-search-result-${value.rawValue}`;
          return (
            <li
              className="FacetSearchResult"
              key={value.rawValue}
              onClick={() => onClickFacetSearchResult(value)}
              style={{width: 'fit-content'}}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  onClickFacetSearchResult(value);
                }
              }}
            >
              <input
                aria-label={`Select facet search result '${value.displayValue}' in category '${value.path.join(' / ')}'`}
                className="FacetSearchResultCheckbox"
                disabled={!controller}
                id={checkboxId}
                type="checkbox"
              ></input>
              <label className="FacetSearchResultLabel" htmlFor={checkboxId}>
                <span
                  className="FacetSearchResultName"
                  dangerouslySetInnerHTML={{
                    __html: highlightFacetSearchResult(value.displayValue),
                  }}
                ></span>
                {value.path.length > 0 && (
                  <span className="FacetSearchResultCategory">
                    {' '}
                    <small>in {value.path.join(' > ')}</small>
                  </span>
                )}
              </label>
              <span className="FacetSearchResultNumberOfProducts"> ({value.count})</span>
            </li>
          );
        })}
      </ul>
    );
  };

  const renderFacetValue = (value: CategoryFacetValue, checked: boolean) => {
    const checkboxId = `${state.facetId}-facet-value-${value.path.join('-')}`;
    return (
      <>
        <input
          checked={checked}
          className="FacetValueCheckbox"
          disabled={!controller}
          id={checkboxId}
          onChange={() => toggleSelectFacetValue(value)}
          type="checkbox"
        ></input>
        <label className="FacetValueLabel" htmlFor={checkboxId}>
          <span className="FacetValueName">{value.value}</span>
          <span className="FacetValueNumberOfProducts"> ({value.numberOfResults})</span>
        </label>
      </>
    );
  };

  const renderActiveFacetValueTree = () => {
    if (!state.hasActiveValues || !state.selectedValueAncestry) {
      return null;
    }

    const ancestry = state.selectedValueAncestry;
    const activeValueChildren = ancestry[ancestry.length - 1]?.children ?? [];

    return (
      <ul className="ActiveFacetValueTree">
        {ancestry.map((ancestryValue) => (
          <li className="AncestryFacetValue" key={`${ancestryValue.value}-ancestry`}>
            {renderFacetValue(ancestryValue, controller?.isValueSelected(ancestryValue) ?? false)}
          </li>
        ))}
        {activeValueChildren.length > 0 && (
          <ul className="ActiveFacetValueChildren">
            {activeValueChildren.map((child) => (
              <li className="FacetValueChild" key={`${child.value}-child`}>
                {renderFacetValue(child, false)}
              </li>
            ))}
          </ul>
        )}
      </ul>
    );
  };

  const renderRootValues = () => {
    if (state.hasActiveValues) {
      return null;
    }

    return (
      <ul className="RootFacetValues">
        {state.values.map((root) => (
          <li className="FacetValue" key={`${root.value}-root`}>
            {renderFacetValue(root, false)}
          </li>
        ))}
      </ul>
    );
  };

  const renderFacetValues = () => {
    return (
      <div className="FacetValues">
        <button
          aria-label="Clear selected facet values"
          className="FacetClear"
          disabled={!controller || state.isLoading || !state.hasActiveValues}
          onClick={onClickClearSelectedFacetValues}
          type="reset"
        >
          X
        </button>
        {state.isLoading && <span className="FacetLoading"> Facet is loading...</span>}
        {renderRootValues()}
        {renderActiveFacetValueTree()}
        <button
          type="button"
          aria-label="Show more facet values"
          className="FacetShowMore"
          disabled={!controller || state.isLoading || !state.canShowMoreValues}
          onClick={controller?.showMoreValues}
        >
          +
        </button>
        <button
          type="button"
          aria-label="Show less facet values"
          className="FacetShowLess"
          disabled={!controller || state.isLoading || !state.canShowLessValues}
          onClick={controller?.showLessValues}
        >
          -
        </button>
      </div>
    );
  };

  return (
    <fieldset className="CategoryFacet">
      <legend className="FacetDisplayName">{state.displayName ?? state.facetId}</legend>
      {renderFacetSearchControls()}
      {showFacetSearchResults ? renderFacetSearchResults() : renderFacetValues()}
    </fieldset>
  );
}
