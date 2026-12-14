import {
  ArrayValue,
  RecordValue,
  Schema,
  type SchemaDefinition,
  SchemaValidationError,
  type SchemaValue,
  StringValue,
} from '@coveo/bueno';
import type {SerializedError} from '@reduxjs/toolkit';
import type {CoreEngine, CoreEngineNext} from '../app/engine.js';

export const requiredNonEmptyString = new StringValue({
  required: true,
  emptyAllowed: false,
});

export const nonEmptyString = new StringValue({
  required: false,
  emptyAllowed: false,
});

export const requiredEmptyAllowedString = new StringValue({
  required: true,
  emptyAllowed: true,
});

export const nonRequiredEmptyAllowedString = new StringValue({
  required: false,
  emptyAllowed: true,
});

export const nonEmptyStringArray = new ArrayValue({
  each: requiredNonEmptyString,
  required: true,
});

export const optionalNonEmptyVersionString = new StringValue({
  required: false,
  emptyAllowed: false,
  regex: /^\d+\.\d+\.\d+$/,
});

export const optionalTrackingId = new StringValue({
  required: false,
  emptyAllowed: false,
  regex: /^[a-zA-Z0-9_\-.]{1,100}$/,
});

export const requiredTrackingId = new StringValue({
  required: true,
  emptyAllowed: false,
  regex: /^[a-zA-Z0-9_\-.]{1,100}$/,
});

export const serializeSchemaValidationError = ({
  message,
  name,
  stack,
}: SchemaValidationError): SerializedError => ({message, name, stack});

/**
 * Validates an action payload and throws an error if invalid
 * @param payload the action payload
 * @param definition Either a Bueno SchemaDefinition or a SchemaValue
 */
export const validatePayloadAndThrow = <P>(
  payload: P,
  definition: SchemaDefinition<Required<P>> | SchemaValue<P>
) => {
  const isSchemaValue = 'required' in definition;
  if (isSchemaValue) {
    return {
      payload: new Schema({
        value: definition as SchemaValue<P>,
      }).validate({value: payload}).value as P,
    };
  }

  const asRecordValue = new RecordValue({
    options: {required: true},
    values: definition as SchemaDefinition<Record<string, object>>,
  });

  const isInvalid = asRecordValue.validate(payload);
  if (isInvalid) {
    throw new SchemaValidationError(isInvalid);
  }
  return {payload};
};

/**
 * Validates an action payload and return an `error` alongside the payload if it's invalid
 * @param payload the action payload
 * @param definition Either a Bueno SchemaDefinition or a SchemaValue
 */
export const validatePayload = <P>(
  payload: P,
  definition: SchemaDefinition<Required<P>> | SchemaValue<P>
): {payload: P; error?: SerializedError} => {
  try {
    return validatePayloadAndThrow(payload, definition);
  } catch (error) {
    return {
      payload,
      error: serializeSchemaValidationError(error as Error),
    };
  }
};

const ignoredInvalidOptionsErrorName = 'IgnoredInvalidOptionsError';

const validateOption = (schemaValue: SchemaValue<unknown>, value: unknown) => {
  try {
    return schemaValue.validate(value);
  } catch (error) {
    return (error as Error).message;
  }
};

/**
 * Validates a configuration payload option by option. The payload keeps its valid options and
 * loses its invalid optional ones, so one invalid option does not discard the others. The returned
 * `error` names every invalid option; it is a `SchemaValidationError`, which stops the action, only
 * when a required option is invalid.
 * @param payload the action payload
 * @param definition the Bueno SchemaDefinition of the payload
 */
export const validatePayloadIgnoringInvalidOptions = <P extends object>(
  payload: P,
  definition: SchemaDefinition<Required<P>>
): {payload: P; error?: SerializedError} => {
  if (typeof payload !== 'object' || payload === null) {
    return validatePayload(payload, definition);
  }

  const validPayload: Partial<P> = {...payload};
  const invalidOptions: string[] = [];
  let isRequiredOptionInvalid = false;

  for (const key of Object.keys(definition) as (keyof P)[]) {
    const schemaValue = definition[key] as SchemaValue<unknown>;
    const invalidMessage = validateOption(schemaValue, payload[key]);
    if (invalidMessage === null) {
      continue;
    }
    invalidOptions.push(`${String(key)}: ${invalidMessage}`);
    isRequiredOptionInvalid ||= schemaValue.required;
    delete validPayload[key];
  }

  if (!invalidOptions.length) {
    return {payload};
  }

  if (isRequiredOptionInvalid) {
    return {
      payload,
      error: {
        name: 'SchemaValidationError',
        message: `The following options are invalid, so none of the options apply:\n${invalidOptions.join('\n')}`,
      },
    };
  }

  return {
    payload: validPayload as P,
    error: {
      name: ignoredInvalidOptionsErrorName,
      message: `The following options are invalid and were ignored:\n${invalidOptions.join('\n')}`,
    },
  };
};

export const validateInitialState = <T extends object>(
  engine: CoreEngine | CoreEngineNext,
  schema: Schema<T>,
  obj: T | undefined,
  functionName: string
) => {
  const message = `Check the initialState of ${functionName}`;
  return validateObject(engine, schema, obj, message, 'Controller initialization error');
};

export const validateOptions = <T extends object>(
  engine: CoreEngine<object> | CoreEngineNext<object>,
  schema: Schema<T>,
  obj: Partial<T> | undefined,
  functionName: string
) => {
  const message = `Check the options of ${functionName}`;
  return validateObject(engine, schema, obj, message, 'Controller initialization error');
};

const validateObject = <T extends object>(
  engine: CoreEngine<object> | CoreEngineNext<object>,
  schema: Schema<T>,
  obj: T | undefined,
  validationMessage: string,
  errorMessage: string
) => {
  try {
    return schema.validate(obj, validationMessage);
  } catch (error) {
    engine.logger.error(error as Error, errorMessage);
    throw error;
  }
};
