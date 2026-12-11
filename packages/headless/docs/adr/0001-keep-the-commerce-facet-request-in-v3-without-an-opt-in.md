---
status: Proposed
date: 2026-12-01
related:
  - https://coveord.atlassian.net/browse/KIT-6346
  - https://coveord.atlassian.net/browse/KIT-6347
  - https://coveord.atlassian.net/wiki/spaces/PRODUCT/pages/6988333057/Simplified+facet+API
  - https://coveord.atlassian.net/wiki/x/QwCWnwE
  - https://coveord.atlassian.net/wiki/spaces/PRODUCT/pages/7016874001/Simplified+Commerce+Facet+API
  - https://coveord.atlassian.net/browse/CCRE-4356
  - https://coveord.atlassian.net/browse/CCRE-4362
  - https://github.com/coveo/ui-kit/pull/9015
  - https://github.com/coveo/ui-kit/pull/9032
  - https://github.com/coveo/ui-kit/pull/9035
  - https://github.com/coveo/ui-kit/pull/9157
  - https://github.com/coveo/ui-kit/pull/9159
  - https://github.com/coveo/ui-kit/pull/9201
---

# Keep the commerce facet request in v3 without an opt-in

## Context and Problem Statement

The Commerce API is simplifying its facet contract ([Simplified facet API](https://coveord.atlassian.net/wiki/spaces/PRODUCT/pages/6988333057/Simplified+facet+API) RFC, [detailed proposal](https://coveord.atlassian.net/wiki/x/QwCWnwE)). Command Control Core (Command), which owns the API, sends a deprecation notice and deploys the breaking changes in June 2027 ([deprecation brief](https://coveord.atlassian.net/wiki/spaces/PRODUCT/pages/7016874001/Simplified+Commerce+Facet+API), [CCRE-4356](https://coveord.atlassian.net/browse/CCRE-4356)). The API keeps accepting the request properties it deprecates, and ignores them.

In the signed plan, upgrading Headless is enough for most customers to comply: RFC step 2, the PM's sign-off and the brief's first required action all expect a Headless release before the notice. RFC step 2 also asks Headless to stop sending the properties the API deletes.

[KIT-6346](https://coveord.atlassian.net/browse/KIT-6346) asks Headless v3 for an opt-in to the simplified facet API and a warning on the legacy contract (criteria 2 and 3), as the Headless sign-off on the RFC suggested "in case of breaking change". Headless v3 already absorbs the other changes ([#9032](https://github.com/coveo/ui-kit/pull/9032), [#9035](https://github.com/coveo/ui-kit/pull/9035)), except the commerce date facet: the API removes it without a replacement, so customers who use it must drop it ([#9015](https://github.com/coveo/ui-kit/pull/9015)).

What is left is the request body, which customers see only in a `preprocessRequest` hook or behind a proxy. Before June 2027, Command lists the organizations whose results would change, and contacts each one ([CCRE-4365](https://coveord.atlassian.net/browse/CCRE-4365)). [CCRE-4362](https://coveord.atlassian.net/browse/CCRE-4362) counts by value, not by presence:

- A hierarchical facet with a selected value whose `retrieveCount` (the selected value's, then the facet's) differs from `numberOfValues`, or from the configured count when `numberOfValues` is missing. After the removal, the API counts with `numberOfValues`.
- A facet value search without `field`, once [CCRE-4358](https://coveord.atlassian.net/browse/CCRE-4358) ships.
- Not `isFieldExpanded`, which the API only copies into the response.

Headless v3 creates these signals itself in three places: a shared link sends `retrieveCount: 8` and no `numberOfValues`, a facet search pick after a show more keeps a stale `retrieveCount`, and a facet value search for a facet that has left the state sends `facetId` alone. A pick with no earlier `retrieveCount` sends `numberOfValues` alone, which the API already counts with: the detailed proposal lists no default `retrieveCount`, and `numberOfValues: 2` alone under a selected category returned 2 children, below the configured 3. Requests from an up-to-date v3 must match none of the signals.

Two live checks (searchuisamples, real Headless flows over search, listing and facet value search) back the count fix. With June 2027 simulated by a hook that drops `isFieldExpanded` and `retrieveCount` and puts the count in `numberOfValues` under a selected category, all 62 responses were identical apart from the echoed `isFieldExpanded`. With [#9157](https://github.com/coveo/ui-kit/pull/9157), which copies the count into `numberOfValues` and drops nothing, all 92 responses were identical to v3, and the requests matching the `retrieveCount` signal fell from 7 (3 shared links, 4 facet search picks) to 0.

Does Headless v3 need a flag to move to the simplified request, and what should it change or warn about?

## Decision Drivers

- Upgrading to the latest v3 is enough to comply with the request changes, as signed.
- Command counts by value ([CCRE-4362](https://coveord.atlassian.net/browse/CCRE-4362)): requests from an up-to-date v3 match none of its signals.
- No result changes, today or after June 2027.
- v3 removes nothing that code reading the request can notice; removals wait for v4.
- Warnings reach only the customers who must act.
- No public option to add in v3 and remove in v4.

## Decision Outcome

Option C (see Considered Options, at the end). Headless v3 offers no opt-in or opt-out, and keeps sending every request property until v4:

1. One v3 patch ([#9157](https://github.com/coveo/ui-kit/pull/9157)) keeps every property and, under a selected category, sends `numberOfValues` equal to the `retrieveCount` the API uses today, in the facet list of search, listing and facet value search requests. The engine state doesn't change. This fixes a shared link (`restoreCategoryFacets`) and a pick (`selectCategoryFacetSearchResult`, dispatched by the facet search pick, category field suggestions and category filter suggestions).
2. Facet value search keeps sending `facetId` next to `field`. A v3 fix ([#9201](https://github.com/coveo/ui-kit/pull/9201)) also sends `field` when the facet has left the state, where Headless sends `facetId` alone today.
3. v3 warns ([#9159](https://github.com/coveo/ui-kit/pull/9159)), once per engine and case, when a `preprocessRequest` hook makes a selected category's `retrieveCount` differ from `numberOfValues`, or removes `field` from a facet value search: the two cases [CCRE-4362](https://coveord.atlassian.net/browse/CCRE-4362) counts. `isFieldExpanded` and the never-read properties never warn. The upgrade guide gets a row for the v4 removal.
4. The notice names the v3 release that ships items 1 to 3.
5. Headless v4 ([KIT-6347](https://coveord.atlassian.net/browse/KIT-6347)) stops sending `isFieldExpanded`, `retrieveCount`, the never-read properties and those outside the request contract, sends `field` alone on facet value search once [CCRE-4358](https://coveord.atlassian.net/browse/CCRE-4358) is live, keeps numerical `values[].endInclusive`, and removes the members v3 deprecated.

### Rationale

**Why not the opt-in.** A flag would switch nothing a customer sees: the properties it drops change no result. Off by default, nearly no store would turn it on, so it behaves like keeping the request as is, plus a public option to document, test in two request shapes, then remove in v4, itself a breaking change. Customers can try the v4 request with the v4 prerelease, planned for mid-January 2027.

**Why keep the request.** Command counts by value, so an up-to-date v3 that sends the same count in `numberOfValues` matches none of its signals, and nothing has to leave the request for the count to work. Keeping every property means code that reads the request sees no removal in a minor or patch release. Dropping the two properties (option E, this ADR's previous version) would remove what a hook can read, with no tracking benefit.

**Why not the others.** Option B removes the same properties as E by default, plus an option to remove in v4. Option D drops the signed plan and leaves four months for a major upgrade.

## Consequences

- **Positive:** Upgrading to the latest v3 is enough for the request changes, and none of its requests match Command's signals. v3 removes nothing that code reading the request can notice. No option waits for removal in v4.
- **Negative:** v3 keeps sending properties the API ignores, or stops reading in June 2027, until v4. Code that reads `numberOfValues` from the request sees the category count on a shared link and after a pick. A proxy that rewrites the request gets no warning; the notice and the upgrade guide cover it. With a hook set, Headless compares each search, listing and facet value search request before and after the hook. From June 2027, v3 releases without item 1 show fewer categories on a shared link and after a pick, and releases without [#9032](https://github.com/coveo/ui-kit/pull/9032) lose facet value search.
- **Neutral:** Once the RFC's Headless approver agrees, criteria 2 and 3 of [KIT-6346](https://coveord.atlassian.net/browse/KIT-6346) and criterion 1 of [KIT-6347](https://coveord.atlassian.net/browse/KIT-6347) get reworded to match. The engine state doesn't change in v3.

## Implementation and Follow-up

| Request property                                                                                                                                                                                                                                                     | Commerce API today                                                                                                                                                       | From June 2027                                                                                 | Headless v3                                                                                                               | Headless v4                                                                            | v3 hook warning                                                             |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `isFieldExpanded`                                                                                                                                                                                                                                                    | Copied back to the response, no other effect                                                                                                                             | Removed ([CCRE-4366](https://coveord.atlassian.net/browse/CCRE-4366))                          | Sent                                                                                                                      | Not sent                                                                               | No                                                                          |
| Hierarchical `retrieveCount` and `values[].retrieveCount`                                                                                                                                                                                                            | Set the count under a selected category, ahead of `numberOfValues`                                                                                                       | Ignored, `numberOfValues` counts ([CCRE-4366](https://coveord.atlassian.net/browse/CCRE-4366)) | Facet's sent, with the same count in `numberOfValues` under a selected category; values' only from a hook                 | Not sent                                                                               | When a hook makes it differ from `numberOfValues` under a selected category |
| `facetId` on facet value search                                                                                                                                                                                                                                      | Required until `field` is live ([CCRE-4358](https://coveord.atlassian.net/browse/CCRE-4358))                                                                             | Removed, `field` required ([CCRE-4368](https://coveord.atlassian.net/browse/CCRE-4368))        | Sent with `field` ([#9032](https://github.com/coveo/ui-kit/pull/9032)), also when the facet has left the state after PR 3 | `field` alone once [CCRE-4358](https://coveord.atlassian.net/browse/CCRE-4358) is live | When the hook removes `field`                                               |
| Never-read properties ([CCRE-4360](https://coveord.atlassian.net/browse/CCRE-4360)), such as `facetId` on search and listing, `displayName`, `preventAutoSelect`, numerical `numberOfValues`, `domain` and `freezeCurrentValues`, hierarchical `delimitingCharacter` | Ignored                                                                                                                                                                  | Ignored                                                                                        | Sent                                                                                                                      | Not sent                                                                               | No                                                                          |
| Outside the request contract: `initialNumberOfValues` on every facet, hierarchical `freezeCurrentValues`, and `isAutoSelected`, `isSuggested` and `moreValuesAvailable` on values restored from a shared link or built from a numeric response                       | Ignored                                                                                                                                                                  | Ignored                                                                                        | Sent                                                                                                                      | Not sent                                                                               | No                                                                          |
| Numerical `values[].endInclusive`                                                                                                                                                                                                                                    | Read                                                                                                                                                                     | Kept ([CCRE-4371](https://coveord.atlassian.net/browse/CCRE-4371))                             | Sent                                                                                                                      | Sent                                                                                   | No                                                                          |
| Numerical `interval`                                                                                                                                                                                                                                                 | Read to recognize automatic numeric facets until [commerce-service #6610](https://github.com/coveo-platform/commerce-service/pull/6610) is live everywhere, then ignored | Ignored                                                                                        | Sent                                                                                                                      | Sent                                                                                   | No                                                                          |
| `field`, `type`, `values`, regular and hierarchical `numberOfValues`, regular `freezeCurrentValues`                                                                                                                                                                  | Read                                                                                                                                                                     | Read                                                                                           | Sent                                                                                                                      | Sent                                                                                   | No                                                                          |

Planned PRs, after acceptance:

1. `v3`, patch ([#9157](https://github.com/coveo/ui-kit/pull/9157)): under a selected category, send the `retrieveCount` the API uses as `numberOfValues` too, tested through the shared link, the three callers of the pick and a facet value search.
2. `v3`, minor ([#9159](https://github.com/coveo/ui-kit/pull/9159)): the hook warning and the upgrade guide row.
3. `v3`, patch ([#9201](https://github.com/coveo/ui-kit/pull/9201)): a facet value search for a facet that has left the state also sends `field`. PRs 1 to 3 ship before the notice.
4. `main`: v4 stops sending `isFieldExpanded`, `retrieveCount`, the never-read properties and those outside the request contract, and sends `field` alone on facet value search once [CCRE-4358](https://coveord.atlassian.net/browse/CCRE-4358) is live.
5. `main`: v4 removes the members that [#9015](https://github.com/coveo/ui-kit/pull/9015) and [#9035](https://github.com/coveo/ui-kit/pull/9035) deprecated.
6. `main`: Atomic v4 removes `atomic-commerce-timeframe-facet` ([KIT-6654](https://coveord.atlassian.net/browse/KIT-6654)).

With Command, after acceptance:

- [CCRE-4364](https://coveord.atlassian.net/browse/CCRE-4364): name the v3 release with PRs 1 to 3 in the notice.
- [CCRE-4362](https://coveord.atlassian.net/browse/CCRE-4362): DX shares the v3 version that stops reading the removed response fields, as the threshold for the response-side count.

Revisit this decision if the API rejects or starts acting on a property it ignores today, or if Command's count moves away from the value rules of [CCRE-4362](https://coveord.atlassian.net/browse/CCRE-4362).

## Considered Options

### Option A: Opt-in flag, off by default

- **Summary:** An engine option sends the simplified request, and v3 warns while it is off. The RFC sign-off suggested it.
- **Pros:** A hook sees no change until its owner opts in, and can try the v4 request on v3.
- **Cons:** Nearly no store turns on a default-off flag, so it behaves like keeping the request as is, plus a public option to remove in v4. Its warning reaches stores with nothing to do.

### Option B: Opt-out flag, simplified request by default

- **Summary:** v3 drops the properties, and an option restores them.
- **Pros:** Upgrading is enough, with a way back for hooks.
- **Cons:** The new default removes what code can read, in a minor release, and the option needs its own removal in v4.

### Option C (selected): Keep the v3 request, send the count in `numberOfValues` too

- **Summary:** v3 removes nothing, sends the category count in `numberOfValues` under a selected category, and Command counts by value.
- **Pros:** Nothing changes for code that reads the request. Requests from an up-to-date v3 match none of Command's signals. Results stay identical.
- **Cons:** v3 keeps sending properties the API ignores until v4. It depends on Command counting by value, which Command agreed to on 2026-11-30 ([CCRE-4362](https://coveord.atlassian.net/browse/CCRE-4362)).

### Option D: v3 warns every engine, the notice names v4

- **Summary:** v3 keeps its request and warns once per commerce engine. The notice asks Headless customers to move to v4.
- **Pros:** No change to the v3 request.
- **Cons:** Departs from the signed plan. With v4 GA planned for 2027-01-29, every Headless commerce store gets about four months for a major upgrade.

### Option E: Drop what Command once planned to count, with the count fixes

- **Summary:** v3 stops sending `isFieldExpanded` and `retrieveCount`, puts the count in `numberOfValues` where it was missing, and warns on hooks that write them. This ADR's previous version chose it, when Command planned to count by presence.
- **Pros:** Upgrading is enough, and a count by presence would work.
- **Cons:** Removes properties a hook or proxy can read, in a v3 patch, with no tracking benefit now that Command counts by value.
