---
status: Proposed
date: 2026-12-10
related:
  - https://coveord.atlassian.net/browse/KIT-6604
  - https://coveord.atlassian.net/wiki/spaces/JSUI/pages/7157252419
---

# Type the analytics configuration by protocol

## Context and Problem Statement

Headless sends usage analytics with Coveo UA (`analyticsMode: 'legacy'`) or Event Protocol (`'next'`, the default). The search, recommendation, Insight and Case Assist engines share one `AnalyticsConfiguration` type ([`src/app/engine-configuration.ts`](../../src/app/engine-configuration.ts)), and nothing in it says which protocol reads an option. An option that only Coveo UA reads compiles without the legacy mode, then does nothing at runtime. A v3 change warns about it at runtime; v4 can make it a compile error.

Three options are read only by Coveo UA:

- `analyticsClientMiddleware` and `disableBrowserPrivacySignals`: the Coveo UA clients ([`src/api/analytics/search-analytics.ts`](../../src/api/analytics/search-analytics.ts), `insight-analytics.ts`, `case-assist-analytics.ts`) and the legacy actions ([`src/features/analytics/analytics-utils.ts`](../../src/features/analytics/analytics-utils.ts)). The engine applies `disableBrowserPrivacySignals` only with `analyticsMode: 'legacy'` ([`src/app/engine.ts`](../../src/app/engine.ts)).
- `anonymous`: the Coveo UA client only ([`src/api/analytics/base-analytics.ts`](../../src/api/analytics/base-analytics.ts)).

The closed RFC also named `runtimeEnvironment`, `documentLocation` and `originLevel3`. Event Protocol requests read them, and other options as well:

| Option                                         | Read in Event Protocol mode by                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `runtimeEnvironment`                           | `getVisitorID` ([`src/api/analytics/coveo-analytics-utils.ts`](../../src/api/analytics/coveo-analytics-utils.ts)), which sets the `clientId` of Recommendation and Insight requests (below) and of Case Assist requests ([`src/features/document-suggestion/document-suggestion-actions.ts`](../../src/features/document-suggestion/document-suggestion-actions.ts), [`src/features/case-field/case-field-actions.ts`](../../src/features/case-field/case-field-actions.ts)) |
| `documentLocation`, `originLevel3`             | [`src/features/configuration/legacy-analytics-params.ts`](../../src/features/configuration/legacy-analytics-params.ts), as `documentLocation` and `documentReferrer`. Recommendation ([`src/features/recommendation/recommendation-actions.ts`](../../src/features/recommendation/recommendation-actions.ts)), Insight search and Insight query suggest ([`src/features/insight-search/`](../../src/features/insight-search/)) always use this builder, whatever the mode    |
| `deviceId`, `userDisplayName`, `originContext` | Both parameter builders: [`src/features/configuration/analytics-params.ts`](../../src/features/configuration/analytics-params.ts) for Event Protocol, and `legacy-analytics-params.ts`                                                                                                                                                                                                                                                                                       |

The Commerce engine picks `enabled`, `proxyBaseUrl`, `source` and `trackingId` from `AnalyticsConfiguration` ([`src/app/commerce-engine/commerce-engine-configuration.ts`](../../src/app/commerce-engine/commerce-engine-configuration.ts)), and the same four from `UpdateAnalyticsConfigurationActionCreatorPayload` ([`src/features/commerce/configuration/configuration-actions.ts`](../../src/features/commerce/configuration/configuration-actions.ts)).

## Decision Drivers

- An option that does nothing in the selected mode should not compile.
- A v3 configuration that works as intended stays valid in v4: no option is renamed or moved out of `analytics`.
- An option moves out of the shared type only if no engine reads it in Event Protocol mode.
- Removing Coveo UA later should be one deletion.
- No implementation changes protocol because of v4.

## Decision Outcome

`AnalyticsConfiguration` becomes a union selected by `analyticsMode`:

```ts
type AnalyticsConfiguration = EventProtocolAnalytics | LegacyAnalytics;

interface EventProtocolAnalytics extends SharedAnalytics {
  analyticsMode?: 'next';
}

interface LegacyAnalytics extends SharedAnalytics {
  analyticsMode: 'legacy';
  analyticsClientMiddleware?: AnalyticsClientSendEventHook;
  anonymous?: boolean;
  disableBrowserPrivacySignals?: boolean;
}
```

`SharedAnalytics` holds every other option: `enabled`, `originContext`, `originLevel2`, `originLevel3`, `runtimeEnvironment`, `deviceId`, `userDisplayName`, `documentLocation`, `trackingId`, `source` and `proxyBaseUrl`. `UpdateAnalyticsConfigurationActionCreatorPayload` ([`src/features/configuration/configuration-actions.ts`](../../src/features/configuration/configuration-actions.ts)) follows the same union. It never had `analyticsClientMiddleware` or `disableBrowserPrivacySignals`, so its legacy side holds `anonymous` only.

A configuration literal that sets a legacy option without `analyticsMode: 'legacy'`, or with `'next'`, stops compiling.

Left unchanged on purpose:

- Every engine keeps Event Protocol as its default. The Insight and Case Assist engines keep warning when they run in `next` mode (`warnIfUsingNextAnalyticsModeForServiceFeature` in `src/app/engine.ts`).
- `preprocessRequest`: Event Protocol events still bypass it.
- No option is renamed or moved out of the configuration.
- `trackingId` stays optional outside Commerce.
- The runtime validation: the engine schema validates only the keys it lists, and ignores the others ([`packages/bueno/src/values/complex-value.ts`](../../../bueno/src/values/complex-value.ts)). The magic cookie still forces `next` mode at runtime ([`src/features/configuration/configuration-slice.ts`](../../src/features/configuration/configuration-slice.ts)).

### Rationale

The union turns the silent case into a compile error, and changes nothing for configurations that already set the right mode. Moving only the options no engine reads in Event Protocol mode keeps the type honest: moving `runtimeEnvironment`, `documentLocation` or `originLevel3` would reject options that Recommendation, Insight or Case Assist still read. `LegacyAnalytics` lists what goes away with Coveo UA.

## Considered Options

### Option A (selected): A union on `analyticsMode`, three legacy-only options

- **Summary:** As above.
- **Pros:** Catches the silent case at compile time. No option moves for a configuration that sets its mode.
- **Cons:** `runtimeEnvironment` and `documentLocation` stay shared, though only the request builders above read them in Event Protocol mode.

### Option B: Move all six options the RFC named

- **Summary:** `LegacyAnalytics` also holds `runtimeEnvironment`, `documentLocation` and `originLevel3`.
- **Cons:** Recommendation, Insight and Case Assist read them in Event Protocol mode. The types would reject options these engines send.

### Option C: Nest the legacy options under `analytics.legacy`

- **Cons:** Every legacy implementation edits its configuration in v4, and again when Coveo UA is removed.

### Option D: Remove the Coveo UA options in v4

- **Cons:** Coveo UA stays in v4 and is the documented protocol outside Commerce.

### Option E: Documentation only

- **Cons:** Protects no one at compile time: an option set in the wrong mode still compiles and does nothing.

### Option F: Return the default to `legacy`

- **Summary:** For every engine but Commerce, or for Insight and Case Assist only.
- **Pros:** Matches the documentation outside Commerce and the Service warning.
- **Cons:** Implementations that set no mode change protocol twice: in v4, and again when Coveo UA goes away. The Service warning also fires on the generated answer and smart snippet controllers of the search engine, which an Insight or Case Assist default does not reach.

### Option G: One configuration type per engine

- **Pros:** The search engine could reject `runtimeEnvironment` and `documentLocation`, which it reads only in legacy mode.
- **Cons:** The search, recommendation, Insight and Case Assist engines read the same options; four types repeat one rule, and drift.

## Consequences

- **Positive:** Setting a legacy-only option without the legacy mode is a TypeScript error. `LegacyAnalytics` lists what Coveo UA removal deletes.
- **Negative:** Breaking for TypeScript code that sets a legacy-only option without `analyticsMode: 'legacy'`; the v3 to v4 upgrade guide covers it. JavaScript and CDN integrations rely on the runtime warning added in v3. A configuration built in a variable that also sets a shared option still compiles, since TypeScript checks excess properties only on literals.
- **Neutral:** Atomic, which adds `analyticsClientMiddleware` when the mode is omitted ([`atomic-search-interface/analytics-config.ts`](../../../atomic/src/components/search/atomic-search-interface/analytics-config.ts) and its recommendation and Insight counterparts), adapts in the same change.

## Implementation and Follow-up

- `runtimeEnvironment` and `documentLocation` can join `LegacyAnalytics` once Recommendation, Insight and Case Assist build their Event Protocol parameters from the navigator context, as `analytics-params.ts` does.
