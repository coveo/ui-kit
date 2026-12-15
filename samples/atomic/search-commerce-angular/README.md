# Atomic Search & Commerce with Angular

This sample demonstrates how to integrate Coveo Atomic components into an Angular application for building search and commerce experiences.

## Features

- Integration of `@coveo/atomic` web components in Angular, through `@coveo/atomic-angular`
- Search and commerce interface examples
- Angular component wrappers for Atomic elements
- Zoneless change detection (Angular's default since v21): the app doesn't load zone.js

## Technology Stack

- **Angular**: Web application framework (v22, with zoneless change detection)
- **@coveo/atomic-angular**: Angular wrappers for Coveo's Atomic web components
- **TypeScript**: Type-safe JavaScript
- **Angular CLI**: Angular development tooling

## Prerequisites

- Node.js `^24.11.0`, the repository's `engines.node` requirement
- pnpm (the version set in the repository's `packageManager` field)

## Getting Started

1. From the repository root, install dependencies and build the packages:

   ```bash
   pnpm install
   pnpm run build
   ```

2. Start the development server from this folder:

   ```bash
   pnpm run dev
   ```

3. Open your browser to `http://localhost:4200/`

The app will automatically reload when you make changes to the source files.

## Available Scripts

```bash
pnpm run dev      # Start development server
pnpm run build    # Build for production (outputs to dist/)
pnpm run e2e      # Run the Playwright smoke tests
```

## Key Implementation Details

### Angular Integration

To use Atomic web components in Angular, this sample:

1. Imports `AtomicAngularModule` from `@coveo/atomic-angular` in `AppModule`
2. Provides `provideZonelessChangeDetection()` in `AppModule`, without loading zone.js
3. Initializes the Atomic interfaces in `ngAfterViewInit`, once Angular has rendered them

Without zone.js, Angular doesn't refresh a view on its own after callbacks it doesn't own. Values set from Atomic events received outside a template event binding (for example through the wrapper's event observables), Headless subscriptions or other non-Angular callbacks must be written to signals, or followed by `markForCheck()`, for the view to update.

This sample demonstrates the proper setup and best practices for integrating Coveo's web components within Angular's component architecture.

## Learn More

- [Angular Documentation](https://angular.io/docs)
- [Angular CLI Reference](https://angular.io/cli)
- [Atomic Documentation](https://docs.coveo.com/en/atomic/)
- [Integrating Atomic with Angular](https://docs.coveo.com/en/atomic/latest/usage/)
