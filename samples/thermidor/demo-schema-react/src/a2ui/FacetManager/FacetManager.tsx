import {createComponentImplementation} from '@a2ui/react';
import {renderChildList} from '../child-list.js';

import {FacetManagerPropsSchema} from '@coveo/thermidor-schema/zod3';
import styles from './FacetManager.module.css';

/**
 * A2-UI component for the `facet-manager` container.
 *
 * Mounts its ordered facet children first-to-last. The generic binder resolves the `children`
 * `ChildList` (a `string[]` of ids passed through untouched) from `FacetManagerPropsSchema`; each
 * id is mounted by name via `buildChild(id)` — no positional read.
 */
export const FacetManager = createComponentImplementation(
  {
    name: 'FacetManager',
    schema: FacetManagerPropsSchema,
  },
  ({props, buildChild}) => {
    const childIds = props.children ?? [];

    return (
      <div className={styles.container} data-testid="facet-manager">
        {renderChildList(childIds, buildChild, (child) => (
          <div>{child}</div>
        ))}
      </div>
    );
  }
);
