---
'@coveo/atomic-react': major
---

Atomic React now ships one module per component, and each module imports its component from `@coveo/atomic/components/<tag>`. With Next.js, and with esbuild in an app that imports a value from `@coveo/atomic`, such as `initializeBindings`, importing Atomic React components no longer loads and registers many Atomic components that your app doesn't render: the page registers only the components that your app renders, as with Vite, Rspack and webpack outside Next.js. A component that your app inserts only as HTML, such as through `innerHTML` or as a lowercase tag in JSX, is no longer registered unless you render its Atomic React component or import its entry point, `@coveo/atomic/components/<tag>`.

See the upgrade guide, "Atomic React components with Next.js or esbuild".
