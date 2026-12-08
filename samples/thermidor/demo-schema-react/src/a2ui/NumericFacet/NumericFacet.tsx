import {useId, useState} from 'react';
import {createComponentImplementation} from '@a2ui/react';
import {NumericFacetPropsSchema} from '@coveo/thermidor-schema/zod3';
import {formatFieldNumber} from '../../context/format-configured-price.js';
import {renderChildList} from '../child-list.js';
import {RangeFacetValueRowContext} from '../RangeFacetValue/RangeFacetValue.js';
import styles from './NumericFacet.module.css';

function clampToDomain(value: number, domain?: {min?: number; max?: number}): number {
  let clamped = value;
  if (domain?.min !== undefined) {
    clamped = Math.max(clamped, domain.min);
  }
  if (domain?.max !== undefined) {
    clamped = Math.min(clamped, domain.max);
  }
  return clamped;
}

/**
 * A2-UI component for the `numeric-facet`. The generic binder resolves the facet state from
 * `NumericFacetPropsSchema`.
 *
 * Its ranges are `RangeFacetValue` rows, drawn from the template child list the producer wrote
 * (`valueRows`): each row binds to its own item and carries its own toggle Actions. The facet
 * formats their bounds through `RangeFacetValueRowContext`.
 *
 * Its other gestures call the Actions the producer wrote on the node: clearing writes every range
 * idle through `setValues` (its optimistic display) and calls `clearAllActiveValues`; a custom range
 * is written through `setInputStart`/`setInputEnd` before `applyCustomRange`. The component never
 * builds an action. The custom range's text lives here until the shopper applies it.
 */
export const NumericFacet = createComponentImplementation(
  {
    name: 'NumericFacet',
    schema: NumericFacetPropsSchema,
  },
  ({props, buildChild}) => {
    const labelId = useId();
    const startId = useId();
    const endId = useId();
    const [customStart, setCustomStart] = useState('');
    const [customEnd, setCustomEnd] = useState('');

    const values = props.values ?? [];
    const allIdle = () => values.map((value) => ({...value, selection: 'idle' as const}));
    const resetCustomInputs = () => {
      setCustomStart('');
      setCustomEnd('');
    };
    const clear = () => {
      resetCustomInputs();
      props.setValues(allIdle());
      void props.clearAllActiveValues?.();
    };
    const applyCustomRange = () => {
      const parsedStart = Number(customStart);
      const parsedEnd = Number(customEnd);
      if (
        customStart === '' ||
        customEnd === '' ||
        !Number.isFinite(parsedStart) ||
        !Number.isFinite(parsedEnd)
      ) {
        return;
      }
      resetCustomInputs();
      props.setInputStart(clampToDomain(Math.min(parsedStart, parsedEnd), props.domain));
      props.setInputEnd(clampToDomain(Math.max(parsedStart, parsedEnd), props.domain));
      // Doesn't place the range: replaying the backend's sort here would silently drift.
      props.setValues(allIdle());
      void props.applyCustomRange?.();
    };
    const hasActiveValues = values.some((value) => value.selection === 'selected');
    const formatBound = (bound: number | string) =>
      typeof bound === 'number' ? formatFieldNumber(props.field ?? '', bound) : bound;

    const {displayName, domain} = props;
    const domainMin = domain?.min;
    const domainMax = domain?.max;

    return (
      <section
        className={styles.container}
        data-testid={`facet-${props.field}`}
        aria-labelledby={labelId}
      >
        <div className={styles.header}>
          <h3 id={labelId} className={styles.title}>
            {displayName}
          </h3>
          {hasActiveValues && (
            <button className={styles.clearButton} type="button" onClick={clear}>
              Clear
            </button>
          )}
        </div>

        <ul className={styles.values}>
          <RangeFacetValueRowContext.Provider value={{formatBound, onToggle: resetCustomInputs}}>
            {renderChildList(props.valueRows, buildChild)}
          </RangeFacetValueRowContext.Provider>
        </ul>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            applyCustomRange();
          }}
        >
          <fieldset className={styles.customFieldset}>
            <label className={styles.customLabel} htmlFor={startId}>
              <span className={styles.labelText}>Min</span>
              <input
                id={startId}
                className={styles.customInput}
                type="number"
                inputMode="decimal"
                step="any"
                placeholder="Min"
                min={domainMin}
                max={domainMax}
                value={customStart}
                onChange={(event) => setCustomStart(event.target.value)}
              />
            </label>
            <label className={styles.customLabel} htmlFor={endId}>
              <span className={styles.labelText}>Max</span>
              <input
                id={endId}
                className={styles.customInput}
                type="number"
                inputMode="decimal"
                step="any"
                placeholder="Max"
                min={domainMin}
                max={domainMax}
                value={customEnd}
                onChange={(event) => setCustomEnd(event.target.value)}
              />
            </label>
            <button className={styles.applyButton} type="submit">
              Apply
            </button>
          </fieldset>
        </form>
      </section>
    );
  }
);
