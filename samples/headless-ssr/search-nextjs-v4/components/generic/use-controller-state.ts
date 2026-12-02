'use client';

import type {Unsubscribe} from '@coveo/headless/ssr-next';
import {useEffect, useState} from 'react';

interface Subscribable<TState> {
  state: TState;
  subscribe(listener: () => void): Unsubscribe;
}

/**
 * Returns the state of a controller: its static state until the page is hydrated, then the state of the
 * live controller. When a new static state arrives, it is returned until its own controller is in.
 */
export function useControllerState<TState>(staticState: TState, controller?: Subscribable<TState>) {
  const [live, setLive] = useState<{controller: Subscribable<TState>; state: TState}>();

  useEffect(
    () => controller?.subscribe(() => setLive({controller, state: controller.state})),
    [controller]
  );

  return controller && live?.controller === controller ? live.state : staticState;
}
