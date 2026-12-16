import type {ActionItem, NextActionsBarAction} from '@coveo/converse-schema';
import {NextActionsBarPropsSchema} from '@coveo/converse-schema/zod3';
import {useSessionBusy} from '../session-request.js';
import styles from './NextActionsBar.module.css';
import {createSurfaceView} from '../surface-view.js';

/**
 * A2-UI component for the `next-actions-bar`. The surface resolves `suggestedActions` from
 * `NextActionsBarPropsSchema`; selecting one dispatches through the surface:
 *
 * - a `followup` or `search` item dispatches `selectAction {text, type}`;
 * - a `searchOption` item dispatches `selectSearchOption {optionId, text}`. The gateway keeps the
 *   search saved under `optionId` and opens it as a new commerce-search surface; the text is what
 *   the shopper selected.
 */
export const NextActionsBar = createSurfaceView(
  {
    name: 'NextActionsBar',
    schema: NextActionsBarPropsSchema,
  },
  ({props, dispatch}) => {
    const actions = props.suggestedActions ?? [];
    const busy = useSessionBusy();

    if (actions.length === 0) {
      return null;
    }

    const handleSelectAction = (action: ActionItem) => {
      const nextActionsBarAction: NextActionsBarAction =
        action.type === 'searchOption'
          ? {
              event: {
                name: 'selectSearchOption',
                context: {optionId: action.optionId, text: action.text},
              },
            }
          : {event: {name: 'selectAction', context: {text: action.text, type: action.type}}};
      dispatch(nextActionsBarAction);
    };

    return (
      <div className={styles.container} role="group" aria-label="Follow-up actions">
        {actions.map((action: ActionItem, i: number) => (
          <button
            key={i}
            className={styles.actionButton}
            onClick={() => handleSelectAction(action)}
            disabled={busy}
            type="button"
          >
            {action.text}
          </button>
        ))}
      </div>
    );
  }
);
