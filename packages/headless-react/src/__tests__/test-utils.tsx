import {act, type RenderResult, render} from '@testing-library/react';
import type {PropsWithChildren, ReactElement} from 'react';

interface ProviderWrapperOptions {
  controllers?: unknown;
  engine?: unknown;
  // oxlint-disable-next-line @typescript-eslint/no-explicit-any -- Provider types are complex and vary
  provider?: React.ComponentType<any>;
}

export function renderWithProvider(
  ui: ReactElement,
  options?: ProviderWrapperOptions
): RenderResult {
  return render(ui, {
    wrapper: createProviderWrapper(options),
  });
}

// Runs inside `act` so React applies any state update scheduled by a promise that resolves while waiting
// (e.g. the providers' hydration `setState`). Without it, React schedules the render with `setImmediate`,
// and Node does not guarantee that it runs before the `setTimeout(0)` used here.
export const waitForAsyncUpdates = async () => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 0));
    await new Promise<void>((resolve) => queueMicrotask(resolve));
  });
};

function createProviderWrapper(options?: ProviderWrapperOptions) {
  return function ProviderWrapper({children}: PropsWithChildren) {
    return options?.provider ? (
      <options.provider controllers={options?.controllers} engine={options?.engine}>
        {children}
      </options.provider>
    ) : (
      <> {children} </>
    );
  };
}
