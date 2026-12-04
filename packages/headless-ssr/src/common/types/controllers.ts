type AnyFunction = (...args: never[]) => unknown;

/**
 * A value as `JSON.parse(JSON.stringify(value))` returns it.
 */
type SerializedValue<T> = T extends AnyFunction
  ? never
  : T extends {toJSON(): infer TJson}
    ? SerializedValue<TJson>
    : T extends readonly unknown[]
      ? {[K in keyof T]: SerializedValue<T[K]>}
      : T extends object
        ? Serialized<T>
        : T;

/**
 * An object as `JSON.parse(JSON.stringify(object))` returns it: without the members that hold a
 * function or `undefined`.
 */
type Serialized<T> = {
  [K in keyof T as T[K] extends AnyFunction | undefined ? never : K]: SerializedValue<T[K]>;
};

/**
 * The static state of a controller.
 *
 * @typeParam TState - The state of the live controller.
 */
export interface ControllerStaticState<TState> {
  /**
   * The state of the controller when the static state was fetched, as the server sends it: a JSON
   * copy, with no functions. For example, a breadcrumb value has no `deselect()` until the static
   * state is hydrated.
   */
  state: SerializedValue<TState>;
}

export interface ControllerStaticStateMap {
  [customName: string]: ControllerStaticState<unknown>;
}
