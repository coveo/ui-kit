import type {CommerceEngine} from '../../../../app/commerce-engine/commerce-engine.js';
import {stateKey} from '../../../../app/state-key.js';
import type {Parameters} from '../../../../features/commerce/parameters/parameters-actions.js';
import type {Serializer} from '../../../../features/commerce/parameters/parameters-serializer.js';
import {deepEqual, deepEqualAnyOrder} from '../../../../utils/compare-utils.js';
import {validateInitialState} from '../../../../utils/validate-payload.js';
import {buildController} from '../../../controller/headless-controller.js';
import {
  type UrlManagerProps as BaseUrlManagerProps,
  initialStateSchema,
  type UrlManager,
  type UrlManagerInitialState,
  type UrlManagerState,
} from '../../../url-manager/headless-url-manager.js';
import type {
  ParameterManager,
  ParameterManagerProps,
} from '../parameter-manager/headless-core-parameter-manager.js';

export type {BaseUrlManagerProps, UrlManager, UrlManagerInitialState, UrlManagerState};

export interface UrlManagerProps extends BaseUrlManagerProps {
  /**
   * Whether the controller's state should exclude the default parameters returned by the Commerce API, and only include
   * the parameters that were explicitly set through dispatched actions.
   *
   * Defaults to `false`.
   *
   * @deprecated Use `excludeDefaultParameters: true` instead, and read the effective sort and page size from the `Sort`
   * and `Pagination` sub-controllers. The next major version always excludes default parameters and removes this prop.
   */
  excludeDefaultParameters?: boolean;
}

interface CoreUrlManagerProps<T extends Parameters> extends UrlManagerProps {
  requestIdSelector: (state: CommerceEngine[typeof stateKey]) => string;
  parameterManagerBuilder: (
    engine: CommerceEngine,
    props: ParameterManagerProps<T>
  ) => ParameterManager<T>;
  serializer: Serializer<T>;
}

/**
 * @internal
 * Creates a `UrlManager` sub-controller instance.
 *
 * @param engine - The headless commerce engine.
 * @param props - The configurable `UrlManager` properties.
 * @returns A `UrlManager` sub-controller instance.
 */
export function buildCoreUrlManager<T extends Parameters>(
  engine: CommerceEngine,
  props: CoreUrlManagerProps<T>
): UrlManager {
  let lastRequestId: string;

  function updateLastRequestId() {
    lastRequestId = props.requestIdSelector(engine[stateKey]);
  }

  function hasRequestIdChanged() {
    return lastRequestId !== props.requestIdSelector(engine[stateKey]);
  }

  validateInitialState(engine, initialStateSchema, props.initialState, 'buildUrlManager');

  const controller = buildController(engine);
  let previousFragment = props.initialState.fragment;
  updateLastRequestId();

  const parameterManager = props.parameterManagerBuilder(engine, {
    initialState: {
      parameters: props.serializer.deserialize(previousFragment),
    },
    excludeDefaultParameters: props.excludeDefaultParameters,
  });

  return {
    ...controller,

    subscribe(listener: () => void) {
      const strictListener = () => {
        const newFragment = this.state.fragment;
        if (
          !areFragmentsEquivalent(props.serializer.deserialize, previousFragment, newFragment) &&
          hasRequestIdChanged()
        ) {
          previousFragment = newFragment;
          listener();
        }
        updateLastRequestId();
      };
      strictListener();
      return engine.subscribe(strictListener);
    },

    get state() {
      return {
        fragment: props.serializer.serialize(parameterManager.state.parameters),
      };
    },

    synchronize(fragment: string) {
      previousFragment = fragment;

      const parameters = props.serializer.deserialize(fragment);
      parameterManager.synchronize(parameters);
    },
  };
}

// The order of sort fields sets their priority, and the order of category facet values is the selected path.
const orderSensitiveKeys = new Set<string>(['sortCriteria', 'cf']);

function areFragmentsEquivalent<T extends Parameters>(
  deserialize: (fragment: string) => T,
  fragment1: string,
  fragment2: string
) {
  if (fragment1 === fragment2) {
    return true;
  }

  return areParametersEquivalent(deserialize(fragment1), deserialize(fragment2));
}

function areParametersEquivalent(first: Parameters, second: Parameters) {
  const keys = Object.keys(first) as (keyof Parameters)[];

  return (
    keys.length === Object.keys(second).length &&
    keys.every(
      (key) =>
        key in second &&
        (orderSensitiveKeys.has(key)
          ? deepEqual(first[key], second[key])
          : deepEqualAnyOrder<unknown>(first[key], second[key]))
    )
  );
}
