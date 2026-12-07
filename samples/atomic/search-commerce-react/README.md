# Atomic React Search & Commerce Examples

This sample project demonstrates various implementations of search and commerce interfaces using `@coveo/atomic-react` components with React and Vite. It showcases different UI patterns and component configurations.

## Features

This sample includes multiple page examples:

- **Result List**: Standard search results interface
- **Folded Result List**: Search results with grouping/folding capabilities
- **Instant Results**: Real-time search suggestions and results
- **Table Result List**: Tabular display of search results
- **Recommendations Interface**: Product/content recommendations
- **Commerce Search**: Commerce-specific search interface
- **Commerce Table Product List**: Tabular product listing
- **Commerce Recommendations**: Product recommendation interface

## Technology Stack

- **React**: UI framework
- **Vite**: Fast build tool and development server
- **TypeScript**: Type-safe JavaScript
- **@coveo/atomic-react**: Coveo's React wrapper for Atomic components
- **@coveo/headless**: Coveo's headless search and commerce library

## Prerequisites

- Node.js 24+ (LTS recommended)
- pnpm 10+

## Getting Started

1. Install dependencies:

   ```bash
   pnpm install
   ```

2. Start the development server:

   ```bash
   pnpm dev
   ```

3. Open your browser to `http://localhost:5173`

The application will display navigation links allowing you to switch between different example pages.

## Available Scripts

```bash
pnpm dev           # Start development server with hot reload
pnpm build         # Build for production
pnpm build:ts      # TypeScript compilation
pnpm build:vite    # Vite production build
pnpm preview       # Preview the production build (http://localhost:4173)
pnpm e2e           # Playwright smoke tests on the production build (run pnpm build first), with the Coveo APIs mocked
```

## Key Implementation Details

### Asset Management

This sample uses a build script to copy Atomic assets (themes, translations, icons) from the node_modules to the public directory:

```json
"build:assets": "node ../../../utils/ci/copy-files.mjs ..."
```

The `dev` and `build:vite` scripts run it first, so both the dev server and the production build have these assets.

### Component Usage

The sample demonstrates:

- Configuring Atomic search and commerce interfaces
- Using various Atomic components (result lists, facets, search boxes, etc.)
- Implementing different UI patterns (tables, cards, recommendations)
- Managing state with Headless controllers

## Learn More

- [Atomic React Documentation](https://docs.coveo.com/en/atomic/latest/usage/atomic-react/)
- [Coveo for Commerce](https://docs.coveo.com/en/coveo-for-commerce/)
- [Headless Library](https://docs.coveo.com/en/headless/)
