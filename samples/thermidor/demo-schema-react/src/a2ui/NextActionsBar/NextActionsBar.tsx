import {createComponentImplementation} from '@a2ui/react';
import {NextActionsBarPropsSchema} from '@coveo/thermidor-schema/zod3';
import {renderChildList} from '../child-list.js';
import styles from './NextActionsBar.module.css';

/**
 * A2-UI component for the `next-actions-bar`: one `SuggestedAction` per suggested action, drawn
 * from the `actionRows` template. Each row carries its own producer-written Actions.
 */
export const NextActionsBar = createComponentImplementation(
  {
    name: 'NextActionsBar',
    schema: NextActionsBarPropsSchema,
  },
  ({props, buildChild}) => {
    const rows = props.actionRows ?? [];

    if (rows.length === 0) {
      return null;
    }

    return (
      <div className={styles.container} role="group" aria-label="Follow-up actions">
        {renderChildList(rows, buildChild)}
      </div>
    );
  }
);
