# @coveo/atomic-legacy

> ⚠️ **Internal Package**: This package is used internally by `@coveo/atomic` for components using legacy Stencil technologies. **It should not be used directly in your projects.**

## Overview

`@coveo/atomic-legacy` provides the legacy Stencil-based item decorators that the main `@coveo/atomic` package re-exports. This package exists to support backward compatibility during the migration from Stencil to Lit components.

## Purpose

This package is part of Coveo's ongoing modernization effort to migrate from Stencil to Lit for better performance, smaller bundle sizes, and improved maintainability. The code in this package uses the legacy Stencil architecture and is gradually being replaced in the main `@coveo/atomic` package by Lit equivalents.

## Entry Points

The package exposes a single entry point:

- `@coveo/atomic-legacy/item-decorators`: The Stencil decorators that give custom result and product components access to their item

## Usage

This package is consumed automatically by `@coveo/atomic` and should not be installed or imported directly in application code.

**Do not use:**

```typescript
// ❌ Don't import from atomic-legacy in your projects
import {resultContext} from '@coveo/atomic-legacy/item-decorators';
```

**Instead, use:**

```typescript
// ✅ Use the main @coveo/atomic package
import {defineCustomElements} from '@coveo/atomic/loader';
```

## Development

### Building

From the monorepo root:

```sh
pnpm turbo run build --filter=@coveo/atomic-legacy
```

### Dependencies

- **@stencil/core**: Stencil framework for web components

## Migration

Components in this package are candidates for migration to Lit. If you're contributing to the migration effort:

1. Refer to the [Atomic contribution guidelines](../atomic/CONTRIBUTING.md)
2. Use the migration prompts in `.github/prompts/`

## Related Packages

- [`@coveo/atomic`](../atomic/README.md) - Main Atomic web components library
- [`@coveo/headless`](../headless/README.md) - Headless search library powering Atomic

## License

Apache-2.0. See [LICENSE](../../LICENSE.md) for details.
