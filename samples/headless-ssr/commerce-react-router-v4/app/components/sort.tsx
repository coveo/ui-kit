import {SortBy, type SortCriterion} from '@coveo/headless-react/ssr-commerce-next';
import {useSort} from '@/lib/commerce-engine';

export default function Sort() {
  const {state, methods} = useSort();

  if (state.availableSorts.length === 0) {
    return null;
  }

  const formatSortFieldLabel = (field: {name: string; direction?: string; displayName?: string}) =>
    field?.displayName ?? `${field.name} ${field.direction ?? ''}`.trim();

  const getSortLabel = (criterion: SortCriterion) => {
    switch (criterion.by) {
      case SortBy.Relevance:
        return 'Relevance';
      case SortBy.Fields:
        return criterion.fields.map(formatSortFieldLabel);
    }
  };

  const onChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const sort = state.availableSorts.find(
      (availableSort) => JSON.stringify(availableSort) === e.target.value
    );
    if (sort) {
      methods?.sortBy(sort);
    }
  };

  return (
    <div className="Sort">
      <label htmlFor="sorts-select">Sort by: </label>
      <select
        name="sorts"
        id="sorts-select"
        value={JSON.stringify(state.appliedSort)}
        onChange={onChange}
        disabled={!methods}
      >
        {state.availableSorts.map((sort) => (
          <option key={JSON.stringify(sort)} value={JSON.stringify(sort)}>
            {getSortLabel(sort)}
          </option>
        ))}
      </select>
    </div>
  );
}
