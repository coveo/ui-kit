# Converse Demo Schema React

A React sample demonstrating contract-driven A2-UI rendering using `@coveo/converse-schema`.

This sample uses catalog-based A2-UI resolution with validated component contracts from `@coveo/converse-schema`.

## Running locally with the Mock API

```bash
pnpm dev:mock
```

This single command:

1. Force-builds `@coveo/platform-mock-api`, `@coveo/mock-converse-api`, and `@coveo/converse`
2. Builds the sample `@samples/converse-demo-schema-react`
3. Starts the mock Converse API on port 3456
4. Starts the Vite dev server at http://localhost:5173 (pointing to `http://localhost:3456/schema`)

The mock API is automatically stopped when you close Vite (Ctrl+C).

With `VITE_COVEO_ENDPOINT=http://localhost:3456/schema` and the Vite proxy off, the sample posts to the mock's `/schema/api/preview/organizations/:orgId/converse` route, which serves the schema-driven templates (`schema-response-*.ts` in `@coveo/platform-mock-api`). `/schema/rest/organizations/:orgId/commerce/unstable/agentic/converse` and the short `/converse-schema` route serve the same templates. The `/converse`, `/rest/...` and `/api/preview/...` routes, without the `/schema` prefix, serve older templates this sample does not support.

### The progress block

Every turn the agent runs sends its progress as a `ProgressBlock` surface (Converse ADR-028), which the sample draws above the answer in place of the thinking block. In the mock, the agent's prompts below send one; searches, answered by the gateway, don't.

### Mock scenarios

| Prompt                                                                     | Scenario                                                                                                                                                                                         |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `water sports`                                                             | Stateful decomposed commerce search with products, breadbox, pagination, sorting, and brand, price, and category facets                                                                          |
| `build a beginner surfing kit with budget, mid-range, and premium options` | BundleDisplay with 3 tiers (Budget/Mid-Range/Premium), a ProductSummary per slot, and NextActionsBar                                                                                             |
| `i like cold-water surfing. compare wetsuits for it`                       | ComparisonTable with 3 wetsuits, images, prices, annotations (Standout/Trade-off/Best for), an Additional information row with related documents (6, 2 and none), AI Summary, and NextActionsBar |
| `boating safety`                                                           | Discovery with 2 ProductCarousels (Life Jackets + Boating Safety Gear) and NextActionsBar                                                                                                        |
| `tell me more about the thermoflex winter wetsuit`                         | ProductResearchCard for the ThermoFlex Winter Wetsuit with a summary, 4 bullets, 6 related documents, and NextActionsBar                                                                         |
| Any other text (fallback)                                                  | NextActionsBar with suggested follow-up actions                                                                                                                                                  |

## Available scripts

| Command                  | Description                                                                      |
| ------------------------ | -------------------------------------------------------------------------------- |
| `pnpm dev`               | Start dev server against a live backend (no configuration needed)                |
| `pnpm dev:local`         | Start dev server using your `.env.local`                                         |
| `pnpm dev:mock`          | Build deps, start mock API, and open dev server                                  |
| `pnpm dev:agent-gateway` | Start dev server against a local agent-gateway on port 8990 (needs `.env.local`) |
| `pnpm build`             | Type-check, then production build                                                |
| `pnpm typecheck`         | Type-check the sample against the installed schema and `@coveo/converse`         |
| `pnpm test`              | Run Vitest unit tests                                                            |
| `pnpm preview`           | Preview production build                                                         |

## Configuration

`pnpm dev` needs no configuration. It runs Vite in `demo` mode, which loads the
committed [`.env.demo`](.env.demo). In `demo` mode, Vite gives `.env.demo`
precedence over `.env.local`, so `pnpm dev` ignores your `.env.local`.

To point the sample at your own organization, copy `.env.example` to `.env.local`,
set `VITE_COVEO_ORGANIZATION_ID`, and run `pnpm dev:local`. With no
`VITE_COVEO_ORGANIZATION_ID` set, `pnpm dev:local` falls back to the public
`searchuisamples` organization — the same org and intentionally-public API key
the other samples use through `getSampleSearchEngineConfiguration()` — which has
the commerce agent enabled. Setting an organization opts out of those defaults
**as a bundle**: the agent configuration id, tracking id, locale, and platform environment all belong to
`searchuisamples`, so they are not mixed into another organization's
configuration. Set the ones you need alongside it: `VITE_COVEO_AGENT_CONFIGURATION_ID`,
`VITE_COVEO_TRACKING_ID`, `VITE_COVEO_LANGUAGE`, `VITE_COVEO_COUNTRY`, and
`VITE_COVEO_CURRENCY` are required. The locale is sent with every request through the
navigator context.

See [`src/public-sample-configuration.ts`](src/public-sample-configuration.ts).

Where requests go depends on the first of these that applies:

1. `VITE_COVEO_USE_VITE_PROXY` (on by default in development, except in `demo` mode, which turns
   it off): the sample posts to the Vite dev server, which proxies to the organization's
   platform host in its environment, or to `VITE_COVEO_ENDPOINT` when set.
2. `VITE_COVEO_ENDPOINT`: the sample posts to
   `<VITE_COVEO_ENDPOINT>/api/preview/organizations/<organizationId>/converse`.
3. Otherwise, the sample passes the organization's environment to `createSession` as
   `environment`, and Converse builds the URL on the organization's platform host. With
   `VITE_COVEO_ORGANIZATION_ID` set, the environment is `VITE_COVEO_PLATFORM_ENVIRONMENT`
   (`prod`, `dev`, `stg` or `hipaa`; `dev` when unset or invalid). The public `searchuisamples`
   organization is always `prod`. The converse API has no consumers on HIPAA yet.

## Cart

The `cartApi()` Vite plugin ([`vite-plugins/cart-api/`](vite-plugins/cart-api/)) serves a fake in-memory merchant cart API at `/api/cart` (one cart per `demo-cart-id` cookie). `useCart()` exposes it to components, and the session sends its items in `context.cart`. `index.html` loads `/api/cart/bootstrap.js` before the app so that `initialize` carries the shopper's cart.

Only the agent sees `context.cart` today. Search blocks, instant products and query suggestions read the cart that the schema's `Cart.updateCart` action fills, and nothing sends that action, so the cart doesn't affect search results. Who owns the cart is still being decided in ADR-021 ([#8846](https://github.com/coveo/ui-kit/pull/8846)).

## Pull-request previews

This sample is published as a [pkg.pr.new](https://pkg.pr.new) StackBlitz template,
so every PR that affects `@coveo/converse` gets a link that boots this app against
that PR's build of the package. Because it needs no configuration, the link is
runnable as-is.

`demo-multi-surface-react` is published the same way and reuses this sample's
components: its template carries a copy of `src/`, so changes here show up in both
previews.

The template set lives in
[`.github/actions/publish-preview/action.yml`](../../../.github/actions/publish-preview/action.yml).

## Architecture

The app is a single page managed by `AppShell`:

```
AppShell (the session's renderer stream, fed to one A2-UI message processor)
├── LandingPage        — The search box with suggestion pills, until the first prompt
├── ConversationPage   — One feed of every turn, search and conversation alike, with the search box pinned below
└── ProductPage        — A product's page, opened from a product's link, in place of the conversation
```

Every turn shows the blocks the server produced for it, in order: the agent's text and display surfaces, and the gateway's search blocks. A search, a facet selection and a question to the agent all stay on the same page.

- `AppShell` feeds `session.a2uiMessages`, the whole session's renderer stream, to a single renderer, so an update lands on its block wherever that block is in the feed. Surfaces live in the session (`@coveo/converse` ADR-018), and each turn's `response.surfaces` tells the page where to draw them. Actions go back to the session as they are.
- Only the latest turn's blocks are interactive. The session accepts actions on any live surface but those of a restored conversation's earlier turns; keeping earlier blocks read-only is the sample's choice, so blocks of earlier turns stay visible, selected facets included, but their controls are disabled.

### ConversationPage component tree

```
ConversationPage
├── ConversationThread (renders the list of turns)
│   └── per Turn:
│       ├── UserPromptBubble (the prompt, or the text of the follow-up chip that opened the turn)
│       ├── ProgressSurfaces (the agent's ProgressBlock, if the turn has one)
│       ├── ErrorTurnBlock (if error)
│       └── AgentResponseBlock
│           ├── ThinkingBlock (tool calls + spinner, if the turn has no ProgressBlock)
│           ├── StreamingMessage (streamed text)
│           └── TurnSurfaces (the turn's blocks; disabled unless it is the latest turn)
│               ├── A2UISkeleton (in place of a loading surface)
│               ├── ProductCarousel (dumb: reads resolved props from {"@path"} bindings)
│               ├── BundleDisplay (dumb: reads resolved tiers from props, draws the slot children they name)
│               ├── ComparisonTable (dumb: reads resolved products, attributes + related documents from props)
│               ├── ProductResearchCard (dumb: reads resolved product, summary, bullets + related documents from props)
│               ├── NextActionsBar (dumb: reads resolved action items; sends a follow-up action)
│               └── CommerceSearch (a gateway search block, see below)
└── SessionSearchBox (pinned below the feed: the session shell's search box)
```

**ConversationThread** iterates over turns and delegates rendering to the appropriate block based on turn status. The key path is through **AgentResponseBlock**, which orchestrates the streaming experience: first showing a thinking indicator, then streaming text, then the turn's blocks: a skeleton in place of each surface whose data model declares `isLoading` while the turn streams, and finally the resolved A2-UI catalog components once component state arrives via `/state/<id>` `updateDataModel` operations resolved into the renderer's data model.

The catalog renderers (ProductCarousel, BundleDisplay, ComparisonTable, ProductResearchCard, NextActionsBar) are **dumb**: each reads its resolved values directly from `props` (`@a2ui/react` resolves each `{ "@path": ... }` binding against its A2-UI data model), with no identity join and no controller hydration. A renderer sends an action with `context.dispatchAction`; the message processor hands it to `session.dispatchAction`, which `AppShell` gives `ConverseA2UIStream` as its action handler.

A `NextActionsBar` item starts a follow-up: Agent Gateway announces its actions as turn-opening with the bar, so `@coveo/converse` answers it in a new turn, which the page draws right below the answer it follows, with the chip text as the shopper's message.

**Search options** (agent-gateway ADR-008) are `NextActionsBar` items of type `searchOption`. The gateway keeps the search behind each one and forwards only `{text, type, optionId}`; tapping one dispatches `selectSearchOption {optionId, text}`, and the gateway opens a new commerce-search surface in a turn of its own, drawn below the answer it follows, with the option's text as the shopper's message. The mock API emits no search options; they need a local Agent Gateway.

### Session shell, query suggestions and instant products

The session sends `initialize` as soon as it is created, and the producer answers with the session shell: a surface that lives for the whole session, whose `SessionShell` root holds a `SearchBox`, its `QuerySuggestions` and its `InstantProducts`. `SessionSearchBox` draws it where the page's prompt input goes; until the shell arrives, or if it never does, a plain input stands in.

- `QuerySuggestions` sends the typed text with `fetchSuggestions` once typing pauses. When `session.isConcurrent` says the session sends `fetchSuggestions` beside the turn, a query is sent at once and a submit never waits for it; otherwise the latest query waits for the session to be free. Either way, a query typed while a prompt's turn locks the surface goes out when the turn ends, so it lists the recent queries the turn left. It reads `session.concurrentRequests` to know whether a newer list is coming, and `session.concurrentFailures` to tell a failed refresh from an applied one before it shows a removed recent query again. Without the announcement, this is best effort: a refresh counts as failed only when `session.actionError` names it as it resolves.
- `InstantProducts` sends the highlighted suggestion with `fetchInstantProducts` once the highlight holds for 150 ms, so moving quickly through the suggestions sends one request. The producer announces it as concurrent and cached, so the session sends it beside the turn and answers a query seen again from its cache; the panel shows only while `session.isConcurrent` says so. When `session.concurrentFailures` reports that the highlighted query's request failed, the panel says there are no products until the highlight moves or the query is sent again, whatever else the session sends; a slow answer keeps it loading.

The dropdown follows Atomic commerce's search box, keyboard navigation included.

### Search blocks (decomposed commerce)

A gateway search block is a decomposed commerce-search surface, drawn in the feed through the same renderer pipeline every other surface uses. The layout lives entirely on the A2-UI composition plane: the `commerce-search` root composes two `layout-stack` columns, and each generic `layout-stack` mounts its own children (in a column or row) by id.

The composition tree the mock emits is:

```
commerce-search (root)
├── search-sidebar   (layout-stack, column) → facet-manager → regular/numeric/category facets
└── search-main      (layout-stack, column)
    ├── breadbox
    ├── search-top    (layout-stack, row) → query-summary, sort
    ├── product-list
    └── search-bottom (layout-stack, row) → pagination, page-size
```

Each mounted node is a dumb catalog component (`CommerceSearch`, `LayoutStack`, `FacetManager`, the facets, `Breadbox`, `QuerySummary`, `Sort`, `ProductList`, `Pagination`, `PageSize`) that reads its resolved component state from `props` (`@a2ui/react` resolves the node's `{ "@path": ... }` bindings against its A2-UI data model). Container components mount their children by name following the standard A2-UI composition convention: `CommerceSearch` mounts `buildChild(props.sidebarChild)` and `buildChild(props.mainChild)`; `LayoutStack` and `FacetManager` mount their ordered `children` list in declared order. There is no positional read of the child list. Absent components render as empty slots without error.

There is no `search-box` on this surface: the query input is the session shell's search box pinned below the feed, so the composition starts at the `query-summary` row.

These controls dispatch component actions: an interaction (sort, page, page size, facet selection or search, breadbox) surfaces through the message processor's action handler and is sent through the session, one request at a time. The session recovers the dispatching component from its live surfaces, validates the action payload against the component's Zod action schema, and POSTs it over the HTTP Action_Channel; the producer replies with `/state/<id>` `updateDataModel` operations. Each control shows the shopper's choice optimistically until the reply lands, and the results dim meanwhile. In-progress facet-search input is held in local React state and is never written to the shared A2-UI data model.

### Product page

A product's link, in a block, in the instant products or in the cart, opens the product's page at `?product=<id>`, in place of the conversation, which stays as it was behind it. The page stands in for the store's own: it shows the product as the link showed it, which the sample keeps in `localStorage` since it has no catalog, with its category, badges, rating, price, availability and the other products of its group, and an add-to-cart control. Each page is a browser history entry, so Back returns to the conversation. See [IMPLEMENTATION.md](./IMPLEMENTATION.md#product-page).

### Analytics actions

Opening a product's link or changing the cart from a product sends `productClick` or `updateCart`, and opening a related document's link sends `documentClick`, each with the item's `analyticsRef` as the producer wrote it. The producer announces them as log-only, so they are sent at once, while an answer streams too, and outlive a link that navigates away. See [IMPLEMENTATION.md](./IMPLEMENTATION.md#analytics-actions).

The sample's own pages send the page actions, `SessionShell`'s, with no surface and no `analyticsRef`: the product page sends `productView` on each visit, the product page and the cart panel send `updateCart` with each change, and the cart sends `purchase` once an order is placed. They are typed with the schema's `SessionShellAction`, so `pnpm typecheck` and `pnpm build` fail when the installed schema or `@coveo/converse` no longer accepts them. See [IMPLEMENTATION.md](./IMPLEMENTATION.md#page-actions).

### Saved conversations

`SessionProvider` saves the session (`session.serialize()`) after each turn, and after each action that updates its results, in `localStorage`, under the conversation's id, titled by its first prompt, with keys scoped by organization and agent configuration. The tab remembers its current conversation in `sessionStorage`, so a reload resumes it with `sessionToRestore`, while a new tab or visit starts a new one. A duplicated tab, or one opened with `window.open`, copies `sessionStorage` and resumes the same conversation, as does the drawer when it opens a conversation another tab shows: the two tabs then compete for its shell, and the last one to save overwrites its transcript. A restored session sends `initialize` with its keys, and the producer resumes the session with a fresh shell; if it answers with another session, as when the saved one expired, the conversation is marked expired. A session expires about 30 days after it opened, whatever its activity, since a resume doesn't extend it, so a conversation used every day still expires around then. The page then throws away the session the producer answered with and shows the saved transcript read-only, under a banner, with a session restored without `initialize`, so it sends nothing but the [page actions](./IMPLEMENTATION.md#page-actions). A prompt there starts a new conversation. The drawer tags expired conversations, and opening one goes straight to that view. A conversation that cannot be restored is dropped. The drawer the top bar opens lists the saved conversations, newest first, to open one, or to rename or delete it from its menu, and starts a new one; on a narrow screen it slides over the page. A conversation is listed from its first prompt, before its answer is saved; a reload before then drops it. A renamed title is kept through later saves. While the conversation sends a request, such as a prompt, an action that locks the page, or `initialize`, the drawer doesn't start, open another or delete the current conversation, and a spinner takes the place of the "New conversation" icon. A restored conversation opens with its last prompt at the top of the view. The blocks of a restored conversation's earlier turns stay read-only, since the session refuses their actions but the log-only analytics ones, and its last turn that showed blocks stays live. When storage is unavailable or full, the page works the same without saving.

### Key modules

| Module                                                   | Role                                                                                                                                                                                                                                                                                                                                                            |
| -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/context/session.tsx`                                | Creates the `@coveo/converse` session of the current conversation and injects the `ComponentContractsSchema` it validates against; saves it after each turn, and swaps it for a new or saved conversation                                                                                                                                                       |
| `src/conversations/conversation-storage.ts`              | Saves conversations in `localStorage` (at most 20, oldest dropped first, and to make room) and remembers the tab's current one in `sessionStorage`                                                                                                                                                                                                              |
| `src/components/AppShell.tsx`                            | Reads the session through one `useSyncExternalStore(session.subscribe, session.getSnapshot)`, and feeds the session's renderer stream (`session.a2uiMessages`) to `ConverseA2UIStream`, with `session.dispatchAction` as its action handler                                                                                                                     |
| `src/components/ConversationDrawer/`                     | The drawer listing the saved conversations, to open, rename, delete or start one                                                                                                                                                                                                                                                                                |
| `src/components/SessionSearchBox/`                       | Draws the session shell's search box where the page's prompt input goes, a disabled input while the session opens, or a plain input if it opened without one                                                                                                                                                                                                    |
| `src/a2ui/SearchBox/`, `src/a2ui/QuerySuggestions/`      | The shell's search box: the input, and the completions of its query, fetched with `fetchSuggestions`                                                                                                                                                                                                                                                            |
| `src/a2ui/InstantProducts/`                              | The products of the search box's highlighted completion, fetched with `fetchInstantProducts` and drawn beside the completions on wide screens                                                                                                                                                                                                                   |
| `src/a2ui/surfaces.tsx`                                  | `ConverseA2UIStream` feeds the A2-UI v1.0 stream to one `@a2ui/web_core` message processor; `TurnSurfaces` draws one turn's surfaces with `@a2ui/react`'s `A2uiSurface`, or a skeleton for a loading one                                                                                                                                                        |
| `src/a2ui/components.tsx`                                | `createConverseCatalog()`: registers every catalog component (conversational: ProductCarousel, BundleDisplay, ComparisonTable, ProductResearchCard, ProductSummary, NextActionsBar; decomposed commerce: CommerceSearch, LayoutStack, FacetManager, RegularFacet, NumericFacet, CategoryFacet, Breadbox, QuerySummary, Sort, ProductList, Pagination, PageSize) |
| `src/a2ui/CommerceSearch/`                               | `commerce-search` root — composes the sidebar and main columns and mounts them by id via `buildChild(id)`                                                                                                                                                                                                                                                       |
| `src/a2ui/LayoutStack/`                                  | Generic layout container — stacks its declared children in a column or row (direction is a presentation node prop); reused for the sidebar, main, and top/bottom rows                                                                                                                                                                                           |
| `src/a2ui/session-request.tsx`                           | Reads the session's request in flight: the surface lock rule (`isBlocking`: every request but the facet search, suggestion and analytics actions it lists in `NON_BLOCKING_ACTIONS`, by component), `useGesture`, which runs a gesture's optimistic update in a transition that lasts until the session has answered it, `useLatestWhenFree` and `submitQuery`  |
| `src/a2ui/analytics-actions.ts`                          | `useAnalyticsActions`: the `productClick`, `updateCart` and `documentClick` a component sends, with the item's `analyticsRef`; `openHandlers` sends one when the shopper opens a link                                                                                                                                                                           |
| `src/a2ui/product-link.ts`                               | `useProductLink`: a product's link, to its page in the app through `ProductPagesContext`, or to its web page in a new tab without one                                                                                                                                                                                                                           |
| `src/context/page-actions.ts`                            | `usePageActions`: the `productView`, `updateCart` and `purchase` page actions of the product page and the cart, typed with the schema's `SessionShellAction`                                                                                                                                                                                                    |
| `src/components/ProductPage/`                            | The product page, the `?product=<id>` address it lives at, and the products it shows, kept as their links showed them                                                                                                                                                                                                                                           |
| `src/a2ui/use-optimistic-facet-search.ts`                | Keeps in-progress facet-search input in local React state and dispatches `search` once typing pauses; never writes in-progress input to the shared data model                                                                                                                                                                                                   |
| `src/a2ui/Skeleton/`                                     | Skeletons drawn in place of loading surfaces                                                                                                                                                                                                                                                                                                                    |
| `src/components/ConversationPage/AgentResponseBlock.tsx` | Orchestrates streaming display: ThinkingBlock → StreamingMessage → the turn's surfaces                                                                                                                                                                                                                                                                          |

### Data flow (conversational turn)

```
Backend (converse stream)
  ↓ SSE events (A2-UI v1.0 messages: createSurface + /state updateDataModel ops)
  ↓
Session (converse, via createSession) — folds each turn's response
  ↓ session.a2uiMessages (A2-UI v1.0, unchanged, only grows)
  ↓ turn.response.surfaces (rootComponentType, isLoading)
  ↓
AppShell — one renderer stream, loading placeholders from turn.response.surfaces
  ↓
ConverseA2UIStream — MessageProcessor.processMessages (catalog resolution + updateDataModel ops → renderer data model)
  ↓
TurnSurfaces (per turn)
  ├── A2UISkeleton for each loading surface while its turn streams
  └── A2UISurface (A2uiSurface) → catalog components (ProductCarousel, BundleDisplay, etc.)
        ↓ read resolved values from props ({ "@path": ... } bindings resolved by @a2ui/react)

Action dispatch (consumer → producer):
  context.dispatchAction → MessageProcessor action handler → session.dispatchAction
    → one request at a time → validate payload (Zod) → HTTP POST (Action_Channel)
  ↓
  producer replies with /state/<id> updateDataModel ops (re-resolved into the renderer)
```

See [IMPLEMENTATION.md](./IMPLEMENTATION.md#state-and-validation-model) for the state and validation model.

## Further reading

- [IMPLEMENTATION.md](./IMPLEMENTATION.md) — State and validation model, rendering, action dispatch, workarounds, and known limitations
