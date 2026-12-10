---
status: Proposed
date: 2026-12-10
related:
  - https://coveord.atlassian.net/browse/KIT-6604
  - https://coveord.atlassian.net/wiki/spaces/JSUI/pages/7157252419
---

# Type the analytics configuration by protocol

## Context and Problem Statement

Headless sends usage analytics with Coveo UA (`analyticsMode: 'legacy'`) or Event Protocol (`'next'`, the default). The search, recommendation, Insight and Case Assist engines share one `AnalyticsConfiguration` type ([`src/app/engine-configuration.ts`](../../src/app/engine-configuration.ts)), and nothing in it says which protocol reads an option. An option that only Coveo UA reads compiles without the legacy mode, then does nothing on the Event Protocol paths. A planned v3 runtime warning covers `analyticsClientMiddleware` and `anonymous` for JavaScript; v4 can make it a compile error.

Three options configure only the Coveo UA client:

- `analyticsClientMiddleware` and `disableBrowserPrivacySignals`: the Coveo UA clients ([`src/api/analytics/search-analytics.ts`](../../src/api/analytics/search-analytics.ts), `insight-analytics.ts`, `case-assist-analytics.ts`) and the legacy actions ([`src/features/analytics/analytics-utils.ts`](../../src/features/analytics/analytics-utils.ts)). The engine applies `disableBrowserPrivacySignals` only with `analyticsMode: 'legacy'` ([`src/app/engine.ts`](../../src/app/engine.ts)).
- `anonymous`: the Coveo UA client only ([`src/api/analytics/base-analytics.ts`](../../src/api/analytics/base-analytics.ts)).

The public search and Insight action loaders (`loadSearchActions`, `loadInsightSearchActions`) prepare Coveo UA actions in either mode ([`src/features/search/legacy/search-actions.ts`](../../src/features/search/legacy/search-actions.ts), [`src/features/insight-search/legacy/insight-search-actions.ts`](../../src/features/insight-search/legacy/insight-search-actions.ts)). On that path the middleware can change the `customData` of the Search API request, which is built with `legacy-analytics-params.ts`. These loaders take Coveo UA analytics actions, so this ADR counts them as Coveo UA paths.

The closed RFC also named `runtimeEnvironment`, `documentLocation` and `originLevel3`. Event Protocol requests read them, and other options as well:

| Option                                         | Read in Event Protocol mode by                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `runtimeEnvironment`                           | `getVisitorID` ([`src/api/analytics/coveo-analytics-utils.ts`](../../src/api/analytics/coveo-analytics-utils.ts)), which sets the `clientId` of Recommendation, Insight and Case Assist requests                                                                                                                                                                                                                                                                          |
| `documentLocation`, `originLevel3`             | [`src/features/configuration/legacy-analytics-params.ts`](../../src/features/configuration/legacy-analytics-params.ts), as `documentLocation` and `documentReferrer`. Recommendation ([`src/features/recommendation/recommendation-actions.ts`](../../src/features/recommendation/recommendation-actions.ts)), Insight search and Insight query suggest ([`src/features/insight-search/`](../../src/features/insight-search/)) always use this builder, whatever the mode |
| `deviceId`, `userDisplayName`, `originContext` | Both parameter builders: [`src/features/configuration/analytics-params.ts`](../../src/features/configuration/analytics-params.ts) for Event Protocol, and `legacy-analytics-params.ts`                                                                                                                                                                                                                                                                                    |

The Commerce engine picks `enabled`, `proxyBaseUrl`, `source` and `trackingId` from `AnalyticsConfiguration` ([`src/app/commerce-engine/commerce-engine-configuration.ts`](../../src/app/commerce-engine/commerce-engine-configuration.ts)), and the same four from `UpdateAnalyticsConfigurationActionCreatorPayload` ([`src/features/commerce/configuration/configuration-actions.ts`](../../src/features/commerce/configuration/configuration-actions.ts)).

## Decision Drivers

- An option that does nothing in the selected mode should not compile.
- A v3 configuration that works as intended stays valid in v4.
- An option moves out of the shared type only if no Event Protocol code path reads it.
- No implementation changes protocol because of v4.

## Decision Outcome

`AnalyticsConfiguration` becomes a union selected by `analyticsMode`:

```ts
type AnalyticsConfiguration = EventProtocolAnalytics | LegacyAnalytics;

interface EventProtocolAnalytics extends SharedAnalytics {
  analyticsMode?: 'next';
  analyticsClientMiddleware?: never;
  anonymous?: never;
  disableBrowserPrivacySignals?: never;
}

interface LegacyAnalytics extends SharedAnalytics {
  analyticsMode: 'legacy';
  analyticsClientMiddleware?: AnalyticsClientSendEventHook;
  anonymous?: boolean;
  disableBrowserPrivacySignals?: boolean;
}
```

`SharedAnalytics` holds every other option: `enabled`, `originContext`, `originLevel2`, `originLevel3`, `runtimeEnvironment`, `deviceId`, `userDisplayName`, `documentLocation`, `trackingId`, `source` and `proxyBaseUrl`. The Commerce types pick their four options from `SharedAnalytics`, so their shape is unchanged.

`UpdateAnalyticsConfigurationActionCreatorPayload` ([`src/features/configuration/configuration-actions.ts`](../../src/features/configuration/configuration-actions.ts)) follows the same union: `EventProtocolAnalyticsConfigurationPayload | LegacyAnalyticsConfigurationPayload`, over `SharedAnalyticsConfigurationPayload`. It never had `analyticsClientMiddleware` or `disableBrowserPrivacySignals`, so its legacy side holds `anonymous` only.

A configuration that sets a legacy-only option without `analyticsMode: 'legacy'`, or with `'next'`, stops compiling, whether it is a literal or a typed variable. Only untyped JavaScript gets through.

Left unchanged on purpose:

- The Headless runtime: it keeps reading the legacy-only options whatever the mode. Only the types change, so JavaScript integrations and the action loaders above behave as in v3.
- Every engine keeps Event Protocol as its default. The Insight and Case Assist engines keep warning when they run in `next` mode (`warnIfUsingNextAnalyticsModeForServiceFeature` in `src/app/engine.ts`).
- `preprocessRequest`: Event Protocol events still bypass it.
- No option is renamed or moved out of the configuration.
- `trackingId` stays optional outside Commerce.
- The runtime validation: the engine schema validates only the keys it lists, and ignores the others ([`packages/bueno/src/values/complex-value.ts`](../../../bueno/src/values/complex-value.ts)). The magic cookie still forces `next` mode at runtime ([`src/features/configuration/configuration-slice.ts`](../../src/features/configuration/configuration-slice.ts)).

### Rationale

The union turns the silent case into a compile error, and changes neither the Headless runtime nor configurations that already set the right mode. Option B would reject options that Event Protocol requests still send. `LegacyAnalytics` lists the options only Coveo UA reads; `runtimeEnvironment` and `documentLocation` join it with the follow-up.

## Considered Options

### Option A (selected): A union on `analyticsMode`, three legacy-only options

- **Summary:** Three options move to `LegacyAnalytics`; the others stay shared.
- **Pros:** Catches the silent case at compile time. No option moves for a configuration that sets its mode.
- **Cons:** `runtimeEnvironment` and `documentLocation` stay shared, though in Event Protocol mode only `legacy-analytics-params.ts` and `getVisitorID` read them.

### Option B: Move all six options the RFC named

- **Summary:** `LegacyAnalytics` also holds `runtimeEnvironment`, `documentLocation` and `originLevel3`.
- **Pros:** Matches the RFC.
- **Cons:** Recommendation, Insight and Case Assist read them in Event Protocol mode. The types would reject options these engines send.

### Option C: Nest the legacy options under `analytics.legacy`

- **Summary:** The legacy-only options move to a nested object.
- **Pros:** The protocol shows in the shape.
- **Cons:** Every legacy implementation edits its configuration in v4, and again when Coveo UA is removed.

### Option D: Remove the Coveo UA options in v4

- **Summary:** v4 drops the options only Coveo UA reads.
- **Cons:** Coveo UA stays in v4 and is the documented protocol outside Commerce.

### Option E: Documentation only

- **Summary:** The reference states each option's protocol; the type stays as it is.
- **Pros:** No breaking change.
- **Cons:** Protects no one at compile time: an option set in the wrong mode still compiles and does nothing.

### Option F: Return the default to `legacy`

- **Summary:** For every engine but Commerce, or for Insight and Case Assist only.
- **Pros:** Matches the documentation outside Commerce and the Service warning.
- **Cons:** Implementations that set no mode change protocol twice: in v4, and again when Coveo UA goes away. The Service warning also fires on the generated answer and smart snippet controllers of the search engine, which an Insight or Case Assist default does not reach.

### Option G: One configuration type per engine

- **Summary:** Each engine gets its own analytics type.
- **Pros:** The search engine could reject `runtimeEnvironment` and `documentLocation` outside its legacy action loader.
- **Cons:** The search, recommendation, Insight and Case Assist engines read the same options; four types repeat one rule, and drift.

## Consequences

- **Positive:** Setting a legacy-only option without the legacy mode is a TypeScript error.
- **Negative:** Breaking for TypeScript code that sets a legacy-only option without `analyticsMode: 'legacy'`; the v3 to v4 upgrade guide covers it. JavaScript and CDN integrations get no compile error: the planned runtime warning covers the middleware and `anonymous`, and `disableBrowserPrivacySignals` stays silent, as it already is in Event Protocol mode.
- **Neutral:** Atomic, which adds `analyticsClientMiddleware` when the mode is omitted ([`atomic-search-interface/analytics-config.ts`](../../../atomic/src/components/search/atomic-search-interface/analytics-config.ts) and its recommendation and Insight counterparts), adapts in the same change: without a mode, it no longer adds the middleware.

## Implementation and Follow-up

- `runtimeEnvironment` and `documentLocation` can join `LegacyAnalytics` once Recommendation, Insight and Case Assist build their Event Protocol parameters from the navigator context, as `analytics-params.ts` does, and the search and Insight action loaders stop building their requests with `legacy-analytics-params.ts`.
