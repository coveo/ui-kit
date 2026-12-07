---
'@coveo/thermidor': minor
---

Carry the A2-UI v1.0 messages of Agent Gateway to the renderer unchanged, for any A2-UI 1.0 renderer: a published library, such as `@a2ui/react`, or one you build.

- `session.a2uiMessages` holds the messages as Agent Gateway sent them: a `createSurface` keeps its inline `components` and `dataModel`, and an `updateDataModel` with `value: null` deletes its key, in `session.state` too. Only messages whose envelope `version` is `"1.0"` enter the session: any other is dropped before it reaches `session.surfaces`, `session.state` or the stream. So is a message that carries no operation or more than one, a surface operation without a `surfaceId`, an `updateDataModel` without the `value` A2-UI 1.0 requires, and an `updateDataModel` whose `path` has an empty token (`/a//b`, or a trailing `/`).
- The stream still follows the surface lifecycle across runs, so one renderer can process it: a `deleteSurface` precedes a `createSurface` that replaces a live surface, and an `updateComponents` or `updateDataModel` for a surface that is not live is left out, as is a `deleteSurface` for a surface the stream never created.
- `session.dispatchAction` takes the `action` object of the A2-UI 1.0 renderer-to-agent message, `{name, surfaceId, sourceComponentId, context, timestamp}`, so any 1.0 renderer's action handler can pass it on. With `@a2ui/web_core`, for example, it is the handler as is: `new MessageProcessor(catalogs, session.dispatchAction)`.
- A `createSurface` without a `catalogId` now creates a surface in `session.surfaces`, since A2-UI v1.0 makes the default catalog optional.

**Breaking:** `session.a2uiMessages` and `SessionSnapshot.a2uiMessages` are A2-UI v1.0 messages (`A2uiMessage`) instead of v0.9 ones (`A2uiV09Message`, removed). `session.dispatchAction` takes an `A2uiRendererAction` instead of an `A2uiClientMessage` (removed), whose `userAction` it no longer unwraps. Sessions serialized by earlier versions can no longer be restored: `createSession` throws an error named `UnsupportedSerializedSessionVersionError` for them, so catch it and start a new session.
