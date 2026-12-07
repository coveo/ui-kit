import {StringValue} from '@coveo/bueno';

export const commerceFacetValueStateDefinition = new StringValue<'idle' | 'selected'>({
  required: true,
  constrainTo: ['idle', 'selected'],
});
