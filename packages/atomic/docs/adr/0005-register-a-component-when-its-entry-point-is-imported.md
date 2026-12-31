---
status: Proposed
date: 2026-12-30
related:
  - https://coveord.atlassian.net/browse/KIT-6158
  - https://coveord.atlassian.net/browse/KIT-6159
  - https://coveord.atlassian.net/browse/KIT-6160
  - https://coveord.atlassian.net/browse/KIT-6713
  - https://github.com/coveo/ui-kit/pull/9209
  - https://github.com/coveo/ui-kit/pull/9216
  - https://github.com/coveo/ui-kit/pull/9357
  - https://github.com/coveo/ui-kit/pull/9358
---

# Register a component when its entry point is imported

## Context and Problem Statement

`@coveo/atomic/components/<tag-name>` maps to one generated file per component, `src/entry-points/<tag-name>.ts`, whose only line re-exports the component's class. The component's own module registers its tag when it runs, because Lit's `@customElement` decorator calls `customElements.define`.

The package's `sideEffects` field tells bundlers which modules to keep even when nothing uses their exports. The component modules are listed, and the `@coveo/atomic/components` barrels aren't. Listing the entry points or not decides two things:

- whether `import '@coveo/atomic/components/atomic-facet';` registers anything in a production build;
- how Atomic React and Atomic Angular can import the classes they wrap.

## Decision Drivers

- Apps need one line that registers a tag no wrapper renders: tags in a page without a wrapper, lowercase tags in JSX, and markup inserted with `innerHTML`.
- That line must do the same thing in every bundler, and in production as in a dev server.
- Apps built with the bundlers we recommend must keep bundling only the components they use.
- Next.js keeps a wrapper module whole as soon as a page uses one of its components, with Turbopack and with webpack. A single module that imports every component therefore costs every page.
- v3 only adds: once released, taking the entry points off the list would silently stop registering components in apps that rely on them.
- No public import path should exist only for our wrappers.

## Decision Outcome

Option B: `./dist/esm/entry-points/*.js` is in `sideEffects`. Importing `@coveo/atomic/components/<tag-name>` registers the component and the components it renders, and exports its class.

### Rationale

KIT-6158 asked for Option A, which could have become Option B later, while v3 can't go back from Option B. We took the one-way choice because Option A silently drops every import that only registers a tag, and Vite's dev server hides it until production. What Option A gives in return is a wrapper shape that nobody needs: one module per component gives Atomic React the same result, and Next.js needs that shape anyway. Option C adds public paths that only the wrappers would use. Option D changes what importing a class does in every app, against [Lit's publishing guide](https://lit.dev/docs/tools/publishing/), which has the module that declares an element define it.

Users of other web component libraries also expect one import to register a component. Web Awesome and Material Web chose Option B. Shoelace, Spectrum, Lion and Fluent UI chose Option C: one path registers the component, and another only exports its class.

## Considered Options

### Option A: Leave the entry points out of `sideEffects`

- **Summary:** importing an entry point registers the component only when the app uses its class.
- **Pros:** a wrapper can import every class from the entry points in one module, and bundlers other than Next.js drop the unused ones. Listing the entry points later is additive.
- **Cons:** a bare import registers nothing in production, although Vite's dev server runs it. Every app that registers tags needs a line that only keeps the import alive.

### Option B: List the entry points in `sideEffects`

- **Summary:** importing an entry point registers the component.
- **Pros:** one line, with the same result in every bundler.
- **Cons:** a module that imports every entry point keeps every component, so a wrapper needs one module per component or the barrel. v3 can't go back.

### Option C: Two public paths per component

- **Summary:** one path registers the component, and another only exports its class for the wrappers.
- **Pros:** apps get Option B, and wrappers get Option A.
- **Cons:** twice as many public paths, for the wrappers alone. The "class-only" path would still register the component whenever its class is used, since the component's module does.

### Option D: Components that don't register themselves

- **Summary:** remove `@customElement` from every component, and export a function that defines it.
- **Pros:** importing a class never registers anything, so every component module is free of side effects.
- **Cons:** it changes more than 200 components and how each registers the components it renders, and it breaks every app that relies on an import to register one.

### Measurements

Atomic elements registered in Chromium by production builds of v3, on December 2, 2026:

| Page                                                                                 | Bundlers                                                     | Option A | Option B |
| ------------------------------------------------------------------------------------ | ------------------------------------------------------------ | -------- | -------- |
| Bare import of `atomic-facet`                                                        | Vite, Rollup, webpack, Rspack, Rsbuild and Next.js           | 0        | 4        |
| Four raw tags, one bare import each                                                  | Vite, Rollup, webpack, Rspack and Rsbuild                    | 0        | 26       |
| React, one wrapper module that imports the entry point of every component it wraps   | Vite, Rollup, webpack, Rspack and Rsbuild                    | 26       | 112      |
| React, one wrapper module per component                                              | Vite, Rollup, webpack, Rspack, Rsbuild and Next.js (webpack) | 26       | 26       |
| Angular, one wrapper module that imports the entry point of every component it wraps | Nx's Angular Rspack builder                                  | 26       | 203      |
| Angular, wrappers that import the barrel, as today                                   | Nx's Angular Rspack builder                                  | 26       | 26       |

The four tags are a search interface, a search box, a query summary and a result list. They need 26 elements, the number that the CDN build registers for the same page.

## Consequences

- **Positive:** one documented line registers any tag, and the warning for a tag that nothing registered can print it.
- **Negative:** Atomic React and Atomic Angular can't import every entry point in one module.
  - Atomic React ships one module per component. The home page of the Next.js search sample registers 53 components instead of 109. A tag written as HTML on one route no longer works because a lazy-loaded route renders its component, and neither does a tag outside the app, such as in a site header or a hosted search page that loads Atomic from the CDN: the CDN's copy fails on the components that the app already registered.
  - Atomic Angular keeps importing its classes from the `@coveo/atomic/components` barrel.
- **Neutral:** importing a class still registers its component, from its entry point or from the barrel.

## Implementation and Follow-up

- `scripts/generate-lit-exports.mjs` writes the entry points, and `scripts/package-entry-points.spec.mjs` fails when `sideEffects` doesn't list them.
- `scripts/element-dependencies.mjs` checks that each component imports the components it renders, so that importing its entry point is enough.
- **One exception, not a precedent:** the barrels re-export each class through `src/barrel/<tag-name>.ts`, a module that changes which components esbuild keeps, and which ones webpack and Rspack keep when a dynamic import of a barrel reads a class ([#9357](https://github.com/coveo/ui-kit/pull/9357)). Atomic treats esbuild as a broken toolchain for the apps that use it until [issue 3252](https://github.com/evanw/esbuild/issues/3252) is fixed (see `packages/atomic/AGENTS.md`), so don't build on these modules or add others like them.
- **Review this decision if** components stop registering themselves when their module runs, or if scoped custom element registries make class-only modules practical.
