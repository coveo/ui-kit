# Versioned LWC Behaviors and Their Effect on Quantic

Feature names are the `APIFeature` entries printed by `scripts/list-api-version-gates.mjs`. The "Quantic notes" come from the 52-66 → 65.0 alignment (SFINT-7079, PR #9091). Re-check them: code changes between migrations. The "Scenario" entries say what to run in the scratch orgs at the old and the new version (steps 2 to 5 of the skill).

Run the greps from `packages/quantic/force-app`.

## 59.0 (Winter '24)

### TREAT_ALL_PARSE5_ERRORS_AS_ERRORS

Template parse errors that were warnings become compile errors.

- **Check:** deploy to a scratch org. A successful deploy covers it.
- **Test:** none needed.

### LOWERCASE_SCOPE_TOKENS

CSS scope tokens become lowercase, and static `<svg>` subtrees are optimized.

- **Affects:** code or CSS that references scope-token attributes, and inline SVG.
- **Grep:** `grep -rl '<svg' --include='*.html' .`
- **Check:** visual check of icons and scoped styles.

## 60.0 (Spring '24)

### USE_COMMENTS_FOR_FRAGMENT_BOOKENDS

`lwc:if`, `for:each` and slot fragments render empty comment nodes around their content instead of empty text nodes.

- **Affects:** code that walks `childNodes`, `firstChild`, `nextSibling`, `assignedNodes()` or `nodeType`, or assumes every node has `tagName` or `dataset`.
- **Named slots are safe:** a bookend has no `slot` attribute, so it lands in the default slot. `slot[name=x].assignedNodes()` never returns one.
- **Grep:** `grep -rnE 'childNodes|firstChild|lastChild|nextSibling|previousSibling|assignedNodes|nodeType|\.tagName' --include='*.js' . | grep -v __tests__`
- **Quantic notes:**
  - The focus helpers in `quanticUtils/accessibilityUtils.js` and `quanticModalA11yHandler` only skipped text nodes. They were fixed to skip every non-element node.
  - `quanticResultQuickview`, `quanticDocumentSuggestion`, `quanticSort` and `quanticCarousel` read named slots only.
- **Scenario:** in a quickview or a modal, Tab and Shift+Tab move the focus between its first and last focusable elements. Check the sort with custom options and the recommendation carousel too; they read named slots, so they were expected to behave the same at both versions.

### USE_FRAGMENTS_FOR_LIGHT_DOM_SLOTS

Light DOM slots render as fragments.

- **Grep:** `grep -rlE "renderMode\s*=\s*['\"]light" --include='*.js' .` (no Quantic component used light DOM at the time).

### DISABLE_OBJECT_REST_SPREAD_TRANSFORMATION, SKIP_UNNECESSARY_REGISTER_DECORATORS

Changes to the compiler output only. Existing tests cover them.

## 61.0 (Summer '24)

### Native lifecycle timing

`connectedCallback` and `disconnectedCallback` run again when a component is moved in the DOM, including when a list is reordered. It isn't listed in the `@lwc/shared` map.

- **Affects:** components that subscribe or register in `connectedCallback` and are moved by `appendChild` or `insertBefore`, or rendered in a reordered `for:each`.
- **Grep:** `grep -rnE 'appendChild|insertBefore|replaceChildren' --include='*.js' . | grep -v __tests__`
- **Quantic notes:** `quanticFacetManager` moves facets with `appendChild`. A Jest test showed the facets unsubscribing on the move, but Jest ignores the apiVersion. In a scratch org at 65.0, the facets kept updating after every facet manager move, so no fix was made.
- **Scenario:** reorder the facets of a facet manager several times with searches: every facet keeps showing updated values, and no page error is thrown. Check an LWR site too.

### USE_LIGHT_DOM_SLOT_FORWARDING, ENABLE_ELEMENT_INTERNALS_AND_FACE

These only matter with light DOM or `attachInternals`.

- **Grep:** `grep -rn 'attachInternals' --include='*.js' .`

## 62.0 (Winter '25)

### TEMPLATE_CLASS_NAME_OBJECT_BINDING

`class={...}` accepts arrays and objects. Before 62, an array was turned into the string `"a,b"`.

- **Grep:** find class getters that return arrays or objects, not `.join(' ')` strings: `grep -rn -A10 'get .*Class' --include='*.js' . | grep -E 'return\s*[\[{]'`
- **Quantic notes:** only `quanticCitation` used array bindings, and it was already at 65.0.

### ENABLE_THIS_DOT_HOST_ELEMENT, ENABLE_THIS_DOT_STYLE

`this.hostElement` and `this.style` exist. A component with its own `style` or `hostElement` member would conflict.

- **Grep:** `grep -rnE '\bthis\.(style|hostElement)\b|(get|set)\s+(style|hostElement)\(' --include='*.js' .`

## 66.0 (Spring '26)

### ENABLE_COMPLEX_TEMPLATE_EXPRESSIONS

Templates can use complex expressions. Going down from 66, a template that uses them fails to compile, so a successful deploy covers it.

## Not gated by the component's apiVersion

- Base components (`lightning-*`) follow the platform release, not the component's version.
- Lightning Web Security distortions can be gated by version (Winter '26 notes mention new ones from 65.0). Test clipboard, `innerHTML` and `textContent` rendering, `window.open` and `localStorage` on the LWS-enabled org.
- The 65.0 release notes list no version-specific changes for custom components.
