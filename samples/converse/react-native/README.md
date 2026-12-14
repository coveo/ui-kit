# Converse on React Native (Expo)

A minimal Expo app that runs `@coveo/converse` on Hermes: it opens a session, submits one prompt and shows the turn's status, the agent's text and how many A2UI messages it received. It renders no A2UI component, since no A2UI 1.0 renderer exists for React Native.

React Native is **compatible, not supported**: the SDK has no DOM code and its smoke test runs on Hermes, but no React Native app is in production with it, and the team doesn't test it on devices.

## What the runtime must provide

The SDK calls these globals. On Expo SDK 58 (React Native 0.88, Hermes V1), all but `crypto` come built in:

| Global                                 | Provided by                                                                 |
| -------------------------------------- | --------------------------------------------------------------------------- |
| `fetch` with a streaming `body`        | `expo/fetch`, which Expo installs as the global `fetch`                     |
| `ReadableStream`                       | `web-streams-polyfill`, which Expo's Metro config injects                   |
| `TextDecoder`                          | Hermes                                                                      |
| `AbortController`                      | React Native                                                                |
| `Headers`, `Request`                   | React Native's `whatwg-fetch` polyfill                                      |
| `structuredClone`                      | Expo                                                                        |
| `crypto.randomUUID`, `getRandomValues` | **Not provided.** This sample installs them from `expo-crypto` (see below). |

Without `crypto`, the SDK still works, but its ids fall back to `Date.now()` and `Math.random()`. [`src/polyfills.ts`](src/polyfills.ts) installs `expo-crypto`'s functions, then throws if a global from the table is missing. Import it before anything that imports `@coveo/converse`, as [`index.ts`](index.ts) does.

React Native's own `fetch` (`EXPO_PUBLIC_USE_RN_FETCH=1`) doesn't stream: it gives no `body`, so the session can't read the answer. Keep `expo/fetch`. On a bare React Native app without Expo, polyfill a streaming `fetch` and `ReadableStream` yourself.

`@coveo/converse-schema` validates with Zod 4, whose `instanceof` checks rely on `Symbol.hasInstance`. Older Hermes engines ignore it and fail with `Invalid element at key "…": expected a Zod schema` ([colinhacks/zod#5070](https://github.com/colinhacks/zod/issues/5070)). Hermes V1, the engine of React Native 0.88, implements it, but this hasn't been checked on a device yet.

## Run the app

Build the SDK and start the mock Converse API from the repository root:

```sh
pnpm turbo run build --filter=@coveo/converse --filter=@coveo/mock-converse-api
pnpm --filter @coveo/mock-converse-api start
```

Then start the app in Expo Go or a development build:

```sh
pnpm --filter @samples/converse-react-native start
```

The app sends its requests to the mock at `http://localhost:3456`. An Android emulator reaches the host at `10.0.2.2` instead, and a physical device at your machine's LAN address: set `EXPO_PUBLIC_CONVERSE_ENDPOINT` to the full converse URL, such as `http://10.0.2.2:3456/schema/api/preview/organizations/mock-org/agents/commerce/agui/converse`.

## The Hermes smoke test

`pnpm --filter @samples/converse-react-native test` typechecks the sample, then runs [`scripts/hermes-smoke.mjs`](scripts/hermes-smoke.mjs), which streams one turn on Hermes without a device or a simulator:

1. Metro bundles [`smoke/entry.ts`](smoke/entry.ts) with the app's Expo config.
2. React Native's own `hermesc` (Hermes V1) compiles the bundle, so the code the app ships must compile for its engine.
3. No Hermes V1 VM is published, so Babel lowers the bundle's classes, async functions and `instanceof` for the [Hermes v0.13.0 CLI](https://github.com/facebook/hermes/releases/tag/v0.13.0), the last release with a VM binary. The script downloads it and checks its SHA-256.
4. The CLI runs the bundle, written on one line, in its REPL. It has no network, so the bundle's `fetch` prints each request, and the script sends it to the mock Converse API and writes the response back through the REPL's stdin, chunk by chunk as it streams. Each message goes in as base64 to a fixed `__bridge.receive("…")` call, so no response data becomes code.

The test passes when the turn completes with A2UI messages, and the session showed a still-streaming turn with content before the response ended: the script cuts the response into 512-byte pieces, waits for Hermes to process each one, and holds the last one back until then. [`smoke/hermes-globals.ts`](smoke/hermes-globals.ts) gives the CLI what React Native and Expo give the app, from the same packages where it can.

It checks that the SDK's code compiles for Hermes V1 and runs on Hermes with the app's globals. It doesn't run React Native, Expo's native `fetch`, or Hermes V1 itself. Set `HERMES_SMOKE_VERBOSE=1` to print the REPL's output.
