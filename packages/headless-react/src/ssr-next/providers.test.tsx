import {render, waitFor} from '@testing-library/react';
import {Component, type PropsWithChildren} from 'react';
import {afterEach, beforeEach, describe, expect, it, vi} from 'vitest';
import {createMockNavigatorContextProvider} from '../__tests__/mock-navigator-context-provider.js';
import {defineMockSearchController} from '../__tests__/mock-ssr-controller-definitions.js';
import {waitForAsyncUpdates} from '../__tests__/test-utils.js';
import {buildProviderWithDefinition} from './index.js';
import {defineSearchEngine} from './search-engine.js';
import {buildTestSearchEngineConfiguration} from '../__tests__/sample-engine-configuration.js';

class ErrorBoundary extends Component<
  PropsWithChildren<{onError: (error: unknown) => void}>,
  {failed: boolean}
> {
  state = {failed: false};

  static getDerivedStateFromError() {
    return {failed: true};
  }

  componentDidCatch(error: unknown) {
    this.props.onError(error);
  }

  render() {
    return this.state.failed ? <div>failed</div> : this.props.children;
  }
}

describe('buildProviderWithDefinition', () => {
  const navigatorContext = createMockNavigatorContextProvider()();
  const engineDefinition = defineSearchEngine({
    configuration: buildTestSearchEngineConfiguration(),
    controllers: {searchBox: defineMockSearchController()},
  });
  const {useEngine, useHydration} = engineDefinition;

  let hydrateStaticState: ReturnType<typeof vi.fn>;
  let definition: typeof engineDefinition.searchEngineDefinition;

  const buildStaticState = () =>
    ({
      searchActions: [],
      controllers: {
        searchBox: {state: {value: 'static query'}},
        parameterManager: {state: {parameters: {}}},
      },
      navigatorContext,
      accessToken: 'per-request-token',
    }) as unknown as Parameters<typeof definition.hydrateStaticState>[0];

  const hydratedState = () => ({
    engine: {id: 'hydrated'},
    controllers: {
      searchBox: {state: {value: 'hydrated query'}, subscribe: vi.fn(() => vi.fn())},
      parameterManager: {state: {parameters: {}}, subscribe: vi.fn(() => vi.fn())},
    },
  });

  function Status() {
    const engine = useEngine() as {id?: string} | undefined;
    const hydration = useHydration();
    return (
      <div data-testid="status">
        {hydration.status}:{engine?.id ?? 'none'}
      </div>
    );
  }

  beforeEach(() => {
    hydrateStaticState = vi.fn().mockResolvedValue(hydratedState());
    definition = {
      ...engineDefinition.searchEngineDefinition,
      hydrateStaticState:
        hydrateStaticState as unknown as typeof engineDefinition.searchEngineDefinition.hydrateStaticState,
    };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should hydrate with the static state as is', async () => {
    const Provider = buildProviderWithDefinition(definition);
    const staticState = buildStaticState();

    render(
      <Provider staticState={staticState}>
        <Status />
      </Provider>
    );
    await waitForAsyncUpdates();

    expect(hydrateStaticState).toHaveBeenCalledWith(staticState);
  });

  it('should render the static state, then the hydrated engine', async () => {
    const Provider = buildProviderWithDefinition(definition);

    const {getByTestId} = render(
      <Provider staticState={buildStaticState()}>
        <Status />
      </Provider>
    );

    expect(getByTestId('status').textContent).toBe('static:none');

    await waitForAsyncUpdates();

    expect(getByTestId('status').textContent).toBe('hydrated:hydrated');
  });

  it('should rethrow a hydration failure during render so that an error boundary reports it', async () => {
    const failure = new Error('hydration failed');
    hydrateStaticState.mockRejectedValue(failure);
    const onError = vi.fn();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const Provider = buildProviderWithDefinition(definition);

    render(
      <ErrorBoundary onError={onError}>
        <Provider staticState={buildStaticState()}>
          <Status />
        </Provider>
      </ErrorBoundary>
    );
    await waitForAsyncUpdates();

    expect(onError).toHaveBeenCalledWith(failure);
  });

  it('should keep rendering the static state and report the error when onHydrationError handles it', async () => {
    const failure = new Error('hydration failed');
    hydrateStaticState.mockRejectedValue(failure);
    const onHydrationError = vi.fn();
    const Provider = buildProviderWithDefinition(definition);

    const {getByTestId} = render(
      <Provider staticState={buildStaticState()} onHydrationError={onHydrationError}>
        <Status />
      </Provider>
    );

    await waitFor(() => expect(onHydrationError).toHaveBeenCalledWith(failure));
    expect(getByTestId('status').textContent).toBe('error:none');
  });

  it('should report a hydration failure whose reason is undefined', async () => {
    hydrateStaticState.mockRejectedValue(undefined);
    const onHydrationError = vi.fn();
    const Provider = buildProviderWithDefinition(definition);

    const {getByTestId} = render(
      <Provider staticState={buildStaticState()} onHydrationError={onHydrationError}>
        <Status />
      </Provider>
    );

    await waitFor(() => expect(onHydrationError).toHaveBeenCalledWith(undefined));
    expect(getByTestId('status').textContent).toBe('error:none');
  });

  it('should report a hydration failure once, even when the callback changes on every render', async () => {
    hydrateStaticState.mockRejectedValue(new Error('hydration failed'));
    const staticState = buildStaticState();
    const onHydrationError = vi.fn();
    const Provider = buildProviderWithDefinition(definition);

    const {rerender} = render(
      <Provider staticState={staticState} onHydrationError={(error) => onHydrationError(error)}>
        <Status />
      </Provider>
    );
    await waitFor(() => expect(onHydrationError).toHaveBeenCalledOnce());

    rerender(
      <Provider staticState={staticState} onHydrationError={(error) => onHydrationError(error)}>
        <Status />
      </Provider>
    );
    await waitForAsyncUpdates();

    expect(onHydrationError).toHaveBeenCalledOnce();
  });

  it('should clear the hydration error once a newer static state hydrates', async () => {
    hydrateStaticState.mockRejectedValueOnce(new Error('hydration failed'));
    const onHydrationError = vi.fn();
    const Provider = buildProviderWithDefinition(definition);

    const {getByTestId, rerender} = render(
      <Provider staticState={buildStaticState()} onHydrationError={onHydrationError}>
        <Status />
      </Provider>
    );
    await waitFor(() => expect(getByTestId('status').textContent).toBe('error:none'));

    rerender(
      <Provider staticState={buildStaticState()} onHydrationError={onHydrationError}>
        <Status />
      </Provider>
    );
    await waitForAsyncUpdates();

    expect(getByTestId('status').textContent).toBe('hydrated:hydrated');
  });

  it('should clear the hydration error of a static state that hydrates when it comes back', async () => {
    hydrateStaticState.mockRejectedValueOnce(new Error('hydration failed'));
    const onHydrationError = vi.fn();
    const Provider = buildProviderWithDefinition(definition);
    const staticState = buildStaticState();

    const {getByTestId, rerender} = render(
      <Provider staticState={staticState} onHydrationError={onHydrationError}>
        <Status />
      </Provider>
    );
    await waitFor(() => expect(getByTestId('status').textContent).toBe('error:none'));

    rerender(
      <Provider staticState={buildStaticState()} onHydrationError={onHydrationError}>
        <Status />
      </Provider>
    );
    await waitForAsyncUpdates();

    rerender(
      <Provider staticState={staticState} onHydrationError={onHydrationError}>
        <Status />
      </Provider>
    );
    await waitForAsyncUpdates();

    expect(getByTestId('status').textContent).toBe('hydrated:hydrated');
  });

  it('should drop the previous engine when a newer static state fails to hydrate', async () => {
    const onHydrationError = vi.fn();
    const Provider = buildProviderWithDefinition(definition);

    const {getByTestId, rerender} = render(
      <Provider staticState={buildStaticState()} onHydrationError={onHydrationError}>
        <Status />
      </Provider>
    );
    await waitFor(() => expect(getByTestId('status').textContent).toBe('hydrated:hydrated'));

    hydrateStaticState.mockRejectedValueOnce(new Error('hydration failed'));
    rerender(
      <Provider staticState={buildStaticState()} onHydrationError={onHydrationError}>
        <Status />
      </Provider>
    );
    await waitFor(() => expect(onHydrationError).toHaveBeenCalledOnce());

    expect(getByTestId('status').textContent).toBe('error:none');
  });

  it('should render a newer static state as static until it hydrates', async () => {
    const Provider = buildProviderWithDefinition(definition);

    const {getByTestId, rerender} = render(
      <Provider staticState={buildStaticState()}>
        <Status />
      </Provider>
    );
    await waitFor(() => expect(getByTestId('status').textContent).toBe('hydrated:hydrated'));

    hydrateStaticState.mockReturnValueOnce(new Promise(() => {}));
    rerender(
      <Provider staticState={buildStaticState()}>
        <Status />
      </Provider>
    );
    await waitForAsyncUpdates();

    expect(getByTestId('status').textContent).toBe('static:none');
  });
});
