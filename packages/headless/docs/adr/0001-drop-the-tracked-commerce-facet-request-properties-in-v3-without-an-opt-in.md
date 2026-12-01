---
status: Proposed
date: 2026-11-30
related:
  - https://coveord.atlassian.net/browse/KIT-6346
  - https://coveord.atlassian.net/browse/KIT-6347
  - https://coveord.atlassian.net/wiki/spaces/PRODUCT/pages/6988333057/Simplified+facet+API
  - https://coveord.atlassian.net/wiki/x/QwCWnwE
  - https://coveord.atlassian.net/wiki/spaces/PRODUCT/pages/7016874001/Simplified+Commerce+Facet+API
  - https://coveord.atlassian.net/browse/CCRE-4356
  - https://github.com/coveo/ui-kit/pull/9015
  - https://github.com/coveo/ui-kit/pull/9032
  - https://github.com/coveo/ui-kit/pull/9035
---

# Drop the tracked commerce facet request properties in v3 without an opt-in

## Context and Problem Statement

The Commerce API is simplifying its facet contract ([Simplified facet API](https://coveord.atlassian.net/wiki/spaces/PRODUCT/pages/6988333057/Simplified+facet+API) RFC, [detailed proposal](https://coveord.atlassian.net/wiki/x/QwCWnwE)). Command Control Core (Command), which owns the API, sends the deprecation notice in December 2026 and deploys the breaking changes in June 2027 ([deprecation brief](https://coveord.atlassian.net/wiki/spaces/PRODUCT/pages/7016874001/Simplified+Commerce+Facet+API), [CCRE-4356](https://coveord.atlassian.net/browse/CCRE-4356)). The API keeps accepting the request properties it deprecates, and ignores them.

In the signed plan, upgrading Headless is enough for most customers to comply: RFC step 2, the PM's sign-off and the brief's first required action all expect a Headless release before the notice. RFC step 2 also asks Headless to stop sending the properties the API deletes.

[KIT-6346](https://coveord.atlassian.net/browse/KIT-6346) asks Headless v3 for an opt-in to the simplified facet API and a warning on the legacy contract (criteria 2 and 3), as the Headless sign-off on the RFC suggested "in case of breaking change". Headless v3 already absorbs the other changes ([#9032](https://github.com/coveo/ui-kit/pull/9032), [#9035](https://github.com/coveo/ui-kit/pull/9035)), except the commerce date facet: the API removes it without a replacement, so customers who use it must drop it ([#9015](https://github.com/coveo/ui-kit/pull/9015)).

What is left is the request body, which customers see only in a `preprocessRequest` hook or behind a proxy. Before June 2027, Command lists the organizations that send `isFieldExpanded`, hierarchical `retrieveCount` or `values[].retrieveCount`, or `facetId` on facet value search, and contacts each one ([CCRE-4362](https://coveord.atlassian.net/browse/CCRE-4362), [CCRE-4365](https://coveord.atlassian.net/browse/CCRE-4365)). Search, listing and facet value search requests all carry the facet list, and Headless v3 sends the first two in common flows, so nearly every Headless store would be on that list.

A live check on 2026-11-30 (searchuisamples) ran real Headless flows, with a build that includes [#9032](https://github.com/coveo/ui-kit/pull/9032), twice: as is, and with a `preprocessRequest` hook that drops `isFieldExpanded` and `retrieveCount` and puts the count in `numberOfValues` under a selected category. All 62 responses were identical apart from the echoed `isFieldExpanded`: search, listing and 12 facet value searches, from a normal visit and a shared link, across every facet action. The count was missing from `numberOfValues` only on a shared link and on a facet search pick. No commerce code elsewhere in ui-kit reads the two properties, and a public GitHub code search found no `preprocessRequest` hook outside ui-kit that uses them.

Does Headless v3 need a flag to move to the simplified request, and what should it drop or warn about?

## Decision Drivers

- Upgrading to the latest v3 is enough to comply with the request changes, as signed.
- Command's planned count, by presence, lists only the organizations that must act.
- No result changes.
- The smallest v3 change that code reading the request can notice.
- Warnings reach only the customers who must act.
- No public option to add in v3 and remove in v4.

## Decision Outcome

Option E (see Considered Options, at the end). Headless v3 offers no opt-in or opt-out:

1. One v3 patch stops sending `isFieldExpanded` and hierarchical `retrieveCount` in the facet list of search, listing and facet value search requests, manual numeric ranges included (Headless never sends `values[].retrieveCount`). Under a selected category, the request sends the count the API uses today as `numberOfValues`: the state's `retrieveCount` when it has one, otherwise `numberOfValues` as before. Two paths need it:
   - A shared link (`restoreCategoryFacets`) sends `numberOfValues: 8` instead of `retrieveCount: 8`.
   - A pick (`selectCategoryFacetSearchResult`) sends `numberOfValues: retrieveCount ?? initialNumberOfValues`. Three callers dispatch it: the facet search pick, category field suggestions and category filter suggestions. Filter suggestions clear every facet first, which leaves only the kept `retrieveCount`.
2. Facet value search keeps sending `facetId` next to `field` until [CCRE-4358](https://coveord.atlassian.net/browse/CCRE-4358) is live everywhere. A v3 patch then sends `field` alone, also when the facet has left the state, where Headless sends `facetId` alone today.
3. v3 warns, once per engine and property, when a `preprocessRequest` hook adds or changes `isFieldExpanded`, hierarchical `retrieveCount` or `values[].retrieveCount` in a search, listing or facet value search request, since Command counts them by presence, or removes `field` from a facet value search, which then fails in June 2027. Headless no longer sends the two dropped properties, so any found after the hook comes from it. For `field`, the check compares the request before and after the hook, since Headless itself sends `facetId` alone when the facet has left the state. The other properties change no result and Command doesn't count them, so they never warn (the table's last column). The upgrade guide gets a row for the v4 removal.
4. The December notice names the v3 release that ships items 1 and 3.
5. Headless v4 ([KIT-6347](https://coveord.atlassian.net/browse/KIT-6347)) stops sending the never-read properties and those outside the request contract, keeps numerical `values[].endInclusive`, and removes the members v3 deprecated.

### Rationale

**Why not the opt-in.** A flag would switch nothing a customer sees: the properties it drops change no result. Off by default, nearly no store would turn it on, so nearly every store would stay on Command's list, and the option would still need documenting, testing in two request shapes, then removing in v4, itself a breaking change. Customers can try the v4 request with the v4 prerelease, planned for mid-January 2027.

**Why drop in v3.** Command counts by presence. Keeping the request (option C) would ask Command to count by value instead, with tracking it hasn't built. Dropping the two tracked properties keeps every result the same, and nothing else in ui-kit reads them. Dropping the never-read properties too would not change the count and would widen the v3 change, so they wait for v4.

**Why not the others.** Option B makes the same change plus an option to remove in v4. Option D drops the signed plan and leaves four months for a major upgrade.

## Consequences

- **Positive:** Upgrading to the latest v3 is enough for the request changes, and Command can count by presence. No result changes, and no option waits for removal in v4.
- **Negative:** Customer code that reads `isFieldExpanded` or `retrieveCount` from the outgoing request, in a `preprocessRequest` hook or a proxy, sees them disappear in a v3 patch. The risk is low: `numberOfValues` carries the same count, `isFieldExpanded` is UI state the API only echoes, and the changeset says so. A proxy that rewrites the request gets no warning; the notice and the upgrade guide cover it. With a hook set, Headless checks the facets of each search, listing and facet value search request after the hook. From June 2027, v3 releases without item 1 show fewer categories on a shared link and after a pick, and releases without [#9032](https://github.com/coveo/ui-kit/pull/9032) lose facet value search.
- **Neutral:** Once the RFC's Headless approver agrees, criteria 2 and 3 of [KIT-6346](https://coveord.atlassian.net/browse/KIT-6346) and criterion 1 of [KIT-6347](https://coveord.atlassian.net/browse/KIT-6347) get reworded to match. Only the request changes: the engine state keeps the legacy properties until v4.

## Implementation and Follow-up

| Request property                                                                                                                                                                                                                                                                 | Commerce API today                                                                           | From June 2027                                                                                 | Headless v3                                                                                                                                                                                                             | Headless v4 | v3 hook warning               |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------- | ----------------------------- |
| `isFieldExpanded`                                                                                                                                                                                                                                                                | Copied back to the response, no other effect                                                 | Removed ([CCRE-4366](https://coveord.atlassian.net/browse/CCRE-4366))                          | Not sent                                                                                                                                                                                                                | Not sent    | Yes                           |
| Hierarchical `retrieveCount` and `values[].retrieveCount`                                                                                                                                                                                                                        | Set the count under a selected category, ahead of `numberOfValues`                           | Ignored, `numberOfValues` counts ([CCRE-4366](https://coveord.atlassian.net/browse/CCRE-4366)) | Not sent, `numberOfValues` carries the count                                                                                                                                                                            | Not sent    | Yes                           |
| `facetId` on facet value search                                                                                                                                                                                                                                                  | Required until `field` is live ([CCRE-4358](https://coveord.atlassian.net/browse/CCRE-4358)) | Removed, `field` required ([CCRE-4368](https://coveord.atlassian.net/browse/CCRE-4368))        | Sent with `field` ([#9032](https://github.com/coveo/ui-kit/pull/9032)), or alone when the facet has left the state, until [CCRE-4358](https://coveord.atlassian.net/browse/CCRE-4358) is live everywhere; then not sent | Same as v3  | When the hook removes `field` |
| Never-read properties ([CCRE-4360](https://coveord.atlassian.net/browse/CCRE-4360)), such as `facetId` on search and listing, `displayName`, `preventAutoSelect`, numerical `numberOfValues`, `interval`, `domain` and `freezeCurrentValues`, hierarchical `delimitingCharacter` | Ignored                                                                                      | Ignored                                                                                        | Sent                                                                                                                                                                                                                    | Not sent    | No                            |
| Outside the request contract: `initialNumberOfValues` on every facet, hierarchical `freezeCurrentValues`, and `isAutoSelected`, `isSuggested` and `moreValuesAvailable` on values restored from a shared link or built from a numeric response                                   | Ignored                                                                                      | Ignored                                                                                        | Sent                                                                                                                                                                                                                    | Not sent    | No                            |
| Numerical `values[].endInclusive`                                                                                                                                                                                                                                                | Read                                                                                         | Kept ([CCRE-4371](https://coveord.atlassian.net/browse/CCRE-4371))                             | Sent                                                                                                                                                                                                                    | Sent        | No                            |
| `field`, `type`, `values`, regular and hierarchical `numberOfValues`, regular `freezeCurrentValues`                                                                                                                                                                              | Read                                                                                         | Read                                                                                           | Sent                                                                                                                                                                                                                    | Sent        | No                            |

Planned PRs, after acceptance:

1. `v3`, patch: stop sending `isFieldExpanded` and `retrieveCount`, with the count fixes of item 1, tested through the shared link, the three callers of the pick, a facet value search and a manual numeric range. The changeset says what changes for code that reads the request.
2. `v3`, minor: the hook warning and the upgrade guide row. PRs 1 and 2 ship before the notice.
3. `v3`, patch, once [CCRE-4358](https://coveord.atlassian.net/browse/CCRE-4358) is live everywhere: facet value search sends `field` alone, also when the facet has left the state.
4. `main`: v4 stops sending the never-read properties and those outside the request contract.
5. `main`: v4 removes the members that [#9015](https://github.com/coveo/ui-kit/pull/9015) and [#9035](https://github.com/coveo/ui-kit/pull/9035) deprecated.
6. `main`: Atomic v4 removes `atomic-commerce-timeframe-facet` ([KIT-6654](https://coveord.atlassian.net/browse/KIT-6654)).

Asks to Command, after acceptance:

- [CCRE-4362](https://coveord.atlassian.net/browse/CCRE-4362): counting by presence works for `isFieldExpanded` and `retrieveCount`. Don't count a facet value search that also sends `field`, or ship [CCRE-4358](https://coveord.atlassian.net/browse/CCRE-4358) before tracking starts.
- [CCRE-4364](https://coveord.atlassian.net/browse/CCRE-4364): name the v3 release with PRs 1 and 2 in the notice.
- [CCRE-4361](https://coveord.atlassian.net/browse/CCRE-4361): confirm that until June 2027 the API keeps counting categories with `numberOfValues` when `retrieveCount` is absent, and only echoes `isFieldExpanded`.

Revisit this decision if the API rejects or starts acting on a property it ignores today, if it stops counting categories with `numberOfValues` when `retrieveCount` is absent, or if customer code turns out to read the dropped properties.

## Considered Options

### Option A: Opt-in flag, off by default

- **Summary:** An engine option sends the simplified request, and v3 warns while it is off. The RFC sign-off suggested it.
- **Pros:** A hook sees no change until its owner opts in, and can try the v4 request on v3.
- **Cons:** Nearly no store turns on a default-off flag, so nearly every store stays on Command's list. It adds a public option to remove in v4, and its warning reaches stores with nothing to do.

### Option B: Opt-out flag, simplified request by default

- **Summary:** v3 drops the properties, and an option restores them.
- **Pros:** Upgrading is enough, with a way back for hooks.
- **Cons:** The same v3 change as option E, plus a public option to document and remove in v4. The request it restores changes no result.

### Option C: Keep the v3 request, Command counts by value

- **Summary:** v3 removes nothing, sends a matching `numberOfValues` on the two paths above, and Command counts only the requests whose results change, as this ADR's previous version proposed.
- **Pros:** Nothing changes for code that reads the request.
- **Cons:** Depends on tracking Command hasn't built ([CCRE-4362](https://coveord.atlassian.net/browse/CCRE-4362) is New), and asks Command to change its design. Keeps sending properties that the RFC's Headless approver sees as already dead.

### Option D: v3 warns every engine, the notice names v4

- **Summary:** v3 keeps its request and warns once per commerce engine. The December notice asks Headless customers to move to v4.
- **Pros:** No change to the v3 request.
- **Cons:** Departs from the signed plan. With v4 GA planned for 2027-01-29, every Headless commerce store gets about four months for a major upgrade, and Command's count lists every v3 store.

### Option E (selected): Drop only what Command tracks, with the count fixes

- **Summary:** v3 stops sending `isFieldExpanded` and `retrieveCount`, puts the count in `numberOfValues` where it was missing, and warns on hooks that write a property Command counts. The never-read properties wait for v4.
- **Pros:** Upgrading is enough, and Command's planned count works as designed. Results stay identical. The smallest change that takes Headless off the list.
- **Cons:** Code that reads `isFieldExpanded` or `retrieveCount` from the outgoing request sees them disappear in a v3 patch.
