import {ArrayValue, BooleanValue, RecordValue, StringValue} from '@coveo/bueno';
import {createAction} from '@reduxjs/toolkit';
import type {
  GeneratedAnswerCitationsPayload,
  GeneratedAnswerMessagePayload,
} from '../../api/generated-answer/generated-answer-event-payload.js';
import {requiredNonEmptyString, validatePayload} from '../../utils/validate-payload.js';
import {type GeneratedContentFormat, generatedContentFormat} from './generated-response-format.js';

// Apart from `generated-answer-actions`, which imports the answer stream and re-exports these,
// so the stream can dispatch them without a circular import.

const stringValue = new StringValue({required: true});
const optionalStringValue = new StringValue();
const booleanValue = new BooleanValue({required: true});

export const citationSchema = {
  id: stringValue,
  title: stringValue,
  uri: stringValue,
  permanentid: stringValue,
  clickUri: optionalStringValue,
};

export const answerContentFormatSchema = new StringValue<GeneratedContentFormat>({
  required: true,
  constrainTo: generatedContentFormat,
});

export const setAnswerId = createAction('generatedAnswer/setAnswerId', (payload: string) =>
  validatePayload(payload, requiredNonEmptyString)
);

export const updateMessage = createAction(
  'generatedAnswer/updateMessage',
  (payload: GeneratedAnswerMessagePayload) =>
    validatePayload(payload, {
      textDelta: stringValue,
    })
);

export const updateCitations = createAction(
  'generatedAnswer/updateCitations',
  (payload: GeneratedAnswerCitationsPayload) =>
    validatePayload(payload, {
      citations: new ArrayValue({
        required: true,
        each: new RecordValue({
          values: citationSchema,
        }),
      }),
    })
);

export const setAnswerContentFormat = createAction(
  'generatedAnswer/setAnswerContentFormat',
  (payload: GeneratedContentFormat) => validatePayload(payload, answerContentFormatSchema)
);

export const setCannotAnswer = createAction('generatedAnswer/setCannotAnswer', (payload: boolean) =>
  validatePayload(payload, booleanValue)
);
