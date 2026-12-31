# Upgrade from v3 to v4

[Atomic](https://docs.coveo.com/en/atomic/latest/) v4 removes the members that v3 deprecated. Most v3 deprecations log a warning that names the replacement, so you can find and fix your uses before you upgrade. The warnings go through the engine logger, or through `console` where the code can run without an engine, such as the loader. Some members log nothing, such as the `JSX` type and the `atomic/dateInputApply` event, so also search your code for the names in the "Removals" tables.

On a page that loads Atomic from the CDN, move every Atomic address from `v3` to `v4` at the same time: the script, the themes and `index.esm.js`. Two versions of Atomic on the same page can keep components from registering.

> [!IMPORTANT]
>
> The following are breaking changes from Atomic v3 to v4.

## Requirements

### Node.js 24 <!-- KIT-6387 -->

Atomic, Atomic React and Atomic Angular v4 require Node.js 24 and no longer support Node.js 20 or 22. Node.js 20 reached its end of life in April 2026, and Node.js 22 reaches it in April 2027, shortly after v4 ships.

**Atomic Version 3**

Node.js 20 (20.9.0 or later), 22 (22.11.0 or later) or 24 (24.11.0 or later).

**Atomic Version 4**

Node.js 24 (24.11.0 or later).

Run the build, the tests and any server-side code of your project on Node.js 24.11.0 or later.

### ECMAScript 2024 output <!-- KIT-6735 -->

Atomic, Atomic React and Atomic Angular v4 are compiled to ECMAScript 2024. The Atomic npm build moves from ES2021, so it now contains syntax such as class fields and class static blocks, which every browser in the [Coveo browser support policy](https://docs.coveo.com/en/oc2f2377/) runs. The Atomic CDN bundles, Atomic React and Atomic Angular move from ES2022: ES2024's only new syntax over ES2022 is hashbang (`#!`) lines (ES2023) and the RegExp `v` flag (ES2024), and Atomic uses neither. The Headless dependency moves to ES2024 too.

**Atomic Version 3**

npm build (`dist/esm` and `dist/cjs`): ES2021. CDN bundles, Atomic React and Atomic Angular: ES2022.

**Atomic Version 4**

ES2024 everywhere.

If your project parses or re-bundles Atomic, make sure that its tools accept ES2024. For example, webpack 4 can't parse class fields, so move to one of the bundlers that "`defineCustomElements` and esbuild" recommends. Stencil before 4.28 can't parse class static blocks, so if your Stencil components import from `@coveo/atomic`, update Stencil to 4.28 or later before you upgrade Atomic. If you transpile `node_modules` for older browsers, make sure that your transpiler handles ES2024 syntax.

### Angular 22 <!-- KIT-6127 -->

Atomic Angular v4 supports Angular 22 only, and no longer supports Angular 18 to 21. Angular 18 hasn't had a release since September 2025, and the build tools of Angular 19, 20 and 21 (`@angular/build` and `@angular-devkit/build-angular`) accept only TypeScript versions earlier than 6.0, which Atomic v4 requires (see "TypeScript 6").

**Atomic Version 3**

Angular 18, 19, 20, 21 or 22.

**Atomic Version 4**

Angular 22.

Update your app to Angular 22 with the [Angular update guide](https://angular.dev/update-guide) before you upgrade Atomic Angular.

### React 19 <!-- KIT-6127 -->

Atomic React v4 requires React 19 and no longer supports React 18, which hasn't had a release since April 2024. The optional `@types/react` and `@types/react-dom` peers move to 19 too.

**Atomic Version 3**

React 18 or 19.

**Atomic Version 4**

React 19.

Upgrade React and React DOM to 19 with the [React 19 upgrade guide](https://react.dev/blog/2024/04/25/react-19-upgrade-guide) before you upgrade Atomic React.

### TypeScript 6 <!-- KIT-6127 -->

Atomic v4 requires TypeScript 6 when your project uses TypeScript, and no longer supports TypeScript 5, which hasn't had a release since September 2025. TypeScript stays optional for JavaScript projects.

**Atomic Version 3**

TypeScript 5.0 or later.

**Atomic Version 4**

TypeScript 6.

Use TypeScript 6, and keep `"moduleResolution": "bundler"`. TypeScript 7 isn't supported yet, so a project already on TypeScript 7 must move back to 6. TypeScript 6.0 deprecates some compiler options, so check its [release notes](https://www.typescriptlang.org/docs/handbook/release-notes/typescript-6-0.html) before you upgrade.

## Modified behaviors

<!-- TODO: KIT-6388 -->

Modified behaviors will be listed here.

### Components

#### `error` on Atomic components <!-- KIT-6755 -->

The `error` property of every Atomic component that can receive an error is now typed `Error | undefined`, where `undefined` means that the component has no error, and a change to it re-renders the component.

**Atomic Version 3**

```ts
const facet = document.querySelector('atomic-facet')!;
console.error(facet.error.message);
```

**Atomic Version 4**

```ts
const facet = document.querySelector('atomic-facet')!;
if (facet.error) {
  console.error(facet.error.message);
}
```

Check that `error` is defined before you read it, and compare it with `undefined` rather than `null`.

#### Component errors that used to be swallowed <!-- KIT-6756 -->

These components received errors without displaying them, so an invalid configuration went unnoticed. They now replace their content with the error box and log the error, like the other Atomic components:

- `atomic-insight-result`
- `atomic-insight-result-quickview-action`
- `atomic-insight-user-actions-session`
- `atomic-insight-user-actions-timeline`
- `atomic-ipx-tab`
- `atomic-quickview`
- `atomic-recs-result`
- `atomic-result`

`atomic-tab-manager` now replaces its tab bar with the error box when an `atomic-tab` child is invalid, for example when its `label` is missing or empty, and an `atomic-sort-expression` placed outside an `atomic-sort-dropdown` now sets its `error` property. The timeframe facets display the error of an invalid `atomic-timeframe` child.

**Atomic Version 3**

```html
<!-- Renders the quickview button and ignores the invalid sandbox. -->
<atomic-quickview sandbox="allow-scripts"></atomic-quickview>
```

**Atomic Version 4**

```html
<!-- Without allow-same-origin, the component shows the error box. -->
<atomic-quickview sandbox="allow-scripts allow-same-origin"></atomic-quickview>
```

The error logged to the console tells you what to fix.

#### Component errors shown once the interface initializes <!-- KIT-6756 -->

These components displayed their error as soon as they received it, even before their interface initialized. Like the other Atomic components, they now display it once the interface initializes, and render nothing before that:

- `atomic-commerce-query-error`
- `atomic-commerce-refine-toggle`
- `atomic-commerce-sort-dropdown`
- `atomic-generated-answer-feedback-modal`
- `atomic-insight-full-search-button`
- `atomic-insight-generate-answer-button`
- `atomic-insight-query-error`
- `atomic-insight-refine-toggle`
- `atomic-insight-result-action`
- `atomic-insight-result-attach-to-case-action`
- `atomic-insight-result-attach-to-case-indicator`
- `atomic-insight-result-children`
- `atomic-insight-search-box`
- `atomic-insight-smart-snippet`
- `atomic-insight-smart-snippet-feedback-modal`
- `atomic-insight-smart-snippet-suggestions`
- `atomic-insight-tab`
- `atomic-insight-user-actions-modal`
- `atomic-insight-user-actions-toggle`
- `atomic-ipx-refine-toggle`
- `atomic-product-description`
- `atomic-product-numeric-field-value`
- `atomic-product-price`
- `atomic-query-error`
- `atomic-recs-error`
- `atomic-refine-toggle`
- `atomic-result-badge`
- `atomic-result-children`
- `atomic-segmented-facet-scrollable`
- `atomic-smart-snippet-collapse-wrapper`
- `atomic-smart-snippet-expandable-answer`
- `atomic-smart-snippet-feedback-modal`
- `atomic-smart-snippet-source`
- `atomic-smart-snippet-suggestions`
- `atomic-sort-dropdown`

If a test waits for the error box of one of these components, initialize the interface first.

#### Stringified SVG in icon properties <!-- KIT-6744 -->

The icon properties accept only a URL that starts with `http://`, `https://`, `./`, `../` or a single `/`, a `data:image/svg+xml` URL, or an `assets://` value. Any other value, such as a stringified SVG, is ignored and logs an error: `atomic-icon` renders nothing, and the other components display their default icon, if they have one. This applies to the `icon` property of `atomic-icon`, `atomic-insight-result-action`, `atomic-notifications`, `atomic-product-rating`, `atomic-rating-facet`, `atomic-rating-range-facet`, `atomic-result-badge`, `atomic-result-rating` and the search box suggestion components, to `previous-button-icon` and `next-button-icon` on `atomic-pager` and `atomic-commerce-pager`, and to `closeicon` and `openicon` on `atomic-ipx-button`. When you don't set one of these properties, it stays `undefined` and the host has no icon attribute, instead of holding the built-in SVG.

**Atomic Version 3**

```html
<atomic-rating-facet
  field="snrating"
  icon='<svg viewBox="0 0 24 24"><path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z"/></svg>'
></atomic-rating-facet>
<atomic-icon
  icon='<svg viewBox="0 0 24 24"><path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z"/></svg>'
></atomic-icon>
```

**Atomic Version 4**

```html
<atomic-rating-facet field="snrating">
  <svg slot="icon" viewBox="0 0 24 24">
    <path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z" />
  </svg>
</atomic-rating-facet>
<atomic-icon>
  <svg viewBox="0 0 24 24">
    <path d="M12 2l3 7h7l-5.5 4.5 2 7.5-6.5-4.5-6.5 4.5 2-7.5L2 9h7z" />
  </svg>
</atomic-icon>
```

Pass the SVG as a child `<svg>` instead: a plain child of `atomic-icon`, and an `<svg slot="...">` child of the other components, where the slot is named `icon`, `previous-button-icon`, `next-button-icon`, `close-icon` or `open-icon` after the property it replaces. URLs and `assets://` values work as before. Atomic sanitized a stringified SVG, but it doesn't sanitize the `<svg>` children that you add to the page: sanitize SVG that comes from an untrusted source, such as a CMS, before you add it.

#### Boolean attributes set to `"false"` <!-- KIT-4412 -->

Boolean attributes now follow the [HTML standard](https://html.spec.whatwg.org/#boolean-attributes): the attribute's presence turns the option on, whatever its value, and its absence leaves it off. In v3, Atomic read `="false"` as off.

**Atomic Version 3**

```html
<atomic-search-box disable-search="false"></atomic-search-box>
<atomic-facet field="author" is-collapsed="false"></atomic-facet>
```

**Atomic Version 4**

```html
<atomic-search-box></atomic-search-box>

<atomic-facet field="author"></atomic-facet>
```

Remove a boolean attribute to turn its option off. If you build the attribute in a template, bind it as a boolean, as with `?disable-search=${isDisabled}` in Lit, or set the property instead. Properties set through the React and Angular wrappers, such as `[isCollapsed]="false"` or `isCollapsed={false}`, aren't affected. Kebab-case attributes in an Angular template or in JSX follow the HTML rule above.

`stop-propagation` on the result and product components is the exception: without it, the links still stop click propagation. To let them bubble, set the `stopPropagation` property to `false`.

#### Errors on hidden facets and empty components <!-- KIT-6801 -->

These components hide themselves in some states: a facet with no values or disabled by an unmet `depends-on`, an empty breadbox, notification area or "did you mean" message, a closed refine modal, or a field condition whose conditions are not met. They used to stay hidden even when they had an error, so their error box never showed and the error only reached the console. They now stay visible while they have an error, and show the error box:

- `atomic-breadbox`
- `atomic-category-facet`
- `atomic-color-facet`
- `atomic-did-you-mean`
- `atomic-facet`
- `atomic-field-condition`
- `atomic-insight-facet`
- `atomic-insight-numeric-facet`
- `atomic-insight-timeframe-facet`
- `atomic-notifications`
- `atomic-numeric-facet`
- `atomic-product-field-condition`
- `atomic-rating-facet`
- `atomic-rating-range-facet`
- `atomic-refine-modal`
- `atomic-timeframe-facet`

A closed `atomic-refine-modal` with an error shows its box where the modal sits, right before `atomic-refine-toggle`. This happens on desktop too, where the search layout hides the toggle.

Two cases still hide the error box:

- When a query returns no results at all, the search layout hides the whole facet column.
- A facet inside `atomic-facet-popover` stays hidden when it has no values, because the popover renders nothing then.

A misconfigured component that used to be invisible in v3 can show an error box on your page in v4.

**Atomic Version 3**

```html
<!-- heading-level must be between 0 and 6. On a query that returns no author values, the facet stays hidden and only the console shows the error. -->
<atomic-facet field="author" heading-level="7"></atomic-facet>
```

**Atomic Version 4**

```html
<!-- The invalid facet shows the error box on every query that returns results, so remove heading-level or set a valid value. -->
<atomic-facet field="author"></atomic-facet>
```

Before you upgrade, check the console of each page for Atomic errors and fix them.

`atomic-field-condition` and `atomic-product-field-condition` no longer set the `hidden` attribute when their conditions are not met. They now use the `empty` custom state, like the other components in the list above. If your CSS or tests select them with `[hidden]`, select `:state(empty)` instead.

#### Invalid component properties <!-- KIT-6802 -->

An invalid property value now sets the component's `error` and shows the error box, on every Atomic component. For a property that only Atomic checks, these components used to log a `Prop validation failed` warning and keep rendering. Which properties Atomic checks differs by component: `heading-level`, for example, is checked on `atomic-category-facet` but not on `atomic-insight-facet` or `atomic-rating-range-facet`. The affected components are:

- `atomic-automatic-facet-generator`
- `atomic-category-facet`
- `atomic-color-facet`
- `atomic-did-you-mean`
- `atomic-generated-answer`
- `atomic-insight-facet`
- `atomic-insight-generated-answer`
- `atomic-insight-smart-snippet-suggestions`
- `atomic-insight-timeframe-facet`
- `atomic-insight-user-actions-timeline`
- `atomic-insight-user-actions-toggle`
- `atomic-ipx-recs-list`
- `atomic-notifications`
- `atomic-rating-facet`
- `atomic-rating-range-facet`
- `atomic-recs-list`
- `atomic-result-date`
- `atomic-result-image`
- `atomic-result-list`
- `atomic-result-rating`
- `atomic-smart-snippet-suggestions`
- `atomic-sort-expression`, whose error box shows inside `atomic-sort-dropdown`
- `atomic-timeframe`, whose error the parent timeframe facet shows
- `atomic-timeframe-facet`

**Atomic Version 3**

```html
<!-- Logs a warning and renders the facet. -->
<atomic-category-facet field="geographicalhierarchy" heading-level="7"></atomic-category-facet>
```

**Atomic Version 4**

```html
<!-- An invalid value shows the error box, so set a valid one. -->
<atomic-category-facet field="geographicalhierarchy" heading-level="3"></atomic-category-facet>
```

Before you upgrade, fix each `Prop validation failed` warning that v3 logs: the warning names the component and the property.

#### Results-per-page and products-per-page choices <!-- KIT-3768 -->

`atomic-results-per-page` and `atomic-commerce-products-per-page` render their choices as buttons in a `role="group"` instead of radio inputs in a `role="radiogroup"`, because choosing a page size loads new results and moves focus, which a radio input must not do. The current choice has `aria-current="true"`. Each choice is its own Tab stop, Enter or Space selects it, and arrow keys no longer move between choices.

**Atomic Version 3**

```css
atomic-results-per-page::part(button):checked {
  border-color: var(--atomic-primary);
}
```

**Atomic Version 4**

```css
atomic-results-per-page::part(active-button) {
  border-color: var(--atomic-primary);
}
```

The `label`, `buttons`, `button` and `active-button` parts and the `atomic/scrollToTop` event are unchanged. Replace `input`, `[type="radio"]`, `:checked` or `::part(button)::before` selectors with `::part(button)` and `::part(active-button)`, and make tests query `role="button"` with `aria-current` instead of `role="radio"`.

#### Comma-separated `fields-to-include-in-citations` <!-- KIT-5306 -->

The `fields-to-include-in-citations` attribute of `atomic-generated-answer` and `atomic-insight-generated-answer` accepts only a JSON array, like `fields-to-include` on the interfaces. A value that isn't a JSON array, such as `author,date` or `author`, is ignored: it logs a parse warning, and the citations get only the fields that Atomic always requests.

**Atomic Version 3**

```html
<atomic-generated-answer fields-to-include-in-citations="author,date"></atomic-generated-answer>
```

**Atomic Version 4**

```html
<atomic-generated-answer
  fields-to-include-in-citations='["author", "date"]'
></atomic-generated-answer>
```

Write the attribute as a JSON array, or set the `fieldsToIncludeInCitations` property to an array of strings in JavaScript, React or Angular. A string property value is ignored.

### Result and product templates

#### Field components in shadow DOM <!-- KIT-6954 -->

The field and action components that you put in a result or product template now render their markup in their own shadow root, so a `<style>` element in the template, or page CSS, no longer reaches the elements inside them. Style them from the template's `<style>` element through the parts listed below, such as `atomic-result-text::part(highlight)`, or through the CSS custom properties, which also inherit from page CSS, such as `atomic-result-list { --atomic-result-link-color: darkblue; }`. Page CSS can't use the parts: the lists render each item in their own shadow root, so a rule such as `atomic-result::part(highlight)` doesn't reach the fields of a listed item. The layout of the fields doesn't change.

**Atomic Version 3**

```html
<atomic-result-template>
  <template>
    <style>
      atomic-result-text b {
        background-color: yellow;
      }
      atomic-result-link a {
        color: darkblue;
      }
    </style>
    <atomic-result-section-title
      ><atomic-result-link></atomic-result-link
    ></atomic-result-section-title>
  </template>
</atomic-result-template>
```

**Atomic Version 4**

```html
<atomic-result-template>
  <template>
    <style>
      atomic-result-link::part(highlight) {
        background-color: yellow;
      }
      atomic-result-link {
        --atomic-result-link-color: darkblue;
      }
    </style>
    <atomic-result-section-title
      ><atomic-result-link></atomic-result-link
    ></atomic-result-section-title>
  </template>
</atomic-result-template>
```

Replace each selector that reaches inside a field with its part or custom property:

| Atomic Version 3 selector                                                                                                                                         | Atomic Version 4 replacement                                                                                                                                                                                                                                                                                                  |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `atomic-result-text b`                                                                                                                                            | `atomic-result-text::part(highlight)`                                                                                                                                                                                                                                                                                         |
| `atomic-result-link a`                                                                                                                                            | `atomic-result-link::part(link)`, or `--atomic-result-link-color`, `--atomic-result-link-hover-color` and `--atomic-result-link-visited-color`                                                                                                                                                                                |
| `atomic-result-link atomic-result-text b`                                                                                                                         | `atomic-result-link::part(highlight)`                                                                                                                                                                                                                                                                                         |
| `atomic-result-printable-uri ul`, `li`, `a`, `button`                                                                                                             | `atomic-result-printable-uri::part(list)`, `::part(list-item)`, `::part(link)`, `::part(ellipsis-button)`                                                                                                                                                                                                                     |
| `atomic-result-printable-uri .result-printable-uri-separator`                                                                                                     | `atomic-result-printable-uri::part(separator)`                                                                                                                                                                                                                                                                                |
| `atomic-result-image img`                                                                                                                                         | `atomic-result-image::part(image)`, or `--atomic-result-image-object-fit`                                                                                                                                                                                                                                                     |
| `atomic-result-fields-list > *::after` (the dividers)                                                                                                             | `--atomic-result-fields-list-divider-color`, `-width`, `-height` and `-spacing`; the children stay in the template, so `atomic-result-fields-list > .my-field` still works                                                                                                                                                    |
| `atomic-product-text b`                                                                                                                                           | `atomic-product-text::part(highlight)`                                                                                                                                                                                                                                                                                        |
| `atomic-product-link a`                                                                                                                                           | `atomic-product-link::part(link)`, or `--atomic-product-link-color`, `--atomic-product-link-hover-color` and `--atomic-product-link-visited-color`                                                                                                                                                                            |
| `atomic-product-price div`, `atomic-product-price .original-price`                                                                                                | `atomic-product-price::part(price)`, `atomic-product-price::part(original-price)`                                                                                                                                                                                                                                             |
| `atomic-product-rating .rating-details`                                                                                                                           | `atomic-product-rating::part(rating-details)`, next to the existing `value-rating` and `value-rating-icon` parts                                                                                                                                                                                                              |
| `atomic-product-description .expandable-text`, `.expandable-text-button` (and the same in `atomic-product-excerpt`)                                               | `::part(expandable-text)`, `::part(expandable-text-button)`                                                                                                                                                                                                                                                                   |
| `atomic-product-children .product-child`, `img`                                                                                                                   | `atomic-product-children::part(child)`, `::part(active-child)`, `::part(child-image)`, `::part(more-button)` and `::part(label)`, or `--atomic-product-child-width`, `-height`, `-max-width` and `-aspect-ratio`, set on `atomic-product-children` from the template's `<style>`, since the sections set them in every layout |
| `atomic-insight-result-action button`, `atomic-icon` (and the same in `atomic-insight-result-attach-to-case-action` and `atomic-insight-result-quickview-action`) | `::part(result-action-button)`, `::part(result-action-icon)` and `::part(result-action-container)`, or `--atomic-insight-result-action-size`                                                                                                                                                                                  |
| `atomic-insight-result-action-bar button`, `atomic-insight-result-action-bar atomic-icon`                                                                         | `atomic-insight-result-action-bar > *::part(result-action-button)`, `atomic-insight-result-action-bar > *::part(result-action-icon)`                                                                                                                                                                                          |
| `atomic-ipx-result-link a`                                                                                                                                        | `atomic-ipx-result-link::part(link)`, or `--atomic-ipx-result-link-color`, `--atomic-ipx-result-link-hover-color` and `--atomic-ipx-result-link-visited-color`                                                                                                                                                                |
| `atomic-insight-tabs atomic-tab-bar`, `atomic-insight-tabs [role="tablist"]` (and the same in `atomic-ipx-tabs`)                                                  | Style the tabs themselves, which stay children of `atomic-insight-tabs` or `atomic-ipx-tabs`                                                                                                                                                                                                                                  |
| `atomic-insight-tabs atomic-tab-bar::part(popover-button)` and the other popover parts (and the same in `atomic-ipx-tabs`)                                        | `atomic-insight-tabs::part(popover-button)`, `::part(value-label)`, `::part(arrow-icon)`, `::part(backdrop)`, `::part(overflow-tabs)` and `::part(popover-tab)`, which the wrappers forward                                                                                                                                   |

Content that you slot into `atomic-result-link`, `atomic-product-link`, `atomic-ipx-result-link` or `atomic-result-fields-list` stays in the template, and the template's `<style>` element still styles it, but it's no longer a descendant of the field's `<a>` element. The link components still show their default title when their default slot is empty or holds only whitespace, such as a link that holds only an `attributes` slot; any other content replaces it. The `textContent` and `innerHTML` of a field host no longer hold the rendered value, and `:empty` matches a field host that renders a value: read the value from the result or product instead. `atomic-result-date`, `atomic-result-number`, `atomic-result-localized-text`, `atomic-result-timespan`, `atomic-result-html` and `atomic-product-numeric-field-value` have no part, since they render text, or `atomic-html`, which already had its own shadow root.

### Entry points

#### CommonJS build <!-- KIT-6872 KIT-6873 -->

`@coveo/atomic` and `@coveo/atomic-react` ship only ES modules: their CommonJS builds (`dist/cjs`) and the `require` conditions of their `exports` are removed. The v3 CommonJS builds required ES-module-only packages such as `lit`, so they only loaded through a bundler or Node.js's `require()` of ES modules. The Atomic React CommonJS build also included a copy of every Atomic component.

**Atomic Version 3**

```js
const {initializeBindings} = require('@coveo/atomic'); // dist/cjs/index.cjs
```

**Atomic Version 4**

```js
import {initializeBindings} from '@coveo/atomic'; // dist/esm/index.js
```

Use `import`, or `require()` on Node.js 24, which loads the ES module build. Bundlers need no change.

#### `defineCustomElements` and esbuild <!-- KIT-6719, KIT-6865 -->

`@coveo/atomic` now also exports `defineCustomElements`, so that one entry point holds the whole API. `@coveo/atomic/loader` still exports it.

**Atomic Version 3**

```ts
import {initializeBindings} from '@coveo/atomic';
import {defineCustomElements} from '@coveo/atomic/loader';
```

**Atomic Version 4**

```ts
import {defineCustomElements, initializeBindings} from '@coveo/atomic';
```

`defineCustomElements` holds one dynamic `import()` per Atomic component. When esbuild splits code into several files, it keeps the file behind every `import()`, even when your app never calls the function ([esbuild issue 3252](https://github.com/evanw/esbuild/issues/3252)). Atomic Angular imports those same files from `@coveo/atomic/components`, and once esbuild keeps a file, it keeps that import of it too, so the page loads and registers components it doesn't use. On a small Angular page built with Angular CLI's default builder, which runs esbuild, importing a value from `@coveo/atomic`, such as `initializeBindings` in a custom component, takes the JavaScript from 1.16 MB to 2.47 MB and the registered components from 25 to 199. With Atomic React, or in an app without a wrapper that imports each component from its own entry point, such as `@coveo/atomic/components/atomic-facet`, the same import registers no extra component: the page loads about 0.1 MB more, split into many more files. Importing classes from `@coveo/atomic/components` instead also registers components the page doesn't use. Type-only imports aren't affected, and neither is Atomic loaded from the CDN.

Build your app with a bundler that drops the unused imports:

- **Angular apps:** Nx's Angular Rspack builder (`@nx/angular-rspack`), which Nx still labels experimental and not yet production ready. With Angular CLI's default builder (`@angular/build:application`), an app that imports a value from `@coveo/atomic`, such as `initializeBindings` in a custom component, gets the larger bundle. Don't switch to Angular's webpack-based `browser` builder, which Angular CLI deprecates.
- **React apps and apps without a wrapper:** Vite or Rsbuild.

#### `export * from '@coveo/atomic'` in a one-file bundle <!-- KIT-6865 -->

`@coveo/atomic` now also exports `defineCustomElements`, which can load every component. When your code keeps everything the package exports, as `export * from '@coveo/atomic'` does, a bundle written as one file now holds all of Atomic. A library of custom components that Rollup or Vite builds as `iife` grows from about 0.4 MB to 2.6 MB. Rollup's file also registers every component when it loads. On a page that loads Atomic from the CDN, it then either stops with an error, or its components replace the CDN's and show translation keys instead of text.

**Atomic Version 3**

```ts
export * from '@coveo/atomic';
```

**Atomic Version 4**

```ts
export {fetchResultContext, initializeBindings} from '@coveo/atomic';
```

Export only the names you use. Do the same when your code passes all of `import * as atomic from '@coveo/atomic'` to something else, or when another `export *` of the same file has its own `defineCustomElements`, `atomicVersion` or `headlessVersion`: the two names now clash. TypeScript (TS2308), Rspack, Vite and Rollup report an error, while webpack only warns, and the name is undefined when the page runs. Bundles split into several files aren't affected: they load a component only when `defineCustomElements` needs it.

#### Classes imported from `@coveo/atomic/components` <!-- KIT-6159 -->

In v3, importing one class from `@coveo/atomic/components` could also bundle and register many components that the app didn't use:

- With esbuild, which Angular CLI's default builder runs: any import, such as those of Atomic Angular.
- With webpack and Rspack: a dynamic import that reads a class, such as `const {AtomicSearchInterface} = await import('@coveo/atomic/components')`.

A production build now keeps only the components your app uses, so a tag that none of them renders is no longer registered unless you import it: one that your app or its page writes as HTML, such as through `innerHTML`, or one that an Angular template accepts only because of `CUSTOM_ELEMENTS_SCHEMA`, such as `atomic-insight-tabs`, which has no Angular component. With esbuild, an app that also imports a value from `@coveo/atomic` can still register many of them, as "`defineCustomElements` and esbuild" explains, but not all: `atomic-insight-tabs`, for example, still needs its import.

**Atomic Version 3**

```ts
import {AtomicSearchInterface} from '@coveo/atomic/components';

const searchInterface = new AtomicSearchInterface();
searchInterface.innerHTML = '<atomic-text value="no-results"></atomic-text>';
```

**Atomic Version 4**

```ts
import {AtomicSearchInterface} from '@coveo/atomic/components';
import '@coveo/atomic/components/atomic-text';

const searchInterface = new AtomicSearchInterface();
searchInterface.innerHTML = '<atomic-text value="no-results"></atomic-text>';
```

Import the entry point of each tag that no Atomic Angular or Atomic React component renders, even when the page also loads Atomic from the CDN. That includes the tags that your app doesn't write, such as those of a site header or of a Coveo hosted search page that the app embeds. These imports register components since Atomic 3.68.0, so you can add them before you upgrade. Apps built with Vite, or that only import the classes statically with webpack or Rspack, already had to register these tags.

If you miss one, the page shows no results, and after 5 seconds a console warning names the tag and the import to add. In a result or product template, or when your app inserts it later, the tag only stays empty, without a warning. Check a production build: a development server, such as `ng serve`, Nx's or Vite's, can register every component, so a missing import may not show there.

In an app that uses Atomic Angular or Atomic React, add `@coveo/atomic` to the app's dependencies at the exact version that the wrapper depends on, so that only one copy gets installed.

#### Atomic tags written as HTML in an Atomic React app <!-- KIT-6160 -->

Atomic React now ships one module per component, each importing its component from `@coveo/atomic/components/<tag>`, so a page registers a component when it loads the code that renders its Atomic React component. In v3, a page could also register:

- With Next.js, whether it builds with Turbopack or webpack, and with esbuild: many components that your app doesn't render.
- With any bundler: the components that only another part of your app renders, such as a lazy-loaded route or another page of the same build.

A tag that your app writes only as HTML, such as a lowercase tag in JSX, is no longer registered that way. Neither is a tag that something else on the page writes, such as a site header that loads Atomic from the CDN, or a Coveo hosted search page that your app embeds.

**Atomic Version 3**

```jsx
import {AtomicSearchBox} from '@coveo/atomic-react';

<>
  <AtomicSearchBox />
  <atomic-query-summary></atomic-query-summary>
</>;
```

**Atomic Version 4**

```jsx
import {AtomicQuerySummary, AtomicSearchBox} from '@coveo/atomic-react';

<>
  <AtomicSearchBox />
  <AtomicQuerySummary />
</>;
```

Render the Atomic React component of each Atomic component. For a tag that has none, or that your app inserts as HTML, such as through `innerHTML`, import its entry point, `@coveo/atomic/components/<tag>`, in the code that writes the tag, even when the page also loads Atomic from the CDN. These imports register components since Atomic 3.68.0, so you can add them before you upgrade.

For the tags that something else writes, import the entry points in the code that your app loads first, the one of their interface included. Once your app has registered its own components, the CDN can't register most of the others: the console says `Failed to register` and names each tag. A component that someone adds to the hosted search page later needs its entry point too. Don't call `defineCustomElements` instead: it races with the CDN's loader, and the page can stay without results.

If you miss one, the page shows no results, and after 5 seconds a console warning names the tag and the import to add. In a result or product template, or when your app inserts it later, the tag only stays empty, without a warning. Check a production build: Vite's development server registers every component that Atomic React wraps, so a missing import may not show there.

To import an entry point, add `@coveo/atomic` to your app's dependencies at the exact version that Atomic React depends on, so that only one copy gets installed.

#### `@coveo/atomic/components` in `shared` and `external` lists <!-- KIT-6160 -->

Atomic React now imports each component from `@coveo/atomic/components/<tag>` instead of `@coveo/atomic/components`. A bundler setting that lists `@coveo/atomic/components` by its exact name no longer covers these imports, so the page loads a second copy of Atomic. It then shows no results, and the console says that a name, such as `atomic-component-error`, has already been used. This concerns:

- Module Federation apps that render Atomic React components and list `@coveo/atomic/components` in `shared`.
- Libraries that bundle Atomic React and list `@coveo/atomic/components` in `external`.

**Atomic Version 3**

```js
new ModuleFederationPlugin({
  shared: {
    '@coveo/atomic': {singleton: true},
    '@coveo/atomic/components': {singleton: true},
    '@coveo/headless': {singleton: true},
    // ...
  },
});
```

**Atomic Version 4**

```js
new ModuleFederationPlugin({
  shared: {
    '@coveo/atomic': {singleton: true},
    '@coveo/atomic-react': {singleton: true},
    '@coveo/headless': {singleton: true},
    // ...
  },
});
```

In `shared` or `external`, list every Atomic entry point that your code imports, such as `@coveo/atomic-react`, `@coveo/atomic-react/commerce` or `@coveo/atomic/components/atomic-text`. In `external`, the pattern `/^@coveo\//` covers them all. This works on v3 too, so you can change it before you upgrade.

With Module Federation, that list is enough only when all the apps of the page import the same Atomic entry points. It isn't when, for example, one app renders search components and another commerce components, or when one uses Atomic React and another Atomic Angular, which imports classes from `@coveo/atomic/components`. In that case, let only the host bring Atomic: list these entry points in `shared`, import them all in the host, and set `import: false` on them in the other apps. This works on v3 too.

An import map that lists `@coveo/atomic/components` by its exact name has the same gap: the browser can't resolve the imports of Atomic React, and the app doesn't start. Add an entry for each `@coveo/atomic/components/<tag>` that points to `dist/esm/entry-points/<tag>.js` in the package.

In tests, a mock of `@coveo/atomic/components`, such as with `vi.mock`, no longer replaces the components behind Atomic React. Mock `@coveo/atomic-react` instead, which works on v3 too.

#### `defineCustomElements` arguments <!-- KIT-6386 -->

`defineCustomElements` takes the root to watch as its only argument, and no longer accepts the Stencil loader arguments `(window, options, root)`. With an argument that isn't a node, such as `window`, it registers nothing and its promise rejects with a `TypeError` that names the v4 call.

**Atomic Version 3**

```ts
import {defineCustomElements} from '@coveo/atomic/loader';

defineCustomElements(window);
```

**Atomic Version 4**

```ts
import {defineCustomElements} from '@coveo/atomic/loader';

defineCustomElements();
```

Call it without arguments or with `document` to watch the whole page, or pass the element, shadow root or document fragment to watch.

#### Atomic components in a Stencil element's shadow root <!-- KIT-6386 -->

The autoloader no longer finds the Atomic components that a Stencil element renders in its shadow root through the element's `hydrated` class. Register each such shadow root once, after it exists, with the copy of Atomic that the page loads.

**Atomic Version 3**

```tsx
@Component({tag: 'my-pager', shadow: true})
export class MyPager {
  render() {
    return <atomic-text value="next"></atomic-text>;
  }
}
```

**Atomic Version 4**

```tsx
// In the folder that the page loads Atomic from.
const atomicLoader = 'https://static.cloud.coveo.com/atomic/v4/index.esm.js';

@Component({tag: 'my-pager', shadow: true})
export class MyPager {
  @Element() private host!: HTMLElement;

  async componentDidLoad() {
    const {defineCustomElements} = await import(/* webpackIgnore: true */ atomicLoader);
    defineCustomElements(this.host.shadowRoot!);
  }

  render() {
    return <atomic-text value="next"></atomic-text>;
  }
}
```

The `webpackIgnore` comment is for apps that bundle the library with webpack, Rspack or Rsbuild. Without it, they look for that address among their own modules, and the import fails.

From the page instead, register it once the element has loaded: `await element.componentOnReady(); defineCustomElements(element.shadowRoot!);`. In an app that bundles Atomic from npm, import the entry point of each component that the element renders, such as `@coveo/atomic/components/atomic-text`, in the app.

Don't import `@coveo/atomic/loader` in the Stencil library: Stencil either leaves an import that the browser can't resolve, or bundles a second copy of Atomic, whose components can't register next to the page's.

### Search box suggestions

#### Content of a search box suggestion <!-- KIT-4468 -->

The search boxes render the `content` of a suggestion only when it is an `Element`, so they no longer load the Stencil runtime. They leave out a suggestion whose `content` is anything else, such as Stencil JSX, and log a warning.

**Atomic Version 3**

```tsx
renderItems: () => items.map((item) => ({key: item, query: item, content: <span>{item}</span>})),
```

**Atomic Version 4**

```ts
renderItems: () =>
  items.map((item) => {
    const content = document.createElement('span');
    content.textContent = item;
    return {key: item, query: item, content};
  }),
```

Create the `content` of each suggestion as an `Element`, for example with `document.createElement`.

#### Position of the clear recent searches option <!-- KIT-6945 -->

In `atomic-search-box` and `atomic-commerce-search-box`, the option to clear the recent queries is now a button below the suggestions, under a "Recent searches" title when the recent queries are listed first, because `clear-recent-button-position` defaults to `bottom` instead of `top`. The arrow keys only move through the suggestions, and the Tab key reaches the button. The button uses the `recent-query-clear-button` part, and the title uses the `recent-query-title` part, so styles on the `recent-query-title-item`, `recent-query-title-content` and `recent-query-clear` parts no longer apply.

**Atomic Version 3**

```html
<atomic-search-box></atomic-search-box>
```

**Atomic Version 4**

```html
<atomic-search-box clear-recent-button-position="top"></atomic-search-box>
```

To keep the clear option as the first suggestion, set `clear-recent-button-position` to `top`. Otherwise, move your styles to the `recent-query-clear-button` and `recent-query-title` parts.

### Translations

#### `coveo-online-help` translation key <!-- KIT-4438 -->

The documentation link of `atomic-query-error`, `atomic-commerce-query-error`, `atomic-insight-query-error` and `atomic-recs-error` now reads "Coveo documentation", since the "Coveo Online Help" site no longer exists. Its translation key is renamed from `coveo-online-help` to `coveo-documentation`.

**Atomic Version 3**

```ts
searchInterface.i18n.addResourceBundle('en', 'translation', {
  'coveo-online-help': 'Read the docs',
});
```

**Atomic Version 4**

```ts
searchInterface.i18n.addResourceBundle('en', 'translation', {
  'coveo-documentation': 'Read the docs',
});
```

If you register your own translation for this link, rename its key to `coveo-documentation`. A translation still registered under `coveo-online-help` is ignored, without an error, and the link shows the default text. Otherwise, there's nothing to do.

### Analytics

#### Coveo UA-only analytics options <!-- KIT-6961 -->

The `initialize` method of `atomic-search-interface`, `atomic-recs-interface` and `atomic-insight-interface` takes the Headless engine configuration, whose `analytics` option is now typed by protocol: `analyticsClientMiddleware`, `anonymous` and `disableBrowserPrivacySignals` are TypeScript errors unless `analyticsMode` is `'legacy'`.

**Atomic Version 3**

```ts
await searchInterface.initialize({
  accessToken: '<ACCESS_TOKEN>',
  organizationId: '<ORGANIZATION_ID>',
  analytics: {anonymous: true},
});
```

**Atomic Version 4**

```ts
await searchInterface.initialize({
  accessToken: '<ACCESS_TOKEN>',
  organizationId: '<ORGANIZATION_ID>',
  analytics: {analyticsMode: 'legacy', anonymous: true},
});
```

If you use Coveo UA, set `analyticsMode: 'legacy'` in `initialize`; otherwise, remove these options. The same applies to the `initialize` method of the Atomic Angular wrappers.

Without `analyticsMode`, the interfaces now build the same analytics configuration as with `analyticsMode: 'next'`, the Headless default. They no longer add their Coveo UA analytics client middleware, and `atomic-insight-interface` now reports the `@coveo/atomic` version in the analytics `source` of its Insight API requests and Event Protocol events, as it already did with `'next'`. Apart from that, the requests that Atomic's components send don't change.

Atomic adds its Coveo UA augmentation (the Atomic version and, in `atomic-search-interface`, the facet titles) only when `initialize` gets `analyticsMode: 'legacy'`. An engine that starts on Event Protocol and switches to Coveo UA later with `updateAnalyticsConfiguration` sends Coveo UA events without it.

### Commerce interfaces

#### Regional formatting in commerce interfaces <!-- KIT-6282 -->

`atomic-commerce-interface` and `atomic-commerce-recommendation-interface` now localize with both the `language` and the `country` of the commerce context, for example `fr-CA` for `fr` and `CA`. In v3, they used the language alone unless you set `localize-with-country`; v4 removes the opt-in so that shoppers see their regional conventions by default.

**Atomic Version 3**

```html
<!-- With the `en` language and the `CA` country, this opt-in renders a CAD price as $1,000.10. Without it, the price renders as CA$1,000.10. -->
<atomic-commerce-interface localize-with-country></atomic-commerce-interface>
```

**Atomic Version 4**

```html
<!-- With the same context, a CAD price renders as $1,000.10. -->
<atomic-commerce-interface></atomic-commerce-interface>
```

Remove the `localize-with-country` attribute, or the `localizeWithCountry` property in React and Angular. Numbers, currencies and dates now follow the country of the context: with `de` and `CH`, a price renders as `CHF 1'000.10` rather than `1.000,10 CHF`. When Atomic has translations for the regional locale (`es-ES`, `pt-BR`, `zh-CN` or `zh-TW`), the interface uses them instead of those of the language, so register your custom strings under the regional code.

#### Default parameters in commerce URLs <!-- KIT-6893 -->

`atomic-commerce-interface` no longer writes the Commerce API's default page size and sort to the URL. In v3, the URL carried `perPage` after the first response, and `sortCriteria` when the default sort wasn't relevance.

**Atomic Version 3**

```text
https://example.com/listing#perPage=24
```

**Atomic Version 4**

```text
https://example.com/listing
```

Links that carry `perPage` or `sortCriteria` still restore them, and an explicit pick of the relevance sort now appears as `sortCriteria=relevance`. Going back to a URL without `perPage` or `sortCriteria` restores the products-per-page initial choice and the initial sort. If your code reads `perPage` or `sortCriteria` from the URL, read the sort and page size from Headless instead.

## Removals

### Interface components

| Removed                                                                                                                                                                  | Replacement                                                                                                                                                                                                            |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `scrollToTop()` on `atomic-search-interface` and its Angular wrapper <!-- KIT-6864 -->                                                                                   | `scrollIntoView()` on the element that `scroll-container` selects. The pager, results-per-page and external components still scroll to it on their own                                                                 |
| `scrollToTop()` on `atomic-commerce-interface` and its Angular wrapper <!-- KIT-4991 -->                                                                                 | `scrollIntoView()` on the element that `scroll-container` selects. The pager and products-per-page components still scroll to it on their own                                                                          |
| `store` and `registerFieldsToInclude()` on `atomic-insight-interface` <!-- KIT-5008 -->                                                                                  | The `store` of the bindings that `initializeBindings` returns, and `loadFieldActions(engine).registerFieldsToInclude` from `@coveo/headless/insight`. The interface still registers its `fields-to-include` on its own |
| The `updateLocale(language, country, currency)` form on `atomic-commerce-interface` and `atomic-commerce-recommendation-interface` <!-- KIT-6943 -->                     | `updateLocale({language, country, currency})`, where each property is optional. A call with separate arguments, or with none, logs an error and changes nothing                                                        |
| The `language` property and attribute on `atomic-commerce-interface` and `atomic-commerce-recommendation-interface`                                                      | The `language` of the `context` in the engine configuration, then `updateLocale({language})` to change it <!-- decided 2026-11-24, not yet built -->                                                                   |
| The `localize-with-country` attribute and `localizeWithCountry` property on `atomic-commerce-interface` and `atomic-commerce-recommendation-interface` <!-- KIT-6282 --> | None: the interfaces always localize with the country of the context, as "Regional formatting in commerce interfaces" shows                                                                                            |
| `error` on `atomic-commerce-recommendation-interface` <!-- KIT-6756 -->                                                                                                  | None: nothing sets it, so it never holds an error                                                                                                                                                                      |
| `error` on `atomic-search-layout`, `atomic-insight-layout` and `atomic-commerce-layout` <!-- KIT-6756 -->                                                                | None: nothing sets it, so it never holds an error                                                                                                                                                                      |
| `closeRelevanceInspector()` on `atomic-search-interface`, its Angular wrapper and its React components <!-- KIT-6385 -->                                                 | None: the relevance inspector closes from its own dialog. Delete the call                                                                                                                                              |

### Boolean attributes that default to `true` <!-- KIT-4412 -->

Every Atomic boolean attribute now follows the HTML standard: it's off when absent and on when present, whatever its value. The options that were on by default stay on, but you now turn them off with an attribute that v3 already supports. The exception is `stop-propagation` on `atomic-result`, `atomic-insight-result`, `atomic-recs-result` and `atomic-product`: when it's absent, the links inside still stop the click event from propagating, as in v3. In React and Angular, use the camel-case property of the replacement, such as `disableClearFilters`, except for `no-highlight`, whose property is `disableHighlight`. A leftover `analytics="false"` or `reflect-state-in-url="false"` no longer does anything, so analytics or URL reflection turns back on: replace it with `disable-analytics` or `disable-state-reflection-in-url`.

| Removed                                                                                                                                                                                                                                                                                                            | Replacement                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| `analytics` on `atomic-search-interface`, `atomic-insight-interface`, `atomic-recs-interface`, `atomic-commerce-interface` and `atomic-commerce-recommendation-interface`                                                                                                                                          | `disable-analytics`                                                                                   |
| `reflect-state-in-url` on `atomic-search-interface` and `atomic-commerce-interface`                                                                                                                                                                                                                                | `disable-state-reflection-in-url`                                                                     |
| `enable-relevance-inspector` on `atomic-search-interface`                                                                                                                                                                                                                                                          | `disable-relevance-inspector`                                                                         |
| `clear-filters` on `atomic-search-box` and `atomic-commerce-search-box`                                                                                                                                                                                                                                            | `disable-clear-filters`                                                                               |
| `with-search` on `atomic-facet` and `atomic-color-facet`                                                                                                                                                                                                                                                           | `disable-facet-search`. `atomic-category-facet` keeps `with-search`, which was already off by default |
| `filter-facet-count` on `atomic-facet`, `atomic-color-facet`, `atomic-category-facet`, `atomic-numeric-facet`, `atomic-timeframe-facet`, `atomic-segmented-facet`, `atomic-rating-facet`, `atomic-rating-range-facet`, `atomic-insight-facet`, `atomic-insight-numeric-facet` and `atomic-insight-timeframe-facet` | `disable-facet-count-filtering`                                                                       |
| `filter-by-base-path` on `atomic-category-facet`                                                                                                                                                                                                                                                                   | `disable-base-path-filtering`                                                                         |
| `automatically-correct-query` on `atomic-did-you-mean`                                                                                                                                                                                                                                                             | `disable-automatic-query-correction`                                                                  |
| `sanitize` on `atomic-html` and `atomic-result-html`                                                                                                                                                                                                                                                               | `disable-sanitization`                                                                                |
| `should-highlight` on `atomic-result-text` and `atomic-product-text`                                                                                                                                                                                                                                               | `no-highlight` (`disableHighlight` in React and Angular)                                              |
| `enable-cancel-last-action` on `atomic-no-results`                                                                                                                                                                                                                                                                 | `hide-cancel-last-action`                                                                             |

On v4, the removed `analytics` attribute and property are ignored, so a page that still sets `analytics="false"`, or drives consent with the `analytics` property, sends analytics with no warning. Invert the value when you move to `disableAnalytics`:

```js
// Atomic Version 3
searchInterface.analytics = consentGiven;
// Atomic Version 4
searchInterface.disableAnalytics = !consentGiven;
```

### Facets

| Removed                                                                     | Replacement                                                                                                                                                                         |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `atomic-popover` <!-- KIT-4958 -->                                          | `atomic-facet-popover`, which takes the same slotted facet and exposes the same parts                                                                                               |
| `atomic-commerce-timeframe-facet` <!-- KIT-6654 -->                         | None: the Commerce API removes date range facets in June 2027. Remove the date range facets from your commerce facet configuration, and any code that uses or styles this component |
| The `atomic/dateInputApply` event of the timeframe facets <!-- KIT-6386 --> | The `atomic-date-input-apply` event, which has the same detail                                                                                                                      |

### Generated answer

| Removed                                                                                                                                    | Replacement                                                                                                                                                                                                                                                                                                                           |
| ------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `with-toggle` and the `toggle` part on `atomic-generated-answer` and `atomic-insight-generated-answer`                                     | None: the answer is always shown, and the visibility saved in the local storage under `coveo-generated-answer-data` is no longer read, so end users who had hidden the answer now see it. To save space, set `collapsible`, which has no effect on `atomic-generated-answer` when follow-up questions are enabled <!-- SFINT-7087 --> |
| The `show-timeline-dot` attribute and `showTimelineDot` property of the internal `atomic-generated-answer-thread-item` <!-- SFINT-6853 --> | None: the timeline dot is always shown                                                                                                                                                                                                                                                                                                |

### Search box suggestions

| Removed                                                                                | Replacement                                                 |
| -------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| A Stencil `VNode` as the `content` of a `SearchBoxSuggestionElement` <!-- KIT-4468 --> | An `Element`, as "Content of a search box suggestion" shows |
| `atomic-suggestion-renderer` <!-- KIT-4468 -->                                         | None: it is internal to the search boxes                    |

### Custom components

| Removed                                                                                                                                                   | Replacement                                                                                                                                                                                                                                                                                          |
| --------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `resultContext` <!-- KIT-6866 -->                                                                                                                         | `fetchResultContext` from `@coveo/atomic`, which takes the same element and returns the same promise                                                                                                                                                                                                 |
| `productContext` <!-- KIT-6866 -->                                                                                                                        | `fetchProductContext` from `@coveo/atomic`, which takes the same element and returns the same promise                                                                                                                                                                                                |
| `createStyleElement` and `createScriptElement` in the bindings of `atomic-search-interface` <!-- KIT-6386 -->                                             | `document.createElement`, then set the `nonce` yourself                                                                                                                                                                                                                                              |
| Waiting for the `componentOnReady()` of Stencil elements in `initialize()`, in `updateComplete` and in the `atomic-format-*` components <!-- KIT-6386 --> | None: Atomic's own components are all Lit. If one of your Stencil components must be ready before the interface's first request, await its `componentOnReady()` before you send that request. Add an `atomic-format-*` component to a Stencil parent once the parent's `componentOnReady()` resolves |
| The `@stencil/core` dependency of `@coveo/atomic` <!-- KIT-6386 -->                                                                                       | None: Atomic and its types no longer use it. If your project builds Stencil components, add `@stencil/core` to its own dependencies, at 4.28 or later if they import from `@coveo/atomic`                                                                                                            |

### Loader

| Removed                                                                                                                                 | Replacement                                                                                                                                                                                                                                                                                          |
| --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The Stencil loader arguments of `defineCustomElements`: `(window)`, `(window, options)` and `(window, options, root)` <!-- KIT-6386 --> | `defineCustomElements(root)`, or `defineCustomElements()` to watch the whole page, as "`defineCustomElements` arguments" shows                                                                                                                                                                       |
| Loading the Atomic components in the shadow root of a Stencil element when it gets the `hydrated` class <!-- KIT-6386 -->               | `defineCustomElements(shadowRoot)`, called with that element's shadow root in its `componentWillLoad()` or `componentDidLoad()`, as "Atomic components in a Stencil element's shadow root" shows                                                                                                     |
| `applyPolyfills` and `setNonce`, from `@coveo/atomic/loader` and the CDN `index.js` and `index.esm.js` <!-- KIT-6866 -->                | None: neither does anything in v3, where `applyPolyfills` throws and `setNonce` only logs a warning. Delete the imports and the calls                                                                                                                                                                |
| The CDN `index.js` address, such as `https://static.cloud.coveo.com/atomic/v3/index.js`, which has no v4 counterpart <!-- KIT-6287 -->  | `index.esm.js` in the same folder, such as `https://static.cloud.coveo.com/atomic/v4/index.esm.js`, which exports `defineCustomElements`, `atomicVersion` and `headlessVersion` as `index.js` did. The v3 `index.esm.js` has exported them since Atomic 3.68.0, so you can switch before you upgrade |

### Types

| Removed                                 | Replacement                                         |
| --------------------------------------- | --------------------------------------------------- |
| The `JSX` type export <!-- KIT-6386 --> | `Components`, the same namespace under its own name |

### Other components

| Removed                                                                                                                                                         | Replacement                                                                                                                                                                                                           |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `atomic-focus-trap` <!-- KIT-6750 -->                                                                                                                           | The native `<dialog>` element opened with `showModal()`, the `inert` attribute on the content to hide, or a focus trap library such as `focus-trap`. Atomic's own modals and facet popovers trap the focus without it |
| The `onSelectSource`, `onBeginDelayedSelectSource` and `onCancelPendingSelectSource` properties of the internal `atomic-smart-snippet-source` <!-- KIT-6385 --> | The `select-source`, `begin-delayed-select-source` and `cancel-pending-select-source` events of the same component                                                                                                    |

### Atomic Angular

| Removed                                                                    | Replacement                                                                                                                                                                                                                                                                                                                                                  |
| -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The `@coveo/headless` exports of `@coveo/atomic-angular` <!-- KIT-6165 --> | The same exports from `@coveo/headless`, for example `import type {Result} from '@coveo/headless';`, as Atomic React already requires. Add `@coveo/headless` to your app's dependencies if it isn't there yet, since a package manager with a strict layout, such as pnpm, doesn't make Atomic Angular's peer dependency available to your app's own imports |
