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

# Deprecate the legacy commerce facet request in v3 without an opt-in

## Context and Problem Statement

The Commerce API is simplifying its facet contract ([Simplified facet API](https://coveord.atlassian.net/wiki/spaces/PRODUCT/pages/6988333057/Simplified+facet+API) RFC, [detailed proposal](https://coveord.atlassian.net/wiki/x/QwCWnwE)). Command Control Core (Command), which owns the API, sends the deprecation notice in December 2026 and deploys the breaking changes in June 2027 ([deprecation brief](https://coveord.atlassian.net/wiki/spaces/PRODUCT/pages/7016874001/Simplified+Commerce+Facet+API), [CCRE-4356](https://coveord.atlassian.net/browse/CCRE-4356)). The API keeps accepting the request properties it deprecates, and ignores them.

In the signed plan, upgrading Headless is enough for most customers to comply: RFC step 2, the PM's sign-off and the brief's first required action all expect a Headless release before the notice.

[KIT-6346](https://coveord.atlassian.net/browse/KIT-6346) asks Headless v3 for an opt-in to the simplified facet API and a warning on the legacy contract (criteria 2 and 3), as the Headless sign-off on the RFC suggested "in case of breaking change". Headless v3 already absorbs the other changes ([#9032](https://github.com/coveo/ui-kit/pull/9032), [#9035](https://github.com/coveo/ui-kit/pull/9035)), except the commerce date facet: the API removes it without a replacement, so customers who use it must drop it ([#9015](https://github.com/coveo/ui-kit/pull/9015)).

What is left is the request body, which customers see only in a `preprocessRequest` hook or behind a proxy. It carries properties that the API ignores or stops reading in June 2027, and Command will contact the organizations still sending the removed ones ([CCRE-4362](https://coveord.atlassian.net/browse/CCRE-4362), [CCRE-4365](https://coveord.atlassian.net/browse/CCRE-4365)).

A live check on 2026-11-30 (searchuisamples, `/search` only, `ec_category` facet, each request sent twice with identical results) showed what June 2027 changes for v3 as it is:

- Without `retrieveCount`, the API counts categories with `numberOfValues`: a click, a show more, a show less and a nested category gave identical facet values and products. `isFieldExpanded` set to `true` or left out did too.
- The response's `numberOfValues` is the count the API used, so later requests stay in sync.
- Two paths change. A shared link sends `retrieveCount: 8` without `numberOfValues`: 8 categories become 3. A facet search pick after a show more resets `numberOfValues` and keeps a stale `retrieveCount`: 6 become 3. A matching `numberOfValues` on both paths gives identical results today.

Does Headless v3 need a flag to move to the simplified request, and what should it warn about?

## Decision Drivers

- Upgrading to the latest v3 is enough to comply with the request changes, as signed.
- No breaking change in v3. Removing a request property breaks code that reads the request in a hook or a proxy, even when results don't change.
- Warnings reach only the customers who must act.
- No public option to add in v3 and remove in v4.
- Command's count finds the organizations that must act, and only those.

## Considered Options

### Option A: Opt-in flag, off by default

- **Summary:** An engine option sends the simplified request, and v3 warns while it is off. The RFC sign-off suggested it.
- **Pros:** A hook sees no change until its owner opts in, and can try the v4 request on v3.
- **Cons:** Behaves like keeping the request as is, plus an option to remove in v4, and doesn't help Command's count. Its warning reaches stores with nothing to do.

### Option B: Opt-out flag, simplified request by default

- **Summary:** v3 sends the simplified request, and an option restores the legacy one.
- **Pros:** Upgrading is enough, with a way back for hooks.
- **Cons:** The new default breaks code that reads the request in a minor release, and the option needs its own removal in v4.

### Option C: Drop the properties in v3

- **Summary:** v3 stops sending each deprecated property once the API allows it (this ADR's first draft).
- **Pros:** Upgrading is enough, and Command can count by presence.
- **Cons:** Breaks code that reads the request, in a minor or patch release.

### Option D: v3 warns every engine, the notice names v4

- **Summary:** v3 keeps its request and warns once per commerce engine. The December notice asks Headless customers to move to v4.
- **Pros:** No change to the v3 request.
- **Cons:** Departs from the signed plan. With v4 GA planned for 2027-01-29, every Headless commerce store gets about four months for a major upgrade, and Command's count lists every v3 store.

### Option E: Keep the v3 request, fix two counts, warn on hooks

- **Summary:** v3 keeps its request, fixes the two counts above, and warns on hooks that write a deprecated property. v4 stops sending the deprecated properties.
- **Pros:** Upgrading to the latest v3 is enough for the request, with the same results after June 2027. Nothing breaks in v3. The warning reaches only hooks that rely on a deprecated property, such as one that sets `retrieveCount` to show more categories. No new option.
- **Cons:** Departs from the RFC sign-off, and Command must count by value.

## Decision Outcome

Option E. Headless v3 offers no opt-in or opt-out, and removes nothing from the request:

1. `restoreCategoryFacets` (shared link) sends `numberOfValues: 8` next to `retrieveCount: 8`, and `selectCategoryFacetSearchResult` (facet search pick) keeps `numberOfValues` equal to the `retrieveCount` it keeps.
2. v3 warns, once per engine and property, when a `preprocessRequest` hook adds or changes a facet request property that the RFC deprecates (the table's first four rows). Removing one never warns. The upgrade guide gets a row for the v4 removal.
3. The December notice names the v3 release that ships both.
4. Headless v4 ([KIT-6347](https://coveord.atlassian.net/browse/KIT-6347)) stops sending the deprecated request properties, except numerical `values[].endInclusive`, and removes the members v3 deprecated.

### Rationale

**Why not the opt-in.** A flag would switch nothing a customer sees: the properties it drops change no result. Off by default, nearly no store would turn it on, so it behaves like keeping the request as is, plus a public option to document, test in two request shapes, then remove in v4, itself a breaking change. Nor does it help Command's count: the flag-off request carries the same properties, and counting by value works without a flag. Customers can try the v4 request with the v4 prerelease, planned for mid-January 2027.

**Why not the others.** Options B and C break code that reads the request, in a v3 release. Option D drops the signed plan and leaves four months for a major upgrade. Option E's main cost, counting by value, falls on tracking that isn't built yet ([CCRE-4362](https://coveord.atlassian.net/browse/CCRE-4362) is New).

RFC step 2 also asks Headless to stop sending the deleted properties: v3 meets the step's goal, and v4 makes the removal.

## Consequences

- **Positive:** Upgrading to the latest v3 is enough for the request changes, nothing breaks in v3, and no option waits for removal in v4.
- **Negative:** The RFC's Headless approver must agree to drop the opt-in, which changes criteria 2 and 3 of [KIT-6346](https://coveord.atlassian.net/browse/KIT-6346) and criterion 1 of [KIT-6347](https://coveord.atlassian.net/browse/KIT-6347). Command must count by value, or every v3 store lands on its contact list. A proxy that rewrites the request gets no warning; the notice and the upgrade guide cover it. With a hook set, Headless compares each commerce request's facets before and after it. From June 2027, v3 releases without the fixes show fewer categories on the two paths above, and releases without [#9032](https://github.com/coveo/ui-kit/pull/9032) lose facet value search.
- **Neutral:** The engine state keeps the legacy properties until v4.

## Implementation and Follow-up

| Request property                                                                                                                                                                                                                                                                 | Commerce API today                                                                           | From June 2027                                                                                 | Headless v3                                                            | Headless v4                                                                                                                        |
| -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `isFieldExpanded`                                                                                                                                                                                                                                                                | Copied back to the response, no other effect                                                 | Removed ([CCRE-4366](https://coveord.atlassian.net/browse/CCRE-4366))                          | Sent                                                                   | Not sent                                                                                                                           |
| Hierarchical `retrieveCount` and `values[].retrieveCount`                                                                                                                                                                                                                        | Set the count under a selected category, ahead of `numberOfValues`                           | Ignored, `numberOfValues` counts ([CCRE-4366](https://coveord.atlassian.net/browse/CCRE-4366)) | `retrieveCount` sent, with a matching `numberOfValues` after the fixes | Not sent                                                                                                                           |
| `facetId` on facet value search                                                                                                                                                                                                                                                  | Required until `field` is live ([CCRE-4358](https://coveord.atlassian.net/browse/CCRE-4358)) | Removed, `field` required ([CCRE-4368](https://coveord.atlassian.net/browse/CCRE-4368))        | Sent with `field` ([#9032](https://github.com/coveo/ui-kit/pull/9032)) | `field` alone if [CCRE-4358](https://coveord.atlassian.net/browse/CCRE-4358) is live before the v4 GA (2027-01-29), otherwise both |
| Never-read properties ([CCRE-4360](https://coveord.atlassian.net/browse/CCRE-4360)), such as `facetId` on search and listing, `displayName`, `preventAutoSelect`, numerical `numberOfValues`, `interval`, `domain` and `freezeCurrentValues`, hierarchical `delimitingCharacter` | Ignored                                                                                      | Ignored                                                                                        | Sent                                                                   | Not sent                                                                                                                           |
| Numerical `values[].endInclusive`                                                                                                                                                                                                                                                | Read                                                                                         | Kept ([CCRE-4371](https://coveord.atlassian.net/browse/CCRE-4371))                             | Sent                                                                   | Sent                                                                                                                               |
| `field`, `type`, `values`, regular and hierarchical `numberOfValues`, regular `freezeCurrentValues`                                                                                                                                                                              | Read                                                                                         | Read                                                                                           | Sent, never warns                                                      | Sent                                                                                                                               |

Planned PRs, after acceptance:

1. `v3`, patch: the two count fixes.
2. `v3`, minor: the hook warning and the upgrade guide row. PRs 1 and 2 ship before the notice.
3. `main`: v4 sends the request of the table's last column.
4. `main`: v4 removes the members that [#9015](https://github.com/coveo/ui-kit/pull/9015) and [#9035](https://github.com/coveo/ui-kit/pull/9035) deprecated.
5. `main`: Atomic v4 removes `atomic-commerce-timeframe-facet` ([KIT-6654](https://coveord.atlassian.net/browse/KIT-6654)).

Asks to Command, after acceptance:

- [CCRE-4362](https://coveord.atlassian.net/browse/CCRE-4362): count by value, not by presence: a facet value search without `field`, and, under a selected category, a hierarchical `retrieveCount` that doesn't match `numberOfValues`, including a missing `numberOfValues`. Without a selected category the API counts with `numberOfValues` alone, so a mismatch there, such as the `retrieveCount` a v3 engine keeps after a category facet is cleared, changes no result. Neither does `isFieldExpanded`.
- [CCRE-4364](https://coveord.atlassian.net/browse/CCRE-4364): name the v3 release with PRs 1 and 2 in the notice.
- [CCRE-4358](https://coveord.atlassian.net/browse/CCRE-4358): ship `field` on facet value search before the v4 GA.

Revisit this decision if the API rejects or starts acting on a property it ignores today, if `/listing` counts categories differently, or if Command can only count by presence.
