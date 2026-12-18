---
name: migrating-quantic-lwc-api-version
description: Guides moving the Quantic LWC bundles to a new Salesforce apiVersion. Lists the LWC behaviors that change between the old and new versions, turns each one into an end-user scenario on the example pages, runs those scenarios and the e2e suite in a scratch org at the old version and again at the new one, and fixes only what works at the old version and breaks at the new one. Use when changing sourceApiVersion in packages/quantic/sfdx-project.json or the apiVersion of js-meta.xml files, when a new Salesforce release (Winter, Spring, Summer) comes out, or when asked whether a Quantic bug comes from an apiVersion change.
license: Apache-2.0
metadata:
  author: coveo
  version: '2.0'
---

# Migrating Quantic to a New LWC apiVersion

Every Quantic bundle uses the project's `sourceApiVersion` (`packages/quantic/sfdx-project.json`); `pnpm run lint:check` fails when a `js-meta.xml` drifts from it. The LWC compiler switches some behaviors per apiVersion, so a bump can change the rendered DOM, lifecycle timing or template parsing without any code change.

The whole migration rests on one comparison: the same scenario, in a scratch org, at the old version and at the new version. The apiVersion of a bundle only applies in an org:

- **Jest can't show a difference.** It ignores the `apiVersion` of the `js-meta.xml` file (see "Which version of LWC should I use for my Jest and local tests?" in <https://developer.salesforce.com/blogs/2024/01/introducing-component-level-api-versioning-for-lwc>). A Jest failure is never proof that the bump broke something.
- **A grep hit is not a bug.** The grep says where to look and which scenarios to write. Change code only for a scenario that works at the old version and breaks at the new one.

Run commands from the repo root unless noted.

## 1. List what changes

```bash
node .agents/skills/migrating-quantic-lwc-api-version/scripts/list-api-version-gates.mjs --to <new version>
```

`--from` defaults to the current `sourceApiVersion`. The script reads the compiler's feature map from the installed `@lwc/shared` and prints every feature that turns on (or off, when going down) between the two versions. It warns when the target is newer than the installed LWC knows. Then the LWC packages need an update first, or the release notes are the only source.

Notes:

- Any version up to 58.0 behaves as 58.0. The compiler clamps to its lowest known version.
- Versions with no entry in the map (63, 64 and 65 at the time of writing) change nothing in the compiler, but the platform can still gate things on them.

Then read, for every version crossed:

- The LWC versioning page: <https://developer.salesforce.com/docs/platform/lwc/guide/create-components-versioning.html>
- The Salesforce release notes' "Get the Latest LWC Changes with LWC API Version NN.0" entry, and the Lightning Web Security section (distortions can be gated by version too).

These pages often refuse automated fetches. If they do, use a web search for the release-note entry, or ask the user to paste it, and say in the changelog which sources were not read.

## 2. Turn each change into scenarios

Use [references/versioned-behaviors.md](references/versioned-behaviors.md) for what each known feature means, the code patterns it affects, and the grep that finds them. For each change:

1. Grep `packages/quantic/force-app` (production components, example components and solution examples) for the affected patterns, and read every hit.
2. For each component that could be affected, write a scenario on an example page: what the end user does, and what they should see. For example: "Open the quickview, press Shift+Tab on the close button: the focus moves to the result link."
3. If no component can be affected, say why in the changelog (with the grep), and write no scenario.

A scenario tests what the Quantic component does for the user, not how Salesforce works: which element gets focus, how many items are displayed, whether values update after a search. Don't assert what the LWC engine does by itself (that a comment node is rendered, that `connectedCallback` runs again), how LWS or Lightning Locker distort APIs, or how base `lightning-*` components render.

Check the existing e2e suite first. A scenario that it already covers needs nothing new. For the others, write a Playwright spec in the component's `e2e/` folder (see `packages/quantic/docs/adding-tests.md`): `.forceignore` skips those folders, and a file inside a bundle folder breaks the deploy. Collect `pageerror` events and expect none, since many versioned regressions surface as thrown errors. Follow the suite's existing mocks and use cases (search and insight). A scenario that can only be checked by eye (layout, icons, styles) goes on the list for the visual check.

Write the scenarios before the bump, so that the same specs run at both versions.

## 3. Run everything at the old version

The baseline is the branch before the bump, so the same code as `main`.

1. Make sure both scratch orgs exist: `Quantic__LWS_enabled` and `Quantic__LWS_disabled`. Run `./.agents/skills/running-quantic-e2e-tests/scripts/ensure-e2e-orgs.sh` (see the `running-quantic-e2e-tests` skill).
2. Deploy to **both** orgs and run the scenario specs and the whole e2e suite on both runtimes:

   ```bash
   # from packages/quantic
   pnpm run deploy:all
   npx playwright test
   ```

   The default config runs both `LWS-enabled` and `LWS-disabled`. A freshly created org can time out on its first tests: rerun the failures with `--last-failed` on the same project before treating them as real.

3. Ask the user to go through the visual scenarios on the example community pages of both orgs, and to take screenshots.
4. Record the result of every scenario and the passed, failed and skipped counts of each Playwright project.

## 4. Bump, deploy and run everything again

```bash
# Set the new sourceApiVersion in packages/quantic/sfdx-project.json, then:
pnpm --filter @coveo/quantic run lint:fix:api-version
pnpm --filter @coveo/quantic run lint:check
```

Commit the bump alone. Deploy it to both orgs, confirm the new version with `sf data query --use-tooling-api -q "SELECT DeveloperName, ApiVersion FROM LightningComponentBundle WHERE ..."`, and run the same scenarios, the same suite and the same visual check as in step 3.

## 5. Compare and act

For each scenario, and each test of the existing suite, on each runtime:

| Old version | New version | Cause | Action |
| --- | --- | --- | --- |
| Works | Breaks | The bump | Fix it in this PR, and keep the scenario as a permanent e2e test (step 6). |
| Breaks | Breaks | A bug that was there | Don't fix it in this PR. File a separate ticket that says it already happens at the old version. |
| Works | Works | None | Nothing to do. Don't commit the scenario spec; its result goes in the changelog. |
| Breaks | Works | The bump fixed it | Note it in the changelog. |

- **A difference on only one runtime** is a real LWS difference, not flakiness. Investigate it and note it in the changelog.
- **To find which bundle causes a break**, set only the involved bundles' `js-meta.xml` back to the old version, deploy only those bundles, and run the scenario again. Then restore only those files (never `git checkout` a whole folder, which would discard uncommitted specs), redeploy them, and confirm the org is back on the new version with the query of step 4.

## 6. Fix what the bump broke

For each scenario that works at the old version and breaks at the new one:

1. Fix the component in its own commit.
2. Keep the scenario spec as a permanent e2e test: it covers behavior the suite didn't cover before. Name its `describe` and `test` after the behavior, not the apiVersion, and add no comment above them.
3. At the new version, show that the test fails without the fix and passes with it: revert the fix, deploy, run; restore it, deploy, run. Do it on both runtimes.

A Jest test can also cover the fix's logic, but it doesn't prove the version difference: only the org comparison of step 5 does.

Run the whole suite on both projects again before shipping. Don't ship until both are green.

The scratch org scripts set the local `target-org` in `packages/quantic/.sf/config.json`; restore that file before committing.

## 7. Ship

Write one changelog row per change, and put the table in the PR description in a collapsed `<details>` block:

```markdown
| Version | Change | Scenario | Old version | New version | Outcome |
| --- | --- | --- | --- | --- | --- |
| <version> | <what changes> | <what the user does and should see> | <works / breaks, per runtime> | <works / breaks, per runtime> | <fixed in this PR / ticket filed / nothing to do> |
| 61.0 | `ElementInternals` | None (`attachInternals` not used, see grep) | Not applicable | Not applicable | Nothing to do |
```

Don't write "no impact" without the grep or the scenario result that shows it.

- Changesets: a patch for `@coveo/quantic` for the alignment, and one per fix.
- PR description: what changed, the changelog in `<details>`, the e2e results at each version for each runtime (passed, failed and skipped counts), the visual check, the permanent tests added, and links to the tickets filed for problems that already existed.
- Ship the bump in a major release unless the changelog shows no visible behavior change.
