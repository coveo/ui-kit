import {Fragment, type ReactNode} from 'react';
import type {ResolvedChildRef} from '@a2ui/web_core';

/**
 * Draws a resolved A2-UI ChildList in order: a static id is drawn as is, and a templated child
 * against its own item's path, keyed by that path since every templated child shares one id.
 */
export function renderChildList(
  children: readonly (string | ResolvedChildRef)[] | undefined,
  buildChild: (id: string, basePath?: string) => ReactNode,
  wrap: (child: ReactNode, index: number) => ReactNode = (child) => child
): ReactNode[] {
  return (children ?? []).map((child, index) =>
    typeof child === 'string' ? (
      <Fragment key={child}>{wrap(buildChild(child), index)}</Fragment>
    ) : (
      <Fragment key={child.basePath}>{wrap(buildChild(child.id, child.basePath), index)}</Fragment>
    )
  );
}
