import {createComponentImplementation} from '@a2ui/react';
import {renderChildList} from '../child-list.js';
import {SessionShellPropsSchema} from '@coveo/thermidor-schema/zod3';

/**
 * A2-UI component for the `SessionShell`, the root of the surface that lives for the whole
 * session. It mounts its `children`, such as the search box, in order.
 */
export const SessionShell = createComponentImplementation(
  {name: 'SessionShell', schema: SessionShellPropsSchema},
  ({props, buildChild}) => (
    <>
      {renderChildList(props.children, buildChild, (child) => (
        <div>{child}</div>
      ))}
    </>
  )
);
