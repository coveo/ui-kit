# Coveo UI-Kit Samples

This directory contains code samples demonstrating how to use Coveo's UI-Kit libraries in various frameworks and implementation patterns.

**These samples serve a dual purpose:**

1. **Samples**: Living documentation showing how to use Coveo libraries correctly.
2. **Scaffolding starters**: The source templates for `npm create @coveo/ui`. Each sample is published to npm as `@coveo/ui-kit-sample-<name>` and fetched by the CLI to give developers a working project in seconds.

Because of this dual role, every sample must be **self-contained, runnable out of the box, and tested**. See [CONTRIBUTING.md](./CONTRIBUTING.md) for the full requirements.

## 📚 Sample Categories

Samples are organized by the Coveo library they use:

### [Atomic Samples](./atomic/)

Pre-built, customizable search and commerce components from `@coveo/atomic` and `@coveo/atomic-react`.

| Sample                                                       | Description                                                        | Framework     | Use Case          |
| ------------------------------------------------------------ | ------------------------------------------------------------------ | ------------- | ----------------- |
| [commerce-hybrid](./atomic/commerce-hybrid/)                 | Atomic Commerce with a Headless search box, cart, and product page | TypeScript    | Commerce          |
| [commerce-react](./atomic/commerce-react/)                   | Atomic React commerce experience                                   | React (Vite)  | Commerce          |
| [commerce-vite](./atomic/commerce-vite/)                     | Atomic commerce web components                                     | Vanilla JS    | Commerce          |
| [search-commerce-angular](./atomic/search-commerce-angular/) | Atomic components in Angular                                       | Angular       | Search & Commerce |
| [search-commerce-react](./atomic/search-commerce-react/)     | Atomic React components                                            | React (Vite)  | Search & Commerce |
| [search-nextjs](./atomic/search-nextjs/)                     | Atomic React with Next.js App Router                               | Next.js       | Search            |
| [search-react](./atomic/search-react/)                       | Atomic React search experience                                     | React (Vite)  | Search            |
| [search-vite](./atomic/search-vite/)                         | Atomic search web components                                       | Vanilla JS    | Search            |
| [search-vuejs](./atomic/search-vuejs/)                       | Atomic components with Vue.js                                      | Vue.js (Vite) | Search            |

`commerce-hybrid` is the canonical example of mixing the two libraries: Atomic for the
standard experience, a minimal Headless search box in place of Atomic's, and Headless for
the pieces Atomic has no component for. Choosing Atomic is a two-way door.

### [Headless Samples](./headless/)

Fully custom UIs built with `@coveo/headless` controllers (client-side rendering).

| Sample                                       | Description                             | Framework         | Use Case |
| -------------------------------------------- | --------------------------------------- | ----------------- | -------- |
| [search-react](./headless/search-react/)     | Custom search interface with React      | React (Vite)      | Search   |
| [commerce-react](./headless/commerce-react/) | Custom commerce interface with React    | React (Vite)      | Commerce |
| [search-vite](./headless/search-vite/)       | Custom search interface with vanilla JS | Vanilla JS (Vite) | Search   |
| [commerce-vite](./headless/commerce-vite/)   | Custom commerce interface with Lit      | Lit (Vite)        | Commerce |

### [Headless SSR Samples](./headless-ssr/)

Server-side rendering with Headless controllers for improved performance and SEO.

| Sample                                                               | Description                                               | Framework    | Use Case |
| -------------------------------------------------------------------- | --------------------------------------------------------- | ------------ | -------- |
| [commerce-nextjs](./headless-ssr/commerce-nextjs/)                   | Commerce SSR with Next.js App Router                      | Next.js      | Commerce |
| [commerce-nextjs-v4](./headless-ssr/commerce-nextjs-v4/)             | Commerce SSR (Headless V4 preview)                        | Next.js      | Commerce |
| [search-nextjs](./headless-ssr/search-nextjs/)                       | Search SSR with Next.js App Router                        | Next.js      | Search   |
| [search-nextjs-v4](./headless-ssr/search-nextjs-v4/)                 | Search SSR (Headless V4 preview)                          | Next.js      | Search   |
| [commerce-express](./headless-ssr/commerce-express/)                 | Commerce SSR with a generic Express server (no framework) | Express      | Commerce |
| [commerce-express-v4](./headless-ssr/commerce-express-v4/)           | Commerce SSR with Express (Headless V4 preview)           | Express      | Commerce |
| [commerce-react-router](./headless-ssr/commerce-react-router/)       | Commerce SSR with React Router                            | React Router | Commerce |
| [commerce-react-router-v4](./headless-ssr/commerce-react-router-v4/) | Commerce SSR (Headless V4 preview)                        | React Router | Commerce |

### [Thermidor Samples](./thermidor/)

Samples using `@coveo/thermidor` for upcoming conversational and search experiences.

| Sample                                              | Description                                                                                   | Framework    | Use Case     |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------ | ------------ |
| [demo-schema-react](./thermidor/demo-schema-react/) | React + Vite conversational commerce demo driven by `@coveo/thermidor-schema` A2-UI contracts | React + Vite | Conversation |

`demo-schema-react` and `demo-multi-surface-react` are also published as
[pkg.pr.new](https://pkg.pr.new) StackBlitz templates, so every pull request affecting
`@coveo/thermidor` gets a link for each that boots it against that PR's build. Both run
with no configuration against the public `searchuisamples` organization.

## 🚀 Quick Start

Every sample can be run standalone:

```bash
cd samples/<category>/<sample-name>
pnpm install
pnpm dev  # or check the sample's README for the correct start command
```

No platform credentials are needed. All samples use the `searchuisamples` demo organization with a pre-configured public access token.

## 🧪 Using a sample as a minimal reproducible example (MRE)

These samples double as **MREs** for troubleshooting. To reproduce an issue:

1. Scaffold or copy the sample closest to the customer's setup.
2. Point it at the relevant configuration (organization ID, access token, search hub, pipeline). Each sample's README has a **"Using this sample as an MRE"** section that says exactly where to change these and which files are safe to modify.
3. To reproduce against a specific UI Kit version, install it after scaffolding, for example `pnpm add @coveo/headless@<version>` (or the relevant `@coveo/*` package).

The embedded credentials are the **public** `searchuisamples` sample credentials, so the generated projects are safe to share with customers or partners. They contain no Coveo-internal assumptions.

## 💡 Choosing the Right Approach

**Atomic**: Use when you want pre-built, customizable components with minimal code. Best for rapid implementation.

**Headless**: Use when you need full control over the UI or are integrating with an existing design system.

**Headless SSR**: Use when SEO or initial page load performance is a priority.

**Atomic and Headless together**: These are not mutually exclusive. Start with Atomic, and use Headless only for what Atomic does not cover, keeping the rest. See [atomic/commerce-hybrid](./atomic/commerce-hybrid/) for a working example and guidance on when to customize an Atomic component, compose custom UI around one, extend Atomic with a Headless component, or replace one.

## 📖 Documentation

- [Coveo Atomic Documentation](https://docs.coveo.com/en/atomic/)
- [Coveo Headless Documentation](https://docs.coveo.com/en/headless/)
- [Coveo for Commerce Documentation](https://docs.coveo.com/en/coveo-for-commerce/)

## 🔗 Related Resources

- [Main Repository README](../README.md)
- [Contributing Guide](./CONTRIBUTING.md)
- [Coveo Developer Portal](https://docs.coveo.com/)
