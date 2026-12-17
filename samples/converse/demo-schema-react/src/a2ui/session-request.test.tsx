import {act, render, renderHook} from '@testing-library/react';
import type {ReactNode} from 'react';
import {describe, expect, it, vi} from 'vitest';
import type {ActionError, SessionRequest, SessionSnapshot} from '@coveo/converse';
import {
  hasFailed,
  isBlocking,
  isConcurrentInFlight,
  SessionRequestProvider,
  submitQuery,
  useActionError,
  useComponentActionError,
  useDispatchOutcome,
  useLatestWhenFree,
  type QuerySubmitter,
  type SurfaceAction,
  type SessionRequestSource,
} from './session-request.js';
import {requestSnapshot} from '../test/fake-session-requests.js';

function fakeSession(concurrent: readonly SurfaceAction[] = []) {
  const listeners = new Set<() => void>();
  let snapshot = requestSnapshot(undefined);
  const session = {
    getSnapshot: () => snapshot,
    isConcurrent: ({surfaceId, name}: SurfaceAction) =>
      concurrent.some((action) => action.surfaceId === surfaceId && action.name === name),
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    dispatchAction: vi.fn(async () => {}),
  };
  const setRequest = (next: SessionRequest | undefined, actionError?: ActionError) => {
    snapshot = requestSnapshot(next, actionError);
    for (const listener of [...listeners]) {
      listener();
    }
  };
  return {session: session as SessionRequestSource & QuerySubmitter, setRequest};
}

const SHELL_ACTION: SessionRequest = {
  kind: 'action',
  component: 'QuerySuggestions',
  name: 'removeRecentQuery',
  surfaceId: 'shell',
  sourceComponentId: 'query_suggestions',
};

function withSession(session: SessionRequestSource) {
  return ({children}: {children: ReactNode}) => (
    <SessionRequestProvider value={session}>{children}</SessionRequestProvider>
  );
}

describe('isBlocking', () => {
  it('keeps the surfaces usable while a facet is searched', () => {
    expect(isBlocking({...SHELL_ACTION, component: 'RegularFacet', name: 'search'})).toBe(false);
    expect(isBlocking({...SHELL_ACTION, component: 'NextActionsBar'})).toBe(true);
    expect(isBlocking({kind: 'initialize'})).toBe(true);
  });

  it('keeps the surfaces usable while an analytics action is sent as an ordinary one', () => {
    const click: SessionRequest = {
      kind: 'action',
      component: 'ProductList',
      name: 'productClick',
      surfaceId: 'results',
      sourceComponentId: 'product_list',
    };
    expect(isBlocking(click)).toBe(false);
    expect(isBlocking({...click, name: 'updateCart'})).toBe(false);
    expect(isBlocking({...click, component: 'ComparisonTable', name: 'documentClick'})).toBe(false);
    expect(isBlocking({...click, name: 'selectProducts'})).toBe(true);
  });

  it('keeps the surfaces usable while recent queries are removed or cleared', () => {
    expect(isBlocking({...SHELL_ACTION, name: 'removeRecentQuery'})).toBe(false);
    expect(isBlocking({...SHELL_ACTION, name: 'clearRecentQueries'})).toBe(false);
  });
});

describe('isConcurrentInFlight and hasFailed', () => {
  const suggestions = {
    surfaceId: 'shell',
    sourceComponentId: 'query_suggestions',
    name: 'fetchSuggestions',
  };
  const listed = {component: 'QuerySuggestions', ...suggestions};

  it('reads whether the node action is listed among the concurrent requests', () => {
    const snapshot = {...requestSnapshot(undefined), concurrentRequests: [listed]};

    expect(isConcurrentInFlight(snapshot, suggestions)).toBe(true);
    expect(isConcurrentInFlight(snapshot, {...suggestions, sourceComponentId: 'other'})).toBe(
      false
    );
    expect(isConcurrentInFlight(requestSnapshot(undefined), suggestions)).toBe(false);
  });

  it("reads a concurrent dispatch's failure from concurrentFailures only", () => {
    const failure = {...listed, message: 'Refused'};
    const concurrentFailure = {...requestSnapshot(undefined), concurrentFailures: [failure]};

    expect(hasFailed(concurrentFailure, suggestions)).toBe(true);
    expect(hasFailed(concurrentFailure, {...suggestions, sourceComponentId: 'other'})).toBe(false);
    expect(hasFailed(requestSnapshot(undefined, failure), suggestions)).toBe(false);
  });
});

function withActionError<T>(actionError: ActionError, hook: () => T): T {
  const source: SessionRequestSource = {
    getSnapshot: () => ({...requestSnapshot(undefined), actionError}),
    subscribe: () => () => {},
  };
  const wrapper = ({children}: {children: ReactNode}) => (
    <SessionRequestProvider value={source}>{children}</SessionRequestProvider>
  );
  return renderHook(hook, {wrapper}).result.current;
}

const failedPageChange: ActionError = {
  message: 'Bad gateway',
  component: 'Pagination',
  name: 'selectPage',
  surfaceId: 'results',
  sourceComponentId: 'pagination',
};

const failedRecentQueryEdit: ActionError = {
  message: 'Bad gateway',
  component: 'QuerySuggestions',
  name: 'removeRecentQuery',
  surfaceId: 'shell',
  sourceComponentId: 'query_suggestions',
};

describe('useActionError', () => {
  const actionErrorOn = (surfaceId: string, actionError: ActionError) =>
    withActionError(actionError, () => useActionError(surfaceId));

  it('reports the failure of an action from the block', () => {
    expect(actionErrorOn('results', failedPageChange)).toBe('Bad gateway');
    expect(actionErrorOn('another-block', failedPageChange)).toBeUndefined();
  });

  it('does not report a failed recent-query edit', () => {
    expect(actionErrorOn('shell', failedRecentQueryEdit)).toBeUndefined();
  });

  it('does not report a failed analytics action', () => {
    const failedClick: ActionError = {
      message: 'Bad gateway',
      component: 'ProductResearchCard',
      name: 'documentClick',
      surfaceId: 'answer',
      sourceComponentId: 'root',
    };
    expect(actionErrorOn('answer', failedClick)).toBeUndefined();
  });
});

describe('useComponentActionError', () => {
  const actionErrorAt = (surfaceId: string, componentId: string, actionError: ActionError) =>
    withActionError(actionError, () => useComponentActionError(surfaceId, componentId));

  it('reports the failure of an action from the component', () => {
    expect(actionErrorAt('results', 'pagination', failedPageChange)).toBe('Bad gateway');
  });

  it('does not report it for another component, or for the same id in another block', () => {
    expect(actionErrorAt('results', 'sort', failedPageChange)).toBeUndefined();
    expect(actionErrorAt('another-block', 'pagination', failedPageChange)).toBeUndefined();
  });

  it('does not report a failed recent-query edit', () => {
    expect(actionErrorAt('shell', 'query_suggestions', failedRecentQueryEdit)).toBeUndefined();
  });
});

describe('useLatestWhenFree', () => {
  function mount(initial: string) {
    const {session, setRequest} = fakeSession();
    const send = vi.fn();
    function Consumer({value}: {value: string}) {
      useLatestWhenFree(value, send);
      return null;
    }
    const view = render(
      <SessionRequestProvider value={session}>
        <Consumer value={initial} />
      </SessionRequestProvider>
    );
    return {
      send,
      setRequest: (request: SessionRequest | undefined) => act(() => setRequest(request)),
      change: (value: string) =>
        view.rerender(
          <SessionRequestProvider value={session}>
            <Consumer value={value} />
          </SessionRequestProvider>
        ),
      unmount: view.unmount,
    };
  }

  it('sends the value at once when the session is free', () => {
    const view = mount('surf');

    expect(view.send.mock.calls).toEqual([['surf']]);
  });

  it('holds values back while the session is busy, then sends only the latest', () => {
    const view = mount('');
    view.setRequest({kind: 'prompt', turnId: 'turn'});

    view.change('k');
    view.change('ka');
    view.change('kay');
    expect(view.send).not.toHaveBeenCalled();

    view.setRequest(undefined);
    expect(view.send.mock.calls).toEqual([['kay']]);
  });

  it('does not send the value last sent again', () => {
    const view = mount('surf');
    view.setRequest({kind: 'prompt', turnId: 'turn'});
    view.setRequest(undefined);
    view.change('surf');

    expect(view.send.mock.calls).toEqual([['surf']]);
  });

  it('sends a repeated value again once a falsy value came in between', () => {
    const view = mount('surf');
    view.change('');
    view.change('surf');

    expect(view.send.mock.calls).toEqual([['surf'], ['surf']]);
  });

  it('never sends a falsy value', () => {
    const view = mount('');
    view.change('');

    expect(view.send).not.toHaveBeenCalled();
  });

  it('sends nothing once unmounted', () => {
    const view = mount('');
    view.setRequest({kind: 'prompt', turnId: 'turn'});
    view.change('surf');
    view.unmount();

    view.setRequest(undefined);

    expect(view.send).not.toHaveBeenCalled();
  });
});

describe('submitQuery', () => {
  it('sends the prompt at once when the session is free', async () => {
    const {session} = fakeSession();

    await submitQuery(session, 'kayaks');

    expect(session.dispatchAction).toHaveBeenCalledWith({
      name: 'submitPrompt',
      payload: {prompt: 'kayaks'},
    });
  });

  it('waits for a facet search in flight, then sends the prompt', async () => {
    const {session, setRequest} = fakeSession();
    setRequest({...SHELL_ACTION, component: 'RegularFacet', name: 'search'});

    const submitted = submitQuery(session, 'kayaks');
    await Promise.resolve();

    expect(session.dispatchAction).not.toHaveBeenCalled();

    setRequest(undefined);
    await submitted;

    expect(session.dispatchAction).toHaveBeenCalledWith({
      name: 'submitPrompt',
      payload: {prompt: 'kayaks'},
    });
  });
});

describe('useDispatchOutcome', () => {
  const suggestions = {
    surfaceId: 'shell',
    sourceComponentId: 'query_suggestions',
    name: 'fetchSuggestions',
  };

  const listed = {component: 'QuerySuggestions', ...suggestions};

  function outcomeOf(snapshot: Partial<SessionSnapshot>) {
    const {session} = fakeSession([suggestions]);
    const {result} = renderHook(() => useDispatchOutcome(), {wrapper: withSession(session)});
    session.getSnapshot = () => ({...requestSnapshot(undefined), ...snapshot});
    return result.current(suggestions, () => {});
  }

  it('reads a dispatch as superseded while a later one is in flight', async () => {
    await expect(outcomeOf({concurrentRequests: [listed]})).resolves.toBe('superseded');
  });

  it('reads a dispatch as failed when concurrentFailures lists it, and as applied otherwise', async () => {
    await expect(outcomeOf({concurrentFailures: [{...listed, message: 'Boom'}]})).resolves.toBe(
      'failed'
    );
    await expect(outcomeOf({actionError: {...listed, message: 'Boom'}})).resolves.toBe('applied');
  });

  it('sends nothing once the session no longer announces the action', async () => {
    const {session} = fakeSession();
    const {result} = renderHook(() => useDispatchOutcome(), {wrapper: withSession(session)});
    const dispatch = vi.fn();

    await expect(result.current(suggestions, dispatch)).resolves.toBe('skipped');
    expect(dispatch).not.toHaveBeenCalled();
  });
});
