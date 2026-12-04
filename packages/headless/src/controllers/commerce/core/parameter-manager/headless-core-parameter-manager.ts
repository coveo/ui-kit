import {RecordValue, Schema, type SchemaDefinition} from '@coveo/bueno';
import type {UnknownAction} from '@reduxjs/toolkit';
import type {CommerceEngine} from '../../../../app/commerce-engine/commerce-engine.js';
import {stateKey} from '../../../../app/state-key.js';
import {
  type DefaultParameters,
  type Parameters,
  restoreDefaultParameters,
} from '../../../../features/commerce/parameters/parameters-actions.js';
import {parametersReducer as commerceParameters} from '../../../../features/commerce/parameters/parameters-slice.js';
import {SortBy, type SortCriterion} from '../../../../features/commerce/sort/sort.js';
import type {CommerceParametersSection} from '../../../../state/state-sections.js';
import {deepEqual, deepEqualAnyOrder} from '../../../../utils/compare-utils.js';
import {loadReducerError} from '../../../../utils/errors.js';
import {validateInitialState} from '../../../../utils/validate-payload.js';
import {buildController, type Controller} from '../../../controller/headless-controller.js';
import type {FetchProductsActionCreator} from '../common.js';

export interface ParameterManagerProps<T extends Parameters> {
  /**
   * The initial state that should be applied to the `ParameterManager` sub-controller.
   */
  initialState?: ParameterManagerInitialState<T>;
}

export interface CoreParameterManagerProps<T extends Parameters> extends ParameterManagerProps<T> {
  /**
   * The definition of the parameters.
   */
  parametersDefinition: SchemaDefinition<Required<T>>;

  /**
   * The action to dispatch to update the parameters in the state.
   */
  restoreActionCreator: (parameters: T) => UnknownAction;

  /**
   * The action to dispatch to fetch more results.
   */
  fetchProductsActionCreator: FetchProductsActionCreator;
}

export interface ParameterManagerInitialState<T> {
  /**
   * The parameters affecting the response.
   */
  parameters: T;
}

const initialStateSchema = <T extends Parameters>(
  parametersDefinition: SchemaDefinition<Required<T>>
) =>
  new Schema<Required<ParameterManagerInitialState<T>>>({
    parameters: new RecordValue({
      options: {required: true},
      values: parametersDefinition as SchemaDefinition<Record<string, object>>,
    }),
  });

/**
 * The `ParameterManager` sub-controller allows restoring parameters that affect the results (for example, from the URL).
 *
 * @group Sub-controllers
 * @category ParameterManager
 */
export interface ParameterManager<T extends Parameters> extends Controller {
  /**
   * Updates the parameters in the state with the specified parameters and fetches results. Unspecified keys are reset to their initial values.
   *
   * @param parameters - The parameters to synchronize.
   */
  synchronize(parameters: T): void;

  /**
   * The state relevant to the `ParameterManager` sub-controller.
   */
  state: ParameterManagerState<T>;
}

/**
 * The state of the `ParameterManager` sub-controller.
 *
 * @group Sub-controllers
 * @category ParameterManager
 */
export interface ParameterManagerState<T extends Parameters> {
  /**
   * The parameters that changed or were restored since the `ParameterManager` or `UrlManager` was built. Build it before dispatching any sort, page or facet change that should appear in the URL.
   */
  parameters: T;
}

/**
 * @internal
 * Creates a `ParameterManager` sub-controller instance.
 *
 * @param engine - The headless commerce engine.
 * @param props - The configurable `ParameterManager` properties.
 * @returns A `ParameterManager` sub-controller instance.
 */
export function buildCoreParameterManager<T extends Parameters>(
  engine: CommerceEngine,
  props: CoreParameterManagerProps<T>
): ParameterManager<T> {
  if (!loadParameterManagerReducers(engine)) {
    throw loadReducerError;
  }

  const getParameters = () => engine[stateKey].commerceParameters as T;

  const {dispatch} = engine;
  const controller = buildController(engine);
  const defaults: DefaultParameters = {
    perPage: engine[stateKey].commercePagination?.principal.perPage,
    sortCriteria: engine[stateKey].commerceSort?.appliedSort,
  };

  const restore = (parameters: T) => {
    dispatch(props.restoreActionCreator(parameters));
    dispatch(
      restoreDefaultParameters({
        ...(parameters.perPage === undefined && {perPage: defaults.perPage}),
        ...(parameters.sortCriteria === undefined && {sortCriteria: defaults.sortCriteria}),
      })
    );
  };

  if (props.initialState) {
    validateInitialState(
      engine,
      initialStateSchema(props.parametersDefinition),
      props.initialState,
      'buildCoreParameterManager'
    );
    restore(props.initialState.parameters);
  }

  return {
    ...controller,

    synchronize(parameters: T) {
      // Empty parameters always restore, since they may correspond to navigation to a new page.
      if (Object.keys(parameters).length > 0 && areParametersEqual(getParameters(), parameters)) {
        return;
      }

      restore(parameters);
      dispatch(props.fetchProductsActionCreator());
    },

    get state() {
      return {
        parameters: getParameters(),
      };
    },
  };
}

const orderInsensitiveKeys = new Set(['f', 'nf', 'mnf']);

function areParametersEqual(first: Parameters, second: Parameters) {
  const left = withoutUndefinedValues(first);
  const right = withoutUndefinedValues(second);
  const keys = Object.keys(left);

  return (
    keys.length === Object.keys(right).length &&
    keys.every((key) => {
      if (!(key in right)) {
        return false;
      }
      if (key === 'sortCriteria') {
        return deepEqual(
          normalizeSortCriterion(left[key] as SortCriterion),
          normalizeSortCriterion(right[key] as SortCriterion)
        );
      }
      return orderInsensitiveKeys.has(key)
        ? deepEqualAnyOrder(left[key], right[key])
        : deepEqual(left[key], right[key]);
    })
  );
}

function withoutUndefinedValues(parameters: Parameters): Record<string, unknown> {
  return Object.fromEntries(Object.entries(parameters).filter(([, value]) => value !== undefined));
}

function normalizeSortCriterion(criterion: SortCriterion) {
  if (criterion.by !== SortBy.Fields) {
    return criterion;
  }
  return {
    by: criterion.by,
    fields: criterion.fields.map(({name, direction}) => ({name: name.toLowerCase(), direction})),
  };
}

function loadParameterManagerReducers(
  engine: CommerceEngine
): engine is CommerceEngine<CommerceParametersSection> {
  engine.addReducers({
    commerceParameters,
  });
  return true;
}
