---
'@coveo/headless-ssr': minor
'@coveo/headless-react': minor
---

The React bindings of server-side rendering move into `@coveo/headless-ssr`: import search from `@coveo/headless-ssr/react` and commerce from `@coveo/headless-ssr/react/commerce`. They export the same names as the experimental React SSR sub-packages of `@coveo/headless-react`, which this release removes, with the same exceptions as the search and commerce entries of `@coveo/headless-ssr`. `react` is an optional peer dependency of `@coveo/headless-ssr`: install it only for the React entries.
