import {describe, expectTypeOf, it} from 'vitest';
import type {ControllerStaticState} from './controllers.js';

interface LiveValue {
  value: string;
  deselect(): void;
}

interface LiveState {
  values: LiveValue[];
  readonly pinned: readonly LiveValue[];
  range: [number, number];
  selected?: LiveValue;
  kind: 'regular' | 'numerical';
  updatedAt: Date;
  details: Record<string, unknown>;
  onChange?: () => void;
  pending: undefined;
}

describe('ControllerStaticState', () => {
  it('should type the state as the JSON copy that the server sends', () => {
    expectTypeOf<ControllerStaticState<LiveState>['state']>().toEqualTypeOf<{
      values: {value: string}[];
      readonly pinned: readonly {value: string}[];
      range: [number, number];
      selected?: {value: string};
      kind: 'regular' | 'numerical';
      updatedAt: string;
      details: Record<string, unknown>;
    }>();
  });

  it('should keep each kind of value of a union, without its functions', () => {
    type LiveFacetValue = {start: number; end: number} | {path: string[]; select(): void};

    expectTypeOf<ControllerStaticState<LiveFacetValue[]>['state']>().toEqualTypeOf<
      ({start: number; end: number} | {path: string[]})[]
    >();
  });

  it('should keep an unknown state unknown', () => {
    expectTypeOf<ControllerStaticState<unknown>['state']>().toBeUnknown();
  });
});
