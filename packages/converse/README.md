# Converse SDK

The Converse SDK, `@coveo/converse`, is a framework-agnostic client for the Coveo converse endpoint, which answers a shopper's prompts and UI actions with agent messages and [A2-UI](https://github.com/google/A2UI) components. It keeps the conversation as an observable session that any UI framework and any A2-UI 1.0 renderer can read.

It was published as `@coveo/thermidor` up to 0.13.0. To upgrade, replace `@coveo/thermidor` with `@coveo/converse`, and `@coveo/thermidor/private` with `@coveo/converse/private`.

## Status

The package is in public beta. It is published as `0.x`: breaking changes ship in minor releases (`0.14` to `0.15`), and patch releases stay compatible. Pin a minor range, such as `~0.14.0`, and read the [changelog](./CHANGELOG.md) before you upgrade.

## Install

```sh
npm i @coveo/converse zod
npm i --save-exact @coveo/converse-schema@1.0.0-beta.67
```

- `zod` is a peer dependency, in the range `3.25.76 || ^4`. `@coveo/converse-schema` declares its own `zod` peer range, so install a version both accept.
- `@coveo/converse-schema` provides the component contracts the session validates against, and the catalog ID the session sends. Its releases are published under the `beta` dist-tag.
- Install a `@coveo/converse-schema` version the endpoint serves, and pin it exactly: a `^` range on a beta release also accepts later ones. After a schema release, the endpoint refuses the new version until it serves it, and the request's error names the latest version it does serve.

## Getting started

Create a session and feed its renderer stream to your A2-UI renderer. The session opens itself, and the endpoint answers with the session's shell, such as its search box. Then submit the shopper's prompts as they come:

```typescript
import {createSession} from '@coveo/converse';
import {CONVERSE_CATALOG_ID, ComponentContractsSchema} from '@coveo/converse-schema';

const session = createSession({
  contracts: ComponentContractsSchema,
  catalogId: CONVERSE_CATALOG_ID,
  organizationId: 'my-org',
  accessToken: 'my-access-token',
  agentConfigurationId: '00000000-0000-0000-0000-000000000000',
  trackingId: 'my-tracking-id',
  navigatorContextProvider: () => ({
    clientId: 'my-client-id',
    location: window.location.href,
    referrer: document.referrer || null,
    userAgent: navigator.userAgent,
    language: 'en',
    country: 'US',
    currency: 'USD',
  }),
  commerceContextProvider: () => ({cart: []}),
});

let rendered = 0;
session.subscribe(() => {
  const {a2uiMessages} = session.getSnapshot();
  renderMessages(a2uiMessages.slice(rendered));
  rendered = a2uiMessages.length;
});

function submitPrompt(prompt: string) {
  void session.dispatchAction({name: 'submitPrompt', payload: {prompt}});
}
```

Call `submitPrompt` from your own UI, such as a search box's submit handler. A prompt dispatched in the same task as `createSession` would open the session in place of `initialize`, and the shell wouldn't arrive.

`renderMessages` stands for your A2-UI 1.0 renderer. `session.dispatchAction` is also its action handler. With `@a2ui/web_core`'s `MessageProcessor`, which `@a2ui/react` renders from, it needs no adapter. `catalogs` are your renderer's component catalogs, which map each A2-UI component to the code that draws it:

```typescript
const processor = new MessageProcessor(catalogs, session.dispatchAction, {version: '1.0'});
```

Register your renderer's catalog under the same ID as `catalogId`: the endpoint writes it on every surface.

`subscribe` and `getSnapshot` don't rely on `this`, so you can pass them by reference to any store that compares snapshots by reference, such as React's `useSyncExternalStore(session.subscribe, session.getSnapshot)`. The package itself depends on no framework.

## Configuration

### The converse endpoint

A session talks to one Coveo endpoint. The endpoint receives each prompt or UI action with the session's context, routes it to an agent, and streams the answer back as server-sent events: agent messages, tool calls and A2-UI messages. It also keeps the conversation on its side, under a session id and token that the session sends with every request.

By default, the session sends every request to `https://<organizationId>.org<environment>.coveo.com/api/preview/organizations/<organizationId>/converse`, where `<environment>` is empty in production, the default, and `dev`, `stg` or `hipaa` when `environment` names one of them. The converse API has no consumers on HIPAA yet. This is a preview API path, and it can change during the beta. Set `endpoint` to send requests elsewhere, such as through your own proxy: the session uses it as is, and ignores `environment`.

### Options

| Option                      | Required | Description                                                                                                                                                                                                                                                                |
| --------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `contracts`                 | Yes      | The component contracts, such as `ComponentContractsSchema` from `@coveo/converse-schema`. See [Validation](#validation).                                                                                                                                                  |
| `organizationId`            | Yes      | The ID of your Coveo organization. The default endpoint URL is derived from it.                                                                                                                                                                                            |
| `accessToken`               | Yes      | The token that authenticates every request, sent as a bearer token. The session reads it once, when it is created.                                                                                                                                                         |
| `renewAccessToken`          | No       | Returns a new token for the same caller. The session renews a token any request gets a `401` or `419` for, then resends it, and a JWT about to expire before a request, but not before a log-only or page action.                                                          |
| `agentConfigurationId`      | Yes      | The ID of the agent configuration, in your organization, that answers the session. Sent with every request. `createSession` throws when it is blank.                                                                                                                       |
| `trackingId`                | Yes      | The tracking ID of your site or storefront in your organization. Sent with every request. `createSession` throws when it is blank.                                                                                                                                         |
| `navigatorContextProvider`  | Yes      | Returns the browser context: `clientId`, `location`, `referrer`, `userAgent`, the `language`, `country` and `currency` of the experience, which must not be blank, and the optional [`capture`](#consent) consent.                                                         |
| `catalogId`                 | Yes      | The catalog ID your contract package exports, such as `CONVERSE_CATALOG_ID`. Sent with every request. `createSession` throws when it is blank. The endpoint refuses one it doesn't serve with a `400`.                                                                     |
| `commerceContextProvider`   | No       | Returns the commerce context: the shopper's `cart`, and optional `pinnedProducts`, `source` and `custom` values. Without it, requests carry an empty context the endpoint can tell from an empty cart.                                                                     |
| `environment`               | No       | The Coveo environment of your organization: `prod`, `dev`, `stg` or `hipaa`. Defaults to `prod`. Picks the host of the default endpoint URL (the converse API has no consumers on `hipaa` yet); ignored when `endpoint` is set. `createSession` throws on any other value. |
| `endpoint`                  | No       | The full URL to send requests to, instead of the default endpoint URL. Overrides `environment`.                                                                                                                                                                            |
| `initialize`                | No       | Whether the session opens itself with `initialize`. Defaults to `true`. See [Opening the session](#opening-the-session).                                                                                                                                                   |
| `sessionId`, `sessionToken` | No       | The keys of a session to continue. See [Opening the session](#opening-the-session).                                                                                                                                                                                        |
| `sessionToRestore`          | No       | A session returned by `serialize()`, to restore. Can't be combined with `sessionId`. See [Serialization](#serialization).                                                                                                                                                  |

The access token, `agentConfigurationId` and `trackingId` come from your Coveo organization. See the Coveo documentation for how to get them.

The context providers are synchronous. The session calls them before every request and never serializes what they return. A request it sends again after renewing the access token, and a concurrent action that waited for a renewal, keep the context they were built with, except that consent withdrawn meanwhile removes the shopper's identifiers.

### Consent

The navigator context's optional `capture` is the shopper's consent to analytics. The session sends it with every request, log-only actions included, as `context.capture`. For a request that carries `false`, the endpoint sends no analytics event for the shopper's interactions; it still records the turn for usage, without the shopper's identifiers. The session sends `false` whenever `clientId` is blank, whatever the app provides, since the endpoint rejects a request that captures without a client id; otherwise it sends the app's value, or `true` when the app provides none. A request that carries `false` has no `clientId`, and a `null` `referrer` and `userAgent`; it keeps the page URL, which the endpoint requires. A change applies from the next request.

## The session

`createSession(config)` returns a `Session`:

| Member                    | Purpose                                                                                                                                                       |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `contracts`               | The contracts the session validates against.                                                                                                                  |
| `turns`                   | The turns of the conversation, oldest first. See [Turns](#turns).                                                                                             |
| `sessionId`               | The session id the requests carry, once there is one.                                                                                                         |
| `sessionToken`            | The session token the requests carry, once there is one.                                                                                                      |
| `initialization`          | The run of the `initialize` action that opened the session, or `undefined`. See [Opening the session](#opening-the-session).                                  |
| `surfaces`                | Every live surface, in creation order. See [Surfaces and the renderer stream](#surfaces-and-the-renderer-stream).                                             |
| `a2uiMessages`            | The renderer stream: the A2-UI 1.0 messages of every run, as the endpoint sent them. It only grows.                                                           |
| `state`                   | The validated data model of every live surface, keyed by surface id.                                                                                          |
| `request`                 | The request being sent, or `undefined` when idle. See [One request at a time](#one-request-at-a-time).                                                        |
| `actionError`             | The last component action that failed, or `undefined`. See [Failed actions](#failed-actions).                                                                 |
| `concurrentRequests`      | The concurrent actions awaiting their answer. See [Concurrent and cached actions](#concurrent-and-cached-actions).                                            |
| `concurrentFailures`      | The concurrent actions whose latest dispatch failed. See [Concurrent and cached actions](#concurrent-and-cached-actions).                                     |
| `subscribe(listener)`     | Calls `listener` after each change to the session. Returns a function that removes it.                                                                        |
| `getSnapshot()`           | Returns the members from `turns` to `concurrentFailures`, except `sessionId` and `sessionToken`, as one immutable `SessionSnapshot`, replaced on each change. |
| `dispatchAction(message)` | Sends a prompt, a component action or a page action. It is also the renderer's action handler. See [Dispatching actions](#dispatching-actions).               |
| `isConcurrent(action)`    | Whether a dispatch of an action from a surface would be sent at once. See [Concurrent and cached actions](#concurrent-and-cached-actions).                    |
| `cancel()`                | Stops the request in flight, but no concurrent action.                                                                                                        |
| `retry(turnId)`           | Sends the input of the last turn again when that turn errored.                                                                                                |
| `retryInitialization()`   | Sends `initialize` again when `initialization.status` is `'error'`.                                                                                           |
| `serialize()`             | Returns the session as a versioned `SerializedSession`. See [Serialization](#serialization).                                                                  |

The concrete `contracts` type passed to `createSession` carries through to the `Session`, so the component and action types it declares stay typed.

## Opening the session

The session opens itself: `createSession` sends an `initialize` action a microtask after it returns, so a listener subscribed in the same task sees it start. The endpoint answers with the session's shell, such as its search box, as an ordinary surface.

- While `initialize` is in flight, `session.request` is `{kind: 'initialize'}`. Its run is recorded as `session.initialization` (`activities`, `status`, `error`, `reason`, `errorCode`, `httpStatus`), never as a turn.
- Unless `initialize` is `false`, `createSession` throws when the contracts don't declare `SessionShell`. `retryInitialization()` throws in that case too. Contracts that declare `SessionShell` open the session, whether or not `SessionShell` declares an `initialize` action.
- When the `initialize` the session sends itself fails with a network error or a `429`, `502`, `503` or `504`, the session retries it, up to 3 attempts within 5 seconds. One sent by `retryInitialization()` isn't retried. Either is sent once more, with these retries started over, when the endpoint rejects its access token and `renewAccessToken` renews it.
- Once it has failed, `initialization.status` is `'error'`. The first prompt still opens the session, and `retryInitialization()` sends `initialize` again.
- `cancel()` stops it like any request.
- A prompt or non-concurrent action dispatched in the same task as `createSession` opens the session instead of `initialize`. A concurrent action or a [page action](#page-actions) doesn't.
- With `initialize: false`, the session never sends it by itself, such as for tests or on a server that creates a session while rendering. The session keys then go out with the first prompt or action.

To continue a session later, store `session.sessionId` and `session.sessionToken`, then pass them back to `createSession` as `sessionId` and `sessionToken`. Its `initialize` carries them, so the shopper keeps the conversation and its context. If the session expired, the endpoint answers with a new session, and `session.sessionId` and `session.sessionToken` return the new keys. Only `initialize` recovers this way: with `initialize: false`, the first prompt or action fails instead, so create a session without the keys. A `sessionId` alone, which must be a UUID, opens a new session under that id.

## Dispatching actions

`session.dispatchAction` sends a prompt, a component action or a page action. Its promise resolves once the dispatch's own request ends, and never rejects, so it needs no `.catch`. A message that can't be sent is dropped with a warning in development, and nothing is sent: a component action with no `sourceComponentId`, one from a node that matches no component, or one whose payload fails validation.

### Submitting a prompt

A prompt typed outside A2-UI, such as in your own search box, is a `SubmitPromptAction`:

```typescript
await session.dispatchAction({name: 'submitPrompt', payload: {prompt: 'show me running shoes'}});
```

It opens a new streaming turn whose `input.prompt` records the prompt. It needs no rendered component, so it can open the first turn of a session.

### Component actions

A component action is the action an A2-UI 1.0 renderer reports, the `action` object of the renderer-to-agent message (`A2uiRendererAction`: `name`, `surfaceId`, `sourceComponentId`, `context`). Pass it to `session.dispatchAction` as is. The session finds the dispatching component among its live surfaces, whichever run created them, validates the payload against that component's contract, and sends the action.

The endpoint announces, with each surface, which of its actions open a turn and which are concurrent; you declare nothing.

- An action that opens a turn, such as a follow-up suggestion, opens a new streaming turn whose `input.action` records it, as a prompt does.
- A concurrent action is sent beside the current request. See [Concurrent and cached actions](#concurrent-and-cached-actions).
- Any other action only updates the surfaces. Its run is recorded with the latest turn, or with `session.initialization` before the first turn, and never changes their `status`.

An action announced as both turn-opening and concurrent is sent as concurrent.

### One request at a time

The session sends one request at a time, `initialize`, prompts, actions and retries alike, except for concurrent actions and [page actions](#page-actions). The endpoint refuses a second request for a session while it answers one. A dispatch made while a request is in flight is withheld: nothing is sent or queued, and its promise resolves at once with a warning in development. Dispatch it again once the session is free.

- `session.request` is the request in flight: `{kind: 'initialize'}`, `{kind: 'prompt', turnId}` or `{kind: 'action', component, name, surfaceId, sourceComponentId, turnId?}`, or `undefined` when idle. Read it, or watch it through `subscribe`, to disable the controls that would be withheld, or to keep the shopper's latest intent and dispatch it once `request` is `undefined`. `ComponentActionNames` gives, for your contracts, the list of action names of each component, keyed by component, so you can type such lists.
- After `cancel()`, `session.request` stays set until the request has unwound, a few microtasks later, so a dispatch made right away is withheld. Wait for `request` to become `undefined`. A cancelled action sets no `actionError`.
- A cancelled request may keep the session busy on the endpoint until its run ends. The next request then waits in [conflict retries](#concurrency-conflicts).
- A search box that dispatches `fetchSuggestions` as an ordinary action should debounce it, keep only the latest query while the session is busy, and dispatch it once `request` is `undefined`. To submit while a suggestion request is in flight, call `cancel()`, wait for `request` to become `undefined`, then dispatch `submitPrompt`. When `session.isConcurrent({surfaceId, name: 'fetchSuggestions'})` is `true`, dispatch each query at once instead.

### Concurrent and cached actions

The endpoint can answer some actions beside the conversation, such as instant products for a highlighted suggestion. It announces them per surface, optionally with how long their answers can be reused.

- `session.isConcurrent({surfaceId, name})` tells whether a dispatch of `name` from `surfaceId` would now be sent at once: the endpoint's latest announcement for that surface lists it, and the session has its token. When it is `false`, wait for `session.request` to be `undefined`, as for any action. A later announcement can change it, so read it again through `subscribe`.
- A concurrent action is sent at once, whatever request is in flight, and never sets `session.request`. A prompt or `cancel()` doesn't stop it. Its payload is validated as any action's. Dispatched before the session has its token, it is dropped.
- Each node and action name is a lane: only the latest dispatch is applied, and an older request of the lane still in flight is aborted, unless the action is cached.
- A cached action dispatched again with the same surface, node, action name, payload, `language`, `country` and `currency`, while its answer is younger than the announced lifetime, is answered from the cache and sends nothing. Other context changes, such as the page URL or the cart, don't reach a cached answer until it expires. Only answers that complete without error are cached. The cache holds the 100 most recently used answers, in memory only.
- Its answer may only update the data model of nodes the session already holds; anything else, such as a new surface, is dropped with a warning in development. Its writes reach `session.a2uiMessages` and `session.state`, but no run records them: a later recorded write to the same path replaces them, and `serialize()` leaves them out.
- It is sent once, never retried, unless the endpoint rejects its access token and `renewAccessToken` renews it. It sets no `actionError` and changes no turn.
- `session.concurrentRequests` lists the concurrent actions whose latest dispatch from their node awaits its answer (`component`, `name`, `surfaceId`, `sourceComponentId`). A dispatch answered from the cache is never listed.
- `session.concurrentFailures` lists those whose latest dispatch failed, with `message` and, when the endpoint sent them, `errorCode` and `httpStatus`. An entry stays until the node dispatches that action again.
- Once a concurrent dispatch's promise resolves, read its outcome from these lists: it **failed** when `concurrentFailures` lists its node's action, a later dispatch is **awaited** when `concurrentRequests` lists it, and its answer was **applied** otherwise. If the endpoint stops announcing the action as concurrent, its next dispatch is sent as the session's request, and its outcome follows `request` and `actionError` instead.

#### Log-only actions

Some actions only log, such as a product click: they change nothing the shopper sees. The producer announces them as concurrent actions with `"logOnly": true`; a `cache` beside it is ignored, even a malformed one:

```json
"metadata": {
  "concurrentActions": {"<surfaceId>": {"productClick": {"logOnly": true}}}
}
```

A renderer dispatches a log-only action as any other, then may navigate in the same event handler: the session has started the request before `dispatchAction` returns.

- Every dispatch is sent at once, whatever request is in flight, with `keepalive`, as Relay sends its events, so it survives navigation. A newer dispatch, a prompt, `cancel()` or a revoked announcement never aborts it.
- It is sent from any surface the session holds, the `readOnly` surfaces of a restored session included.
- Nothing from its answer is applied. It is listed in neither `concurrentRequests` nor `concurrentFailures`, and sets no `session.actionError`.
- It is withheld before the session has its token and when its payload is invalid, as any concurrent action. It is never retried, unless the endpoint rejects its access token and `renewAccessToken` renews it: a failure, including a request the browser refuses because its `keepalive` quota is full, is only a dev-only warning.
- The payload is sent as the renderer dispatched it, an `analyticsRef` included, which the session never reads.

### Page actions

The app's own pages, such as a product page, its cart or its checkout, report what the shopper does there with page actions: the actions of the contracts' `SessionShell` other than `initialize`, such as `productView`, `updateCart` and `purchase`. The endpoint doesn't accept page actions yet: until it does, each one fails, and only a development build warns.

Build one as `{event: {name, context}}`, typed with the schema's `SessionShellAction`, and pass it to `session.dispatchAction`:

```typescript
import type {SessionShellAction} from '@coveo/converse-schema';

const productView: SessionShellAction = {
  event: {
    name: 'productView',
    context: {productId: 'prod-hiking-boot-1', name: 'Waterproof Hiking Boot', price: 149.99},
  },
};
void session.dispatchAction(productView);
```

`dispatchAction` takes the page actions as `PageAction<typeof ComponentContractsSchema>`, a type it derives from your contracts. A page action typed with it, or written in the call, type-checks too, and `initialize`, a component's action or an `analyticsRef` doesn't. No page action type-checks on a `Session` typed with the structural `ContractsSchema` rather than your contracts.

- Its payload is validated against `SessionShell`'s contract before it is sent. An unknown name, `initialize`, which only the session sends, or an invalid payload is dropped with a warning in development. A page action never carries an `analyticsRef`: its payload rejects one.
- It is sent as a [log-only action](#log-only-actions) is, with no surface: at once, whatever request is in flight, with `keepalive`, and never aborted. Nothing from its answer is applied, it is listed nowhere, and a failure is only a warning in development, never retried, unless the endpoint rejects its access token and `renewAccessToken` renews it.
- It needs no announcement, surface or token, so a page can dispatch it as it loads: before `initialize` answers, after it failed, or with `initialize: false`. It carries the session's keys once the session has them, and the shopper's [consent](#consent) as any request does.
- It never opens or joins a turn. The endpoint counts every dispatch, so dispatch `purchase` once per order.

### Optimistic values

To show a gesture's expected value until the endpoint answers it, show that value until the dispatch's promise resolves, then show the endpoint's value. The gesture needs no rollback when it fails or is withheld. With React's `useOptimistic`, for example, a transition that awaits the dispatch lasts exactly that long:

```tsx
import {startTransition, useOptimistic} from 'react';
import type {A2uiRendererAction, Session} from '@coveo/converse';

function useOptimisticValue<T>(session: Session, endpointValue: T) {
  const [value, setOptimisticValue] = useOptimistic(endpointValue);
  const dispatch = (expectedValue: T, action: A2uiRendererAction) =>
    startTransition(async () => {
      setOptimisticValue(expectedValue);
      await session.dispatchAction(action);
    });
  return [value, dispatch] as const;
}
```

A withheld dispatch resolves at once, so its optimistic value disappears as soon as it shows. While `session.request` is set, disable the controls whose action would be withheld.

### Concurrency conflicts

When the endpoint is still busy with another request for the session, it rejects the new one with a `409` whose `errorCode` is `AGENT:ACTION_IN_FLIGHT`. The session sends the request again, reading the context providers again, after a backoff that starts at 250 ms and doubles up to 4 seconds, with jitter, while less than 30 seconds have passed since the first attempt. `session.request` stays set meanwhile, and `cancel()` stops the retries. Concurrent actions are never retried, and other rejections, such as a `429` or a `503`, aren't retried either, except for the `initialize` the session sends itself (see [Opening the session](#opening-the-session)). When the endpoint rejects a request's access token with a `401` or `419`, a concurrent action's included, and `renewAccessToken` renews it, the session sends the request once more, and these retries start over, with 30 seconds again.

If it gives up, a prompt's turn becomes `'error'`, an action that opens a turn fails its turn and sets `actionError`, and any other action sets `actionError`.

### Failed actions

`session.actionError` reports the last component action that failed (`message`, `errorCode?`, `httpStatus?`, `component`, `name`, `surfaceId`, `sourceComponentId`), so you can show the failure next to the block it came from. It is set when an action that opens no turn is rejected, streams `RUN_ERROR`, ends without a terminal event, or can't be built. An action that opens a turn fails its turn instead, and sets `actionError` only when it gives up on a conflict. Surface updates streamed before the failure stay.

`actionError` stays set until the session sends its next prompt or non-concurrent action, `retry` included. A concurrent action reports its failure in `concurrentFailures` instead.

## Turns

Each turn pairs one `input` with its streamed `response`:

```typescript
interface Turn {
  id: string;
  input: {prompt?: string; action?: TurnAction}; // the prompt, or the action that opened the turn
  response: TurnResponse;
  status: 'streaming' | 'complete' | 'error';
  error?: string; // set when status is 'error'
  reason?: 'cancelled' | 'failed'; // set when status is 'error'
  errorCode?: string; // the code of the endpoint's RUN_ERROR or rejection, when it sent one
  httpStatus?: number; // the HTTP status of a rejection before streaming
}

interface TurnResponse {
  activities: Activity[]; // the run's surface snapshots, the latest per message id
  surfaces: DiscoveredSurface[]; // the live surfaces this turn created
  agent?: {messages: AgentMessage[]; toolCalls: ToolCall[]}; // set when an agent answered
}
```

Read `turn.input.prompt`, `turn.response.surfaces` to know where to draw the turn's surfaces, and `turn.response.agent?.messages` and `turn.response.agent?.toolCalls`.

### Stopped and failed turns

An errored turn, and an errored `session.initialization`, says why in `reason`: `'cancelled'` when `cancel()` stopped it, `'failed'` otherwise (a `RUN_ERROR`, a rejected or broken request, a stream that ended early, or a run restored while it was streaming). A `RUN_ERROR` also sets `errorCode`, such as `AGENT:INTERNAL_ERROR`, `AGENT:UPSTREAM_TIMEOUT`, `AGENT:RESPONSE_SIZE_EXCEEDED` or `AGENT:INCOMPLETE_AGENT_RESPONSE`. A request the endpoint rejects before streaming sets `httpStatus`, such as `401` or `419` for an access token it refused, and `errorCode` when its JSON body has one. When the session resends the request after a conflict, a transient failure or a renewed access token, they are its last attempt's. A network error, a broken stream and a request never sent set neither. Pick the text to show from these rather than from `error`, which is written for developers:

```tsx
import type {Session, Turn} from '@coveo/converse';

function TurnError({turn, session}: {turn: Turn; session: Session}) {
  if (turn.status !== 'error') {
    return null;
  }
  if (turn.reason === 'cancelled') {
    return <p>You stopped the response.</p>;
  }
  return (
    <p>
      Something went wrong.
      {turn.errorCode !== 'AGENT:RESPONSE_SIZE_EXCEEDED' && (
        <button onClick={() => session.retry(turn.id)}>Try again</button>
      )}
    </p>
  );
}
```

`retry(turnId)` sends the turn's prompt, or the action that opened it, again. It applies only to the last turn, only when its `status` is `'error'`, and is withheld while a request is in flight. It clears the turn's `error`, `reason`, `errorCode`, `httpStatus` and response.

## Surfaces and the renderer stream

Surfaces belong to the session, not to the turn that created them. A surface lives from its `createSurface` until its `deleteSurface`, whichever runs carry them, and a `createSurface` for a live id replaces that surface.

- `session.surfaces` lists every live surface in creation order. Each turn's `response.surfaces` lists the live surfaces that turn created. Find a surface no turn created, such as the shell, by its `rootComponentType`.
- Each `DiscoveredSurface` carries `surfaceId`, `rootComponentType`, `isLoading`, which is `true` while the surface is a loading placeholder, and `readOnly` on a restored surface. A placeholder its run left behind, such as after a cancel or an error, leaves the lists, so draw a skeleton for every listed surface whose `isLoading` is `true`.
- `session.a2uiMessages` is the session's renderer stream: the A2-UI 1.0 messages of every run, as the endpoint sent them, in arrival order. It only grows, so feed each new message to one renderer once. It keeps the stream valid for a single renderer: it adds a `deleteSurface` before a `createSurface` that replaces a live surface, and leaves out messages whose `version` isn't `"1.0"`, updates for a surface that isn't live, a `deleteSurface` for a surface it never created, and an `updateDataModel` without a `value` or whose `path` has an empty segment.
- `session.state` is the validated data model of every live surface, keyed by surface id, with the answers to concurrent actions on top.
- An action resolves its source component across all live surfaces, so the surfaces of earlier turns keep accepting actions.

## Validation

The injected `contracts` are the session's only validation source, and the session runs them itself: you never call Zod.

- Each `updateDataModel` operation, and the initial data model of a `createSurface`, is validated against the contracts of the surface's components before it is applied to `session.state`.
- Each action payload is validated against the component's contract before the action is sent.
- The renderer shows the values the endpoint sends. The session doesn't reformat them.

The session reads the contracts through public Zod API only, so it works with Zod 3 or Zod 4 schemas. If your renderer is built on Zod 3, inject a Zod 3 schema, such as `ComponentContractsSchema` from `@coveo/converse-schema/zod3`.

## Serialization

`session.serialize()` returns a versioned `SerializedSession`. Pass it back as `sessionToRestore` to continue the conversation.

- It holds the session's `sessionId` and `sessionToken`, which let anyone who has them continue the conversation, so store it as you would a credential.
- It holds the initialization, the turns and the recorded `state`. It leaves out `request`, `actionError`, the concurrent action lists, the answers to concurrent actions and their cache, so a restored session starts idle. The surfaces and the renderer stream are derived again from the stored runs.
- A turn or initialization serialized while streaming is restored as `'error'`, with `error: 'Stream was interrupted'` and `reason: 'failed'`. An action that opens no turn and is in flight keeps the part of its answer that had arrived, with nothing to mark it unfinished, so serialize while `session.request` is `undefined`.
- `createSession` throws when `sessionToRestore` has a `version` that this release doesn't support, or a `catalogId` other than the session's. A new release can change the version, and a new schema version changes the catalog ID, so start a new session when restoring fails.
- A restored session with a token resumes through `initialize`. A prompt dispatched in the same task as `createSession` goes out instead of it, and fails if the session expired, so let `initialize` go first.
- The surfaces of the restored turns are `readOnly`, except those of the last turn that created any. Draw read-only surfaces without their controls: their actions are refused, except the ones the producer announces as [log-only](#log-only-actions), so keep their product links. `a2uiMessages` carries no such flag, so look a surface up in `session.surfaces`.

## Limitations

- The renderer stream isn't validated. `session.a2uiMessages` carries the endpoint's messages as sent, so the renderer still receives an operation that validation drops from `session.state`.
- Action payload typing is applied by convention. A renderer hands `dispatchAction` a loosely typed action, so the per-component action types apply only where you use them; the session validates every payload at run time.
- `DiscoveredSurface.rootComponentType` and `TurnResponse.surfaces` are interim, and may be removed in a breaking release. Prefer `session.surfaces` to a turn's `surfaces`.

## API reference

Every export of `@coveo/converse` is documented with TSDoc, which your editor shows.

## Contributing

See [`contributors/`](./contributors) for the architecture, the public API rules and the decision records. To build and test the package from the repository root:

```sh
pnpm --filter @coveo/converse build
pnpm --filter @coveo/converse test
pnpm --filter @coveo/converse update:api
```

`update:api` updates the API reports in `api-report/`. Commit them when the public API changes; CI fails otherwise.
