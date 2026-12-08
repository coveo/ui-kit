import {createComponentImplementation} from '@a2ui/react';
import {SuggestedActionPropsSchema} from '@coveo/thermidor-schema/zod3';
import styles from '../NextActionsBar/NextActionsBar.module.css';

/**
 * A2-UI component for one next action, drawn from the bar's `actionRows` template. Every prop is
 * bound to the row's item, and both Actions are producer-written with the item's own fields as
 * their context:
 *
 * - a `followup` or `search` item calls `selectAction {text, type}`;
 * - a `searchOption` item calls `selectSearchOption {optionId, text}`. The gateway keeps the search
 *   saved under `optionId` and opens it as a new commerce-search surface.
 */
export const SuggestedAction = createComponentImplementation(
  {name: 'SuggestedAction', schema: SuggestedActionPropsSchema},
  ({props}) => {
    if (!props.text) {
      return null;
    }
    const select = () =>
      void (props.type === 'searchOption' ? props.selectSearchOption?.() : props.selectAction?.());

    return (
      <button className={styles.actionButton} onClick={select} type="button">
        {props.text}
      </button>
    );
  }
);
