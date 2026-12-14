# Converse conformance suite

Language-neutral scenarios that pin the behaviour of the Converse SDK. Each scenario is a JSON file: the contracts and configuration a session starts with, the HTTP exchanges its endpoint answers with, the steps an integrator takes, and what the session must look like after them.

The TypeScript SDK (`@coveo/converse`) runs every scenario in CI (`src/conformance/conformance.test.ts`, part of `pnpm run test`). The Swift and Kotlin SDKs run the same files with their own runners. The scenarios are the contract that keeps these hand-written ports in step, so no TypeScript is needed to read or run them.

**The rule:** a change to the SDK's behaviour updates the scenarios that pin it, or adds one, in the same pull request. A port is conformant when it passes every scenario.

```
conformance/
├── README.md               # This file: the format and how to run it
├── scenario.schema.json    # JSON Schema (2020-12) of a scenario file
├── defaults.json           # The configuration a scenario's config overrides
├── contracts/              # Shared component contracts, by name
├── recipes/                # Inputs of the recorder (see "Recording a scenario")
└── scenarios/<area>/<behaviour>.json
```

The directory is repository-only: the npm package ships `dist/` alone.

## A scenario

```json
{
  "$schema": "../../scenario.schema.json",
  "description": "A RUN_ERROR fails the turn with reason failed and keeps the Gateway's code as errorCode.",
  "contracts": "commerce",
  "config": {"initialize": false},
  "transport": [
    {
      "label": "prompt",
      "request": {"body": {"message": "hi", "action": null}},
      "response": {
        "body": [
          {"event": {"type": "RUN_STARTED", "threadId": "t", "runId": "r"}},
          {"event": {"type": "RUN_ERROR", "message": "Timed out", "code": "AGENT:UPSTREAM_TIMEOUT"}}
        ]
      }
    }
  ],
  "steps": [
    {"do": "create"},
    {"do": "dispatchAction", "action": {"name": "submitPrompt", "payload": {"prompt": "hi"}}},
    {
      "do": "expect",
      "snapshot": {
        "turns": [
          {
            "id": "$turn1",
            "input": {"prompt": "hi"},
            "response": {"activities": [], "surfaces": []},
            "status": "error",
            "reason": "failed",
            "errorCode": "AGENT:UPSTREAM_TIMEOUT"
          }
        ]
      }
    }
  ]
}
```

| Field         | Meaning                                                                                                        |
| ------------- | -------------------------------------------------------------------------------------------------------------- |
| `description` | The behaviour, in a sentence or two. The file name says it in a few words.                                     |
| `quirk`       | Set when the scenario pins a known quirk (see [Known quirks](#known-quirks)): its key in that list.            |
| `contracts`   | The component contracts, inline or as the name of a file in `contracts/` (see [Contracts](#contracts)).        |
| `config`      | The session configuration, over `defaults.json` (see [Configuration](#configuration)).                         |
| `transport`   | The exchanges the endpoint answers, in the order the session sends its requests (see [Transport](#transport)). |
| `steps`       | What happens, in order (see [Steps](#steps)).                                                                  |

## Contracts

A port has no Zod, so contracts are JSON Schemas (2020-12), by component name:

```json
{
  "Pagination": {
    "state": {
      "type": "object",
      "properties": {"page": {"type": "integer", "minimum": 0}},
      "required": ["page"],
      "additionalProperties": false
    },
    "actions": {
      "selectPage": {
        "type": "object",
        "properties": {"page": {"type": "integer"}},
        "required": ["page"]
      }
    }
  },
  "CommerceSearch": {}
}
```

- `state` is the schema of the component's state (`/state/<nodeId>` in the data model). A component without one has no state.
- `actions` maps each action name to the schema of its payload (the renderer action's `context`). An action not listed is refused.
- A partial `updateDataModel` (a path beneath `/state/<nodeId>`) is validated against the sub-schema reached by following `properties` one path segment at a time; a segment with no sub-schema drops the op.

The TypeScript runner builds the Zod union the SDK takes (`src/conformance/contracts.ts`, with `z.fromJSONSchema`). A port builds its own contract type from the same schemas.

`contracts/commerce.json` is a small hand-written catalog most scenarios share. `contracts/mock-converse-api.json` lists the components `@coveo/mock-converse-api` sends, each with an object state and object payloads, for recorded scenarios: it checks no field, so partial writes beneath a node's state are dropped.

## Configuration

`config` holds the serializable part of `SessionConfig`. A key it leaves out takes its value from `defaults.json`, and a `create` or `restore` step's own `config` overrides both.

| Key                                                           | Meaning                                                                                                          |
| ------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `organizationId`, `accessToken`, `endpoint`                   | As in `SessionConfig`. The default `endpoint` is `https://converse.test/converse`.                               |
| `agentConfigurationId`, `trackingId`                          | The request scope, sent with every request.                                                                      |
| `navigatorContext`                                            | What the navigator context provider returns, until a `setContext` step replaces it.                              |
| `commerceContext`                                             | What the commerce context provider returns; `null` (the default) creates the session without one.                |
| `sessionId`, `sessionToken`, `initialize`, `sessionToRestore` | As in `SessionConfig`. `initialize` defaults to `false` here, so most scenarios script no `initialize` exchange. |

## Transport

The runner replaces the HTTP client: each request the session sends takes the next exchange in `transport`. A request when none is left, or one that doesn't match its exchange's `request`, fails the scenario, and so does an exchange no request used by the end.

`request` is a matcher, every key optional: `url`, `method`, `headers` (names compared in lower case), `keepalive`, and `body`, a pattern for the JSON request body.

### Matching

A pattern matches a value as follows:

- an object checks only the keys it lists, each against its own pattern;
- `{"$absent": true}` as a key's pattern requires the key to be missing;
- `{"$any": true}` accepts any value that is present;
- an array matches an array of the same length, element by element;
- anything else must be equal.

### Responses

| Key              | Meaning                                                                                                                                                                                                     |
| ---------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `status`         | The HTTP status, `200` by default.                                                                                                                                                                          |
| `headers`        | Response headers; `content-type` defaults to `text/event-stream`, or `application/json` with `json`.                                                                                                        |
| `json`           | A JSON body, for an error answer (for example `{"errorCode": "AGENT:ACTION_IN_FLIGHT"}` with a `409`).                                                                                                      |
| `body`           | The body's parts, in order: `{"event": {...}}` is one SSE frame, `data: <compact JSON>\n\n`; `{"text": "..."}` is sent as is, so a frame can be split across parts or use `event:` lines, comments or CRLF. |
| `body[].delayMs` | The wait after the previous part (or the headers) before this one.                                                                                                                                          |
| `delayMs`        | The wait before the headers arrive. The request can be aborted meanwhile.                                                                                                                                   |
| `networkError`   | The request fails without an answer (after `delayMs`), as a dropped connection or DNS failure does.                                                                                                         |
| `end`            | Once every part is sent, the body `close`s (default), fails (`error`, after the reader took every part), or stays `open` until the session aborts it.                                                       |

When the session aborts a request, the call fails with an abort error if the answer hasn't come yet; otherwise the body fails with one.

## Time

The runner owns a logical clock, in milliseconds, that starts at `2026-01-01T00:00:00.000Z`: `Date`, timers and timestamps (an action's `timestamp`) read it. It moves only in an `advanceTime` or `awaitIdle` step. When it moves, it stops at each pending timer's due time and lets everything that timer starts finish before it moves on.

After every step, the runner settles: it lets everything that is ready at the current time happen (promise callbacks, stream reads, body parts without a delay), without moving the clock.

The retry jitter sits at its midpoint (factor `1`), so a backoff of 250 ms waits exactly 250 ms. A port gives its runner the same control over its clock and random source.

## Steps

| Step                                                            | What the runner does                                                                                                                                                                                                                                                                          |
| --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `{"do": "create", "config"?, "throws"?}`                        | Creates the session. With `"throws": true`, creating it must throw, and no session is kept.                                                                                                                                                                                                   |
| `{"do": "restore", "from" \| "blob", "config"?, "throws"?}`     | Creates a session from a serialized one: a blob an earlier `serialize` step saved (`from`), or one written inline (`blob`). It replaces the current session.                                                                                                                                  |
| `{"do": "dispatchAction", "action", "id"?}`                     | Calls `dispatchAction` without waiting for it: a `submitPrompt` (`{"name": "submitPrompt", "payload": {"prompt"}}`) or a renderer action (`{"name", "surfaceId", "sourceComponentId", "context"}`). An `id` lets an `expect` step check whether it has settled. A dispatch must never reject. |
| `{"do": "cancel"}`                                              | Calls `cancel()`.                                                                                                                                                                                                                                                                             |
| `{"do": "retry", "turn"}`                                       | Calls `retry()` with the turn's id; a placeholder such as `$turn1` stands for the id it replaces.                                                                                                                                                                                             |
| `{"do": "retryInitialization"}`                                 | Calls `retryInitialization()`.                                                                                                                                                                                                                                                                |
| `{"do": "serialize", "as"?, "expect"?}`                         | Calls `serialize()`, saves the blob under `as`, and compares the top-level fields of the normalized blob listed in `expect`, each exactly (a missing field compares as `null`).                                                                                                               |
| `{"do": "isConcurrent", "surfaceId", "name", "expect"}`         | Calls `isConcurrent()` and compares its answer.                                                                                                                                                                                                                                               |
| `{"do": "setContext", "navigatorContext"?, "commerceContext"?}` | Changes what the context providers return from now on.                                                                                                                                                                                                                                        |
| `{"do": "advanceTime", "ms"}`                                   | Moves the clock forward by `ms` (see [Time](#time)).                                                                                                                                                                                                                                          |
| `{"do": "awaitIdle"}`                                           | Moves the clock from one pending timer to the next until none is left. A stream left `open` keeps no timer.                                                                                                                                                                                   |
| `{"do": "expect", "snapshot"?, "requestsSent"?, "dispatches"?}` | Compares the top-level fields of the normalized snapshot listed in `snapshot`, each exactly; the number of requests sent so far; and whether each named dispatch is `pending` or `settled`.                                                                                                   |

## The normalized snapshot

An `expect` step compares a language-neutral projection of the session: the fields of `getSnapshot()` plus the session keys. A port produces exactly this JSON:

| Field                | Value                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| `sessionId`          | `session.sessionId`, or `null`.                                                                                                            |
| `sessionToken`       | `session.sessionToken`, or `null`.                                                                                                         |
| `initialization`     | `{activities, status, reason?, errorCode?}`, or `null` before any `initialize`.                                                            |
| `turns`              | Each turn as `{id, input: {prompt?, action?}, response: {activities, surfaces, agent?}, status, reason?, errorCode?}`.                     |
| `surfaces`           | Each live surface as `{surfaceId, rootComponentType, isLoading, readOnly?}`; `readOnly` appears only when `true`.                          |
| `a2uiMessages`       | The renderer stream: every A2-UI 1.0 message, unchanged.                                                                                   |
| `state`              | The validated data model by surface id: `{"<surfaceId>": {"state": {"<nodeId>": ...}}}`.                                                   |
| `request`            | `{kind: "initialize"}`, `{kind: "prompt", turnId}`, `{kind: "action", component, name, surfaceId, sourceComponentId, turnId?}`, or `null`. |
| `actionError`        | `{component, name, surfaceId, sourceComponentId, errorCode?}`, or `null`.                                                                  |
| `concurrentRequests` | Each as `{component, name, surfaceId, sourceComponentId}`.                                                                                 |
| `concurrentFailures` | Each as `{component, name, surfaceId, sourceComponentId, errorCode?}`.                                                                     |

- An activity is `{id, kind, replace, payload, metadata?}`, a tool call `{id, name, args, result?, status}`, and an agent message `{content, role}`.
- An optional member that is absent is left out (no `null`, no `undefined`); object key order doesn't matter, array order does.
- **Ids.** The turn ids the session generates become `$turn1`, `$turn2`, … in the order the turns first appear. An id the scenario supplied (in a restored blob, say) stays as is.
- **Errors.** Error messages are prose and are left out: `error` on a turn or the initialization, and `message` on `actionError` and on a concurrent failure. `reason` and `errorCode` carry the outcome.
- The normalized serialized blob is the output of `serialize()` with the same id and error rules.

## Running the suite

TypeScript, from `packages/converse`:

```bash
pnpm exec vitest run src/conformance       # The suite alone (pnpm run test runs it too)
CONFORMANCE_UPDATE=1 pnpm exec vitest run src/conformance
```

`CONFORMANCE_UPDATE=1` writes the actual values into every field an `expect` (or `serialize`) step lists, and the actual count into `requestsSent`, instead of comparing them. Use it to write the expectations of a new scenario or of a behaviour change, then review the diff: whatever it writes becomes the contract.

A port's runner:

1. Validates each file against `scenario.schema.json`.
2. Loads `defaults.json` and the named contracts.
3. Replaces the HTTP client with the scripted transport, the clock with the logical clock, and the retry jitter with its midpoint.
4. Runs the steps in order, settling after each one, and fails on the first mismatch, unexpected request, rejected dispatch or unused exchange.

## Recording a scenario

`scripts/record-scenario.ts` turns a live run into a scenario, for realistic multi-turn streams. A recipe (in `recipes/`) is a scenario whose `config.endpoint` names a live endpoint and whose `transport` is empty. The recorder drives the recipe's `create`, `dispatchAction`, `cancel` and `expect` steps against that endpoint, waiting after each one until the session is idle. It captures every exchange: each SSE frame becomes a body part, and the timing is dropped. It then replays the scenario on the logical clock in update mode to fill the expectations. In a recipe, an action's `"surfaceId": "$surfaceOf"` becomes the id of the live surface that holds its `sourceComponentId`, since the mock mints surface ids as it goes.

```bash
pnpm --filter @coveo/platform-mock-api --filter @coveo/mock-converse-api run build
pnpm --filter @coveo/mock-converse-api start &
RECIPE=conformance/recipes/mock-water-sports-session.json \
  OUT=conformance/scenarios/recorded/mock-water-sports-session.json \
  pnpm run record:scenario
```

## Known quirks

These scenarios pin current behaviour that is debt or a known issue; their `quirk` field names the entry.

- **`renderer-stream-bypasses-validation`**: `a2uiMessages` is built from the raw activities, so an `updateDataModel` that in-transit validation drops from `state`, and a `createSurface` data model node state that fails validation, still reach the renderer stream (recorded interim debt in `contributors/architecture.md`).

Outside the scenarios, the scripted transport fails an aborted body a microtask after the abort rather than at once. A real `fetch` fails it at once, before the session's own abort listener cancels its reader, and the session leaves that cancel's rejection unhandled (filed as a KIT bug). The delay lets the cancel go first, so the suite reports no unhandled rejection.
