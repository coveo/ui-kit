import {memo, useCallback, type FC, type ReactNode} from 'react';
import {
  createComponentImplementation,
  useA2uiSurface,
  useNodeView,
  type NodeViewProps,
  type ReactA2uiComponentProps,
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

/** Drawn around a renderer, with the id of the node it draws. */
export type SurfaceViewFrame = FC<{componentId: string; children: ReactNode}>;

/** A catalog component built with {@link createSurfaceView}. */
export interface SurfaceViewImplementation extends ReactComponentImplementation {
  /** The same component, with its renderer drawn inside `Frame`, through `view` and `render`. */
  framed(Frame: SurfaceViewFrame): SurfaceViewImplementation;
}

const NO_FRAME: SurfaceViewFrame = ({children}) => children;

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
  Renderer: FC<SurfaceViewProps<ResolveA2uiProps<InferredComponentApiSchemaType<Api>>>>,
  Frame: SurfaceViewFrame = NO_FRAME
): SurfaceViewImplementation {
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
      <Frame componentId={componentId}>
        <MemoizedRenderer
          props={viewProps as Props}
          buildChild={viewBuildChild}
          dispatch={dispatch}
          surface={surface}
          componentId={componentId}
        />
      </Frame>
    );
  };
  View.displayName = `${api.name}.view`;

  const RenderFromContext: FC<ReactA2uiComponentProps<Props>> = ({props, buildChild, context}) => {
    const dispatch = useCallback(
      (action: SurfaceAction) => context.dispatchAction(action),
      [context]
    );
    const componentId = context.componentModel.id;
    return (
      <Frame componentId={componentId}>
        <MemoizedRenderer
          props={props}
          buildChild={buildChild}
          dispatch={dispatch}
          surface={context.dataContext.surface as SurfaceModel<ReactCatalogComponent> | undefined}
          componentId={componentId}
        />
      </Frame>
    );
  };
  const {render} = createComponentImplementation(api, RenderFromContext);

  return {
    ...api,
    render,
    view: View,
    framed: (OuterFrame) => createSurfaceView(api, Renderer, OuterFrame),
  };
}
