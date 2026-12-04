import {html} from 'lit';
import type {FunctionalComponentNoProps} from '@/src/utils/functional-component-utils';

const LINE_WIDTHS = ['100%', '92%', '96%', '60%'];

/**
 * Renders the skeleton lines shown in place of the answer while it is being generated.
 */
export const renderAnswerPlaceholder: FunctionalComponentNoProps = () => html`
  <div class="answer-placeholder animate-pulse" aria-hidden="true">
    ${LINE_WIDTHS.map(
      (width) => html`<div class="bg-neutral mb-3 h-4 rounded" style="width: ${width}"></div>`
    )}
  </div>
`;
