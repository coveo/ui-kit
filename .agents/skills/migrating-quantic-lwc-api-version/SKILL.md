---
name: migrating-quantic-lwc-api-version
description: Guides moving the Quantic LWC bundles to a new Salesforce apiVersion. Lists the LWC behaviors that change between the old and new versions in a changelog, finds the Quantic code each change affects, and checks those differences with temporary Jest and Playwright tests that are removed once their run is saved in the PR. Use when changing sourceApiVersion in packages/quantic/sfdx-project.json or the apiVersion of js-meta.xml files, when a new Salesforce release (Winter, Spring, Summer) comes out, or when asked whether a Quantic bug comes from an apiVersion change.
license: Apache-2.0
metadata:
  author: coveo
  version: '1.0'
---

# Migrating Quantic to a New LWC apiVersion

Every Quantic bundle uses the project's `sourceApiVersion` (`packages/quantic/sfdx-project.json`); `pnpm run lint:check` fails when a `js-meta.xml` drifts from it. The LWC compiler switches some behaviors per apiVersion, so a bump can change the rendered DOM, lifecycle timing or template parsing without any code change. This skill turns a bump into a reviewed change: list what differs, find what it touches, test it, save the test run, remove the migration tests, then ship.

Run commands from the repo root unless noted.

## 1. List the gated changes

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

## 2. Write the changelog

Write one row per change, with its effect on Quantic. Use [references/versioned-behaviors.md](references/versioned-behaviors.md) for what each known feature means, the code patterns it affects, and the grep that finds them.

For each change:

1. Grep `packages/quantic/force-app` (production components, example components and solution examples) for the affected patterns.
2. Read every hit and decide: affected, not affected (say why), or not applicable (feature unused).
3. Pick the coverage: a regression test (Jest or Playwright) that fails at the old version, a smoke check that only shows the component still works at the new version, an existing spec, a successful deploy (compile-time changes), or a manual visual check.

Use this format; it goes in the PR description in a collapsed `<details>` block:

```markdown
| Version | Change | Impact on Quantic | Coverage |
| --- | --- | --- | --- |
| 60.0 | `lwc:if` and `for:each` fragments use empty comment nodes instead of empty text nodes | `quanticUtils` focus helpers walked `childNodes` and only skipped text nodes (fixed) | `accessibilityUtils` Jest tests |
| 61.0 | `ElementInternals` | None (not used) | Not applicable |
```

Don't write "no impact" without the grep that shows it.

## 3. Bump the versions

```bash
# Set the new sourceApiVersion in packages/quantic/sfdx-project.json, then:
pnpm --filter @coveo/quantic run lint:fix:api-version
pnpm --filter @coveo/quantic run lint:check
```

Fix any code the changelog marks as affected, in a separate commit.

## 4. Add tests for the differences

Tests written for a bump are temporary. They prove the migration once, then step 6 removes them. Sort each new test into one of two groups as you write it:

- **Migration test (temporary):** it exists because of an apiVersion change, such as comment nodes among an element's children or a component that reconnects when it is moved. This includes the tests of the fixes made for the bump, and smoke checks of behavior that existing tests already cover.
- **Gap test (permanent):** it covers component behavior that no Jest or Playwright test covered before, and it is worth having whatever the apiVersion. Check the component's existing tests before choosing this group. Don't mention the apiVersion in the test or its comments.

Commit the two groups separately, so that the migration tests are easy to remove.

For each row marked "affected" or "behavior to guard", add a Jest test to the component's `__tests__/`, a Playwright test to its `e2e/` suite (see `packages/quantic/docs/adding-tests.md`), or both. Use Jest when the example sites can't show the difference. Guidelines:

- Test only the behavior of the Quantic components, not how Salesforce works on its side. Don't assert what the LWC engine or compiler does by itself (that a comment node is rendered, that `connectedCallback` runs again), how LWS or Lightning Locker distort APIs, or how base `lightning-*` components, Experience Builder or the platform render. Assert what the Quantic component does as a result: which element gets focus, how many items it displays, whether it updates after a search.
- Test the observable behavior the version changes, not the version itself: focus order, the number of rendered items, updated values after a search, attributes set on slotted content.
- Add a short comment above the `describe` saying what the test checks. Name the gate (for example `// From LWC API version 60, ...`) only for a regression test; for a smoke check, say it checks that the component still works at the new version.
- Collect `pageerror` events and expect none, since many versioned regressions surface as thrown errors.
- Follow the suite's existing mocks and use cases (search and insight).

### Show that each test fails at the old version

A test is a regression test only if it fails without the change. For each new test, use the method of step 5:

1. Temporarily set the involved bundles' `js-meta.xml` back to their old versions (and revert the fix, if there is one), deploy only those bundles to the scratch org, and run the test.
2. Restore only those files, redeploy them, and confirm the org is back on the new version.
3. If the test failed at the old version, call it a regression test. If it passed, call it a smoke check in the changelog, and cover the regression with a unit test instead when the e2e environment can't show it (for example, the Aura example communities didn't show the facet manager reconnect, but Jest did).

### Run every suite with LWS enabled and with LWS disabled

The two runtimes behave differently, and some apiVersion changes (lifecycle timing, DOM access, Lightning Web Security distortions) only break one of them. Run on one runtime only, and the migration isn't verified.

1. Make sure both scratch orgs exist and are deployed from the branch: `Quantic__LWS_enabled` and `Quantic__LWS_disabled`. Run `./.agents/skills/running-quantic-e2e-tests/scripts/ensure-e2e-orgs.sh` (see the `running-quantic-e2e-tests` skill), then deploy the branch to **both** orgs:

   ```bash
   # from packages/quantic
   pnpm run deploy:all
   ```

2. While writing a test, iterate on one project, then run it on the other before moving on:

   ```bash
   npx playwright test <suite>.e2e.ts --project=LWS-enabled
   npx playwright test <suite>.e2e.ts --project=LWS-disabled
   ```

3. Before shipping, run the whole suite on both projects. The default config runs both `LWS-enabled` and `LWS-disabled`:

   ```bash
   npx playwright test
   ```

4. Report the results per project (passed, failed, skipped). Don't ship until both are green.

- **A failure on only one project** is a real LWS difference, not flakiness. Investigate it and add it to the changelog.
- **A freshly created org can time out on its first tests.** Rerun the failures with `--last-failed`, on the same project, before treating them as real. If they pass, run the full suite on that project again to confirm.

## 5. Check visuals and triage what you find

Ask the user to check the example community pages visually on both orgs (LWS enabled and disabled). For each visual issue, decide whether the bump caused it before filing it:

1. Measure it at the new version (bounding boxes, computed styles, clipping ancestors) with a temporary Playwright spec. Put it in an `e2e/` folder: `.forceignore` skips those, and a file inside a bundle folder breaks the deploy.
2. Temporarily set the involved bundles' `js-meta.xml` back to their old versions, deploy only those bundles to the scratch org, and measure again.
3. Restore only those `js-meta.xml` files (never `git checkout` a whole folder, which would discard uncommitted tests), redeploy them, and confirm the org is back on the new version with `sf data query --use-tooling-api -q "SELECT DeveloperName, ApiVersion FROM LightningComponentBundle WHERE ..."`.
4. Identical measurements: the issue already existed; file it separately and say so in the ticket. Different: the bump caused it; fix it in this PR.
5. If the issue appears on only one org, measure on both: a difference between runtimes is worth noting in the ticket.

The scratch org scripts set the local `target-org` in `packages/quantic/.sf/config.json`; restore that file before committing.

## 6. Save the full run, then remove the migration tests

Do this in order. The run is the only record of the migration tests once they are gone.

1. Push the branch with every test in it and wait for the full run to pass: the Jest suite, and the Playwright suite on both runtimes.
2. Save the run in the PR description, with:
   - the commit that contains the tests, and a link to its CI run;
   - the `quantic-playwright-report` artifact of that run. It expires after a few days, so also ask the user to attach the downloaded zip to the PR;
   - the passed, failed and skipped counts for Jest and for each Playwright project;
   - the list of the migration tests with their results, and which tests stay.
3. Remove the migration tests, with the page object members, fixtures and mock data that only they used. Keep the gap tests and the fixes.
4. Run the Jest suite and the linter again, and let CI run the remaining Playwright tests.

## 7. Ship

- Changesets: a patch for `@coveo/quantic` for the alignment, and one per fix.
- PR description: what changed, the changelog in `<details>`, the saved run from step 6, the gap tests that stay, the e2e results for each runtime (LWS enabled and LWS disabled, passed and skipped counts for each), the manual visual check, and links to the issues filed for problems that already existed.
- Ship the bump in a major release unless the changelog shows no visible behavior change.
