// The component contracts are injected through `SessionConfig.contracts`, never imported from a
// schema package, so the runtime works with any A2-UI contract schema of this shape.
// `@coveo/thermidor-schema`'s `ComponentContractsSchema` is one: a
// `z.discriminatedUnion('component', [...])` of `z.object({component: z.literal(...), state?,
// actions?})` members.
//
// The types are structural, not the `z.*` classes, because another package's Zod copy has another
// nominal identity. The seam reads only `options`, `shape.component.value`, `shape.state`,
// `shape.actions` and `safeParse`: stable public API that behaves the same in Zod 3 and Zod 4. No
// Zod internal (`_def`, `typeName`, ...) is read anywhere in the package, which lets the `zod`
// peerDependency span both majors (`3.25.76 || ^4`). Zod 3 is pinned to the exact version
// `@a2ui/web_core` resolves (`^3.25.76`), because a Zod 3 consumer must share that one install: two
// Zod 3 copies are structurally identical but nominally distinct, so a schema built against
// another copy isn't assignable. Keep it that way: reading an internal here would silently break
// consumers on the other major. `zod-major-compat.test.ts` guards it.

// Narrowed to fields read by the core so the injected schema can be built with either supported
// Zod major.
/**
 * The result of {@link ParsableSchema.safeParse}: the parsed `data` on success, or the validation
 * issues on failure.
 *
 * @group Contracts
 */
export type SafeParseResult =
  | {
      /** `true` when the value is valid. */
      readonly success: true;
      /** The parsed value. */
      readonly data: unknown;
    }
  | {
      /** `false` when the value is invalid. */
      readonly success: false;
      /** The validation error. */
      readonly error: {
        /** The validation issues. */
        readonly issues: readonly ParseIssue[];
      };
    };

// Only the fields used by the dev-only validation diagnostic are represented here.
/**
 * A single validation issue, such as a Zod issue.
 *
 * @group Contracts
 */
export interface ParseIssue {
  /** The path to the value that failed validation. */
  readonly path: ReadonlyArray<string | number | symbol>;
  /** Why the value failed validation. */
  readonly message: string;
}

// Declared structurally instead of importing Zod types to avoid cross-package version identity.
/**
 * A schema that validates a value without throwing, such as any Zod 3 or Zod 4 schema.
 *
 * @group Contracts
 */
export interface ParsableSchema {
  /**
   * Validates `value` without throwing.
   *
   * @param value - The value to validate.
   * @returns The parsed value on success, or the validation issues on failure.
   */
  safeParse(value: unknown): SafeParseResult;
}

/**
 * A Zod object schema, narrowed to its `.shape` (a record of field sub-schemas)
 * and its `.safeParse`. Used for a component's `state` object and for walking
 * partial-update sub-paths.
 */
export interface ObjectSchema extends ParsableSchema {
  readonly shape: Record<string, ParsableSchema | undefined>;
}

/**
 * The contract of one component: a Zod object schema whose `shape` holds the component's
 * PascalCase `component` literal and its optional `state` and `actions` schemas.
 *
 * @group Contracts
 */
export interface ComponentContractSchema {
  /** The member's field schemas. */
  readonly shape: {
    /** The literal schema of the component's `component` discriminant. */
    readonly component: {
      /** The PascalCase component name, such as `'CommerceSearch'`. */
      readonly value: string;
    };
    /**
     * The object schema of the component's state, optionally wrapped in `.optional()`. Without an
     * object schema, every `updateDataModel` operation addressed to the component is dropped from
     * {@link Session.state}; {@link Session.a2uiMessages} still carries it to the renderer.
     */
    readonly state?: ParsableSchema;
    /**
     * The object schema of the component's actions, optionally wrapped in `.optional()`: keyed by
     * action name, each value an object schema whose `payload` field validates the dispatched
     * payload, such as `{ fetchSuggestions: z.strictObject({ payload: FetchSuggestionsPayloadSchema }) }`.
     * A dispatch whose action isn't declared, or whose payload doesn't match, is withheld.
     */
    readonly actions?: ParsableSchema;
  };
}

/**
 * The component contracts a session validates against: a Zod discriminated union on `component`,
 * whose `options` list one {@link ComponentContractSchema} per component.
 *
 * @remarks
 * The `ComponentContractsSchema` of an A2-UI contract package, such as `@coveo/thermidor-schema`,
 * is assignable to it, whether it was built with Zod 3 or Zod 4.
 *
 * @group Contracts
 */
export interface ContractsSchema {
  /** The union's members, one per component. */
  readonly options: readonly ComponentContractSchema[];
}

/**
 * Lists of action names by component, keyed by the `component` literal of each member of
 * `TComponents`, such as the actions a consumer keeps in a list of its own.
 *
 * @remarks
 * A member's action names are read from its `actions` object schema, unwrapped when optional.
 * They are `string` when its type doesn't expose them, as for the structural
 * {@link ContractsSchema} default.
 *
 * @example
 * ```ts
 * const contracts = z.discriminatedUnion('component', [
 *   z.strictObject({
 *     component: z.literal('RegularFacet'),
 *     actions: z.strictObject({search: z.strictObject({payload: z.strictObject({})})}).optional(),
 *   }),
 * ]);
 *
 * type FacetActions = ComponentActionNames<typeof contracts>;
 * // {readonly RegularFacet?: readonly 'search'[]}
 * ```
 *
 * @group Actions
 */
export type ComponentActionNames<TComponents extends ContractsSchema = ContractsSchema> = {
  readonly [
    TMember in TComponents['options'][number] as TMember['shape']['component']['value']
  ]?: readonly (TMember extends {
    readonly shape: {readonly actions?: infer TActions};
  }
    ? NonNullable<TActions> extends {unwrap(): {readonly shape: infer TShape}}
      ? keyof TShape & string
      : NonNullable<TActions> extends {readonly shape: infer TShape}
        ? keyof TShape & string
        : string
    : string)[];
};
