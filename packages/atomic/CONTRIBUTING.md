# Atomic

Atomic is a component library for building Coveo interfaces. It provides pre-built web components that can be used across different frameworks and platforms.

The @coveo/atomic package is built on [Lit](https://lit.dev/), a modern web components framework that provides fast, lightweight, and reactive components with excellent developer experience and performance.

## Table of Contents

- [Atomic](#atomic)
  - [Table of Contents](#table-of-contents)
  - [Creating a Component](#creating-a-component)
  - [Component Files Overview](#component-files-overview)
    - [Main Component File (.ts)](#main-component-file-ts)
    - [Storybook Stories (.new.stories.tsx)](#storybook-stories-newstoriestsx)
    - [Documentation (.mdx)](#documentation-mdx)
    - [Playwright E2E Tests](#playwright-e2e-tests)
      - [Using the Playwright VSCode Extension (Recommended)](#using-the-playwright-vscode-extension-recommended)
      - [Running Playwright Tests via CLI](#running-playwright-tests-via-cli)
  - [Project Structure](#project-structure)
  - [Development](#development)
    - [Component Directory Structure for Lit Components](#component-directory-structure-for-lit-components)

## Creating a Component

To create a new Atomic component, use the component generation script:

```bash
node scripts/generate-component.mjs atomic-test-component src/components/search
```

**Important:** Should be run from the `packages/atomic` directory.

This command will:

1. Create a new component directory with all required files
2. Generate the component scaffolding based on the Lit template
3. Set up the proper file structure and naming conventions

## Component Files Overview

Each Atomic component follows a standardized file structure. Here's what each file type contains:

### Main Component File (.ts)

The primary component implementation using Lit web components.

**Key characteristics:**

- Uses `@customElement('atomic-component-name')` decorator
- Implements reactive properties with `@property()` decorator and state with `@state()` decorator
- Multi-word properties use kebab-case attributes: `@property({attribute: 'my-attribute'})`
- Uses `@bindings()` decorator (without parameters) for components requiring Headless controller bindings
- Uses `@withTailwindStyles` decorator for styling integration
- Uses `@bindStateToController()` decorator to bind Headless controller state to component state
- Implements `InitializableComponent<T>` interface for components that need initialization
- Uses `@bindingGuard()` and `@errorGuard()` decorators in the render method for robust error handling

**Example structure:**

```typescript
import {LitElement, html} from 'lit';
import {customElement, property, state} from 'lit/decorators.js';
import {bindStateToController} from '@/src/decorators/bind-state';
import {bindingGuard} from '@/src/decorators/binding-guard';
import {bindings} from '@/src/decorators/bindings';
import {errorGuard} from '@/src/decorators/error-guard';
import type {InitializableComponent} from '@/src/decorators/types';
import {withTailwindStyles} from '@/src/decorators/with-tailwind-styles';
import commonStyles from '../../common/component/common.tw.css';

@customElement('atomic-my-component')
@bindings()
@withTailwindStyles
export class AtomicMyComponent
  extends LitElement
  implements InitializableComponent<CommerceBindings>
{
  static styles: CssResultGroup = [
    commonStyles,
    css`
      @reference '../../../utils/tailwind.global.tw.css';
      [part~='active-parent'] {
        @apply pl-9;
      }
    `,
  ];

  @state() bindings!: CommerceBindings;
  @state() public error?: Error;

  @bindStateToController('myController')
  @state()
  public myControllerState!: MyControllerState;

  @property({type: String, attribute: 'my-attribute'})
  myAttribute = '';

  public myController!: MyHeadlessController;

  public initialize() {
    // Component initialization logic
    this.myController = buildMyController(this.bindings.engine);
  }

  @bindingGuard()
  @errorGuard()
  render() {
    return html`<div>${this.myAttribute}</div>`;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'atomic-my-component': AtomicMyComponent;
  }
}
```

### Storybook Stories (.new.stories.tsx)

Interactive component demonstrations for development and testing.

**Key principles:**

- **Isolate the component** - showcase specific functionality without external dependencies
- **Focus on the component alone** - avoid "In a page" examples with multiple components
- Each story demonstrates one specific aspect or variation of the component
- **Always include a Default story** - shows the component with default settings and no customization
- **Title structure** - The `title` property determines where stories appear in the Storybook sidebar and must follow the strict standard: `{use_case}/My Component` where the component name excludes the `atomic-` prefix and uses proper title case (e.g., `Commerce/Product List`, `Search/Facet Manager`)

**Example structure:**

```typescript
import type {Meta, StoryObj as Story} from '@storybook/web-components-vite';
import {wrapInCommerceInterface} from '@/storybook-utils/commerce/commerce-interface-wrapper';
import {parameters} from '@/storybook-utils/common/common-meta-parameters';
import {renderComponent} from '@/storybook-utils/common/render-component';

const {decorator, play} = wrapInCommerceInterface();

const meta: Meta = {
  component: 'atomic-my-component',
  title: 'Commerce/My Component',
  id: 'atomic-my-component',
  render: renderComponent,
  decorators: [decorator],
  parameters,
  play,
};

export default meta;

export const Default: Story = {};

export const WithCustomIcons: Story = {
  name: 'With custom icons',
  args: {
    'attributes-previous-button-icon': '...',
    'attributes-next-button-icon': '...',
  },
};
```

### Documentation (.mdx)

Comprehensive component documentation with examples and usage instructions.

**Key structure:**

- **Must use the `AtomicDocTemplate` Storybook block** - This provides consistent documentation structure and integrates with Storybook stories
- **Usage section as children** - Component-specific usage instructions and examples are provided as children of the template
- The template automatically handles property/attribute reference, event documentation, and API integration

**Example structure:**

````typescript
import { Meta } from '@storybook/addons-docs/blocks';
import * as AtomicMyComponentStories from './atomic-my-component.new.stories';
import { AtomicDocTemplate } from '@/storybook-utils/documentation/atomic-doc-template';

<Meta of={AtomicMyComponentStories} />

<AtomicDocTemplate
  stories={AtomicMyComponentStories}
  githubPath="commerce/atomic-my-component/atomic-my-component.ts"
  tagName="atomic-my-component"
  className="AtomicMyComponent"
>
This component provides [component description and purpose].

**Note:** [Any important usage notes or constraints]

```html
<atomic-commerce-interface>
  ...
  <atomic-commerce-layout>
    ...
    <atomic-layout-section section="main">

      <atomic-my-component></atomic-my-component>

    </atomic-layout-section>
  </atomic-commerce-layout>
</atomic-commerce-interface>
````

</AtomicDocTemplate>
```

**Required content within the template for the Usage section:**

- Component description and purpose
- Basic usage examples with proper HTML structure
- Any important notes or constraints
- Integration context within the Atomic interface

### Unit Tests (.spec.ts)

Comprehensive unit testing for component logic and behavior.

**Testing principles:**

- Follow the [Atomic test conventions](https://coveord.atlassian.net/wiki/spaces/JSUI/pages/5221122259/Atomic+test+conventions)
- Wrap all tests under a single `describe` with the component name
- Use `it` function (not `test`) for individual test cases
- Start test descriptions with "should"

**Required test coverage:**

- **Test all possible functionalities** - Every prop and public method of the component must be tested
- **Test all condition paths** - Cover all if/else branches, switch cases, and conditional logic
- **Test all DOM attributes** - Validate proper rendering of ARIA labels, CSS parts, and other DOM properties
- **Test component states** - Verify component behavior in different states (loading, error, success, etc.)
- **Test user interactions** - Cover all click handlers, keyboard navigation, and event listeners
- **Test property/attribute binding** - Ensure all component properties correctly affect the rendered output

**Development tip:** You can use the `/generate-vitest-tests-atomic-lit-components ` prompt in GitHub Copilot Chat to help generate the tests for a new Lit component.

### End-to-End Tests (e2e/)

Integration testing that validates component behavior in real browser environments.

**Files in e2e/ directory:**

- `atomic-component-name.e2e.ts`: Main E2E test file
- `fixture.ts`: Test setup and configuration
- `page-object.ts`: Abstraction layer for component interactions

**Purpose:**

- Follow the [Atomic test conventions](https://coveord.atlassian.net/wiki/spaces/JSUI/pages/5221122259/Atomic+test+conventions)
- **Test the golden path** - Focus on the most common, successful user journey through the component
- **Keep it simple** - Usually should only include the default story and test a very simple golden path

**Example:** See [`atomic-product-children.e2e.ts`](src/components/commerce/atomic-product-children/e2e/atomic-product-children.e2e.ts) for a reference implementation.

## Running Tests

### Unit Tests

To run all unit tests:

```bash
pnpm turbo run test --filter=@coveo/atomic
```

To run unit tests in watch mode (useful during development):

```bash
pnpm turbo run test:watch --filter=@coveo/atomic
```

### Playwright E2E Tests

Playwright tests are used for end-to-end testing of components in real browser environments.

#### Using the Playwright VSCode Extension (Recommended)

The team primarily uses the [Playwright Test for VSCode](https://marketplace.visualstudio.com/items?itemName=ms-playwright.playwright) extension for running and debugging Playwright tests. Install the extension, open any `.e2e.ts` file, and click the play button (▶️) next to the test name to run it.

#### Running Playwright Tests via CLI

**Run all Playwright tests:**

```bash
# From the monorepo root
pnpm --filter=@coveo/atomic exec playwright test
```

**Run a single test file:**

```bash
# From the monorepo root
pnpm --filter=@coveo/atomic exec playwright test src/components/commerce/atomic-product-list/e2e/atomic-product-list.e2e.ts
```

## Project Structure

- **`src/components/commerce/`** - Commerce components
- **`src/components/common/`** - Shared functional components, utilities and CSS used across different interfaces
- **`src/components/search/`** - Search components
- **`src/components/insight/`** - Insight components
- **`src/components/ipx/`** - IPX components
- **`src/components/recommendations/`** - Recommendation components
- **`storybook-utils/`** - Utilities and helpers for Storybook stories
- **`storybook-pages/`** - Utilities and helpers for Storybook stories
- **`playwright-utils/`** - Utilities and helpers for Playwright end-to-end tests
- **`vitest-utils/`** - Utilities and helpers for Vitest unit tests

### Component Directory Structure for Lit Components

When creating or migrating Lit components, **you MUST place the component directory directly under the use-case folder** (e.g., `insight/`, `search/`, `commerce/`).

The `scripts/generate-lit-exports.mjs` script only scans **first-level directories** to auto-generate the `index.ts` and `lazy-index.ts` exports and the component's entry point, `src/entry-points/<tag-name>.ts`, published as `@coveo/atomic/components/<tag-name>`. Components in nested subdirectories will **NOT be registered** as custom elements.

**✅ CORRECT structure:**

```
src/components/insight/atomic-insight-smart-snippet-suggestions/
                        └── atomic-insight-smart-snippet-suggestions.ts
```

**❌ INCORRECT structure (component will NOT be exported):**

```
src/components/insight/smart-snippets/atomic-insight-smart-snippet-suggestions/
                                       └── atomic-insight-smart-snippet-suggestions.ts
```

**What happens if you use the wrong structure:**

1. The component will not be exported in `index.ts` or `lazy-index.ts`, and will have no entry point
2. The custom element will never be registered with the browser
3. The parent interface (e.g., `atomic-insight-interface`) will hang indefinitely during initialization, waiting for the component to be defined
4. Search results will not load. The only sign is a console warning, after 5 seconds, that names the tag and suggests importing an entry point that doesn't exist for this component

## Development

Once you have cloned the repo, follow the instructions in the top-level [README.md](../../README.md) to install dependencies and link packages.

### Running package scripts

While there are package specific scripts for this package, its best to rely on running command with `turbo` from the root of the monorepo.

For example, to run the package in the development you would run

```sh
# ✅ Preferred method
pnpm turbo run dev --filter=@coveo/atomic
```

from the root of the monorepo, as opposed to

```sh
# ❌ Deprecated method
cd package/atomic
pnpm run dev
```

While running scripts from the package folder does work, using the `turbo` scripts is generally a smoother experience.

All the subsequent examples assume you are operating from the monorepo root.

### Available scripts

Atomic uses Storybook for component development, documentation, and testing. To start Storybook in development mode:

```sh
pnpm turbo run dev --filter=@coveo/atomic
```

Storybook will be available at `http://localhost:4400`.

> [!NOTE]
> It is important you build `@coveo/atomic` at least once before running the Storybook server.
> This ensures all components can be properly rendered by Storybook, otherwise you not see components rendered.

To build the library for production, run:

```sh
pnpm turbo run build --filter=@coveo/atomic
```

To run the unit tests for the components, run:

```sh
pnpm turbo run test --filter=@coveo/atomic
```

### Storybook MCP (Model Context Protocol)

This Storybook instance is configured with the MCP addon, which enables AI agents to programmatically interact with component stories. When Storybook is running, the MCP server is accessible at `http://localhost:4400/mcp`.

### Generate Component Command

To generate a new component, use the following command:

```sh
pnpm turbo generate-component --filter=@coveo/atomic -- --name=<component-name> --output=<path-to-output-directory>
```

The `output` argument is optional. If not provided, it will default to `src/components/commerce`.

For example, to generate a component named `atomic-ball`, run:

```sh
pnpm turbo generate-component --filter=@coveo/atomic -- --name=ball
```

This will create the necessary component files under the default path `src/components/commerce/atomic-ball`.

If you'd like to specify a different path, you can use the `--output` flag. For example, to generate the component under `src/components/search`, run:

```sh
pnpm turbo generate-component --filter=@coveo/atomic -- --name=ball --output=src/components/search
```

You can also use `--name=atomic-ball` if you'd like, but the script will automatically add the "atomic" prefix if necessary.

This will create the component in the specified directory (`src/components/search/atomic-ball` in this case), or use the default `src/components/commerce/atomic-ball` if no `output` is provided.
