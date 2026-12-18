---
name: working-on-ui-kit-v4
description: Guides the delivery of a UI-Kit v4 story end to end, including its track (v3, v4, experimental or no-release), which branch to target, the changeset bump, the v3 to v4 upgrade guide entry, sample and test updates, and the pull request. Use when a Jira issue belongs to the UI-KIT v4 epics (KIT-3377, KIT-4387, KIT-4621, KIT-5934) or its summary starts with a "v3:" or "v4:" prefix, when removing or renaming a public API of Headless, Headless React, Atomic, Atomic React or Atomic Angular, when adding a deprecation to one of them, or when the user mentions v4, the v3 to v4 upgrade guide or a breaking change in one of them. Does not apply to Converse, which is outside v4 and keeps its own breaking changes.
license: Apache-2.0
metadata:
  author: coveo
  version: '1.0'
---

# Working on UI-Kit v4

The Converse SDK is out of scope: its changes go to `main` and follow [its own `AGENTS.md`](../../../packages/converse/AGENTS.md), not this skill.

One rule holds the whole process together: **a change that breaks a customer ships with the text that migrates that customer, in the same pull request.** Everything below exists to make that automatic.

## Step 1: Pick the track

Decide the track from what the change does to a customer on the latest v3 release. Take the first case that applies:

1. **no-release:** no published package changes. Spikes, evaluations, Markdown docs, samples, tooling and the upgrade guide itself belong here.
2. **experimental:** only an experimental package or sub-package changes, such as `@coveo/headless-ssr` until the v4 GA.
3. **v4:** something a v3 customer relies on breaks. A member is removed, renamed or made private, a signature or a default changes, or a requirement such as the Node.js version or a peer dependency floor rises.
4. **v3:** everything else. The change adds an API, an opt-in, a warning or a deprecation notice, and nothing breaks.

When the track is v4, tell the user what will break for a v3 customer (the members, signatures, defaults or requirements that change) and confirm before building, as AGENTS.md requires before introducing a potentially breaking change.

Newer story titles start with `[Package] v3:` or `[Package] v4:`. Treat that prefix as a hint and let the order above decide: most stories in the epics have no prefix, and `[Docs] v4: write the v3 to v4 upgrade guide` changes no published package, so it is no-release.

| Track            | Example story                                                          | Base branch                                              | Changeset bump                                     | Upgrade guide entry               |
| ---------------- | ---------------------------------------------------------------------- | -------------------------------------------------------- | -------------------------------------------------- | --------------------------------- |
| **v3**           | KIT-6346 `[Headless] v3: deprecate the legacy commerce facet contract` | `v3`                                                     | `minor` for a new API or notice, `patch` for a fix | Optional "planned removal" row    |
| **v4**           | KIT-6347 `[Headless] v4: sunset the legacy commerce facet contract`    | `main`                                                   | `major` on every public package whose API breaks   | Required                          |
| **experimental** | A change to `@coveo/headless-ssr`                                      | `main`                                                   | `minor` or `patch`, never `major`                  | Kept in sync, see below           |
| **no-release**   | KIT-4388 `Should we use Zod over Bueno and deprecate Bueno?`           | `main` when any file changes, `v3` too when 3.x needs it | None                                               | None, except in the guide's story |

Rules that follow from the track:

- A v4 removal needs a v3 deprecation, naming a replacement customers can use on v3, that is already released from `v3` and already on `main` (KIT-6373 reworded the v3 notices so that each names one). Released takes two checks. First, its merge commit is in the `release/v3` tag, which moves to each 3.x release: run `git fetch --force origin tag release/v3`, then `git merge-base --is-ancestor <commit> refs/tags/release/v3`. Second, npm has it for every package the removal touches, since the tag also moves when only some packages publish: find the version whose entry in `git show refs/tags/release/v3:packages/<package>/CHANGELOG.md` names the deprecation, then `npm view <npm name>@<version> version` must print it. On `main` means the replacement is there before the removal, or `main` holds neither name until the next merge of `v3` (see "Two branches until the v4 GA"). A breaking story without one is two stories: do the v3 part first, as its own PR to `v3`, and propose the missing v3 story to the user. For example, KIT-4958 renames `atomic-popover`: v3 adds `atomic-facet-popover` and deprecates the old name, and v4 removes it.
- A no-release story adds no changeset. A spike ends with its decision in the Jira issue and, when the decision calls for a change, proposes the v3 and v4 stories that carry it out.
- A v3 deprecation notice names the v3 replacement and never an experimental entry point.
- Experimental sub-packages change without aliases or deprecation periods, but every change is still described in a changeset for customers.
- `@coveo/headless-ssr` becomes the v4 SSR API at the GA. When a change there alters what a customer writes, update its upgrade guide entry in the same PR, and remove the entry's `not yet built` marker in the PR that makes both the API and its `-v4` sample match the entry (see references/upgrade-guide-entry.md).

Then start the branch from the base branch of the track: `git fetch origin`, then `git switch -c <branch> origin/<base branch>`. A branch from `main` opened against `v3` would carry every change `main` took since the cut (see "Two branches until the v4 GA").

## Step 2: Build the change

- One root cause per pull request, at most five PRs in a stack. A story that removes six members is six small PRs or one PR per package, not one large PR.
- **v3 track:** add `@deprecated` with "Use `<replacement>` instead" on every member, where the replacement exists on v3. Keep the old behaviour intact. Also emit a runtime warning through the existing helpers: `warnDeprecatedOnce` in Headless (`src/utils/deprecation.ts`), and `warnDeprecatedOnce` or `DeprecatedPropertyWarnings` in Atomic (`src/utils/deprecation-utils.ts`). They log through the engine logger once per engine (once per engine definition for SSR), not once per call, component or process.
- **v4 track:** delete the member, its tests, its stories, its docs and its sample usage in the same PR. Do not leave a shim unless the story asks for one.
- **Inferred public types:** when a change touches generics that customers rely on for IntelliSense (engine definitions, hooks, static and hydrated state), add `expectTypeOf` assertions in a `*.test-d.ts` file next to the code so the inference cannot regress silently. Vitest runs these files only when the package's Vitest config has a `typecheck` block, as `packages/converse/vitest.config.js` does; add one when the package lacks it.
- **Samples:** `samples/**` folders without a suffix are the v3 reference and the "before" of the guide; never port them to the new API. A v4 sample lives in a `<sample>-v4` folder until GA, when it replaces the original. Keep samples minimal: the integration point only.
- **Package files and entry points:** when a change touches what a package publishes, follow [ADR-0009](../../../docs/adr/0009-v4-package-file-names-and-entry-fields.md). Every package is `"type": "module"`; a package that ships one module format names its npm ES modules `.js`, without a `.esm.js` or `.es.js` suffix; no new `.mjs`, and `.cjs` only for a file meant to be CommonJS or UMD. Entry points live in `exports`, each with `types`, and a command-line package declares only `bin`; no `module` field, no top-level `browser` field and no stub `package.json` folders for subpaths. CDN file names and paths are public: keep them unchanged even when the npm name changes. An npm rename that customers can reach gets an upgrade guide row. Only Quantic and Atomic Angular, which follow their platform's format, are outside the rule; any other exception changes the ADR in the same PR. CI checks every published library against it with `pnpm run check:package` in the package folder (Quantic excepted), with Are The Types Wrong checking that every entry point's types resolve, including the `main` and `types` fallbacks (review still checks that each entry declares an explicit `types` condition); a justified exception is an entry with its reason in `scripts/ci/package-check/ignores.mjs`.
- **Docs in code:** update the module docs of the entry points you touch so the first example a customer reads matches the API.

## Step 3: Write the changeset

Skip this step on the no-release track. Otherwise, run `pnpm changeset` for every public package whose published surface changes, then edit the file by hand so that it:

1. Names the bump of Step 1 for each library package. Sample packages share a "fixed" group with their library in `.changeset/config.json` and move with it, so leave them out.
2. Says what changed and what to do instead, in customer words, in two to five sentences. For a `major` bump, end with the anchor of the guide entry: `See the upgrade guide, "<entry title>".`
3. Never names a customer, and names each package by the path customers use in v4, such as `@coveo/headless-ssr`.

## Step 4: Write the upgrade guide entry

Required for every `major` bump; recommended for a v3 deprecation, as a "planned removal" row.

Use [references/upgrade-guide-entry.md](references/upgrade-guide-entry.md) for the entry shape. In short: one sentence on what changed, a version 3 block taken from a v3 sample, a version 4 block taken from a v4 sample, one sentence on what to do instead, under 15 lines of prose. Add each removed member to the removals table of its theme. Put the entry in the file of the package that changed: `packages/headless/source_docs/upgrade-from-v3-to-v4.md` for Headless and the `@coveo/headless-ssr` core entries, which stay out of every `typedoc.json` until GA. A breaking change in `@coveo/headless-ssr/react` or `@coveo/headless-ssr/react/commerce` gets its entry in `packages/headless-ssr/source_docs/upgrade-from-headless-react-2.md`, and also a line in the Headless guide's "Server-side rendering" section that names the change and points to that entry: `@coveo/headless-ssr` shares a fixed group with `@coveo/headless`, so the guard and the story check accept only the Headless guide for its majors. Atomic entries go to `packages/atomic/upgrade-from-v3-to-v4.md`, which the technical writers turn into the docs.coveo.com page. Entries for the other public packages, such as `@coveo/auth` or `@coveo/relay`, go to `docs/upgrade-from-v3-to-v4.md`.

## Step 5: Check, commit, open the pull request

A no-release story that changes no file, such as most spikes, goes straight to Step 6.

1. Run the checks of the packages you changed, then `pnpm -w run lint:fix`. When "Validate DTS API surface" fails after another pull request that changes an API merged, rebase on the base branch and rerun `update:api` (see [Public API reports](../../../CONTRIBUTING.md#public-api-reports)).
2. Run the story check: `node .agents/skills/working-on-ui-kit-v4/scripts/check-v4-change.mjs --base origin/<base branch> --track <v3|v4|experimental|no-release>`. It fails when a public package changed without a changeset, when a bump does not match the track, when a `major` bump has no entry in the guide of its package (Atomic React and Atomic Angular use the Atomic guide, and the other public packages use `docs/upgrade-from-v3-to-v4.md`), when a guide entry names an experimental entry point, or when a no-release branch adds a changeset or changes published source. Fix what it reports.
3. Commit with a Conventional Commits title; a breaking change on the v4 track takes the `!` marker: `feat(headless)!: remove the legacy SSR API`. Sign every commit (`git commit -S`); unsigned commits block the merge.
4. Push the branch, then open the PR against the base branch of the track with `gh pr create --base <base branch>`, since `gh` targets `main` by default. Use the template of its type from `.github/PULL_REQUEST_TEMPLATE/` and fill in the Jira link (the `commit-changes` skill covers the title and the template). For every story this skill covers, this overrides the `commit-changes` default of always opening a draft: open the PR ready for review once the piece is ready, and open it as a draft only when early CI feedback is wanted before the review, saying so in the description.
5. On a PR to `v3`, add the `forwardport` label when it touches code that `main` changed since the cut: `git log --oneline origin/v3..origin/main -- <changed files>` lists those changes. The label tells whoever merges `v3` into `main` where to look.
6. In the PR description, state the track, the bump and the guide entry title, so the reviewer checks all three.

## Step 6: Close the story

- Comment on the Jira issue with the PR, the bump and the guide entry title. For a spike, comment with the decision and the follow-up stories you propose.
- Set "Requires Public Documentation" to Yes when a docs.coveo.com page other than the guide must change, and open a DOC request for the technical writers.
- Leave the story in progress until the PR is merged into the base branch of its track.

## Two branches until the v4 GA

`v3` was cut from `main` on November 25, 2026. Until the v4 GA, `v3` releases every package except the Converse SDK, and `main` takes the v4 breaking changes and publishes only the Converse SDK: the changesets of the other packages wait on `main` until GA. Step 1 gives each track its base branch, and these rules come with it:

- A v3-track change goes to `v3` even when you find it while working on `main`: open it as a PR of its own, outside the v4 work.
- `v3` is merged into `main` before the first v4 prerelease and again just before GA. Each merge brings the 3.x fixes, versions and changelog entries to `main`, so a v3-track change takes one PR, against `v3`.
- A v4 removal or rename on `main` needs its v3 replacement on `main` first. When no merge of `v3` has brought it yet, cherry-pick the v3 commit with `git cherry-pick -S <commit>` on a branch from `origin/main`, delete its changeset (the merges bring the 3.x changelog), and merge that PR before the removal. In Step 5, run the story check with `--track v3`: it reports `<package> source changed without a changeset` for that PR, which is expected, and nothing else. The next merge of `v3` may still conflict on those lines: keep `main`'s side.
- An experimental fix goes to `v3` only when it unblocks a v3 customer; otherwise the v3 version of the SSR entry points stays as released.
- A no-release change that `v3` needs too, such as a CI fix, gets a second PR once the first merges on `main`: cherry-pick its commit with `git cherry-pick -S <commit>` on a branch from `origin/v3`, so both branches hold the same lines and the merges of `v3` into `main` have nothing to resolve there. That copy takes no `forwardport` label.

## Scripts

| Script                | Purpose                                                              | Usage                                                                                                                                                                       |
| --------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `check-v4-change.mjs` | Verifies changesets, bump versus track, guide entry and naming rules | From the repository root: `node .agents/skills/working-on-ui-kit-v4/scripts/check-v4-change.mjs [--base origin/<base branch>] [--track v3\|v4\|experimental\|no-release]` |

`--base` defaults to `origin/main`, so pass `--base origin/v3` on a branch for `v3`.

## References

- [Upgrade guide entry](references/upgrade-guide-entry.md): the entry template, a filled example and the removals table format.

## Do not

- Do not remove or rename a member in a PR to `v3`.
- Do not bump `major` on the v3 or experimental tracks.
- Do not reorganize folders or files in a v4 story unless the story is about that; a removal PR stays a removal.
- Do not edit the v3 samples to the new API.
