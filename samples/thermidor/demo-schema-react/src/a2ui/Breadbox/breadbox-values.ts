import {formatFieldNumber} from '../../context/format-configured-price.js';
import type {BreadboxDeselectPayload} from '@coveo/thermidor-schema/zod3';

export interface BreadboxValueLabel {
  label: string;
  /** The untruncated value, for the tooltip and the accessible name. */
  fullLabel: string;
}

const PATH_LIMIT = 3;
const PATH_SEPARATOR = ' / ';
const ELLIPSIS = '...';

/** Commerce API dates are `YYYY/MM/DD@HH:mm:ss`; the breadbox shows the day only. */
function formatDate(value: string): string {
  return value.split('@')[0].replaceAll('/', '-');
}

/** Keeps the root and the last values of a long path, as the Atomic breadbox does. */
export function limitPath(path: string[]): string {
  if (path.length <= PATH_LIMIT) {
    return path.join(PATH_SEPARATOR);
  }
  return [path[0], ELLIPSIS, ...path.slice(-(PATH_LIMIT - 1))].join(PATH_SEPARATOR);
}

/** The label of one breadbox chip, from the filter its `deselect` removes. */
export function breadboxValueLabel(
  field: string,
  filter: BreadboxDeselectPayload
): BreadboxValueLabel {
  switch (filter.type) {
    case 'regular':
      return {label: filter.value, fullLabel: filter.value};
    case 'numericalRange': {
      const label = `${formatFieldNumber(field, filter.start)} – ${formatFieldNumber(field, filter.end)}`;
      return {label, fullLabel: label};
    }
    case 'dateRange': {
      const label = `${formatDate(filter.start)} – ${formatDate(filter.end)}`;
      return {label, fullLabel: label};
    }
    case 'hierarchical':
      return {label: limitPath(filter.path), fullLabel: filter.path.join(PATH_SEPARATOR)};
  }
}
