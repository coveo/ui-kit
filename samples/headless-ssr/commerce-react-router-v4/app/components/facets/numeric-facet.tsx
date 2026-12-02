import type {
  NumericFacet as HeadlessNumericFacet,
  NumericFacetState,
} from '@coveo/headless-react/ssr-commerce-next';
import {useEffect, useRef, useState} from 'react';

const getManualRange = (state: NumericFacetState) => ({
  start: state.manualRange?.start ?? state.domain?.min ?? state.values[0]?.start ?? 0,
  end: state.manualRange?.end ?? state.domain?.max ?? state.values[0]?.end ?? 0,
});

export default function NumericFacet({
  controller,
  staticState,
}: {
  controller?: HeadlessNumericFacet;
  staticState: NumericFacetState;
}) {
  const [state, setState] = useState(staticState);
  const [currentManualRange, setCurrentManualRange] = useState(getManualRange(staticState));

  const manualRangeStartInputRef = useRef<HTMLInputElement>(null);
  const manualRangeStartInputId = `${state.facetId}-manual-range-start`;
  const manualRangeEndInputId = `${state.facetId}-manual-range-end`;

  useEffect(
    () =>
      controller?.subscribe(() => {
        setState(controller.state);
        setCurrentManualRange(getManualRange(controller.state));
      }),
    [controller]
  );

  const focusManualRangeStartInput = (): void => {
    manualRangeStartInputRef.current?.focus();
  };

  const invalidRange =
    currentManualRange.start >= currentManualRange.end ||
    Number.isNaN(currentManualRange.start) ||
    Number.isNaN(currentManualRange.end);

  const onChangeManualRangeStart = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCurrentManualRange({
      start: Number.parseInt(e.target.value, 10),
      end: currentManualRange.end,
    });
  };

  const onChangeManualRangeEnd = (e: React.ChangeEvent<HTMLInputElement>) => {
    setCurrentManualRange({
      start: currentManualRange.start,
      end: Number.parseInt(e.target.value, 10),
    });
  };

  const onClickManualRangeSelect = () => {
    const start =
      state.domain && currentManualRange.start < state.domain.min
        ? state.domain.min
        : currentManualRange.start;
    const end =
      state.domain && currentManualRange.end > state.domain.max
        ? state.domain.max
        : currentManualRange.end;
    controller?.setRanges([
      {
        start,
        end,
        endInclusive: true,
        state: 'selected',
      },
    ]);
    focusManualRangeStartInput();
  };

  const onClickClearSelectedFacetValues = (): void => {
    controller?.deselectAll();
    focusManualRangeStartInput();
  };

  const renderManualRangeControls = () => {
    return (
      <div className="ManualRangeControls">
        <label className="ManualRangeStartLabel" htmlFor={manualRangeStartInputId}>
          From:{' '}
        </label>
        <input
          aria-label="Manual range start"
          className="ManualRangeStartInput"
          disabled={!controller}
          id={manualRangeStartInputId}
          onChange={onChangeManualRangeStart}
          ref={manualRangeStartInputRef}
          type="number"
          value={currentManualRange.start}
        />
        <label className="ManualRangeEndLabel" htmlFor={manualRangeEndInputId}>
          To:{' '}
        </label>
        <input
          aria-label="Manual range end"
          className="ManualRangeEndInput"
          disabled={!controller}
          id={manualRangeEndInputId}
          onChange={onChangeManualRangeEnd}
          type="number"
          value={currentManualRange.end}
        />
        <button
          aria-label="Apply manual range"
          className="ManualRangeSelect"
          disabled={!controller || invalidRange}
          onClick={onClickManualRangeSelect}
          type="submit"
        >
          Apply
        </button>
      </div>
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
          title="Clear selected facet values"
          type="reset"
        >
          X
        </button>
        {state.isLoading && <span className="FacetLoading"> Facet is loading...</span>}
        <ul>
          {state.values.map((value) => {
            const checkboxId = `${state.facetId}-${value.start}-${value.end}-${value.endInclusive}`;
            return (
              <li className="FacetValue" key={checkboxId}>
                <input
                  checked={value.state !== 'idle'}
                  className="FacetValueCheckbox"
                  disabled={!controller}
                  id={checkboxId}
                  onChange={() => controller?.toggleSelect(value)}
                  type="checkbox"
                ></input>
                <label className="FacetValueLabel" htmlFor={checkboxId}>
                  <span className="FacetValueName">
                    {value.start} to {value.end}
                  </span>
                  <span className="FacetValueNumberOfProducts"> ({value.numberOfResults})</span>
                </label>
              </li>
            );
          })}
        </ul>
        <button
          type="button"
          aria-label="Show more facet values"
          className="FacetShowMore"
          disabled={!controller || state.isLoading || !state.canShowMoreValues}
          onClick={controller?.showMoreValues}
          title="Show more facet values"
        >
          +
        </button>
        <button
          type="button"
          aria-label="Show less facet values"
          className="FacetShowLess"
          disabled={!controller || state.isLoading || !state.canShowLessValues}
          onClick={controller?.showLessValues}
          title="Show less facet values"
        >
          -
        </button>
      </div>
    );
  };

  return (
    <fieldset className="NumericFacet">
      <legend className="FacetDisplayName">{state.displayName ?? state.facetId}</legend>
      {renderManualRangeControls()}
      {renderFacetValues()}
    </fieldset>
  );
}
