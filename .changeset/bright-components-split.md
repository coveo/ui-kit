---
"@coveo/atomic": minor
---

Add per-component entry points: importing `@coveo/atomic/components/<tag-name>` (for example `import '@coveo/atomic/components/atomic-facet'`) registers that component and the components it renders, and exports its class. Use it for tags that no Atomic React or Atomic Angular component renders; an app that uses one of those packages must add `@coveo/atomic` to its dependencies at the exact version that package depends on, so that only one copy gets installed. With esbuild, including Angular CLI's default builder, registering components this way rather than importing them from `@coveo/atomic/components` keeps the components you don't use out of the bundle; this doesn't shrink apps that use Atomic React or Atomic Angular, since both import every class from `@coveo/atomic/components`. The existing `@coveo/atomic/components` entry point is unchanged.
