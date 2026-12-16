import {memo, useCallback, type FC, type ReactNode} from 'react';
import {
  createComponentImplementation,
  useA2uiSurface,
  useNodeView,
  type NodeViewProps,
  type ReactCatalogComponent,
  type ReactComponentImplementation,
} from '@a2ui/react';
import type {
  ComponentApi,
  ComponentContext,
  InferredComponentApiSchemaType,
  ResolveA2uiProps,
  SurfaceModel,
} from '@a2ui/web_core';

type SurfaceAction = Parameters<ComponentContext['dispatchAction']>[0];

/** What a renderer built with {@link createSurfaceView} receives. */
export interface SurfaceViewProps<Props> {
  /** The node's props, with its bindings resolved against the surface's data model. */
  props: Props;
  buildChild: (id: string, basePath?: string) => ReactNode;
  /** Sends an action to the surface, as sent by this node. */
  dispatch: (action: SurfaceAction) => Promise<void>;
  /** The surface the node is drawn in; absent outside a surface. */
  surface: SurfaceModel<ReactCatalogComponent> | undefined;
  componentId: string;
}

/**
 * Builds a catalog component that the surface draws through its `view({node, buildChild})`: the
 * renderer gets the node's resolved props from `useNodeView`, its surface from `useA2uiSurface`,
 * and a `dispatch` that sends an action as the node, as `ComponentContext.dispatchAction` did.
 *
 * A surface always draws it through `view`. Its deprecated `render` draws the same renderer from a
 * `ComponentContext`, only for `DataChild`, which has no node to hand a `view`.
 */
export function createSurfaceView<Api extends ComponentApi>(
  api: Api,
  Renderer: FC<SurfaceViewProps<ResolveA2uiProps<InferredComponentApiSchemaType<Api>>>>
): ReactComponentImplementation {
  type Props = ResolveA2uiProps<InferredComponentApiSchemaType<Api>>;
  const MemoizedRenderer = memo(Renderer);
  MemoizedRenderer.displayName = api.name;
  const View: FC<NodeViewProps> = ({node, buildChild}) => {
    const {viewProps, viewBuildChild} = useNodeView(node, buildChild);
    const surface = useA2uiSurface();
    const {componentId} = node;
    const dispatch = useCallback(
      (action: SurfaceAction) =>
        surface ? surface.dispatchAction(action, componentId) : Promise.resolve(),
      [surface, componentId]
    );
    return (
      <MemoizedRenderer
        props={viewProps as Props}
        buildChild={viewBuildChild}
        dispatch={dispatch}
        surface={surface}
        componentId={componentId}
      />
    );
  };
  View.displayName = `${api.name}.view`;
  const {render} = createComponentImplementation(api, ({props, buildChild, context}) => (
    <MemoizedRenderer
      props={props}
      buildChild={buildChild}
      dispatch={(action) => context.dispatchAction(action)}
      surface={context.dataContext.surface as SurfaceModel<ReactCatalogComponent> | undefined}
      componentId={context.componentModel.id}
    />
  ));
  return {...api, render, view: View};
}
