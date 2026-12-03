import type {Action, Middleware, PayloadAction} from '@reduxjs/toolkit';

function createDeferredPromise<T>(): {
  promise: Promise<T>;
  resolve(value: T): void;
  reject(error: unknown): void;
} {
  let resolve: null | ((value: T) => void) = null;
  let reject: null | ((error: unknown) => void) = null;
  const promise = new Promise<T>((_resolve, _reject) => {
    resolve = _resolve;
    reject = _reject;
  });
  return {promise, resolve: resolve!, reject: reject!};
}

export function createWaitForActionMiddleware<TAction extends Action>(
  isDesiredAction: (action: unknown) => action is TAction
): {promise: Promise<TAction>; middleware: Middleware} {
  const {promise, resolve} = createDeferredPromise<TAction>();

  const middleware: Middleware = () => (next) => (action) => {
    next(action);
    if (isDesiredAction(action)) {
      resolve(action);
    }
  };

  return {promise, middleware};
}

interface RecommendationActionArgument {
  slotId: string;
}

function isRecommendationActionPayload<P = void, T extends string = string>(
  action: unknown
): action is PayloadAction<P, T, {arg: RecommendationActionArgument}> {
  if (action === null || action === undefined) {
    return false;
  }

  if (typeof action === 'object' && 'meta' in action) {
    return (
      (action as PayloadAction<P, T, {arg: RecommendationActionArgument}>).meta?.arg?.slotId !==
      undefined
    );
  }

  return false;
}

export function createWaitForActionMiddlewareForRecommendation<TAction extends Action>(
  isDesiredAction: (action: unknown) => action is TAction,
  memo: Set<string>
): {promise: Promise<TAction>; middleware: Middleware} {
  const {promise, resolve} = createDeferredPromise<TAction>();
  let hasBeenResolved = false;
  const hasSlotBeenProcessed = (slotId: string) => memo.has(slotId);

  const middleware: Middleware = () => (next) => (action) => {
    next(action);

    if (
      isDesiredAction(action) &&
      !hasBeenResolved &&
      isRecommendationActionPayload(action) &&
      !hasSlotBeenProcessed(action.meta.arg.slotId)
    ) {
      hasBeenResolved = true;
      memo.add(action.meta.arg.slotId);
      resolve(action);
    }
  };

  return {promise, middleware};
}
