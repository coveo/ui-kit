---
"@coveo/atomic": minor
---

Add per-component entry points: `@coveo/atomic/components/<tag-name>` (for example `@coveo/atomic/components/atomic-facet`) exports a single component class, so bundlers only include the components you use. Import the class and use it, for example with `customElements.get('atomic-facet') ?? customElements.define('atomic-facet', AtomicFacet)`: these entry points are pure re-exports, so a bare `import '@coveo/atomic/components/atomic-facet'` registers nothing in a production build, even when a dev server such as Vite's runs it. The existing `@coveo/atomic/components` entry point is unchanged.
