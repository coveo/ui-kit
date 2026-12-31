---
'@coveo/atomic-react': major
---

Atomic React now ships one module per component, and each module imports its component from `@coveo/atomic/components/<tag>`. A page now registers only the components that the code it loads renders. With Next.js and with esbuild, it no longer loads and registers many components that your app doesn't render. With any bundler, it no longer registers those that only another part of your app renders, such as a lazy-loaded route. A component that your app inserts only as HTML, such as through `innerHTML` or as a lowercase tag in JSX, is no longer registered unless the same code renders its Atomic React component or imports its entry point, `@coveo/atomic/components/<tag>`. The same goes for a tag that something else on the page writes, such as a site header that loads Atomic from the CDN, or a Coveo hosted search page that your app embeds.

A bundler setting that lists `@coveo/atomic/components` by its exact name, such as Module Federation's `shared` or a library's `external`, no longer covers the imports of Atomic React: list the entry points that your code imports, such as `@coveo/atomic-react`, instead. The same goes for a test that mocks `@coveo/atomic/components`.

See the upgrade guide, "Atomic tags written as HTML in an Atomic React app" and "`@coveo/atomic/components` in `shared` and `external` lists".
