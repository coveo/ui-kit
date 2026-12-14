<!-- cspell:ignore onconverse -->
# @coveo/converse-components

Ready-made Converse components as framework-agnostic custom elements (Lit, light DOM). They draw
the A2-UI surfaces a [`@coveo/converse`](../converse) session receives, in plain JS, React 19,
Vue 3 or any other framework, with no per-framework wrapper.

> **Private, not released yet.** The package only ships `ProgressBlock` for now; the other
> Converse components come in later pull requests.

## Install

```bash
npm install @coveo/converse-components @coveo/converse lit
```

`lit` is a peer dependency, so pages that already use Lit share one copy.

## Use

```ts
import {ConverseStream, createConverseCatalog} from '@coveo/converse-components';
import {progressBlock} from '@coveo/converse-components/progress-block';
import '@coveo/converse-components/themes/coveo.css'; // optional preset

// `session` is a @coveo/converse session.
const stream = new ConverseStream({session, catalog: createConverseCatalog([progressBlock])});
```

Each `<converse-surface>` draws one surface of the stream:

```html
<converse-surface surface-id="ui-commerce-1"></converse-surface>
<script type="module">
  document.querySelector('converse-surface').stream = stream; // a property, not an attribute
</script>
```

Import only the components a page needs, so a bundler drops the others, or import
`@coveo/converse-components/define` to register every component and get `converseItems`, the
list of all of them.

### React 19

React 19 sets object props as properties, so the elements work as they are. The `./react` entry
adds their types to JSX:

```tsx
import type {} from '@coveo/converse-components/react';

<converse-surface
  surface-id={surfaceId}
  stream={stream}
  onconverse-action={(event) => console.log(event.detail.action)}
/>;
```

### Vue 3

Tell the compiler the `converse-` tags are custom elements
(`compilerOptions.isCustomElement: (tag) => tag.startsWith('converse-')`), and add the types in
`tsconfig.json` (`"types": ["@coveo/converse-components/vue"]`):

```vue
<converse-surface :surface-id="surfaceId" :stream="stream" @converse-action="onAction" />
```

Boolean attributes such as `read-only` read the string `"false"` as false, as Vue writes it.

### Customize a component

A later item replaces an earlier one with the same component name, so a subclass under its own
tag replaces a shipped component:

```ts
class MyProgressBlock extends ConverseProgressBlock {
  static override readonly tagName = 'my-progress-block';
}
createConverseCatalog([progressBlock, {api: ProgressBlockApi, element: MyProgressBlock}]);
```

Extend `ConverseElement` to draw a component the package doesn't ship. In development builds
(the `development` export condition, as in Vite's dev server), a component type with no element
shows a dashed placeholder and one console warning; production builds draw nothing for it.

## Restyle

Eight seed properties and `color-scheme` drive the whole look; every other color, radius and
spacing is derived from them in CSS. Set them on `converse-surface` or any ancestor, and target
documented `[data-part]` hooks for anything more:

```css
converse-surface {
  --converse-color-accent: light-dark(#6d28d9, #a78bfa);
  --converse-color-background: light-dark(#ffffff, #18181b);
  --converse-color-text: light-dark(#18181b, #f4f4f5);
  --converse-radius: 12px;
  --converse-density: 1.1;
  --converse-font-family: 'Inter', system-ui, sans-serif;
  color-scheme: light dark;
}
converse-progress-block [data-part='label'] {
  font-weight: 600;
}
```

- **Seeds**: `--converse-color-accent`, `--converse-color-background`, `--converse-color-text`,
  `--converse-color-on-accent`, `--converse-radius`, `--converse-density`,
  `--converse-font-family`, `--converse-font-size`. Dark mode: `color-scheme: dark` (or the
  `converse-dark` class), `color-scheme: light dark` to follow the OS.
- **Roles** (`--converse-color-accent-hover`, `-accent-subtle`, `-text-muted`, `-border`,
  `-surface-raised`, `-success`, `-danger`) are derived; set one to override its derivation.
- All library CSS sits in `@layer converse.*`, so any rule of yours wins without `!important`.
- The elements render in the light DOM. Style them only through the seeds and the `data-part`
  hooks each element documents: other class names, `--_converse-*` properties and the DOM
  structure are private.
- Presets: `themes/coveo.css` and `themes/neutral.css` set the seeds only.

The full API (tags, properties, events, `data-part`s, CSS properties) is in
`custom-elements.json`.

## Browser support

Chrome 123, Safari 17.5 and Firefox 128 or later: the styles use `light-dark()`, relative colors
and `color-mix()`, with no fallback for older browsers.

## Develop

```bash
pnpm turbo run build --filter=@coveo/converse-components   # tsc, themes, manifest, React/Vue types
pnpm --filter @coveo/converse-components test               # tsc --noEmit + vitest (jsdom)
```

The React and Vue types are generated from `custom-elements.json` by `@wc-toolkit/jsx-types` and
`custom-element-vuejs-integration` (see `scripts/framework-types.mjs`).
