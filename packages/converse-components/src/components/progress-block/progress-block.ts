import {css, html, nothing, svg} from 'lit';
import {repeat} from 'lit/directives/repeat.js';
import type {ConverseItem} from '../../catalog.js';
import type {ProgressBlockStep} from '@coveo/converse-schema';
import {ProgressBlockPropsSchema} from '@coveo/converse-schema/zod3';
import {ConverseElement} from '../../glue/converse-element.js';

export const ProgressBlockApi = {name: 'ProgressBlock', schema: ProgressBlockPropsSchema};

type RowState = ProgressBlockStep['status'] | 'failed';

// What a screen reader hears for each row's icon.
const ROW_STATE_TEXT: Record<RowState, string> = {
  active: 'in progress',
  done: 'done',
  failed: 'failed',
};

const tick = svg`<path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />`;
const cross = svg`<path d="M4.5 4.5l7 7M11.5 4.5l-7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />`;

function icon(state: RowState) {
  if (state === 'active') {
    return html`<span class="spinner" data-part="icon" aria-hidden="true"></span>`;
  }
  return html`<svg data-part="icon" viewBox="0 0 16 16" aria-hidden="true">
    ${state === 'done' ? tick : cross}
  </svg>`;
}

/**
 * `ProgressBlock` (ADR-028): the agent's progress for one turn, as a list that grows. A done step
 * gets a tick and an active one a spinner. A block that ended in `error`, or was still `running`
 * when its turn failed (`<converse-surface turn-failed>`), marks its active steps failed.
 *
 * @tag converse-progress-block
 * @dataPart list - The `<ol>` of steps. Carries `data-status`: `running`, `done` or `error`.
 * @dataPart step - One step (`<li>`). Carries `data-state`: `active`, `done` or `failed`.
 * @dataPart icon - The step's tick, cross or spinner.
 * @dataPart label - The step's text.
 */
export class ConverseProgressBlock extends ConverseElement<typeof ProgressBlockApi> {
  static readonly tagName: string = 'converse-progress-block';
  static override converseName = 'progress-block';

  static override converseStyles = [
    css`
      @layer converse.components {
        [data-converse='progress-block'] [data-part='list'] {
          list-style: none;
          margin: 0 0 var(--_converse-space-3);
          padding: var(--_converse-space-1) 0 var(--_converse-space-1) var(--_converse-space-3);
          border-left: 3px solid var(--_converse-border);
          display: flex;
          flex-direction: column;
          gap: 2px;
        }
        [data-converse='progress-block'] [data-part='step'] {
          display: flex;
          align-items: center;
          gap: var(--_converse-space-2);
          padding: 3px 0;
          font-size: var(--_converse-font-size-sm);
          color: var(--_converse-text);
        }
        [data-converse='progress-block'] [data-part='step'][data-state='done'] {
          color: var(--_converse-text-muted);
        }
        [data-converse='progress-block'] [data-part='step'][data-state='failed'] {
          color: var(--_converse-danger);
        }
        [data-converse='progress-block'] [data-part='icon'] {
          flex: none;
          width: 13px;
          height: 13px;
        }
        [data-converse='progress-block'] [data-state='done'] [data-part='icon'] {
          color: var(--_converse-success);
        }
        [data-converse='progress-block'] .spinner {
          border-radius: 50%;
          border: 2px solid var(--_converse-border);
          border-top-color: var(--_converse-accent);
          animation: converse-spin 0.8s linear infinite;
        }
        @keyframes converse-spin {
          to {
            transform: rotate(360deg);
          }
        }
        @media (prefers-reduced-motion: reduce) {
          [data-converse='progress-block'] .spinner {
            animation: none;
          }
        }
      }
    `,
  ];

  protected override renderItem() {
    const props = this.controller.props;
    const steps: ProgressBlockStep[] = Array.isArray(props?.steps) ? props.steps : [];
    const status = typeof props?.status === 'string' ? props.status : 'running';
    const blockFailed =
      status === 'error' || (Boolean(this.env?.turnFailed) && status === 'running');
    if (steps.length === 0) {
      return nothing;
    }
    return html`<ol
      data-part="list"
      aria-label="Agent progress"
      aria-live="polite"
      data-status=${blockFailed ? 'error' : status}
    >
      ${repeat(
        steps,
        (step) => step.id,
        (step) => {
          const state: RowState = blockFailed && step.status === 'active' ? 'failed' : step.status;
          return html`<li data-part="step" data-state=${state}>
            ${icon(state)}<span data-part="label">${step.label}</span
            ><span class="converse-visually-hidden"> (${ROW_STATE_TEXT[state]})</span>
          </li>`;
        }
      )}
    </ol>`;
  }
}

export const progressBlock = {
  api: ProgressBlockApi,
  element: ConverseProgressBlock,
} satisfies ConverseItem;
