import {NumberValue, RecordValue, Schema, SchemaValidationError} from '@coveo/bueno';
import type {CoreEngine} from '../app/engine.js';
import {buildMockSearchEngine} from '../test/mock-engine-v2.js';
import {createMockState} from '../test/mock-state.js';
import {
  serializeSchemaValidationError,
  validateInitialState,
  validateOptions,
  validatePayload,
  validatePayloadAndThrow,
  validateConfigurationPayload,
} from './validate-payload.js';

const definition = {
  id: new NumberValue({max: 10}),
};
const value = new NumberValue({max: 10});

describe('validatePayload', () => {
  it(`when SchemaDefinition payload is valid
  should return the validated payload without error`, () => {
    const validatedPayload = validatePayload({id: 1}, definition);
    expect(validatedPayload.payload).toEqual({id: 1});
    expect(validatedPayload.error).toBeUndefined();
  });

  it(`when SchemaDefinition payload is invalid
  should return the validated payload with an error`, () => {
    const validatedPayload = validatePayload({id: 11}, definition);
    expect(validatedPayload.payload).toEqual({id: 11});
    expect(validatedPayload.error).toBeDefined();
  });

  it(`when SchemaValue payload is valid
  should return the validated payload without error`, () => {
    const validatedPayload = validatePayload(1, value);
    expect(validatedPayload.payload).toEqual(1);
    expect(validatedPayload.error).toBeUndefined();
  });

  it(`when SchemaValue payload is invalid
  should return the validated payload with an error`, () => {
    const validatedPayload = validatePayload(11, value);
    expect(validatedPayload.payload).toEqual(11);
    expect(validatedPayload.error).toBeDefined();
  });

  it('when SchemaDefinition is an object, validating a payload that is not an object should be invalid', () => {
    const notAnObject = ['foo', 11, true];
    for (const testCase in notAnObject) {
      // oxlint-disable-next-line @typescript-eslint/no-explicit-any -- <>
      const validatedPayload = validatePayload(testCase, definition as any);
      expect(validatedPayload.payload).toEqual(testCase);
      expect(validatedPayload.error).toBeDefined();
    }
  });
});

describe('validatePayloadAndThrow', () => {
  it(`when SchemaDefinition payload is invalid
    should throw an error`, () => {
    expect(() => validatePayloadAndThrow({id: 11}, definition)).toThrow();
  });

  it(`when SchemaValue payload is invalid
  should throw an error`, () => {
    expect(() => validatePayloadAndThrow(11, value)).toThrow();
  });
});

describe('validateConfigurationPayload', () => {
  const optionsDefinition = {
    id: new NumberValue({required: true, max: 10}),
    min: new NumberValue({min: 0}),
    max: new NumberValue({max: 10}),
  };

  it('when every option is valid, returns the payload without error', () => {
    const validated = validateConfigurationPayload({id: 1, min: 1, max: 1}, optionsDefinition);

    expect(validated).toEqual({payload: {id: 1, min: 1, max: 1}});
  });

  it('when options are invalid, returns the whole payload and a SchemaValidationError naming each of them', () => {
    const validated = validateConfigurationPayload({id: 1, min: -1, max: 11}, optionsDefinition);

    expect(validated.payload).toEqual({id: 1, min: -1, max: 11});
    expect(validated.error?.name).toBe('SchemaValidationError');
    expect(validated.error?.message).toContain('min: ');
    expect(validated.error?.message).toContain('max: ');
    expect(validated.error?.message).not.toContain('id: ');
    expect(validated.error?.message).toContain('None of the options of this configuration apply');
  });

  it('when a required option is missing, names it', () => {
    const validated = validateConfigurationPayload({min: 1}, optionsDefinition);

    expect(validated.error?.name).toBe('SchemaValidationError');
    expect(validated.error?.message).toContain('id: ');
  });

  it('when a validator throws, returns the same result as validatePayload', () => {
    const definition = {
      id: new NumberValue({required: true}),
      record: new RecordValue({values: {key: new NumberValue()}}),
    };
    const payload = {id: 1, record: null};

    const validated = validateConfigurationPayload(payload, definition);
    const expected = validatePayload(payload, definition);

    expect(validated.payload).toBe(expected.payload);
    expect(validated.error?.name).toBe(expected.error?.name);
    expect(validated.error?.name).not.toBe('SchemaValidationError');
  });
});

describe('validateOptions', () => {
  let engine: CoreEngine;
  const schema = new Schema({
    id: new NumberValue({max: 10}),
  });

  beforeEach(() => {
    engine = buildMockSearchEngine(createMockState());
  });

  it(`when options are valid
  should return the validated options without error`, () => {
    const validatedOptions = validateOptions(engine, schema, {id: 1}, 'someFunction');
    expect(validatedOptions.id).toEqual(1);
  });

  it(`when options are invalid
  should throw`, () => {
    expect(() => validateOptions(engine, schema, {id: 11}, 'someFunction')).toThrow();
  });
});

describe('validateInitialState', () => {
  let engine: CoreEngine;
  const schema = new Schema({
    id: new NumberValue({max: 10}),
  });

  beforeEach(() => {
    engine = buildMockSearchEngine(createMockState());
  });

  it(`when initial state is valid
  should return the validated options without error`, () => {
    const validatedInitialState = validateInitialState(engine, schema, {id: 1}, 'someFunction');
    expect(validatedInitialState.id).toEqual(1);
  });

  it(`when initial state is invalid
  should throw`, () => {
    expect(() => validateInitialState(engine, schema, {id: 11}, 'someFunction')).toThrow();
  });
});

describe('serializeSchemaValidationError', () => {
  it('should serialize error correctly', () => {
    const error = new SchemaValidationError('Hello');
    expect(serializeSchemaValidationError(error)).toEqual({
      message: error.message,
      name: error.name,
      stack: error.stack,
    });
  });
});
