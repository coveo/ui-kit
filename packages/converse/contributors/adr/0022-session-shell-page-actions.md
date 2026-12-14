---
status: Accepted
date: 2026-11-30
related:
  - ./0009-architecture-decision-charter-v2.md
  - ./0014-consumer-supplied-endpoint-and-schema.md
  - ./0018-session-scoped-surfaces-and-initialize.md
  - ./0019-turn-opening-actions.md
  - ./0020-cached-and-concurrent-actions.md
  - ./0021-delivered-log-actions.md
  - thermidor-schema/ADR-021 (session shell)
  - converse-schema/ADR-033 (`initialize` outside `SessionShell`)
  - https://coveord.atlassian.net/wiki/spaces/RD/pages/7176880290/Thermidor+Analytics
  - https://coveord.atlassian.net/browse/KIT-6813
---

# The app's own pages dispatch `SessionShell` actions, with no surface, as log-only actions

> Formerly Thermidor: this record predates the rename of `@coveo/thermidor` to the Converse SDK, `@coveo/converse`, and keeps the names of its time.

This ADR lets the app's own pages send actions the way `initialize` is sent
([converse-sdk/ADR-018](./0018-session-scoped-surfaces-and-initialize.md)), with the delivery of
[converse-sdk/ADR-021](./0021-delivered-log-actions.md).

## Context and Problem Statement

The [Thermidor Analytics RFC](https://coveord.atlassian.net/wiki/spaces/RD/pages/7176880290/Thermidor+Analytics)
logs shopper interactions through agent-gateway. Some of them happen outside any surface the
producer created: a product page view, a cart change in the app's own cart, a purchase at checkout.
The RFC proposes that the app dispatches them through the Converse SDK too, with the product's or
the order's fields and no `analyticsRef`, so agent-gateway logs the event without joining it to a
turn, and leaves the mechanism to this ADR.

The session cannot send them today:

- **Every action needs a component.** `dispatchAction` resolves `(surfaceId, sourceComponentId)` in
  the session's surfaces, and validates the payload against that component's contract. A product
  page or a checkout has no surface. Only `submitPrompt` and `initialize` are sent without one.
- **The `Cart` component is a contract without a component.** thermidor-schema declares a `Cart`,
  whose state has no fields and whose actions are `updateCart` and `purchase`. No producer emits it,
  agent-gateway excludes it from agent surfaces, and no renderer draws it. Only the
  `storefront-preview` view lists it.
- **There is no `productView`.** No component or contract declares it.
- **converse-sdk/ADR-021's delivery is per surface.** An action is log-only when the producer
  announces it in the `concurrentActions` of a surface. An action with no surface has no
  announcement to read.

The schema and the session already have an action sent with no surface: `initialize` is declared on
`SessionShell` and sent before any component exists (thermidor-schema/ADR-021). The session
validates it against the `SessionShell` member of the injected contracts. agent-gateway already
routes `updateCart` and `purchase` by name and logs them without a surface.

## Decision Drivers

- **No interaction is lost to the session's own rules** (RFC), including a `productView` or a
  `purchase` dispatched as the page loads, before the producer has answered anything.
- **Typed from the consumer's schema (charter MUST).** Names and payloads type-check from the
  injected contracts, as component actions do (converse-sdk/ADR-014).
- **The package names no action** (converse-sdk/ADR-019, converse-sdk/ADR-020), beyond the
  `SessionShell` and `initialize` it already names.
- **No change to what an app passes.** `contracts` stays the `ComponentContractsSchema` it already
  injects.
- **The app owns its pages and its cart.** It needs no surface, node or renderer to report what
  happens on them, and keeps no queue, retry or beacon of its own.
- **Analytics credentials stay out of the browser** (RFC): the action travels to the Converse
  endpoint with the session's authorization and request context, consent included.

## Decision Outcome

The actions an app dispatches from its own pages are declared on `SessionShell`, beside
`initialize`, sent with no surface, and delivered as log-only actions without an announcement.
Option B below.

It is the mechanism `initialize` already uses, so the app injects nothing new and the package names
nothing new. Option A needs an invisible node on every view, which a page may not have yet. Option C
gives these actions a contract of their own, at the cost of a new kind of schema document and a
breaking change to `contracts`. Option D lets every component action type-check from a page.
Option E names actions in the package. Option F puts analytics credentials in the browser. Option G
waits for an announcement that a page loading may not have yet.

### The contract

The page actions; the last row is the components' `updateCart`, for comparison:

| Action        | Declared on                       | Payload                                                    | `analyticsRef` |
| ------------- | --------------------------------- | ---------------------------------------------------------- | -------------- |
| `productView` | `SessionShell`                    | The product's `productId`, `name` and `price`              | None           |
| `purchase`    | `SessionShell`                    | As `Cart`'s today: `products` and `transaction`            | None           |
| `updateCart`  | `SessionShell`                    | As `Cart`'s today: the product, `quantity` and `operation` | None           |
| `updateCart`  | The four product components (RFC) | The same cart fields                                       | Optional       |

- **The page actions are the actions of `SessionShell` other than `initialize`.** Its description
  states the rule: they are sent with no surface and only log.
- **No page action has an `analyticsRef`**, since a page never has one. Payloads are closed, so one
  that carries it is withheld.
- **The RFC's other actions**, `productClick` and `documentClick`, are dispatched only from
  components, and are not page actions.
- **`Cart` is removed:** its actions move to `SessionShell`, and the `storefront-preview` view no
  longer lists it.

### The SDK API

The app passes nothing new to `createSession`, and builds a page action as a component builds its
own, typed with the schema's `SessionShellAction`, then passes it to `session.dispatchAction`:

```ts
import type {SessionShellAction} from '@coveo/thermidor-schema';

const productViewAction: SessionShellAction = {
  event: {
    name: 'productView',
    context: {productId: 'prod-hiking-boot-1', name: 'Waterproof Hiking Boot', price: 149.99},
  },
};
void session.dispatchAction(productViewAction);
```

- `dispatchAction` accepts an action of the `SessionShell` member of the injected contracts,
  `initialize` excluded, with its `context` typed as that action's payload. A constant typed
  `SessionShellAction` passes, narrowed to the action it holds. With contracts that declare no
  `SessionShell`, no page action type-checks.
- The context is validated against `SessionShell`'s contract before it is sent, as `initialize`'s
  is. An unknown name or an invalid context is withheld with a development warning.
- `initialize` stays the package's: dispatched as a page action, it does not type-check, and is
  withheld at runtime with a development warning.
- An `analyticsRef` in a page action is a type error, unless the constant is typed with a product
  component's action, such as `ProductListAction`: its `updateCart` type-checks, and validation
  withholds it.

### On the wire

A page action is sent as `initialize` is, with no `surfaceId` and no `sourceComponentId`, and with
the session's request context, its `capture` consent included:

```json
"action": {
  "name": "purchase",
  "timestamp": "2026-11-30T14:09:00.123Z",
  "context": {
    "products": [{"productId": "prod-hiking-boot-1", "quantity": 1, "price": 149.99}],
    "transaction": {"id": "order-1042", "revenue": 149.99}
  }
}
```

### Delivery

The session sends a page action as converse-sdk/ADR-021 sends a log-only action: every dispatch at
once, never aborted or superseded, with `keepalive: true`, applying nothing from its answer, and
failing with a development warning only. It needs no announcement, and differs in two ways:

- **No surface.** It is sent whether the shell exists or not, and no read-only or replaced-shell
  rule applies.
- **No token required.** It carries the session's keys when the session holds them, and is sent
  without them otherwise: before `initialize` answers, after it failed, or with
  `initialize: false`.

### What the producer does

agent-gateway:

- **accepts an action of `SessionShell` with no `sourceComponentId`**, as it does `initialize`, and
  rejects any other action without one, as today;
- **handles a page action outside the turn slot**, as converse-sdk/ADR-021's log-only actions, and
  logs it even when the client is gone;
- **logs a page action with or without session keys**, and with keys it no longer knows, since a
  page action reads nothing from the session. It never starts a session for one;
- **routes `productView`** to `ec.productView`, as it routes `updateCart` and `purchase`.

## Impact on the Charter

- **Faithful transmission and rendering (MUST):** improved. Interactions on the app's own pages
  reach the producer.
- **Public API independence (MUST):** unchanged. A page action has the shape of a component's
  action, and the package names no page action.
- **Best-in-class DX (MUST):** improved. Page actions are typed from the injected contracts, with no
  node to mount and nothing new to inject.
- **Simplicity (SHOULD):** slightly worse: a dispatch with no surface and no session token, on the
  rule `initialize` already follows.

## Consequences

- **Positive:** a product page, a cart and a checkout log their interactions through the session
  they already hold, even as the page loads. A new page action is a schema and producer change,
  with no package release.
- **Negative:**
  - A page action is never joined to a turn: it carries no `analyticsRef`.
  - It is lost as converse-sdk/ADR-021's log-only actions are: withheld for an invalid payload, or
    failed on the network or in the browser. A producer that does not deduplicate counts every
    dispatch, so a checkout dispatches `purchase` once per order.
  - `SessionShell` holds actions unrelated to its surface. An action added to it later that does
    more than log would have its answer dropped; its description states the rule.
  - Removing `Cart` breaks the types of a consumer that names it, although no producer emits it.
  - The RFC expects that an action that only logs today may steer the conversation later. A
    component's action can, once the producer stops announcing it as log-only. A page action
    cannot: that needs a new decision and an SDK release (see Option G).
- **Neutral:** a page action cannot change what the shopper sees; an interaction that must belongs
  on a component.

## Implementation and Follow-up

- The schema change is expand then contract: thermidor-schema adds the page actions to
  `SessionShell` and states the rule; agent-gateway does as above, reading `updateCart` and
  `purchase` from their new definitions; the package ships page actions; then thermidor-schema
  removes `Cart`, from its components and from the `storefront-preview` view.
- thermidor-schema decides how the two `updateCart` payloads share their cart fields. With `allOf`
  and `additionalProperties: false`, an extended definition would reject `analyticsRef`, so it takes
  `unevaluatedProperties: false`, or shared fields and two closed payloads, per its composition
  conventions.
- The Java projection generates one `updateCart` class per payload. agent-gateway reads an
  `updateCart` with no surface as `SessionShell`'s.
- The package: `dispatchAction` recognizes an `{event: {name, context}}` as a page action,
  validates it with `validateActionPayload('SessionShell', name, context, contracts)`, and sends
  it on converse-sdk/ADR-021's log-only path with no surface. Its type derives the page actions
  from the `SessionShell` member of the contracts.
- thermidor-schema types each `context` of `SessionShellAction` as its payload. Its action unions
  widen some fields today, such as `updateCart`'s `price` to `unknown`, which the package's type
  rejects.
- demo-schema-react dispatches `productView` from its product page, `updateCart` from its cart and
  `purchase` on its order confirmation.
- A click on a product the app renders itself is out of the RFC's scope; it would be a new page
  action.
- agent-gateway documents page actions in `docs/commerce-protocol.md`, so any consumer can send
  them. The Explore team, which owns agent-gateway, reviews this ADR.

## Amendment: `initialize` is declared by no component

Accepted on 2026-12-14 (KIT-6817). The schema's `SessionShellAction` held `initialize`, the one
action of `SessionShell` that is not a page action, so a constant typed with it passed
`dispatchAction` only where TypeScript kept it narrowed to the action it holds: not in a function
declaration, as a parameter, or imported. converse-schema/ADR-033 moves `initialize` out of
`SessionShell` to an action definition that no component declares. This ADR's mentions of
`initialize` on `SessionShell` describe the schema before it.

- **The page actions are the actions of `SessionShell`**, with no exception. Its description
  states the rule.
- **`SessionShellAction` holds the page actions only**, so a constant typed with it type-checks
  wherever it is passed to `dispatchAction`:

  ```ts
  function onProductPageLoad() {
    void session.dispatchAction(productViewAction);
  }
  ```

- **`dispatchAction` still excludes `initialize`**, from its type and at runtime, for contracts
  from before converse-schema/ADR-033, which declare it on `SessionShell`.
- **Only page actions are validated against `SessionShell`'s contract.** The session no longer
  validates `initialize` against the contracts
  ([ADR-018, as amended](./0018-session-scoped-surfaces-and-initialize.md#amendment-initialize-is-declared-by-no-component)).

## Considered Options

### Option A: keep `Cart` as a component on the session shell

- **Summary:** the producer adds a `Cart` node, with `productView`, to the shell of every view, and
  the app dispatches from it without drawing it.
- **Pros:** no new rule in the session.
- **Cons:** a component never drawn, which the producer must emit on every view. A page whose shell
  has not arrived, or whose initialization failed, has no node to dispatch from, and
  converse-sdk/ADR-021's announcement arrives after the page loads.

### Option B (selected): actions of `SessionShell`, sent with no surface

- **Summary:** the page actions are declared on `SessionShell`, beside `initialize`, and sent with
  no surface, validated against `SessionShell`'s contract.
- **Pros:** no new contract, injection or name in the package. Validation reads the contract, not a
  node, so a page action can be sent before the shell exists.
- **Cons:** `SessionShell` is both the root of the session's surface and the holder of the session's
  surfaceless actions, a role that grows with each page action (see Option C).

### Option C: a `session` contract beside the component contracts

- **Summary:** the schema declares the actions sent with no surface, `initialize` and the page
  actions, in a contract of their own. The schema exports it with the component contracts as one
  schema, and the app passes it as `contracts: {components, session}`.
- **Pros:** the actions sent with no surface have a home apart from any component. They are sent
  with no surface by where they are declared, not by a rule in a component's description, and
  `SessionShell` is only the root of the session's surface. The app still imports one schema.
- **Cons:** a new kind of schema document, projected to Zod, Java and Python; a breaking change to
  `contracts` for every consumer; and `initialize` leaves `SessionShell`, reversing
  thermidor-schema/ADR-021, which declared it there to avoid a session-level action concept, and
  converse-sdk/ADR-018.
- **Possible evolution:** if actions sent with no surface keep coming after the page actions, a
  `session` contract takes them over, with `initialize`. Not adopted until then.

### Option D: validate against any component that declares the action

- **Summary:** a dispatch with no surface is valid if any component declares an action of that name
  whose payload accepts it.
- **Pros:** no schema change beyond `productView`.
- **Cons:** every component action, such as `selectPage`, type-checks from a page and fails only at
  the producer. The schema cannot say which actions are meant for pages.

### Option E: one method per action in the package

- **Summary:** `session.logProductView(product)`, `session.logPurchase(order)`.
- **Pros:** the most explicit API.
- **Cons:** the package names actions and owns their payloads, against converse-sdk/ADR-019, and
  each new action needs a package release.

### Option F: the app logs these events itself

- **Summary:** the app sends `ec.productView`, `ec.cartAction` and `ec.purchase` with Headless or
  Relay.
- **Pros:** nothing to build in the Converse SDK or agent-gateway.
- **Cons:** the RFC rejects it: analytics credentials in the browser, and consent, currency and
  `meta` built in two places.

### Option G: the producer announces page actions as log-only

- **Summary:** Option B, with `initialize`'s answer announcing which page actions are log-only.
- **Pros:** the producer could make a page action open a turn later without a client release.
- **Cons:** a page action dispatched before `initialize` answers, or after it failed, has no
  announcement to read. Today, with no surface to write to, its answer has nothing to change.
- **Possible evolution:** a page action stays log-only by default, unless `initialize`'s answer
  announces otherwise. The default applies until that answer, so nothing is lost as the page loads,
  and the producer can then change an action without a client release. Not adopted until a page
  action needs it.
