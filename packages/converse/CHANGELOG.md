# @coveo/converse

The releases up to 0.13.0 were published as `@coveo/thermidor`.

## 0.17.0

### Minor Changes

- [#9476](https://github.com/coveo/ui-kit/pull/9476) [`8fbace4`](https://github.com/coveo/ui-kit/commit/8fbace4a81b0e2e58ebe41d784efcf0e4ee00ca8) - Tell why the endpoint rejected a request before streaming: a failed `Turn`, `SessionInitialization`, `ActionError` and `ConcurrentFailure` carry the HTTP status of the rejection as `httpStatus`, such as `401` or `419` for an access token the endpoint refused.
  
  - `errorCode` now also holds the `errorCode` of the rejection's JSON body, as it holds a `RUN_ERROR`'s code.
  - `httpStatus` is absent for a network error, a `RUN_ERROR`, a stream that breaks and a request never sent. A request sent again after a conflict or a transient failure reports its last attempt.
  - `error` messages are unchanged.
  - `serialize()` keeps a turn's and the initialization's `httpStatus`. The serialized `version` stays 8: an earlier snapshot, which has none, restores as before.

- [#9477](https://github.com/coveo/ui-kit/pull/9477) [`f9b0342`](https://github.com/coveo/ui-kit/commit/f9b034260c00cca72fbdd29bc89eb408b2632bc0) - Renew an expired access token on a live session with the new `renewAccessToken` option of `createSession` and `createPrivateSession`.
  
  - Before a request, the session renews a JWT that expires within 60 seconds. Log-only and page actions are sent at once instead, so they survive a navigation.
  - When the endpoint rejects a request's token with a `401` or `419` before streaming, the session renews it and sends the request once more, so the turn, `initialize` or action doesn't fail.
  - The new token must belong to the same caller: the endpoint refuses another caller's token with a `403`, which is never renewed.
  - The session now reads `accessToken` once, when it is created, so a getter on the configuration no longer replaces the token: use `renewAccessToken`.

### Patch Changes

- [#9479](https://github.com/coveo/ui-kit/pull/9479) [`ddf0839`](https://github.com/coveo/ui-kit/commit/ddf0839d7514f4deb74a6aa7a23b3e8abdb677fd) - The README and the reference documentation of `PageAction` no longer limit `@coveo/converse-schema`'s `SessionShellAction` to a value TypeScript has narrowed: from `@coveo/converse-schema` 1.0.0-beta.67, it type-checks wherever it is passed to `dispatchAction`. The README installs `@coveo/converse-schema@1.0.0-beta.67`.

## 0.16.0

### Minor Changes

- [#9450](https://github.com/coveo/ui-kit/pull/9450) [`b29e1da`](https://github.com/coveo/ui-kit/commit/b29e1da06e0e2bfffd2d3164cc04e2a660deeef9) - Dispatch analytics actions from the app's own pages, such as a product view, a cart change or a purchase, with `session.dispatchAction`.
  
  - A page action is `{event: {name, context}}`, one of the actions of your contracts' `SessionShell` other than `initialize`, typed with the schema's `SessionShellAction`, checked by the new `PageAction` and validated against its contract. An unknown name, `initialize` or an invalid payload is dropped with a development warning.
  - It needs no surface or session token, so a page can dispatch it as it loads. It is sent at once, with `keepalive`, and nothing from its answer is applied.
  - While `SessionShellAction` includes `initialize`, as in `@coveo/converse-schema` 1.0.0-beta.66, type a function parameter or an imported value with `PageAction<typeof ComponentContractsSchema>`.
  - The endpoint doesn't accept page actions yet: until it does, each one fails, and only a development build warns.

### Patch Changes

- [#9449](https://github.com/coveo/ui-kit/pull/9449) [`799779e`](https://github.com/coveo/ui-kit/commit/799779e149bc463fe1e525b05de53c14c7ffc487) - `createSession` and `retryInitialization()` accept contracts whose `SessionShell` declares no `initialize` action. Unless you pass `initialize: false`, they throw only when the contracts don't declare `SessionShell` at all, and they no longer check the `initialize` payload against the contracts. Contracts that declare `SessionShell` open the session with `initialize`, as before.
  
  Take this release before the `@coveo/converse-schema` beta that declares `initialize` on no component: with that schema, `createSession` throws in every earlier release from 0.11.0 on, `@coveo/thermidor` 0.11.0 to 0.13.0 included.

## 0.15.0

### Minor Changes

- [#9403](https://github.com/coveo/ui-kit/pull/9403) [`9dfcf27`](https://github.com/coveo/ui-kit/commit/9dfcf27dced260d5701fb1f5761395e21541e328) - Add the `catalogId` session option. Every converse request sends it as `a2uiRendererCapabilities` (`{"1.0": {"supportedCatalogIds": [catalogId]}}`), and the endpoint writes it on every surface. Pass the catalog ID your contract package exports, such as `CONVERSE_CATALOG_ID`, and register your renderer's catalog under the same ID. When the endpoint refuses the catalog ID (`400` `AGENT:CATALOG_NOT_SUPPORTED`), the request's error starts with `Catalog not supported` and names the schema version the endpoint serves.
  
  **Breaking:** `catalogId` is required in `SessionConfig` and `PrivateSessionConfig`. `createSession` and `createPrivateSession` throw when it is missing or blank.

- [#9403](https://github.com/coveo/ui-kit/pull/9403) [`9dfcf27`](https://github.com/coveo/ui-kit/commit/9dfcf27dced260d5701fb1f5761395e21541e328) - The session's default endpoint is now `https://<organizationId>.org.coveo.com/api/preview/organizations/<organizationId>/converse`. The endpoint still answers the former `/agents/commerce/agui/converse` path.

- [#9403](https://github.com/coveo/ui-kit/pull/9403) [`9dfcf27`](https://github.com/coveo/ui-kit/commit/9dfcf27dced260d5701fb1f5761395e21541e328) - `session.serialize()` records the session's `catalogId` in the `SerializedSession`, whose `version` is now 8.
  
  **Breaking:** `createSession` and `createPrivateSession` throw when `sessionToRestore` was serialized with another `catalogId` than the session's (an error named `SerializedSessionCatalogIdMismatchError`), or by an earlier release (`UnsupportedSerializedSessionVersionError`). Catch it and start a new session. A `SerializedSession` built by hand needs a `catalogId`.

### Patch Changes

- [#9390](https://github.com/coveo/ui-kit/pull/9390) [`faddd63`](https://github.com/coveo/ui-kit/commit/faddd635aba1385b3fecc7de17b2911aa0a4e7b4) - The README and the reference name `@coveo/converse-schema` as the package that provides the component contracts, so the install commands now read `npm i @coveo/converse zod` and `npm i --save-exact @coveo/converse-schema@1.0.0-beta.66`. `@coveo/thermidor-schema`, its former name, gets no further releases.

## 0.14.0

### Minor Changes

- [#9123](https://github.com/coveo/ui-kit/pull/9123) [`c64e79e`](https://github.com/coveo/ui-kit/commit/c64e79e639f756843dc93740bdd6c191121faa9f) - **Breaking:** The library is now the Converse SDK, published as `@coveo/converse`. Its last release as `@coveo/thermidor` is 0.13.0, and that package gets no further releases. To upgrade, replace `@coveo/thermidor` with `@coveo/converse` in your dependencies and imports, and `@coveo/thermidor/private` with `@coveo/converse/private`. The API is otherwise unchanged; development warnings now start with `[converse]` instead of `[thermidor]`.

- [#9348](https://github.com/coveo/ui-kit/pull/9348) [`d994f56`](https://github.com/coveo/ui-kit/commit/d994f5657873e52aa121bd14765016eb4e5f5e02) - Send analytics actions and the shopper's consent to analytics.
  
  - The navigator context gains an optional `capture`, the shopper's consent to analytics, sent with every request as `context.capture`. The session sends `false` whenever `clientId` is blank, since the endpoint rejects a request that captures without a client id; otherwise it sends the app's value, or `true` when the app provides none. With `false`, the endpoint sends no analytics event for the shopper's interactions and still records the turn for usage. A request that carries `false` has no `clientId`, and a `null` `referrer` and `userAgent`.
  - An action the producer announces as log-only, with `"logOnly": true` in its `concurrentActions` entry, is sent at once whatever request is in flight, with `keepalive` so it survives navigation, and is never aborted. Nothing from its answer is applied, it is listed in neither `concurrentRequests` nor `concurrentFailures`, and a failure is only a development warning. It is sent from any surface the session holds, the `readOnly` surfaces of a restored session included.
  - `productClick` is no longer sent from a `readOnly` surface unless the producer announces it as log-only.

- [#9330](https://github.com/coveo/ui-kit/pull/9330) [`dc1c617`](https://github.com/coveo/ui-kit/commit/dc1c6175a52268bb4addf62b186af43684871abe) - The Converse SDK now declares `"sideEffects": false` in its `package.json`, so a bundler drops the modules your code doesn't import. Nothing changes in how your page behaves.

- [#9350](https://github.com/coveo/ui-kit/pull/9350) [`971f113`](https://github.com/coveo/ui-kit/commit/971f11328011f5b48c14df329a3c83e764fde823) - Drop an `updateDataModel` operation again when it carries an `analyticsRef` the app's contract doesn't declare, like any other undeclared field. The same applies to a node state in a `createSurface`'s inline `dataModel`, which is left out. Before taking this release, move the app to a schema that declares `analyticsRef`: `@coveo/thermidor-schema` or `@coveo-platform/thermidor-private-schema` 1.0.0-beta.63 or later.

### Patch Changes

- [#9339](https://github.com/coveo/ui-kit/pull/9339) [`02d6e82`](https://github.com/coveo/ui-kit/commit/02d6e821777186e7aa0ab3b372a2dcaa4e817f2e) - Stop `session.dispatchAction` from rejecting when the Converse SDK runs without a bundler, such as native ESM in a browser or from a CDN. A withheld or failed action, or a dropped A2-UI message, logged a development warning that read `process.env.NODE_ENV` and threw when `process` was undefined or reading `process.env` threw. Without a bundler, that warning is now silent. Development bundles still log it, and production bundles from esbuild and Vite still leave it out.

- [#9336](https://github.com/coveo/ui-kit/pull/9336) [`eeadc67`](https://github.com/coveo/ui-kit/commit/eeadc67bdc2bab0fe722712b4520d8539330c0ec) - The package description on npm now calls `@coveo/converse` a framework-agnostic client for the Coveo converse endpoint, with an observable session of conversation turns and A2-UI surfaces. It no longer calls the package experimental or a headless engine, and the README documents the public beta.

- [#9334](https://github.com/coveo/ui-kit/pull/9334) [`d71bb89`](https://github.com/coveo/ui-kit/commit/d71bb89abf19913cc2221fbaff603b02655c50e0) - The reference documentation of `createSession`, `Session` and `SessionConfig` now matches the session's behaviour. It says which messages `a2uiMessages` leaves out, that a write the contracts reject stays out of `state` but reaches `a2uiMessages`, which dispatches are dropped, what `cancel()` does to an action that opens no turn, what `serialize()` leaves out, and that `createSession` throws when the contracts don't accept `initialize`. It no longer refers to internal design records.

- [#9335](https://github.com/coveo/ui-kit/pull/9335) [`467efc9`](https://github.com/coveo/ui-kit/commit/467efc9fa11a554b6aef13502c9871b4f8e029cb) - The reference documentation of the session model, the component contracts, the serialized session and the navigator and commerce context now matches the client's behavior, and states the package's public beta status.

## 0.13.0

### Minor Changes

- [#9017](https://github.com/coveo/ui-kit/pull/9017) [`9032129`](https://github.com/coveo/ui-kit/commit/90321294274a08e86f7131a38b4a433149b5e2c0) - Carry the A2-UI v1.0 messages of Agent Gateway to the renderer unchanged, for any A2-UI 1.0 renderer: a published library, such as `@a2ui/react`, or one you build.
  
  - `session.a2uiMessages` holds the messages as Agent Gateway sent them: a `createSurface` keeps its inline `components` and `dataModel`, and an `updateDataModel` with `value: null` deletes its key, in `session.state` too. Only messages whose envelope `version` is `"1.0"` enter the session: any other is dropped before it reaches `session.surfaces`, `session.state` or the stream. So is a message that carries no operation or more than one, a surface operation without a `surfaceId`, an `updateDataModel` without the `value` A2-UI 1.0 requires, and an `updateDataModel` whose `path` has an empty token (`/a//b`, or a trailing `/`).
  - The stream still follows the surface lifecycle across runs, so one renderer can process it: a `deleteSurface` precedes a `createSurface` that replaces a live surface, and an `updateComponents` or `updateDataModel` for a surface that is not live is left out, as is a `deleteSurface` for a surface the stream never created.
  - `session.dispatchAction` takes the `action` object of the A2-UI 1.0 renderer-to-agent message, `{name, surfaceId, sourceComponentId, context, timestamp}`, so any 1.0 renderer's action handler can pass it on. With `@a2ui/web_core`, for example, it is the handler as is: `new MessageProcessor(catalogs, session.dispatchAction)`.
  - A `createSurface` without a `catalogId` now creates a surface in `session.surfaces`, since A2-UI v1.0 makes the default catalog optional.
  
  **Breaking:** `session.a2uiMessages` and `SessionSnapshot.a2uiMessages` are A2-UI v1.0 messages (`A2uiMessage`) instead of v0.9 ones (`A2uiV09Message`, removed). `session.dispatchAction` takes an `A2uiRendererAction` instead of an `A2uiClientMessage` (removed), whose `userAction` it no longer unwraps. Sessions serialized by earlier versions can no longer be restored: `createSession` throws an error named `UnsupportedSerializedSessionVersionError` for them, so catch it and start a new session.

- [#9284](https://github.com/coveo/ui-kit/pull/9284) [`f478be5`](https://github.com/coveo/ui-kit/commit/f478be5e0e5bbb7a87021424b4d6dc9ff3d7c038) - Apply to `session.state` the whole data models that a renderer applies:
  
  - An A2-UI 1.0 `updateDataModel` that replaces a surface's whole data model, one without a `path` or at `"/"`. A null value empties the data model. Of any other value, `session.state` keeps only `state`, the state of each node under it valid against its contract, or the whole update is dropped; what sits beside `state`, such as `isLoading`, is left to the renderer and to `session.surfaces`. `session.state` used to ignore such an update, while the renderer stream forwarded it.
  - A `createSurface`'s inline `dataModel`, the surface's initial data model, as Agent Gateway sends it. Each node's state under `state` that its contract accepts starts the surface's state; one that fails is left out on its own. `session.state` used to ignore it, so a surface's initial component state appeared there only once an `updateDataModel` wrote it.
  
  Within one surface snapshot, each write is now validated against the components declared before it, so the same messages give the same `session.state` whether they arrive in one snapshot or several. A write for a node that only a later message of the snapshot declares is dropped, as it was when sent in a separate snapshot.
  
  Both tolerate an `analyticsRef` the contract doesn't declare, as a single-path `updateDataModel` already does: it is left out of the node's state instead of failing it.

## 0.12.0

### Minor Changes

- [#9229](https://github.com/coveo/ui-kit/pull/9229) [`c768d1f`](https://github.com/coveo/ui-kit/commit/c768d1fb15928a4067746c283401b5b7ef2ccc28) - A session from `createPrivateSession` now keeps the gateway's `turnId` on each turn, as `serverTurnId` on the new `PrivateTurn` type. It comes from the `RUN_STARTED` of the request that opened or last retried the turn, and is also the id of the turn's `api.conversational.message` analytics event when the turn records one. A component action that opens no turn doesn't change it. `PrivateSession.serialize()` returns the new `PrivateSerializedSession`, whose turns keep it; the public `SerializedSession` is unchanged and its version stays 6. A session from `createSession` neither keeps nor restores `serverTurnId`.

- [#9195](https://github.com/coveo/ui-kit/pull/9195) [`d27aeee`](https://github.com/coveo/ui-kit/commit/d27aeeeeaec220f8bdd78bc08c903abbb1729173) - Require Node.js 24.11 or later; Node.js 22 is no longer supported.

### Patch Changes

- [#9285](https://github.com/coveo/ui-kit/pull/9285) [`523d07a`](https://github.com/coveo/ui-kit/commit/523d07a27377ba8264797b8585f4ee84c6b19ec8) - An `updateDataModel` operation that carries an `analyticsRef` the app's contract doesn't declare, as with `@coveo/thermidor-schema` versions before 1.0.0-beta.63, is now applied without that field instead of being dropped whole. This tolerance is temporary. Any other undeclared field, a wrong type or a missing required field still drops the operation.

## 0.11.0

### Minor Changes

- [#9069](https://github.com/coveo/ui-kit/pull/9069) [`fbe9567`](https://github.com/coveo/ui-kit/commit/fbe95672b7dc8b6db3ffb80c9712c821761fdf56) - `createSession` now throws when the contracts don't declare `SessionShell`'s `initialize` action with a payload that accepts `{}`, unless `initialize` is `false`, and `retryInitialization()` throws in that case too. Before, the session sent `initialize` without checking it against the contracts.

- [#9064](https://github.com/coveo/ui-kit/pull/9064) [`479fc26`](https://github.com/coveo/ui-kit/commit/479fc2634e981f41ce02b717bf6b0c077f3f35f0) - Report the concurrent actions in flight and their failures (ADR-020). `session.concurrentRequests`, also in `getSnapshot()`, lists the concurrent actions whose latest dispatch from their node awaits its answer, by surface, node and action name. `session.concurrentFailures`, also in `getSnapshot()`, lists those whose latest dispatch from their node failed, with the message and error code, until the node dispatches that action again. `session.actionError` is unchanged: concurrent actions neither set nor clear it. Once a concurrent dispatch resolves, these two lists tell whether its node's latest dispatch failed, is still awaited, or was applied.

- [#9009](https://github.com/coveo/ui-kit/pull/9009) [`74c8e21`](https://github.com/coveo/ui-kit/commit/74c8e21528ee2afb0927264dcbe998c5354402f1) - Drop the model's reasoning text from the session. `TurnAgent.reasoningSteps` becomes `toolCalls`, a `ToolCall[]` with no `type` discriminant, and `ReasoningStep`, `ReasoningMessageStep` and `ToolCallStep` are removed. `REASONING_MESSAGE_*` events are now ignored. The serialized session version moves to 6, so sessions saved by earlier versions are rejected on restore.

- [#9019](https://github.com/coveo/ui-kit/pull/9019) [`8d629c1`](https://github.com/coveo/ui-kit/commit/8d629c17e04510e202742e01ddc078660bd074db) - `session.isConcurrent({surfaceId, name})` tells whether a dispatch of an action from a surface would now be sent at once, beside any request in flight: the producer announces it as concurrent on that surface, and the session has its token. A search box can read it to send each `fetchSuggestions` at once instead of waiting for the session to be free.

- [`c496ad1`](https://github.com/coveo/ui-kit/commit/c496ad184080375ddb3311ec6ce238b9456ece96) - A session restored with a token now resumes through `initialize`, so it sends a request when the page loads: it sends its keys, and the endpoint answers with a new, live shell. The surfaces of the earlier restored turns are read-only snapshots: `DiscoveredSurface.readOnly` is `true` on them, and `dispatchAction` refuses their actions without a request, except `productClick`. The surfaces of the last restored turn that created any stay live. When the endpoint answers with another session instead, the session adopts its keys and drops the restored turns.

- [#8973](https://github.com/coveo/ui-kit/pull/8973) [`7ccf8ad`](https://github.com/coveo/ui-kit/commit/7ccf8ad39a1e7b5f8b18a81516d5ffad269750b5) - The session now retries its automatic `initialize`, up to 3 attempts within 5 seconds, when the endpoint quickly rejects it with a network error, a `429`, `502`, `503` or `504`. A dispatch made during the retries is withheld, as during any request. The new `session.retryInitialization()` re-sends a failed `initialize`, a restored session's included.

- [#8974](https://github.com/coveo/ui-kit/pull/8974) [`9270719`](https://github.com/coveo/ui-kit/commit/9270719cab391529e0d7a0d313b6060bf58ece2b) - An application can continue a session from its keys. `createSession` takes an optional `sessionId` (a UUID) and `sessionToken`, sent from the session's first request, `initialize` included, and `Session` exposes both as `sessionId` and `sessionToken`, including the new keys the endpoint answers with when an `initialize` finds the session expired. A `sessionId` alone opens a new session under that id. `createPrivateSession`'s `sessionId` is now part of `createSession`.
  
  A session restored with a `sessionId` but no `sessionToken` now drops that id when its first request ends before the endpoint sends a token, so the endpoint assigns a new one. Only `createPrivateSession` did this before.
  
  The automatic `initialize` of a session created with its keys is retried like any other, carrying them, and `session.retryInitialization()` now also re-sends a failed `initialize` once the session has a token, so the endpoint resumes that session.

- [#8959](https://github.com/coveo/ui-kit/pull/8959) [`8ec1395`](https://github.com/coveo/ui-kit/commit/8ec13957f906cdb66c9d072ccf7b444cb29c7a74) - Tell a stopped turn from a failed one without reading its error message.
  
  - An errored `Turn` and `SessionInitialization` carry `reason`: `'cancelled'` when `session.cancel()` stopped it, `'failed'` otherwise, including a run restored while it was streaming. The new `TurnErrorReason` type names it.
  - A `RUN_ERROR` keeps the gateway's `code` as `errorCode` on the turn or initialization it fails, and on `ActionError` when it fails an action.
  - `error` keeps its values, `retry` clears `reason` and `errorCode` with it, and both survive `serialize()` and `sessionToRestore`.
  - A connection that drops after the stream's `RUN_FINISHED` or `RUN_ERROR` no longer overwrites the turn's outcome with a network error.
  
  **Breaking:** the serialized session is now version 5, so a session serialized by an earlier version is rejected on restore.

- [#9024](https://github.com/coveo/ui-kit/pull/9024) [`713dc17`](https://github.com/coveo/ui-kit/commit/713dc175cdde09047b1b88c117d17babb05afb43) - The A2-UI v0.9 renderer projection (`session.a2uiMessages`) now also reads the final A2-UI v1.0 that Agent Gateway is switching to, so a v0.9 renderer keeps working across the switch.
  
  - Messages with the final `version: "1.0"` envelope get the same conversion and surface lifecycle as today's `version: "v1.0"` ones.
  - In a `"1.0"` message, final data bindings, `{"@path": x}`, become v0.9 bindings, `{"path": x}`, in component nodes at any depth. A `"v1.0"` message is converted exactly as before. Other `path` keys, such as `updateDataModel.path` or a ChildList template's `path`, are left as they are.
  - Component ids are forwarded unchanged, whether snake_case or hyphenated.
  
  The public API is unchanged. Reading both inputs is transitional: the projection goes away once a v1.0 renderer is available.

### Patch Changes

- [#9016](https://github.com/coveo/ui-kit/pull/9016) [`5e87176`](https://github.com/coveo/ui-kit/commit/5e871768c188c88e677326774aa97f0d0fabebb5) - A converse request the agent gateway rejects now reports the gateway's own status, such as 412, instead of 406 Not Acceptable. Converse requests now accept a JSON answer as well as the event stream.

- [#8951](https://github.com/coveo/ui-kit/pull/8951) [`f2014bc`](https://github.com/coveo/ui-kit/commit/f2014bc61ed69cd09e7e705338320dfa6ace18aa) - A concurrent action's answer taken from the cache, or applied again, now reaches the renderer stream as new objects instead of the ones it first delivered. A renderer that resets local state, such as a picked product child, when a value's identity changes now resets on every write.

- [#9061](https://github.com/coveo/ui-kit/pull/9061) [`36c7b1d`](https://github.com/coveo/ui-kit/commit/36c7b1db7b1409d2a9c2f81bbd2223ad35c27155) - Every public export and member of `@coveo/thermidor` now has TSDoc, including `AgentMessage`, the `Turn`, `TurnAgent` and `Activity` fields, the serialized session shapes, the commerce context and `SessionConfig.organizationId` and `accessToken`, so your editor shows a description for each one and docs.coveo.com can generate the package's reference.

## 0.10.0

### Minor Changes

- [#8970](https://github.com/coveo/ui-kit/pull/8970) [`bc22845`](https://github.com/coveo/ui-kit/commit/bc2284579cdc061e24a55af29be1a3b148a6d977) - `createPrivateSession` from `@coveo/thermidor/private` accepts an optional `sessionId`. It must be a UUID. The session sends it as `conversationSessionId` from its first request, whether that is `initialize`, a prompt or an action. The returned `PrivateSession` exposes the id as `sessionId` from creation. Without the option, `sessionId` is `undefined` until the endpoint sends one. If the first request ends before the endpoint sends a token, the session drops the chosen id and the endpoint assigns one. A request can end that way when the endpoint answers with a 403, when it gets no response, or when its stream ends without a token. The session keeps the id when the endpoint refuses the request with another error status, such as a 429 or a 503, or when the request is never sent, so a retry reuses it. A restored session whose id has no token drops it the same way. Passing both `sessionId` and `sessionToRestore` throws. The public `createSession` is unchanged.

### Patch Changes

- [#8941](https://github.com/coveo/ui-kit/pull/8941) [`4eb4e88`](https://github.com/coveo/ui-kit/commit/4eb4e88dbf53b00c225b5769e78c7ba6dc06a95d) - A surface that a later answer creates again under its live id now stays with the turn that first created it. Before, a `createSurface` that replaced a live surface moved it to the turn that recorded the replacement, so the answer to an action that opens no turn, such as `restoreState`, moved an earlier turn's surface to the latest turn. `TurnResponse.surfaces` keeps the surface, and a surface the initialization created stays in no turn. A surface created again after its `deleteSurface` still belongs to the turn that creates it. A `createSurface` without a catalog, which the renderer drops, no longer hands a live loading placeholder to the run that sent it.

## 0.9.0

### Minor Changes

- [#8849](https://github.com/coveo/ui-kit/pull/8849) [`2a10b79`](https://github.com/coveo/ui-kit/commit/2a10b79d16d161f2c1dafbf477ebd40ddcb5434c) - Send the locale with every request, read from the navigator context.

  - `NavigatorContext` takes `language`, `country` and `currency`, and every request sends them. The navigator context is read per request, so the locale can change during a session.
  - `SessionConfig` requires `navigatorContextProvider`. A session throws at creation when it is missing, and a request fails when its navigator context has a missing or blank `language`, `country` or `currency`.
  - `createPrivateSession` (`@coveo/thermidor/private`) follows suit: it requires `navigatorContextProvider`, and its `PrivateSessionConfig` no longer takes `language`, `country` or `currency`.

  **Breaking:** `navigatorContextProvider` is now required in `SessionConfig` and `PrivateSessionConfig`, `NavigatorContext` requires `language`, `country` and `currency`, and `PrivateSessionConfig` no longer takes `language`, `country` or `currency`.

## 0.8.1

### Patch Changes

- [#8839](https://github.com/coveo/ui-kit/pull/8839) [`9cacd99`](https://github.com/coveo/ui-kit/commit/9cacd99276256db6d0d5fd05b9529d64427e2513) - The renderer stream now deletes a data-model key when Agent Gateway deletes it. A2-UI v1.0 deletes the key at `path` with `updateDataModel` and `value: null`, while the v0.9 renderers delete it only when `value` is omitted and otherwise store `null`. Such an `updateDataModel` is now forwarded without `value`, and an inline `createSurface.dataModel` key set to `null` is no longer seeded. A facet that a refinement removes from a search surface now reads as absent instead of `null`.

## 0.8.0

### Minor Changes

- [#8795](https://github.com/coveo/ui-kit/pull/8795) [`def7fa9`](https://github.com/coveo/ui-kit/commit/def7fa9d96df823ed5470d6a3404f4c835b38ec9) - Send the actions a producer announces as concurrent beside the session's single request, and reuse the answers of those it announces as cached.

  - A producer announces them with a surface, in the AG-UI `metadata` of its snapshot, by surface id, under `concurrentActions`: `{"<surfaceId>": {"fetchInstantProducts": {"cache": {"ttlMs": 60000}}}}`. An action's optional `cache` policy is how long its answers are reused. The latest announcement for a surface wins, and an empty entry revokes it.
  - A concurrent action is sent at once, whatever request is in flight, and never sets `session.request`; a prompt or `cancel()` does not stop it. Only the latest dispatch from a node is applied: an older uncached request is aborted, while a cached one runs to the end so its answer is cached, and a dispatch with the same payload joins it.
  - A cached action dispatched again with the same payload within its lifetime sends nothing. The session keeps the last 100 answers in memory and never serializes them.
  - Its answer may only update the data model of nodes the session holds, and is not recorded in a run: `session.state` shows it on top of the recorded state until a recorded write to the same path replaces it, and `session.serialize()` leaves it out. Its failure is a dev-only warning and sets no `session.actionError`.

  A producer that announces nothing gets today's behavior.

- [#8816](https://github.com/coveo/ui-kit/pull/8816) [`9f6072d`](https://github.com/coveo/ui-kit/commit/9f6072d4f48ff71bd59317ef81d778ee712fdfe5) - Add `@coveo/thermidor/private`, an entry point **for internal Coveo use only**. It is not supported for customers and may change without notice. Its `createPrivateSession` takes the `createSession` configuration with `agentConfigurationId` and `trackingId` optional, plus optional `language`, `country` and `currency`, and sends each one that is set with every request. The public `createSession` and `SessionConfig` are unchanged.

### Patch Changes

- [#8805](https://github.com/coveo/ui-kit/pull/8805) [`2a7286e`](https://github.com/coveo/ui-kit/commit/2a7286ebdca2317710567d3fdce4b6cb10db3614) - `initialize` and retried actions no longer send the unused A2-UI `actionId` and `wantResponse` fields either; 0.7.0 only stopped sending them with first-sent actions.

## 0.7.0

### Minor Changes

- [#8786](https://github.com/coveo/ui-kit/pull/8786) [`f360141`](https://github.com/coveo/ui-kit/commit/f3601417521f733a224225dd0b23e268f4293e06) - Name the configured agent that answers the session.

  - `SessionConfig` takes `agentConfigurationId`, sent with every request, next to `trackingId`. Both are required, and `createSession` throws when either is missing or blank.
  - The locale comes from the configured agent: `SessionConfig` no longer takes `language`, `country` or `currency`, and requests no longer send them.

  **Breaking:** `agentConfigurationId` and `trackingId` are now required in `SessionConfig`, and `language`, `country` and `currency` are removed from it.

- [#8773](https://github.com/coveo/ui-kit/pull/8773) [`8cc736d`](https://github.com/coveo/ui-kit/commit/8cc736d96857e7b6300fdd15f6576605dfddc417) - **Breaking:** `session.sendAndWait(send)` is removed. Await the `dispatchAction` promise instead: it resolves once the dispatch's own request ends, at once for a dispatch withheld while another request is in flight. A renderer that returns its `onAction` promise hands it back to the component that dispatched, so the component can end an optimistic update when it resolves.

- [#8756](https://github.com/coveo/ui-kit/pull/8756) [`6e70f6f`](https://github.com/coveo/ui-kit/commit/6e70f6f493d76d9a696b4e5290e6220eedda450d) - Open the session with an `initialize` action, so the producer can answer with the session's shell, such as its search box, before the first prompt.

  - `createSession` sends `initialize` a microtask after it returns, through the one-request rule and the conflict retry, and adopts the session keys from its run. While it is in flight, `session.request` is `{kind: 'initialize'}` (`InitializeRequest`). A restored session never sends it, and neither does one created with `initialize: false`.
  - Its run is recorded as `session.initialization` (`SessionInitialization`: `activities`, `status`, `error`), never as a turn, and `SessionSnapshot` carries it. A failed `initialize` is recorded there and not retried; the first prompt still opens the session. `cancel()` stops it.
  - The initialization's activities come first in the session's activity log, so the surfaces it creates are listed in `session.surfaces`, accept actions, and can announce turn-opening actions.
  - Only `initialize` changes the initialization's status. An action before the first turn records its surface snapshots with `session.initialization` and reports its failure in `session.actionError`, as any action that opens no turn does; its `session.request` has no `turnId`. A turn-opening action opens the first turn.

  **Breaking:** a session sends `initialize` by default; pass `initialize: false` to opt out. `SERIALIZED_SESSION_VERSION` is now 4, since a persisted session carries its `initialization` (`SerializedInitialization`; one persisted mid-stream restores as `error`); an earlier session is refused on restore.

### Patch Changes

- [#8779](https://github.com/coveo/ui-kit/pull/8779) [`a393e7e`](https://github.com/coveo/ui-kit/commit/a393e7e353552c38f9ec83f968a4ac89f5e07f57) - Action requests no longer send the unused A2-UI `actionId` and `wantResponse` fields.

## 0.6.0

### Minor Changes

- [#8752](https://github.com/coveo/ui-kit/pull/8752) [`f42fabe`](https://github.com/coveo/ui-kit/commit/f42fabe1f6fd27bb2e5daf078cf2ea2ab83cfcb6) - List a loading placeholder in `response.surfaces` only while the run that created it streams: while its turn streams, or while the request in flight streams into it, unless the turn had already left it behind when that request started. A placeholder the agent left behind once its run ended, after a cancelled run, an error or a restore, leaves the list, so a consumer draws a skeleton for every surface whose `isLoading` holds, with no rule of its own.

- [#8751](https://github.com/coveo/ui-kit/pull/8751) [`8b3e1e4`](https://github.com/coveo/ui-kit/commit/8b3e1e4627e4b5039b4544c5599bb906c0751442) - Name the dispatching component in an action request.

  An action request (`session.request` with `kind: 'action'`) now carries `component`, the discriminant of the dispatching node, next to the action `name`. A consumer that keeps its own action lists, such as the actions that keep its surfaces usable while they run, keys them by component and action name, typed by the contracts with the new `ComponentActionNames` type:

  ```ts
  const NON_BLOCKING_ACTIONS = {
    RegularFacet: ["search", "clearSearch", "showMoreSearchResults"],
  } as const satisfies ComponentActionNames<typeof ComponentContractsSchema>;
  ```

  `session.actionError` carries the same `component`, so a consumer tells which component's action failed.

- [#8734](https://github.com/coveo/ui-kit/pull/8734) [`b267405`](https://github.com/coveo/ui-kit/commit/b267405456ead7af591d00a816e84b5505990ba2) - The session sends one request at a time, prompts and actions alike, and withholds a dispatch made while a request is in flight. It exposes `session.request` (the request being sent) and `session.sendAndWait(send)` (calls `send` and resolves once the session has answered that dispatch), which can end an optimistic update. A prompt dispatched during a gesture is now withheld instead of cancelling it.

  Breaking: `Session.actions`, `createDispatchCoordinator`, `createSettledDispatch`, `createDispatchTracker`, `createOptimisticValue`, `createStaleScopes` and their types are removed.

- [#8750](https://github.com/coveo/ui-kit/pull/8750) [`52b40b4`](https://github.com/coveo/ui-kit/commit/52b40b42ecd3af9cb7b0696f49d1d368fbeb7cc9) - Scope surfaces to the session, as ADR-018 decides: a surface lives from its `createSurface` until its `deleteSurface`, whichever turn carries them.

  - `session.surfaces` lists every live surface, in creation order. Each turn's `response.surfaces` lists the live surfaces it created.
  - `session.a2uiMessages` is the whole session's renderer stream, in arrival order. It only grows: feed each new message to a single renderer once. A `deleteSurface` precedes a `createSurface` that replaces a live surface, and an operation on a surface that is not live is left out.
  - `session.state` is the validated data model of every live surface, keyed by surface id, whichever turn wrote it. A `createSurface` or `deleteSurface` ends a surface's state, so a re-created surface starts empty and a deleted one is not persisted.
  - An action resolves its source component across every live surface, so an earlier turn's surfaces keep accepting actions. An action only updates the surfaces: its run never changes a turn's status or response. When it fails, whether it is rejected, streams `RUN_ERROR`, ends without a terminal event or its request cannot be built, `session.actionError` reports it and every turn is left as it is.
  - `retry(turnId)` re-submits only the last turn, when it errored, so its answer never lands before later turns' surfaces.

  **Breaking:** `session.actionError` is now an `ActionError` (`message`, `name`, `surfaceId`, `sourceComponentId`) instead of a string, and a failed action no longer fails the active turn. `TurnResponse.a2uiMessages` and `TurnResponse.state` are removed: read `session.a2uiMessages` and `session.state`. A `createSurface` for a surface id that is still live now replaces that surface, so a producer mints a new id for each new surface. The serialized format moves to version 2: it persists the session's `state` in place of the active turn's, and a version 1 session is refused on restore.

- [#8751](https://github.com/coveo/ui-kit/pull/8751) [`8b3e1e4`](https://github.com/coveo/ui-kit/commit/8b3e1e4627e4b5039b4544c5599bb906c0751442) - Add `session.getSnapshot()`, which returns the session's `turns`, `surfaces`, `a2uiMessages`, `state`, `request` and `actionError` as one frozen `SessionSnapshot`. It returns the same object until one of those changes, and neither it nor `subscribe` relies on `this`, so the pair backs any framework store that compares snapshots by reference:

  ```tsx
  const { turns, a2uiMessages, request } = useSyncExternalStore(
    session.subscribe,
    session.getSnapshot,
  );
  ```

- [#8752](https://github.com/coveo/ui-kit/pull/8752) [`f42fabe`](https://github.com/coveo/ui-kit/commit/f42fabe1f6fd27bb2e5daf078cf2ea2ab83cfcb6) - Open a new turn for a component action the producer announces as opening one, such as a follow-up chip or a search option, as a prompt does.

  A producer announces, by surface id, the actions whose answer it gives as a new turn of the conversation, in the AG-UI `metadata` of the surface's snapshot:

  ```json
  {
    "metadata": {
      "turnOpeningActions": {
        "<surfaceId>": ["selectAction", "selectSearchOption"]
      }
    }
  }
  ```

  The session opens the turn as soon as the action is dispatched, so a consumer shows the shopper's choice right away and declares nothing. The new turn is `streaming` while its answer streams, records the action in `input.action` (`TurnAction`: component, action name, surface id, source node and payload), and becomes the active turn. The surfaces of the turn the action was sent from keep accepting actions. A failed or cancelled turn-opening action fails only its own turn, and `retry(turnId)` re-sends the action from the surface it was dispatched from. Any other action still streams into the active turn. An activity now keeps the AG-UI `metadata` of its event, and a replacing snapshot merges its `metadata` onto the earlier one by entry.

  **Breaking:** `SERIALIZED_SESSION_VERSION` is now 3, since a persisted turn may carry `input.action`; an earlier session is refused on restore.

## 0.5.0

### Minor Changes

- [#8677](https://github.com/coveo/ui-kit/pull/8677) [`9376531`](https://github.com/coveo/ui-kit/commit/93765319deeee8fd6db2ece35ebc9f9e11a0fa17) - **Breaking:** `response.surfaces` now follows the A2-UI surface lifecycle: a surface the agent deletes (`deleteSurface`) leaves the list, one it re-creates moves to the end, and a `createSurface` without a `catalogId` is ignored, as the renderer projection already drops it. During development, a surface without a catalog or created again while it still exists logs a warning.

  `DiscoveredSurface` has a new `isLoading` field, `true` while the surface's data model declares `isLoading: true`, so a consumer can draw a loading placeholder for its `rootComponentType` from `response.surfaces` alone.

  In `response.a2uiMessages`, a plain inline `createSurface.dataModel` key is now projected as an `updateDataModel` at its root JSON Pointer (`isLoading` → `/isLoading`), and a `deleteSurface` for a surface the turn already created and deleted is dropped. A `replace` snapshot no longer carries forward the earlier data-model writes and components of a surface it creates or deletes.

## 0.4.0

### Minor Changes

- [#8550](https://github.com/coveo/ui-kit/pull/8550) [`dd504cb`](https://github.com/coveo/ui-kit/commit/dd504cb2eabb6f2124982599f6cc301833cdf016) - Add a framework-agnostic optimistic dispatch core so a consumer can reflect a user's intention on screen before the producer answers. New public exports: a dispatch coordinator that sees every dispatch and publishes a single in-flight fact, a dispatch tracker that counts outstanding dispatches per region, an optimistic-value controller that holds a gesture's intended value until its producer catches up, and a per-region stale-scope. The session now exposes an `actions` surface for issuing these dispatches, including a `withholdQueued` that drops the still-waiting gestures (each settled `withheld`) when a prompt turn opens, since the prompt rebuilds the state those gestures were writing. A submitted prompt now PREEMPTS instead of being ignored: it opens its turn immediately, dropping the queued gestures (`withholdQueued`) and cancelling the one in flight (`cancelInFlight`, settled `cancelled`) so its superseded response never touches the surface — a prompt is a new intention that outranks the gestures it makes moot.

- [#8581](https://github.com/coveo/ui-kit/pull/8581) [`94b1cb4`](https://github.com/coveo/ui-kit/commit/94b1cb479df253289701d9168b05f3ab991bbb60) - **Breaking:** `Session.submit({prompt})` is removed. Use `session.dispatchAction({name: 'submitPrompt', payload: {prompt}})` instead.

### Patch Changes

- [#8604](https://github.com/coveo/ui-kit/pull/8604) [`90c45e6`](https://github.com/coveo/ui-kit/commit/90c45e69f2c9ad3dc9d848a74216e62eeb02e4c8) - A context provider that throws while a request is built now fails the turn instead of leaving the session stuck on a `streaming` turn that ignores every later prompt and action.

## 0.3.0

### Minor Changes

- [#8532](https://github.com/coveo/ui-kit/pull/8532) [`058edd2`](https://github.com/coveo/ui-kit/commit/058edd2c59da6266bcdc8d08ef724968872fa405) - Widen the `zod` peerDependency to `3.25.76 || ^4`. The injected-contract seam reads only Zod's stable public API (`.options`, `.shape`, `.value`, `.unwrap()`, `.safeParse`), which behaves identically across both majors, so a consumer may inject a contract built from either a Zod 3 or a Zod 4 schema build without a shim. Zod 4 is accepted as a range; the Zod 3 side is pinned to the exact version the A2-UI renderer's binder resolves, since a Zod 3 consumer must share that single install for its schemas to be assignable.

### Patch Changes

- [#8534](https://github.com/coveo/ui-kit/pull/8534) [`6ba526c`](https://github.com/coveo/ui-kit/commit/6ba526c56f1543a16c119c81b96e3d456a4cd158) - Expose `response.a2uiMessages`, the turn's A2-UI message stream downgraded to the v0.9 shape renderers consume, so consumers can pass it straight to a renderer instead of converting v1.0 themselves.

  Agent Gateway emits A2-UI v1.0 exclusively while every available renderer (`@copilotkit/a2ui-renderer`, via `@a2ui/web_core/v0_9`) consumes v0.9, and no v1.0-capable renderer exists yet. Thermidor performs that downgrade on the consumer's behalf, as a derived projection of `activities` — the activities themselves stay raw v1.0. This is deliberately interim and will be removed in a breaking change once a v1.0-capable renderer ships; see the ADR-015 addendum for the recorded rationale and retirement condition.

## 0.2.0

### Minor Changes

- [#8501](https://github.com/coveo/ui-kit/pull/8501) [`58a1787`](https://github.com/coveo/ui-kit/commit/58a1787b66b78d0033232f4a378e3e6dab2c40aa) - Rework `@coveo/thermidor` into a lean session client for the unified converse endpoint.

  The engine/interface/Redux/facade stack is removed and replaced by a single `createSession(config)` factory returning a `Session` that exposes an observable list of `Turn`s folded from the SSE stream, plus a generic, schema-validated remote controller vended from the session. The contracts schema, endpoint URL, and context are consumer-injected, and `zod` is now a peer dependency. This is a breaking change to the entire public surface.

### Patch Changes

- [#8512](https://github.com/coveo/ui-kit/pull/8512) [`667f3e6`](https://github.com/coveo/ui-kit/commit/667f3e6cf552758340f7f15f9aad33fd232935e3) - Persist Gateway session metadata from AG-UI run events so remote actions stay in the active conversation.

- [#8503](https://github.com/coveo/ui-kit/pull/8503) [`1dbe710`](https://github.com/coveo/ui-kit/commit/1dbe710536179c7f2dbfe1a6cfd342372ce67721) - Use Thermidor Schema beta.5 so the session client exposes the canonical commerce action contracts.

## 0.1.0

### Minor Changes

- [#8482](https://github.com/coveo/ui-kit/pull/8482) [`7891c28`](https://github.com/coveo/ui-kit/commit/7891c284d971f81499a60755aae75e8841791064) - Trimmed `@coveo/thermidor` to the minimal surface consumed by the `demo-schema-react` sample (the unified conversational + `@coveo/thermidor-schema` experience).

  - Removed the legacy `/converse` generative stack, the standalone search/commerce controllers and `public/actions` helpers, the non-unified interface builders (`buildGenerativeInterface`, `buildSearchInterface`, `buildCommerceInterface`), and the internal API/feature machinery that only supported them.
  - Reduced the public API to what the sample uses: `Engine`, `buildGenerativeUnifiedInterface`, `buildUnifiedConverseController`, `buildRemoteController`, `selectRemoteControllerState`, and their supporting types (`GenerativeUnifiedInterface`, `Controller`, `UnifiedConverseControllerState`, `RemoteController`, `RemoteControllerSource`, `ComponentType`, `Activity`, `AgentMessage`, `AgentResponse`, `ReasoningStep`, `ToolCallStep`, `Turn`).
  - Pruned all now-unused exports and dead files across the remaining internal modules, and enabled Knip enforcement for the package to keep it from regrowing.
  - Removed the client-side commerce state-management layer entirely. In the unified experience the remote controller derives all component state from the A2UI snapshot (`agentResponse.state`), so the feature slices/actions/selectors (`facets`, `sort`, `pagination`, `product-list`, `search-box`, `query-correction`, `triggers`), the `commerce-search`/`commerce-query-suggest` API subsystems, and the surface-hydration → slice population they fed were all dead in production (exercised only by their own tests). Surface hydration now produces the routed interface + snapshot only.

### Patch Changes

- [#8484](https://github.com/coveo/ui-kit/pull/8484) [`612cd2b`](https://github.com/coveo/ui-kit/commit/612cd2b608212ce149dbf57efb4d04fee14adeaa) - Removed the remaining dead code in `@coveo/thermidor` after the unified-surface trim.

  - Removed the orphaned snapshot-hydration chain: `Engine.storeHydrationSnapshot` (method, wiring, private impl, `#hydrationSnapshots` map and the `#adoptSlice` consumption branch) and the `generative-hydration.ts` module (`getOrCreateHydrateFromSnapshotAction`), which no runtime code path reached.
  - Removed `deserializeToGenerativeState` (test-only; the controller uses its own private hydration), keeping the still-used `SerializedConverseState` / `SerializedTurn` types.
  - Pruned dead interface-framework types (`SearchInterface`, `CommerceInterface`, `ActionIntent` and its `*Context` inputs, the `search`/`commerce` `InterfaceRegistry` entries) and the matching dead barrel re-exports.
  - Removed unreferenced request context types in the unified endpoint types, the unused `getActiveMessage` selector, and the test-only configuration selectors (`getOrganizationId` / `getAccessToken` / `getEndpoint` and the `createConfigurationSelectors` factory).

- [#8452](https://github.com/coveo/ui-kit/pull/8452) [`95a2707`](https://github.com/coveo/ui-kit/commit/95a2707b292ee5f67aa9f6082a874363113c0c29) - Updated `@coveo/thermidor-schema` dependency to `1.0.0-beta.3`.

## 0.0.3

### Patch Changes

- [#8319](https://github.com/coveo/ui-kit/pull/8319) [`6917368`](https://github.com/coveo/ui-kit/commit/69173688c232edd4beced6df237795ec23e89747) - Export schema-derived remote controller contract, state, and action types from the public package entry point.

## 0.0.2

### Patch Changes

- [#8182](https://github.com/coveo/ui-kit/pull/8182) [`03b4030`](https://github.com/coveo/ui-kit/commit/03b4030581c49ab0304d1608bd79701d47340d2e) - Keep unified turns streaming until their terminal event, distinguish unified generative interfaces from legacy ones, and translate incremental commerce sort updates.

- [#8182](https://github.com/coveo/ui-kit/pull/8182) [`03b4030`](https://github.com/coveo/ui-kit/commit/03b4030581c49ab0304d1608bd79701d47340d2e) - Route unified endpoint calls without temporary AgentCore runtime overrides.

## 0.0.1

### Patch Changes

- [#7884](https://github.com/coveo/ui-kit/pull/7884) [`75d07f2`](https://github.com/coveo/ui-kit/commit/75d07f242050a9b293450fc53798a025d78ac96d) - Publish initial version of `@coveo/thermidor`.
