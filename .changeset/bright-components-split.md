---
"@coveo/atomic": minor
---

Add per-component entry points: `@coveo/atomic/components/<tag-name>` (for example `@coveo/atomic/components/atomic-facet`) exports a single component class. With esbuild, including Angular CLI's default builder, importing the classes you register yourself this way, rather than from `@coveo/atomic/components`, keeps the components you don't use out of the bundle. Importing the class registers the component, as long as your code uses the class, for example with `customElements.get('atomic-facet') ?? customElements.define('atomic-facet', AtomicFacet)`: these entry points are pure re-exports, so a bare `import '@coveo/atomic/components/atomic-facet'` registers nothing in a production build, even when a dev server such as Vite's runs it. The existing `@coveo/atomic/components` entry point is unchanged.
