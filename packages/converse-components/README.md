<!-- cspell:ignore llms -->

# @coveo/converse-components (POC, private)

Ready-made Converse A2-UI components as framework-agnostic custom elements (Lit, light DOM).
One package for plain JS, React 19, Vue 3 and Angular: no per-framework wrappers, generated types.

```ts
import {ConverseStream, createConverseCatalog} from '@coveo/converse-components';
import {converseItems} from '@coveo/converse-components/define';

const stream = new ConverseStream({session, catalog: createConverseCatalog(converseItems)});
// <converse-surface surface-id="…" .stream=${stream}></converse-surface>
```

- **Entry points**: `.` (core: stream, `<converse-surface>`, base class, catalog), one per component
  (`./sort`, `./product-list`, …), `./define` (all components, registered), `./react` and `./vue`
  (types only), `./themes/coveo.css`, `./themes/neutral.css`, `./custom-elements.json`, `./llms.txt`.
- **Styling**: seeds (`--converse-color-accent`, `-background`, `-text`, `-on-accent`,
  `--converse-radius`, `--converse-density`, `--converse-font-family`, `--converse-font-size`,
  `color-scheme`) and `[data-part]` hooks. Library CSS is in `@layer converse.*`, so your rules win.
- **Build** (`pnpm build`): tsc → themes → `custom-elements.json` → React/Vue types → agent docs
  (`dist/skills/converse`, `dist/skills/converse-design`, `dist/llms.txt`).
- `pnpm bundle-size`: the tree-shaking check (core only, core + progress-block, everything).

## For AI coding agents

The package ships two skills in `dist/skills/` (`converse` for the API, `converse-design` for
styling) and `dist/llms.txt`. Paste this into your project's `AGENTS.md` (or `CLAUDE.md`):

```md
## Converse components (@coveo/converse-components)

- Before changing how Converse answers look or behave, read
  node_modules/@coveo/converse-components/dist/skills/converse-design/SKILL.md (styling) and
  node_modules/@coveo/converse-components/dist/skills/converse/SKILL.md (API, per-component refs).
- Style only through the `--converse-*` seed properties and `<tag> [data-part="…"]` selectors.
  Never target internal classes, `--_converse-*` properties or DOM structure, and never use !important.
- The API (tags, properties, events, parts, CSS properties) is in
  node_modules/@coveo/converse-components/dist/custom-elements.json.
```

To install the skills where your agent looks for them: copy `dist/skills/*` into `.claude/skills/`
(Claude Code) or your agent's skills folder.
