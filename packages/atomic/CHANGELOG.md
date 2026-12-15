## 3.69.1

### Patch Changes

- Updated dependencies [[`594caf6`](https://github.com/coveo/ui-kit/commit/594caf6880cd03370e41a8a01fb8431c5e57a5b3), [`12c351e`](https://github.com/coveo/ui-kit/commit/12c351e9e311c261e8c4b15b73e00eedf576ede0)]:
  - @coveo/headless@3.62.1
  - @coveo/atomic-legacy@0.1.15

## 3.69.0

### Minor Changes

- [#9374](https://github.com/coveo/ui-kit/pull/9374) [`04ccc7a`](https://github.com/coveo/ui-kit/commit/04ccc7a28252c76ebcc9ff21eb2541e7f38db083) - `atomic-search-interface`, `atomic-recs-interface` and `atomic-insight-interface` now add their Coveo UA analytics middleware only when `analyticsMode` is `'legacy'`. Without `'legacy'`, Headless sends Event Protocol events, which ignore the middleware, so analytics behave as before, and a default Atomic page no longer triggers the Headless warning about Coveo UA-only analytics options (`analyticsClientMiddleware`, `anonymous` and `disableBrowserPrivacySignals`). A custom `analyticsClientMiddleware` set without `analyticsMode: 'legacy'` is passed to Headless as is, so Headless warns about it. Atomic's Coveo UA augmentation (`customData.coveoAtomicVersion` and, on search, the Atomic facet labels) follows the `analyticsMode` given to `initialize`: an engine that starts in Event Protocol mode and switches to `'legacy'` later, for example through `updateAnalyticsConfiguration`, sends Coveo UA events without it.

### Patch Changes

- [#9389](https://github.com/coveo/ui-kit/pull/9389) [`5bbf9bb`](https://github.com/coveo/ui-kit/commit/5bbf9bb58a8a9ec8ac11dfe3083fd98fa3a9c5de) - Fix `atomic-search-interface`, `atomic-recs-interface` and `atomic-insight-interface` changing the `analytics` options passed to `initialize` when `analyticsMode` is `'next'`. The interface wrote the Atomic `source` into that object, so a frozen options object threw an error and an options object reused for another engine carried that `source` along. The interface now builds its own analytics configuration and leaves the options unchanged.

- [#9302](https://github.com/coveo/ui-kit/pull/9302) [`d20513f`](https://github.com/coveo/ui-kit/commit/d20513f83c239540f711a2c5ad8eda8771f45d91) - Fix `atomic-sort-dropdown`, `atomic-commerce-sort-dropdown` and the sort sections of `atomic-refine-modal` and `atomic-commerce-refine-modal` showing a stale option after the browser Back or Forward button. Once the user had picked a sort in the dropdown, a later sort change from outside the dropdown, such as restoring it from the URL, updated the results but not the option shown. The dropdown now always shows the applied sort.

- [#9400](https://github.com/coveo/ui-kit/pull/9400) [`e9d3046`](https://github.com/coveo/ui-kit/commit/e9d3046e1a5f8a46d184c5619da23fe97167bbd1) - Search Agent follow-up questions, asked from a generated answer with an `agentId` (as `atomic-generated-answer` does with `agent-id`), now send the access token the engine holds when the question is asked, so they keep working after Headless renews the token or the application sets a new one. They previously sent the token the engine held when the generated answer controller was built. Follow-up questions also use the organization, environment and `search.proxyBaseUrl` that the engine holds at that time.

- [#9398](https://github.com/coveo/ui-kit/pull/9398) [`984c2b4`](https://github.com/coveo/ui-kit/commit/984c2b435613ae3b3186e0026421eac0882648a9) - Search Agent requests now honor the existing `search.proxyBaseUrl` configuration, like Answer API requests. When a generated answer uses an `agentId` (as `atomic-generated-answer` does with `agent-id`), the `POST /api/v1/organizations/{org}/agents/{agentId}/answer` and `POST /api/v1/organizations/{org}/agents/{agentId}/follow-up` requests now go to `proxyBaseUrl` when it is set, instead of `{org}.org.coveo.com`. If your engine already sets `proxyBaseUrl`, your proxy must relay both endpoints, including their streamed `text/event-stream` responses, before you upgrade.

- [#9402](https://github.com/coveo/ui-kit/pull/9402) [`874534b`](https://github.com/coveo/ui-kit/commit/874534b42670da6a7029befa68062252e856eff4) - Search Agent requests of a generated answer with an `agentId` (as `atomic-generated-answer` does with `agent-id`) now renew an expired access token with `renewAccessToken`, as search requests do. Before it sends a follow-up question or retries the answer, Headless renews a token that expires within a minute. When the Search Agent API rejects the token of an answer or follow-up request (HTTP 401 or 419), Headless renews it and sends the request once more. These requests previously sent the expired token, so follow-up questions failed until the next query.
- Updated dependencies [[`e33a469`](https://github.com/coveo/ui-kit/commit/e33a469bd2427282e0a93c211bcb35dac568e22a), [`f885121`](https://github.com/coveo/ui-kit/commit/f8851219348c2a03bc6cdab3c49ea2a59c5a22af), [`3dfacb5`](https://github.com/coveo/ui-kit/commit/3dfacb5bbdb6a01a195dc1ed3d63a2f79957cbeb), [`28e4828`](https://github.com/coveo/ui-kit/commit/28e4828d861daf139f39a2ab6146565e7d38905d), [`c30901d`](https://github.com/coveo/ui-kit/commit/c30901d5db5c4f6c91620ecfc9c3bb873ee28fb1), [`e9d3046`](https://github.com/coveo/ui-kit/commit/e9d3046e1a5f8a46d184c5619da23fe97167bbd1), [`984c2b4`](https://github.com/coveo/ui-kit/commit/984c2b435613ae3b3186e0026421eac0882648a9), [`874534b`](https://github.com/coveo/ui-kit/commit/874534b42670da6a7029befa68062252e856eff4), [`04ccc7a`](https://github.com/coveo/ui-kit/commit/04ccc7a28252c76ebcc9ff21eb2541e7f38db083)]:
  - @coveo/headless@3.62.0
  - @coveo/atomic-legacy@0.1.14

## 3.68.0

### Minor Changes

- [#9043](https://github.com/coveo/ui-kit/pull/9043) [`fd37c6e`](https://github.com/coveo/ui-kit/commit/fd37c6ea2e7f1aada7f4e66b013ff7b9df74e330) - The CDN `index.esm.js` now also exports `defineCustomElements`, `atomicVersion` and `headlessVersion`, plus the deprecated `applyPolyfills` and `setNonce`. They are the CDN `index.js`'s own exports, so a page gets one loader whichever file it imports. `index.esm.js` no longer waits for Headless before it runs: on the CDN, `bindLogDocumentOpenOnResult` loads Headless when it is called. The npm entries don't change.

- [#9228](https://github.com/coveo/ui-kit/pull/9228) [`0e47f35`](https://github.com/coveo/ui-kit/commit/0e47f35f251337b2eef8d9684822297713203bbc) - Deprecate the `with-toggle` attribute of `atomic-generated-answer` and `atomic-insight-generated-answer`. Version 4 removes it, and the generated answer is always shown. Setting it now logs a warning through the engine logger, once per engine. To save space, set `collapsible` instead.

- [#9144](https://github.com/coveo/ui-kit/pull/9144) [`6b8ad02`](https://github.com/coveo/ui-kit/commit/6b8ad0269b2b8b4bd86f5b0f3b66f2c4556f92d6) - `atomic-icon` now accepts a child `<svg>` element. When there is one, it's displayed instead of the `icon` value, and it's sized and colored like the other icons. Adding, replacing or removing the child `<svg>` after the first render updates the icon. The `icon` property also accepts `data:image/svg+xml` URLs, which are decoded locally instead of fetched, and root-relative URLs that start with `/`, which bundlers emit.

- [#9150](https://github.com/coveo/ui-kit/pull/9150) [`48f8012`](https://github.com/coveo/ui-kit/commit/48f80128d80d061038ac19502976e77a9e2b6b49) - These components accept child `<svg>` elements in new icon slots. An `<svg>` assigned to one of these slots is displayed instead of the matching icon property:
  
  - `atomic-pager` and `atomic-commerce-pager`: `previous-button-icon` and `next-button-icon`
  - `atomic-result-badge`: `icon`
  - `atomic-ipx-button`: `close-icon` and `open-icon`
  
  Passing a stringified SVG to one of these icon properties is deprecated and logs a warning once, which names the slot to use instead. URLs and `assets://` values keep working unchanged.

- [#9151](https://github.com/coveo/ui-kit/pull/9151) [`e3ec82c`](https://github.com/coveo/ui-kit/commit/e3ec82c409165c45be9549d4868a24d934ca56fb) - These components accept an `icon` slot. A child `<svg slot="icon">` is displayed instead of the `icon` property wherever the component draws its icon:
  
  - `atomic-rating-facet`
  - `atomic-rating-range-facet`
  - `atomic-result-rating`
  - `atomic-product-rating`
  - `atomic-notifications`
  - `atomic-search-box-query-suggestions`
  - `atomic-search-box-recent-queries`
  - `atomic-commerce-search-box-query-suggestions`
  - `atomic-commerce-search-box-recent-queries`
  - `atomic-insight-result-action`
  
  These components copy the `<svg>` into each icon they draw, so page CSS that targets it, `::slotted` and `slotchange` don't reach the copies. Style the icon with its own attributes, such as `fill="currentColor"`, and the `--atomic-rating-icon-*` variables of the rating components.
  
  Passing a stringified SVG to the `icon` property of these components is deprecated and logs a warning once, which names the slot to use instead. URLs and `assets://` values keep working unchanged.

- [#9082](https://github.com/coveo/ui-kit/pull/9082) [`3657dc8`](https://github.com/coveo/ui-kit/commit/3657dc864a094a213d2917e544b42983b4de35d1) - Add a public `clickLink()` method to `atomic-result-link` and `atomic-product-link`. It clicks the link the component renders and logs the click, the same way a user would. Pass `{newTab: true}` to open the link in a new tab. Use it instead of querying the `a` element inside these components, whose markup will change in version 4. `atomic-result`, `atomic-recs-result`, `atomic-product` and the instant results components now use it. Selecting an instant result whose template uses an `atomic-ipx-result-link` now opens that link, and clicking an `atomic-result` or `atomic-recs-result` card opens it when the result template's link slot holds an `atomic-ipx-result-link`.

- [#9250](https://github.com/coveo/ui-kit/pull/9250) [`3382439`](https://github.com/coveo/ui-kit/commit/33824398eec1e772da197460b37644558b817998) - The documentation of the `localize-with-country` property of `atomic-commerce-interface` and `atomic-commerce-recommendation-interface` now says that Atomic v4 makes country-aware localization the default and removes the property. Set it now to preview how v4 formats numbers, currencies and dates. While it is set, register custom strings under the regional locale, for example `pt-BR`.

- [#9147](https://github.com/coveo/ui-kit/pull/9147) [`a1e1880`](https://github.com/coveo/ui-kit/commit/a1e188004bbad2d6e2b7ec5191cc1508efdcaa9b) - `atomic-modal`, `atomic-facet-popover` and `atomic-popover` no longer render `atomic-focus-trap`: they trap the focus themselves, with the same behavior. The modal's `role="dialog"`, `aria-modal` and `aria-labelledby` attributes are now on a `div` that takes no space in the layout. When an open modal fails and renders its error, the rest of the page is no longer left `inert` and hidden from assistive technologies. An open facet popover that a search error or a facet without values removes now comes back closed, instead of open and taking the focus.

- [#9209](https://github.com/coveo/ui-kit/pull/9209) [`897ae8c`](https://github.com/coveo/ui-kit/commit/897ae8cd4d4ace166b2ed94fe9a114f5d20b9baa) - Add per-component entry points: importing `@coveo/atomic/components/<tag-name>` (for example `import '@coveo/atomic/components/atomic-facet'`) registers that component and the components it renders, and exports its class. Use it for tags that no Atomic React or Atomic Angular component renders; an app that uses one of those packages must add `@coveo/atomic` to its dependencies at the exact version that package depends on, so that only one copy gets installed. With esbuild, including Angular CLI's default builder, registering components this way rather than importing them from `@coveo/atomic/components` keeps the components you don't use out of the bundle; this doesn't shrink apps that use Atomic React or Atomic Angular, since both import every class from `@coveo/atomic/components`. The existing `@coveo/atomic/components` entry point is unchanged.

- [#9148](https://github.com/coveo/ui-kit/pull/9148) [`7c9601a`](https://github.com/coveo/ui-kit/commit/7c9601aaab6657eb5357dcfed17ff829ad14e2b9) - Deprecate `atomic-focus-trap`. It still works and logs a deprecation warning in the console, once per page. Version 4 removes it: use the native `<dialog>` element opened with `showModal()`, or set the `inert` attribute on the content to hide, instead.

- [#9227](https://github.com/coveo/ui-kit/pull/9227) [`59f5c2b`](https://github.com/coveo/ui-kit/commit/59f5c2bcafeb348e8b02f67ffa616603ef6a3a06) - Deprecate the Stencil-era APIs that Atomic v4 removes. Use instead:
  
  - `defineCustomElements(window, options, root)` and its shorter forms: pass only the root to watch (an element, a shadow root, a fragment or the document), or nothing to watch the whole page. A page that already passes one node now watches only that node, not the whole document.
  - Loading Atomic components from a Stencil element's shadow root when it gets the `hydrated` class: register that shadow root with `defineCustomElements(shadowRoot)` in the element's `componentWillLoad()` or `componentDidLoad()`.
  - `createStyleElement` and `createScriptElement` on the search bindings: `document.createElement`, then set the `nonce` yourself.
  - Waiting for a Stencil element's `componentOnReady()` in `initialize()`, `updateComplete` and the `atomic-format-*` components, which warns only for an element that hasn't loaded yet: if the element must be ready before the interface's first request, await its `componentOnReady()` before you send that request, and add an `atomic-format-*` component to a Stencil parent once the parent's `componentOnReady()` resolves.
  - The `JSX` type export: `Components`.
  - The `atomic/dateInputApply` event: `atomic-date-input-apply`.
  
  The first four log a deprecation warning once instead of on every use.

- [#9216](https://github.com/coveo/ui-kit/pull/9216) [`02424e1`](https://github.com/coveo/ui-kit/commit/02424e1fbc231307943ee74ffa0540eeb70e2301) - Log a warning when an Atomic tag inside a search, commerce, commerce recommendation, insight or recommendation interface is still undefined 5 seconds after the interface starts waiting for its children. Until now, initialization waited silently. The warning names the interface and the tag, and shows how to register the tag through its per-component entry point, `@coveo/atomic/components/<tag-name>`, or, when the CDN script or `defineCustomElements()` registers it, says to check that its code loaded. It goes through the engine's logger, so the engine's log level applies. Each tag is reported once per page, and initialization still finishes as soon as the tag is defined.

### Patch Changes

- [#9145](https://github.com/coveo/ui-kit/pull/9145) [`959e043`](https://github.com/coveo/ui-kit/commit/959e043a5aa5bcf96ef44051cb211941fbdae14e) - `atomic-focus-trap` now traps the focus through an internal controller that Atomic components can share. It behaves as before.

- [#9154](https://github.com/coveo/ui-kit/pull/9154) [`1d4787c`](https://github.com/coveo/ui-kit/commit/1d4787c3410acbaca7103df2182cc7ce829806d7) - Atomic no longer writes its built-in SVG icons into HTML attributes.
  
  - When you don't set them, these attributes are now absent from the host: `previous-button-icon` and `next-button-icon` on `atomic-pager` and `atomic-commerce-pager`, `icon` on `atomic-rating-facet`, `atomic-rating-range-facet`, `atomic-result-rating` and `atomic-product-rating`, and `closeicon` and `openicon` on `atomic-ipx-button`. Icon values that you set yourself still reflect to these attributes. Removing one of these attributes now restores the built-in icon, where it used to set the property to `null`.
  - The `atomic-icon` elements that Atomic renders inside its components no longer have an `icon` attribute, even when they display an icon that you set on the host. A selector such as `atomic-icon[icon]` no longer matches them.
  - An `atomic-icon` with no icon now renders nothing instead of an error.

- [#9093](https://github.com/coveo/ui-kit/pull/9093) [`e910850`](https://github.com/coveo/ui-kit/commit/e910850c625c33477598ad4829981a054057d43c) - A page that runs two Atomic loaders, such as the `atomic.esm.js` script tag plus a `defineCustomElements` call from the CDN `index.js`, now registers each component once. Before, each CDN entry file carried its own copy of the bundler runtime, so each loader imported its own copy of every component, the second copy failed with "[Atomic] Failed to register" errors, and some components could stay undefined. Now the CDN entry files share one runtime, so each module runs once per page.
- Updated dependencies [[`95498be`](https://github.com/coveo/ui-kit/commit/95498bea75ff6df146f8cc5987c5f9ebbd496129), [`6761240`](https://github.com/coveo/ui-kit/commit/6761240bd3006be22014b73f4528d2635fb67ae7), [`22a9b1a`](https://github.com/coveo/ui-kit/commit/22a9b1a97f1e2a6cc13a38acada4c2ac4a47824d), [`a324016`](https://github.com/coveo/ui-kit/commit/a32401682eaaf334e7e62c4f9ec27be504ba8eeb), [`9f3e6a0`](https://github.com/coveo/ui-kit/commit/9f3e6a0a4be54eaef755285c7cfbac3bc06a5f37), [`639430d`](https://github.com/coveo/ui-kit/commit/639430d13edc08ed3869954f1ace3d41b1a9be9e), [`0943bd8`](https://github.com/coveo/ui-kit/commit/0943bd859a320b4ae2a664275e37c5eb99bce6f5), [`bd38c21`](https://github.com/coveo/ui-kit/commit/bd38c21b9b22f881300cf165d5e6713564320c6c), [`0e47f35`](https://github.com/coveo/ui-kit/commit/0e47f35f251337b2eef8d9684822297713203bbc), [`1a61e27`](https://github.com/coveo/ui-kit/commit/1a61e27fd0bf7d2659a7bab3aab5ef006fc0b489)]:
  - @coveo/headless@3.61.0
  - @coveo/atomic-legacy@0.1.13

## 3.67.0

### Minor Changes

- [#9014](https://github.com/coveo/ui-kit/pull/9014) [`b253054`](https://github.com/coveo/ui-kit/commit/b253054a3b70550b8a623c7b34b4dcf9b175c320) - `atomic-commerce-timeframe-facet` is deprecated, with no replacement, and the next major version of Atomic removes it. The Commerce API removes date range facets in June 2027, and Headless deprecates the commerce date facet controller that this component displays. `atomic-commerce-facets` still renders date range facets with this component, which now logs a deprecation warning once per engine. If your page uses the component directly or styles its parts, remove that code before you upgrade to the next major version.

- [`b719cd1`](https://github.com/coveo/ui-kit/commit/b719cd19fbc7d1984b018097900ce2b4f210abb5) - Add `atomic-facet-popover`, which displays a facet as a popover menu, and deprecate `atomic-popover`, which it replaces. The new component takes the same slotted facet and exposes the same parts, so you only need to rename the tag, including in your `::part()` selectors. `atomic-popover` still works and logs a warning through the engine logger, once per engine. Version 4 removes it.

- [#8983](https://github.com/coveo/ui-kit/pull/8983) [`c4761c0`](https://github.com/coveo/ui-kit/commit/c4761c028e16c6c923e6fc5c83841c496b470a3e) - The `updateLocale` method of `atomic-commerce-interface` and `atomic-commerce-recommendation-interface` now accepts an object, for example `updateLocale({language: 'fr', country: 'CA', currency: 'CAD'})`. Calling it with separate arguments still works but is deprecated. The `scrollToTop` method of `atomic-search-interface` and `atomic-commerce-interface`, and the `store` property and `registerFieldsToInclude` method of `atomic-insight-interface`, are deprecated because they are internal: call `scrollIntoView()` on the element that `scroll-container` selects, use the `store` of the bindings that `initializeBindings` returns, and use `loadFieldActions(engine).registerFieldsToInclude` from `@coveo/headless/insight` instead. Each of these logs a warning through the engine logger, once per engine, when your code uses it. Version 4 removes them.

- [#9120](https://github.com/coveo/ui-kit/pull/9120) [`8d04f24`](https://github.com/coveo/ui-kit/commit/8d04f24134c97ca12baca04eb242bc7ce9cc9c1a) - Deprecated the `error` property of `atomic-commerce-recommendation-interface`, `atomic-search-layout`, `atomic-insight-layout` and `atomic-commerce-layout`. Nothing sets this property, and it will be removed in v4.

- [#8985](https://github.com/coveo/ui-kit/pull/8985) [`f214818`](https://github.com/coveo/ui-kit/commit/f2148181a590d9cfa89d07dcd6c7025de8488043) - Passing a Stencil `VNode` as the `content` of a search box suggestion is deprecated: use an `Element` instead, as the built-in suggestions do. A search box now logs a warning through the engine logger, once per engine, when one of its suggestions has `VNode` content. Version 4 accepts only an `Element`.

- [#9034](https://github.com/coveo/ui-kit/pull/9034) [`ca1fe4b`](https://github.com/coveo/ui-kit/commit/ca1fe4b847fa4218e3687efc1ac9edd9648289b1) - `@coveo/atomic` now exports `fetchResultContext`, from npm and from the CDN `index.esm.js`. It retrieves the result that a custom result template component is rendered for, and replaces the deprecated `resultContext`: it takes the same element and returns the same promise, so you only need to rename the import and the call. `fetchProductContext`, which was already exported, replaces `productContext` the same way. Version 4 removes `resultContext` and `productContext`.

- [#8957](https://github.com/coveo/ui-kit/pull/8957) [`3601ebd`](https://github.com/coveo/ui-kit/commit/3601ebd0d08691524da0cfac3d6256103a1e2384) - Boolean options that are on by default now each have an attribute that turns them off: `disable-facet-count-filtering` on the facets, `disable-facet-search` on `atomic-facet` and `atomic-color-facet`, `disable-clear-filters` on the search boxes, `disable-base-path-filtering` on `atomic-category-facet`, `disable-automatic-query-correction` on `atomic-did-you-mean`, `disable-sanitization` on `atomic-html` and `atomic-result-html`, and `disable-hide-self` on `atomic-focus-trap`. Use them instead of setting `filter-facet-count`, `with-search`, `clear-filters`, `filter-by-base-path`, `automatically-correct-query`, `sanitize` or `should-hide-self` to `false`, which v4 won't support.
  
  Turning one of these options off, or `analytics` on the interfaces, now logs a deprecation warning through the engine logger, once per engine, whether it's set as an attribute, as a property or through the React and Angular wrappers. The warning names the attribute to use and follows the configured log level. The `="false"` console warning no longer fires for these options, nor for `reflect-state-in-url`, `enable-relevance-inspector`, `enable-cancel-last-action` and `should-highlight`, which already warn through the engine logger. `atomic-focus-trap` has no engine, so `should-hide-self="false"` still warns in the console and names `disable-hide-self`.
  
  `filter-facet-count="false"` is still ignored on `atomic-numeric-facet`, `atomic-insight-facet` and `atomic-insight-numeric-facet`, and `sanitize="false"` is still ignored on `atomic-html` and `atomic-result-html`, as before. Use `disable-facet-count-filtering` and `disable-sanitization` to turn these options off. The `create-atomic-component-project` template now uses `disable-facet-search` instead of `with-search="false"`.

- [`b7c3bd1`](https://github.com/coveo/ui-kit/commit/b7c3bd1bcc7c085eeb143319ea45779505717670) - Atomic now logs a warning through the engine logger, once per engine, when a page sets `reflect-state-in-url`, `enable-relevance-inspector`, `enable-cancel-last-action` or `should-highlight`, or calls `closeRelevanceInspector()`. Version 4 removes these members. Use `disable-state-reflection-in-url`, `disable-relevance-inspector`, `hide-cancel-last-action` and `no-highlight` instead, and remove calls to `closeRelevanceInspector()`, since the relevance inspector closes from its own dialog. The warning for a comma-separated `fields-to-include-in-citations` value now also fires when the value is set as a property, as the React and Angular wrappers do, and follows the configured log level instead of always logging to the console. Setting the property to a stringified JSON array, which the component splits on commas, now warns too. The `fieldsToIncludeInCitations` property of `atomic-generated-answer` and `atomic-insight-generated-answer` is now typed `string[] | string`, so TypeScript apps using the wrappers can pass an array of strings as the warning asks.

### Patch Changes

- [#9083](https://github.com/coveo/ui-kit/pull/9083) [`0d4d8f1`](https://github.com/coveo/ui-kit/commit/0d4d8f1646beff7824f933ddbe603ddb81151d33) - Components that use the `@bindings()` decorator now handle reconnection and setup errors better. A component removed from the page and added back requests its bindings once, keeps updating when the language changes, and no longer piles up context consumers. When a component's setup throws, the error is logged once and the component updates. A component placed outside of an Atomic interface now logs an error to the console on each connection, while a component slotted into an interface through another shadow root is no longer treated as outside of it. Components that use `InitializeBindingsMixin` now log a failed bindings fetch to the console, and fetch their bindings again on reconnection after a failed fetch. A component is no longer reported as outside of an interface when a wrapper renders the slot that places it in one after it connects. The public `initializeBindings` function, which custom components call, now finds an interface through slotted content, and rejects with `MissingInterfaceParentError` one task later instead of right away.

- [#9081](https://github.com/coveo/ui-kit/pull/9081) [`185ca5b`](https://github.com/coveo/ui-kit/commit/185ca5bc1af41fb9bf3b69ba7b51759ec1dfbf24) - Item context controllers no longer clear a component error that they didn't set, and `atomic-component-error` logs each error to the console only once.

- [#9117](https://github.com/coveo/ui-kit/pull/9117) [`63866c1`](https://github.com/coveo/ui-kit/commit/63866c1e20d0a15f7707d97245c02db25669e2ef) - Fix `atomic-component-error` so that an error replacing the one it displays is logged to the console.

- [#9055](https://github.com/coveo/ui-kit/pull/9055) [`4fb3921`](https://github.com/coveo/ui-kit/commit/4fb39213d37b8ef1af8479a9076a9e9a21c04980) - Apps that bundle Atomic with webpack 5, Rspack or Nx's Angular Rspack builder no longer fail to resolve its imports on their default settings, so they no longer need `resolve.fullySpecified: false`. Every import in the npm build of Atomic now names its file, extension included.

- [#9128](https://github.com/coveo/ui-kit/pull/9128) [`13d8a95`](https://github.com/coveo/ui-kit/commit/13d8a956b3764dbd995e5f9e9cdd3677cbc7a1ab) - `atomic-icon` now gets its bindings through the same mechanism as every other Atomic component. Icons render as before, and an icon placed outside an Atomic interface still logs the missing interface error in the console and renders nothing.

- [#9056](https://github.com/coveo/ui-kit/pull/9056) [`b31313e`](https://github.com/coveo/ui-kit/commit/b31313e4146169b1b338f0490097f0ec6924fd2e) - Apps that bundle Atomic with webpack 5 or Rspack no longer fail with "Can't import the named export 'version' (reexported as 'headlessVersion') from default-exporting module" when they import `@coveo/atomic/loader`. Atomic now sets `headlessVersion` when it is built, instead of importing it from the `package.json` file of `@coveo/headless`. Its value doesn't change.

- [#9085](https://github.com/coveo/ui-kit/pull/9085) [`8c7206b`](https://github.com/coveo/ui-kit/commit/8c7206bfab4333c9f2f7079dcaa161afa0ea9fd1) - `atomic-pager`, `atomic-query-summary`, `atomic-insight-query-summary`, `atomic-results-per-page`, `atomic-notifications`, `atomic-automatic-facet`, `atomic-result-number`, `atomic-result-rating`, `atomic-result-timespan`, `atomic-modal`, `atomic-ipx-modal` and `atomic-smart-snippet-collapse-wrapper` now get their bindings only from the `@bindings()` decorator. A component that starts outside of an Atomic interface and is moved into one later now initializes and renders, instead of keeping a stale missing-interface error. These components also no longer run their setup again each time they are removed from the page and added back.
  
  Components inside an `atomic-external` that connects after its interface is ready now receive their bindings. Previously, `atomic-external` didn't pass the interface bindings to components that use the `@bindings()` decorator in that case, so they never initialized.

- [#9052](https://github.com/coveo/ui-kit/pull/9052) [`eff588b`](https://github.com/coveo/ui-kit/commit/eff588b5d2b28431162b6e8c0cdb929f156d3c8d) - The published type declarations now use `.js` extensions in their relative imports, so they resolve under TypeScript's `node16` and `nodenext` module resolution. Before, exports such as `Bindings`, `CommerceBindings` and `initializeBindings` resolved to `any` in those modes; projects that use them may now see type errors that were hidden before. The build moved to `@rslib/core` 1.0.

- [#9065](https://github.com/coveo/ui-kit/pull/9065) [`1b11cd0`](https://github.com/coveo/ui-kit/commit/1b11cd0bda603d8bf94cf88613ce000bab70751f) - The `language` property of `atomic-commerce-interface` and `atomic-commerce-recommendation-interface` now logs its deprecation warning once per engine instead of on every change, and the warning names the replacement: set the initial language in the `context` of the engine configuration, then call `updateLocale({language})` to change it. Version 4 removes the property and its attribute.

- [#8997](https://github.com/coveo/ui-kit/pull/8997) [`64273a5`](https://github.com/coveo/ui-kit/commit/64273a5fdb0127a92386114ef6e232d3d300d646) - `atomic-commerce-pager` now announces the 1-based page number to screen readers ("Page 4 loaded" on the button labelled 4), as `atomic-pager` and `atomic-insight-pager` do. Before, it announced the 0-based page index, one less than the page shown.

- [#9088](https://github.com/coveo/ui-kit/pull/9088) [`af6bdf7`](https://github.com/coveo/ui-kit/commit/af6bdf7723c1d128d15b34b639fa926f73e2096a) - Facets now accept up to 50 `allowedValues` (was 25), matching the Search API. Using more than 25 values requires the Search API to accept it for your organization.

- [#9086](https://github.com/coveo/ui-kit/pull/9086) [`ba9cf9c`](https://github.com/coveo/ui-kit/commit/ba9cf9c01da8e4721647586cbab6945ca8940960) - Fix `atomic-insight-smart-snippet` so that the "Explain why" feedback modal opens after a user dislikes a snippet, including when the snippet renders already disliked, is removed along with the snippet (closing the feedback first if the modal is open), and still shows the thank-you state after the snippet is re-attached. Pressing Escape no longer closes an `atomic-modal` that is already closed, so the smart snippet feedback modals no longer log a close event on every Escape press.

- [#8987](https://github.com/coveo/ui-kit/pull/8987) [`47f0f96`](https://github.com/coveo/ui-kit/commit/47f0f969a874f7cd7850933c2387a0ece112da27) - `image-size` on `atomic-product-section-visual` now overrides the `image-size` of the product list for the products that use its template, as `image-size` on `atomic-result-section-visual` does for results. Before, the product list ignored it.

- [#9087](https://github.com/coveo/ui-kit/pull/9087) [`4a1955d`](https://github.com/coveo/ui-kit/commit/4a1955d24d171f7393d6a06aac9e50227a61b0f7) - Fixed `atomic-relevance-inspector` so it releases its bindings subscription when removed, opens again on alt+double-click after it is re-attached, and no longer throws when removed before it receives bindings.

- [#8483](https://github.com/coveo/ui-kit/pull/8483) [`d334a4b`](https://github.com/coveo/ui-kit/commit/d334a4be4b33d24e08d37b5b192aa83315ab994a) - Removing sunsetted experimental feature: commerce location facets
  
  Following the removal of commerce location facets from `@coveo/headless`, `LocationFacetValue` is removed from the internal breadcrumb value type of `atomic-commerce-breadbox`. This type is not exported from any Atomic entry point, so there is no public Atomic API change and no change in behavior.

- [#9103](https://github.com/coveo/ui-kit/pull/9103) [`3dd6d34`](https://github.com/coveo/ui-kit/commit/3dd6d348b8ad0c1de3ab6518ccb24123181753ce) - Fix `atomic-smart-snippet` so that its "Explain why" feedback modal is removed along with the snippet and put back, with the thank-you state still working, when the snippet is re-attached. Removing the snippet while the feedback modal is open now closes the feedback workflow, which clears the `atomic-modal-opened` class from the page. A snippet that renders while the answer is already disliked now opens the feedback modal when a user clicks "Explain why".
- Updated dependencies [[`1de3ea5`](https://github.com/coveo/ui-kit/commit/1de3ea5428b33aaafe50f7b1e304e1f9319292f6), [`91ae6ef`](https://github.com/coveo/ui-kit/commit/91ae6efefe8e770932a8b69fa6fc9280c23e6a99), [`685012b`](https://github.com/coveo/ui-kit/commit/685012baad423ce18217fbadc642283314c7d4b7), [`ca1fe4b`](https://github.com/coveo/ui-kit/commit/ca1fe4b847fa4218e3687efc1ac9edd9648289b1), [`af6bdf7`](https://github.com/coveo/ui-kit/commit/af6bdf7723c1d128d15b34b639fa926f73e2096a), [`d15c508`](https://github.com/coveo/ui-kit/commit/d15c5088298a6e1555851d912d561d9adb5afcb8), [`d6c0252`](https://github.com/coveo/ui-kit/commit/d6c02526763dcc3f766b40670c6038ad136fb7cd), [`d334a4b`](https://github.com/coveo/ui-kit/commit/d334a4be4b33d24e08d37b5b192aa83315ab994a), [`883b598`](https://github.com/coveo/ui-kit/commit/883b598ebf4fddb9e6b0506b8f88261576e17c62), [`2df76b7`](https://github.com/coveo/ui-kit/commit/2df76b78414dd09b2d183f6984b60ae474c14403), [`4cec1cc`](https://github.com/coveo/ui-kit/commit/4cec1ccc2d764829899a13754c6eade9b2f64b26), [`aa09802`](https://github.com/coveo/ui-kit/commit/aa09802b7d02be159c28231d3c94aed863e68f2d), [`c7a446a`](https://github.com/coveo/ui-kit/commit/c7a446abcb67553e1200c2043f620a03c18c8746), [`138eca7`](https://github.com/coveo/ui-kit/commit/138eca753b29e98c36effe77e274b880381f3031), [`b026655`](https://github.com/coveo/ui-kit/commit/b026655a036537eb71ba1d25b546a6923b3e47bc), [`3c850c7`](https://github.com/coveo/ui-kit/commit/3c850c7387bdae33e9a332b22103842be3b1f6fa), [`02514bb`](https://github.com/coveo/ui-kit/commit/02514bb55ae943a7b648d4adb768a9d6bccf3cf6), [`e0ff680`](https://github.com/coveo/ui-kit/commit/e0ff680f7079713bf91b8ce0b3f6328a80c22c13), [`b50ca02`](https://github.com/coveo/ui-kit/commit/b50ca02cf4d77e08207aec10a57d1655e210b42e), [`987a91c`](https://github.com/coveo/ui-kit/commit/987a91c03b37cf78954ce957cb51364c8783099a), [`b50ca02`](https://github.com/coveo/ui-kit/commit/b50ca02cf4d77e08207aec10a57d1655e210b42e), [`f2e9c0a`](https://github.com/coveo/ui-kit/commit/f2e9c0afcdf121fdb3ecf72be7cc575e3cd2ce53), [`51082a0`](https://github.com/coveo/ui-kit/commit/51082a0f4df6f187872743529e7c7d6eb57fb758), [`72a1fec`](https://github.com/coveo/ui-kit/commit/72a1fecdd3fc3394e6452ddfc0f04c80ba9431f1), [`a5648ad`](https://github.com/coveo/ui-kit/commit/a5648ad6113759e46c697f305405dba007eeb1a2), [`bdf7784`](https://github.com/coveo/ui-kit/commit/bdf778431f7c678219304a63b2bda8f4991dbee8), [`50c4560`](https://github.com/coveo/ui-kit/commit/50c4560969adfd792172775421762bd2a872ff15)]:
  - @coveo/headless@3.60.0
  - @coveo/atomic-legacy@0.1.12

## 3.66.0

### Minor Changes

- [#8920](https://github.com/coveo/ui-kit/pull/8920) [`3973cbd`](https://github.com/coveo/ui-kit/commit/3973cbd98acae04af6d8d4038d8f8a194f0f41a2) - Add the `disable-analytics` attribute to `atomic-search-interface`, `atomic-commerce-interface`, `atomic-commerce-recommendation-interface`, `atomic-insight-interface`, and `atomic-recs-interface`. It follows the HTML boolean attribute rules: it defaults to `false`, and setting it has the same effect as `analytics="false"`. The `analytics` attribute is deprecated and will be removed in the next major version of Atomic (v4): replace `analytics="false"` with `disable-analytics`, or set the `disableAnalytics` property to `true` instead of setting `analytics` to `false`. Until then, analytics are off when either attribute turns them off.

### Patch Changes

- [#8871](https://github.com/coveo/ui-kit/pull/8871) [`ee36a80`](https://github.com/coveo/ui-kit/commit/ee36a80e1f23ab33d14fb15efece9e4f7748cc0b) - The accessible name of the facet clear button now contains its visible text in every locale, so it meets WCAG 2.5.3 Label in Name. The `clear-filters-for-facet` i18n key changed in several locales; in English, the singular form now reads "Clear filter for the {{label}} facet" instead of "Clear {{count}} filter for the {{label}} facet". The clear button of a category facet's selected value uses the same key.

- [#8940](https://github.com/coveo/ui-kit/pull/8940) [`7e0277b`](https://github.com/coveo/ui-kit/commit/7e0277bd85f9c96d8fa7a6717f4b5eb9c99d8b7b) - Respect `disable-analytics` and `analytics="false"` on `atomic-recs-interface` when the options passed to `initialize()` include an `analytics` configuration, such as a `trackingId`. That configuration used to replace the one the interface builds, so analytics stayed on and events lost the Atomic version; it is now merged into it, as in the other interfaces.

- Updated dependencies [[`2472f58`](https://github.com/coveo/ui-kit/commit/2472f5888fcf47b0055b59a69a09bdb310fbb22f), [`aea49cd`](https://github.com/coveo/ui-kit/commit/aea49cdaef393bf7d6d7b4b519fff9e6f0c23730), [`e7a84e1`](https://github.com/coveo/ui-kit/commit/e7a84e1272991e411bff60adb003a4a0b3ba9efb), [`0fc1e71`](https://github.com/coveo/ui-kit/commit/0fc1e714a1dc481bf3b3963f994015bf068ca6de), [`ecdf14b`](https://github.com/coveo/ui-kit/commit/ecdf14b11720a71736a0393fd06024d6c96d2b20), [`95d6e97`](https://github.com/coveo/ui-kit/commit/95d6e97e9c6b471425ad1a6b82fd0eea5547b8f9), [`a925e7f`](https://github.com/coveo/ui-kit/commit/a925e7f253283cd88734c6d045bf27c2dcecf769), [`350dd35`](https://github.com/coveo/ui-kit/commit/350dd35c0b5678edcae305058bc9a86cadfc10f6)]:
  - @coveo/headless@3.59.0
  - @coveo/atomic-legacy@0.1.11

## 3.65.1

### Patch Changes

- [#8819](https://github.com/coveo/ui-kit/pull/8819) [`7793aa1`](https://github.com/coveo/ui-kit/commit/7793aa1b669cdd3dd1e73bdfd7c0aa5c00939b6f) - In `atomic-generated-answer` and `atomic-insight-generated-answer`, the title is now "AI-generated answer" and the default disclaimer now reads "AI-generated content may contain errors. Verify important information." The screen reader announcement made when an answer finishes generating, including each follow-up answer, now starts with "AI-generated answer:" instead of "Generated answer:", and ends with the disclaimer. The visible disclaimer is now a `<small>` element, and the answer region references it with `aria-describedby`. The announced disclaimer comes from the new `generated-answer-disclaimer-announcement` i18n key, so it can be overridden separately from the visible `generated-answer-disclaimer` text.

  These changes support the transparency obligations for AI-generated content in [Article 50 of the EU AI Act (Regulation (EU) 2024/1689)](https://eur-lex.europa.eu/eli/reg/2024/1689/oj).

## 3.65.0

### Minor Changes

- [#8570](https://github.com/coveo/ui-kit/pull/8570) [`82fb20a`](https://github.com/coveo/ui-kit/commit/82fb20a7d4791eee9ff6ad777ef983944f60e977) - Add the `clear-recent-button-position` property to `atomic-search-box` and `atomic-commerce-search-box`. It defaults to `top`, which keeps the current behavior, but `bottom` will become the default in the next major version of Atomic (v4). When it is set to `bottom`, the "Recent searches" title above the recent queries is no longer a suggestion, and a "Clear recent searches" button is rendered at the bottom of the suggestions, next to "See all results" when instant results are displayed. The Down arrow key goes straight to the first suggestion, the button is reached with the Tab key, and pressing Escape on it closes the suggestions. The button can be styled with the new `recent-query-clear-button` part.

### Patch Changes

- [#8600](https://github.com/coveo/ui-kit/pull/8600) [`3a8212f`](https://github.com/coveo/ui-kit/commit/3a8212f171173452b75851690ee0d75e0e86b241) - Make each Atomic element import the elements it renders, so that importing a single element (rather than the whole `@coveo/atomic` barrel or the lazy loader) no longer leaves `atomic-icon`, `atomic-focus-trap`, `atomic-result-link`, `atomic-result`, `atomic-product-section-name`, `atomic-product-section-visual` or `atomic-generated-answer-inline-link` unregistered.

  When a modal is closed and no `source` element was provided, focus now returns to the element that had focus when the modal opened (e.g., in `atomic-generated-answer-feedback-modal`).

- [#8792](https://github.com/coveo/ui-kit/pull/8792) [`c9e0875`](https://github.com/coveo/ui-kit/commit/c9e0875715d98a283b19d43f702d3cb7f2dffb6b) - In `atomic-search-box` and `atomic-commerce-search-box`, pressing Enter now runs a search after a suggestion was highlighted with the arrow keys and the suggestions were closed, for example with Escape. Before, Enter did nothing until the text in the search box was changed.

- [#8793](https://github.com/coveo/ui-kit/pull/8793) [`d044d55`](https://github.com/coveo/ui-kit/commit/d044d557a63a5083502e77f1394c1d0b0cc9a4d1) - In `atomic-search-box` and `atomic-commerce-search-box`, pressing Enter after moving to the other suggestion panel with ArrowLeft or ArrowRight now selects the highlighted suggestion instead of running a search. Pressing Enter after pasting text with the mouse while a suggestion was highlighted now runs a search instead of doing nothing.

- Updated dependencies [[`8a12041`](https://github.com/coveo/ui-kit/commit/8a12041619d0ebbabfc9f017a7e959291d5911a1)]:
  - @coveo/headless@3.58.1
  - @coveo/atomic-legacy@0.1.10

## 3.64.1

### Patch Changes

- [#8621](https://github.com/coveo/ui-kit/pull/8621) [`7f23cd5`](https://github.com/coveo/ui-kit/commit/7f23cd57f55cf95690a79b229822b06073932cf5) - While a modal or popover is open, the content its focus trap hides from assistive technologies is now also made `inert`, so it can no longer receive focus.

- [#8402](https://github.com/coveo/ui-kit/pull/8402) [`f44a1be`](https://github.com/coveo/ui-kit/commit/f44a1be8e5c1f48aa035cc1c0dd71bb016be5bfd) - Fix `atomic-facet-manager` not sorting facets wrapped in an `atomic-popover` with the Dynamic Navigation Experience. The popover now moves along with its facet and, because a popover always displays its facet expanded, such a facet is never collapsed. In `atomic-search-layout`, popovers inside a facet manager in the `horizontal-facets` section keep the layout of direct-child popovers: a single row on desktop, hidden on mobile.

## 3.64.0

### Minor Changes

- [#8632](https://github.com/coveo/ui-kit/pull/8632) [`c9eaa17`](https://github.com/coveo/ui-kit/commit/c9eaa17313f48c9141a8a9779fee718908f93694) - Add the `if-defined` and `if-not-defined` attributes to `atomic-result-template`, `atomic-result-children-template` and `atomic-product-template`, and restore them on `atomic-recs-result-template` and `atomic-insight-result-template`, which have ignored them since moving to Lit. A template can now apply only to items that have, or lack, specific fields (for example, `<atomic-result-template if-defined="author">`), and `atomic-insight-result-children-template` evaluates these attributes the same way without adding them to its `conditions` property.

### Patch Changes

- [#8681](https://github.com/coveo/ui-kit/pull/8681) [`963cf29`](https://github.com/coveo/ui-kit/commit/963cf291ccafe2540f84cc7517bc913b9f729534) - Load the dayjs locales from the CDN one at a time, for the page's language, instead of all 143 of them coming with the dayjs chunk that every page loads. Every CDN page downloads about 33 KB less, gzipped.

- [#8682](https://github.com/coveo/ui-kit/pull/8682) [`de44173`](https://github.com/coveo/ui-kit/commit/de44173b789641667316a0b61fdf950c0f7b9c7b) - Group the code that many components share in one CDN chunk instead of many small ones, so a typical search page fetches about half as many files.

- [#8685](https://github.com/coveo/ui-kit/pull/8685) [`abe2ba6`](https://github.com/coveo/ui-kit/commit/abe2ba647d91c03fafe680f899ae2c95fa9da071) - Stop the facet search announcements from keeping removed facets in memory. They now unsubscribe when their facet leaves the DOM, so the facets copied into the refine modal are released once it closes. A facet that comes back to the page, or is copied into the refine modal while a facet search shows results, no longer repeats the announcement.

- [#8650](https://github.com/coveo/ui-kit/pull/8650) [`2e5778e`](https://github.com/coveo/ui-kit/commit/2e5778e3633f8b4da495c7f00b9b692a728aa6cd) - Build the conditions of `atomic-field-condition` and `atomic-product-field-condition` with a shared helper, so every component that supports `if-defined`, `if-not-defined`, `must-match-*` and `must-not-match-*` combines them the same way. No behavior change.

- [#8670](https://github.com/coveo/ui-kit/pull/8670) [`12a1c1d`](https://github.com/coveo/ui-kit/commit/12a1c1d752525f35e257ec7463239ace5f782bbd) - Stop keeping an interface in memory after it is removed from the page, for example on a route change in a single-page application. The component initialization queue kept every interface it had seen, with its engine and everything it rendered.

- [#8701](https://github.com/coveo/ui-kit/pull/8701) [`0becccd`](https://github.com/coveo/ui-kit/commit/0becccd543fa9c6d2f1da75e0b1ffb3f2ab983d3) - Make `atomic-insight-smart-snippet` listen to the `select-source`, `begin-delayed-select-source` and `cancel-pending-select-source` events of `atomic-smart-snippet-source`, instead of setting its deprecated callback properties. Selecting the source still logs the same analytics, once.

- [#8671](https://github.com/coveo/ui-kit/pull/8671) [`8302f5e`](https://github.com/coveo/ui-kit/commit/8302f5e71b34bceb47d63a3f927d6a508fcb7681) - Load the illustrations of `atomic-query-error`, `atomic-commerce-query-error`, `atomic-insight-query-error` and `atomic-recs-error` only when an error is displayed, so pages that never display an error download about 63 KB less. The illustration for a lost connection still comes with the components, since the network may be down when it shows, and the error still displays if an illustration fails to load.

- [#8668](https://github.com/coveo/ui-kit/pull/8668) [`c402e28`](https://github.com/coveo/ui-kit/commit/c402e28ed0a1698c051687fbcaad359136d950a1) - Stop embedding a second copy of the global Tailwind stylesheet in `atomic-search-box`, `atomic-commerce-search-box` and `atomic-insight-result-children`. Each of them is about 46 KB smaller, and the page has one less large stylesheet to parse for each of them.

- [#8667](https://github.com/coveo/ui-kit/pull/8667) [`0e14b23`](https://github.com/coveo/ui-kit/commit/0e14b23c4f2bde3ac65b09ebbd7860de6d529c44) - Parse the global Tailwind stylesheet once per page instead of once per component type. Every component now adopts the same `CSSStyleSheet`, which saves about 0.2 MB of memory and 0.4 ms of style parsing for each component type on the page. When a layout sets `mobile-breakpoint`, the components that follow it adopt their own copy with that breakpoint, so the other components keep theirs as before.

- [#8696](https://github.com/coveo/ui-kit/pull/8696) [`5cfce3d`](https://github.com/coveo/ui-kit/commit/5cfce3dc91eb9ccd7c1e1886c692ffda494bd403) - Fix the event names in the documentation of `atomic-smart-snippet-source`. The deprecation notices of its `onSelectSource`, `onBeginDelayedSelectSource` and `onCancelPendingSelectSource` callbacks now point to the `select-source`, `begin-delayed-select-source` and `cancel-pending-select-source` events that it dispatches, and the cancel event is no longer documented as `cancel-delayed-select-source`.

- [#8684](https://github.com/coveo/ui-kit/pull/8684) [`6cb90bb`](https://github.com/coveo/ui-kit/commit/6cb90bb9fb2923ae6149897cee7279b89ae9fe3d) - Unsubscribe components from their Headless controller when they leave the DOM, and subscribe them again if they come back. Before, a removed component stayed subscribed and kept re-rendering for the rest of the session.

- Updated dependencies [[`5d3b308`](https://github.com/coveo/ui-kit/commit/5d3b308072ac7b92324e50acb68e34088ce05f18), [`8af7566`](https://github.com/coveo/ui-kit/commit/8af7566cac333724f18d96d4a7d27ac09f415d5f), [`a873e42`](https://github.com/coveo/ui-kit/commit/a873e42c94519da6e7545b4f63b8c1973b30b2ec), [`0a95379`](https://github.com/coveo/ui-kit/commit/0a953790155e0411965e315e6232d1a46e8e5084), [`480c745`](https://github.com/coveo/ui-kit/commit/480c745440f52308eaf97f139d0220939d809525), [`a292905`](https://github.com/coveo/ui-kit/commit/a2929053c49aa386ad4a2b0a8399ea1796bfefe8), [`2f1cde8`](https://github.com/coveo/ui-kit/commit/2f1cde8075b46addfa1d9ae4489227022829920f)]:
  - @coveo/headless@3.58.0
  - @coveo/atomic-legacy@0.1.9

## 3.63.0

### Minor Changes

- [#8595](https://github.com/coveo/ui-kit/pull/8595) [`e9e18a0`](https://github.com/coveo/ui-kit/commit/e9e18a058514f4d4fb91838a4a82ff507026ad0c) - Add a `localize-with-country` property to `atomic-commerce-interface` and `atomic-commerce-recommendation-interface`. When set, the interface localizes with the country of the commerce context as well as its language, for example `fr-CA` rather than `fr`, so number, currency, and date formatting follow the country: with `en` and `CA`, a CAD price renders as `$1,000.10` rather than `CA$1,000.10`.

- [#8566](https://github.com/coveo/ui-kit/pull/8566) [`289a799`](https://github.com/coveo/ui-kit/commit/289a7999ef3b6e80d414a7a420147b041d8b127b) - Support dayjs [localized formats](https://day.js.org/docs/en/display/format#localized-formats) such as `L`, `LL`, and `LLL` in `atomic-result-date`. They follow the interface `language`, so with `language="en-CA"`, `format="L"` renders `2026-09-30` where `en-US` renders `09/30/2026`. An unescaped `L`, `l`, or `LT` in a custom `format` is now read as a localized format, so wrap literal text in `[]`. Interfaces now also wait for the date locale of their `language` before rendering, so dates no longer render in the previous locale after a language change.

### Patch Changes

- [#8573](https://github.com/coveo/ui-kit/pull/8573) [`0a0513b`](https://github.com/coveo/ui-kit/commit/0a0513b18af91573e512c21f83080f6f9bb4238f) - Fix `atomic-result-date` with `relative-time` for dates 2 to 6 days ahead, which rendered a garbled "next week" label in 15 languages, such as `Näc81te Woc8e` in German. Like in English and French, they now render the weekday, such as `Freitag`.

- [#8592](https://github.com/coveo/ui-kit/pull/8592) [`f2da474`](https://github.com/coveo/ui-kit/commit/f2da474307e14aa3637f2eeb9f2f4178f7558dcb) - Fix `atomic-result-date` when the interface `language` has a region. With `relative-time`, a regional language such as `fr-CA` or `pt-BR` rendered English labels such as `Today at 9:32 AM` and ignored `format`. A lowercase region such as `fr-ca`, or a locale with a script such as `zh-Hant-TW`, now also loads its regional date locale instead of falling back to the language.

- [#8597](https://github.com/coveo/ui-kit/pull/8597) [`fd8290e`](https://github.com/coveo/ui-kit/commit/fd8290ec41cde88dab9fae4207c62fc37946cdf3) - Load Atomic's regional translations again when the interface `language` has a region, as before 3.61.0: `es-ES`, `pt-BR`, `zh-CN`, and `zh-TW` interfaces no longer fall back to the `es`, `pt`, and `zh` strings. Register customizations for a regional interface under its regional code (for example `pt-BR`), because it takes precedence over the base language. Facet search now also resolves field captions through the same language fallbacks as the displayed captions, so captions registered under `en` apply to an `en-CA` interface.

- [#8567](https://github.com/coveo/ui-kit/pull/8567) [`d7e02f0`](https://github.com/coveo/ui-kit/commit/d7e02f0c6470e8c9997a36a22fe3524cb3410ba4) - Keep `atomic-pager`, `atomic-commerce-pager` and `atomic-insight-pager` on a single row on narrow viewports by showing fewer page buttons when they don't fit. Move the choices of `atomic-results-per-page` and `atomic-commerce-products-per-page` below their label when they don't fit on one line.

- Updated dependencies [[`ef62433`](https://github.com/coveo/ui-kit/commit/ef62433af99d60c4aac4edf94c273ceba9108e96)]:
  - @coveo/headless@3.57.3
  - @coveo/atomic-legacy@0.1.8

## 3.62.0

### Minor Changes

- [#8552](https://github.com/coveo/ui-kit/pull/8552) [`8f80c6c`](https://github.com/coveo/ui-kit/commit/8f80c6cf0cea42e6a3c7c2d6601c6d70d68f7948) - Stop category facets from clearing every filter when the selected value is clicked. In `atomic-category-facet` and `atomic-commerce-category-facet`, the deepest selected value is no longer interactive: it shows which filter is applied instead of acting as a button that discarded the whole path. The applied value is now also displayed as a pill next to a `Clear` button, which is what removes the filter.

  The `active-parent` part is now rendered on a non-interactive `span` instead of a `button`. Custom styles or scripts that targeted it as a button (e.g., hover or focus styles, or programmatic clicks) need to be updated. New parts are available to style the pill: `selected-value`, `selected-value-pill`, `selected-value-clear-button` and `selected-value-clear-button-icon`.

### Patch Changes

- Updated dependencies []:
  - @coveo/headless@3.57.2
  - @coveo/atomic-legacy@0.1.7

## 3.61.5

### Patch Changes

- [#8507](https://github.com/coveo/ui-kit/pull/8507) [`bd72c3d`](https://github.com/coveo/ui-kit/commit/bd72c3da937e89ff56e48bd372e4def491df647c) - Announce conversational generated answers to screen readers. Each follow-up answer now reports its own generating, completed, error, and cannot-answer state through the ARIA live regions, instead of only the first answer of the conversation being announced.

- [#8508](https://github.com/coveo/ui-kit/pull/8508) [`1e3bb2c`](https://github.com/coveo/ui-kit/commit/1e3bb2cf9cc872ea6048a00a1f0afd98d89c3868) - Expose headings inside a generated answer to assistive technology. Markdown headings now carry `role="heading"` and `aria-level`, so screen reader users can navigate an answer by heading. The `part` attributes and the rendered DOM structure are unchanged.

- [#8509](https://github.com/coveo/ui-kit/pull/8509) [`979d6e7`](https://github.com/coveo/ui-kit/commit/979d6e7d283375aadf74cfb01cb21381da6cf031) - Improve keyboard and assistive technology access in the generated answer. The conversation scroll container is now keyboard focusable, the show more/less button references the content it controls, the thread item disclosure button points at the element that is actually hidden, and decorative timeline graphics are no longer exposed to screen readers.

- [#8510](https://github.com/coveo/ui-kit/pull/8510) [`e06bfe4`](https://github.com/coveo/ui-kit/commit/e06bfe46fdc76de9a3ae52ece377d1d21ff4ecd5) - Expose generated answer streaming and copy state to assistive technology. The answer container now reports `aria-busy` while streaming, copy success and failure are announced through a live region, and the like, dislike, and copy buttons carry explicit accessible names instead of relying on `title` alone.

- Updated dependencies [[`cf041b2`](https://github.com/coveo/ui-kit/commit/cf041b24270e676226781613a705d98042b4d728), [`3c4e3d2`](https://github.com/coveo/ui-kit/commit/3c4e3d2567eb327d3a79caf2e10b915a5a2a6a46)]:
  - @coveo/headless@3.57.1
  - @coveo/atomic-legacy@0.1.6

## 3.61.4

### Patch Changes

- [#8517](https://github.com/coveo/ui-kit/pull/8517) [`333623e`](https://github.com/coveo/ui-kit/commit/333623e941868ef7b220f2d32efab8113aa4b369) - Surface a console error in the autoloader when a component fails to register (e.g. a lazy-loaded chunk blocked by a network error, CDN issue, content security policy, proxy, or ad blocker) instead of failing silently.

- [#8497](https://github.com/coveo/ui-kit/pull/8497) [`0912501`](https://github.com/coveo/ui-kit/commit/0912501c34bb3fa388b87fc8d1eb4cbe6eda73b0) - Fix `atomic-sort-dropdown` to render nothing when all `atomic-sort-expression` children are filtered out by tab conditions, instead of rendering an empty `select`. The misconfiguration case (no `atomic-sort-expression` children at all) still renders an `atomic-error` and logs the error.

- Updated dependencies [[`3ed8932`](https://github.com/coveo/ui-kit/commit/3ed89324378ac78465eccd7c377dc304e5fd8dcf), [`a01e1f3`](https://github.com/coveo/ui-kit/commit/a01e1f3e38255bbc42ebaf0604977f5576d6bb74), [`9e88f88`](https://github.com/coveo/ui-kit/commit/9e88f885cf4f126f405d4248073544cedbd0f404), [`c3d3669`](https://github.com/coveo/ui-kit/commit/c3d36693a342c9467b4e65e3f1773b894821f7a8)]:
  - @coveo/headless@3.57.0
  - @coveo/atomic-legacy@0.1.5

## 3.61.3

### Patch Changes

- [#8474](https://github.com/coveo/ui-kit/pull/8474) [`ac815e3`](https://github.com/coveo/ui-kit/commit/ac815e3d8f89abfcc01b82ffb4377cf805cdbcd7) - Preserve the authored position of dependent facets when they become visible in the mobile refine modal.

- Updated dependencies [[`818bdf0`](https://github.com/coveo/ui-kit/commit/818bdf001edfdafa887ea49c0880f3cb2ce7e9ce), [`01434bc`](https://github.com/coveo/ui-kit/commit/01434bcbd3ee4e6545fa874bb0f0f5e4d0b46ef8), [`e8c6ee4`](https://github.com/coveo/ui-kit/commit/e8c6ee4a5080953a2497664acf807dcf02102620), [`fa2e9de`](https://github.com/coveo/ui-kit/commit/fa2e9de00d868bb4c10215fffcfa09c4acf7d2af)]:
  - @coveo/headless@3.56.0
  - @coveo/atomic-legacy@0.1.4

## 3.61.2

### Patch Changes

- [#8149](https://github.com/coveo/ui-kit/pull/8149) [`4e0bb15`](https://github.com/coveo/ui-kit/commit/4e0bb15910eb64175a65d1548b51882e164487f6) - Removed the legacy result template-system stylesheet and migrated the Insight, Recommendation, and result placeholder components to the sanitized template system. Result sections now receive their layout classes consistently across every interface, so per-section styling is applied by the shared result-section components instead of the removed monolithic stylesheet.

- Updated dependencies [[`463927f`](https://github.com/coveo/ui-kit/commit/463927fd7fe3b41ed55879a0643267d0b2008595)]:
  - @coveo/headless@3.55.4
  - @coveo/atomic-legacy@0.1.3

## 3.61.1

### Patch Changes

- [#8335](https://github.com/coveo/ui-kit/pull/8335) [`94b9ec1`](https://github.com/coveo/ui-kit/commit/94b9ec1098673f370c9e1de1a702ce4119b6cf1b) - Remove a stale `sourceMappingURL` comment from the autoloader source.

  `src/autoloader/index.ts` ended with `//# sourceMappingURL=index.js.map`, a fragment of compiled
  output pasted into the file when the Lit migration was scaffolded. No source map is emitted for that
  module, so the reference never resolved. Production bundles are unaffected — the comment is stripped
  during the build — but any tool that consumes Atomic source directly, such as Storybook or the
  playground, logged a source map read error for the module on every dev server start.

- [#8389](https://github.com/coveo/ui-kit/pull/8389) [`f766993`](https://github.com/coveo/ui-kit/commit/f766993c34faa3ea4df05750de50b567f8995f9e) - Preserve existing commerce product cards when loading more products.

- [#8259](https://github.com/coveo/ui-kit/pull/8259) [`1c0e996`](https://github.com/coveo/ui-kit/commit/1c0e9965842f9bc9124de0cb049f6c596ce28e20) - `atomic-product-field-condition` and `atomic-field-condition` now reevaluate their conditions on every update. `atomic-product-field-condition` no longer removes itself from the DOM when its conditions are not met, and `atomic-field-condition` no longer stays hidden once its conditions become true. Both toggle their `hidden` state instead.

- [#8373](https://github.com/coveo/ui-kit/pull/8373) [`16404f8`](https://github.com/coveo/ui-kit/commit/16404f85bf54eeaaf748ac31103823fcf14f9610) - Wait for Quick View iframe content to load before rendering keyword highlights.

- Updated dependencies [[`b48aa94`](https://github.com/coveo/ui-kit/commit/b48aa94f676580bf1530c5455c296e25fe4b252f), [`2901b89`](https://github.com/coveo/ui-kit/commit/2901b893b763b9636a9be2639346663e929ca09d)]:
  - @coveo/headless@3.55.3
  - @coveo/atomic-legacy@0.1.2

## 3.61.0

### Minor Changes

- [#8278](https://github.com/coveo/ui-kit/pull/8278) [`ef34fce`](https://github.com/coveo/ui-kit/commit/ef34fcea1d61408d69883b536fa92c4e21d08e86) - Improve focus scrolling after Atomic content updates and move focus to the first newly added facet value after **Show more**.

### Patch Changes

- [#8286](https://github.com/coveo/ui-kit/pull/8286) [`8f8c377`](https://github.com/coveo/ui-kit/commit/8f8c37704f4a41ff2eeef24f52f6f5e80e1b4d11) - Fix `must-match-*`, `must-not-match-*` and `depends-on-*` attributes being ignored when a component
  is created in JavaScript rather than written in HTML.

  These attributes were only read in the constructor, before `setAttribute` had been called. On result
  templates the conditions were dropped, so every template matched every result and a catch-all won.
  They are now read again once the element is connected.

- [#8267](https://github.com/coveo/ui-kit/pull/8267) [`ed1bb10`](https://github.com/coveo/ui-kit/commit/ed1bb108620ab1a055d5dd3b9f1a80ebae1a9137) - Stop Atomic's own translations from overwriting strings already registered by the consumer.

  Atomic loads its translations asynchronously through `i18next-http-backend`. When that load was
  driven by i18next's backend connector during `init`, the connector stored the result with a shallow
  merge in which the incoming data wins, silently discarding any string an application had already
  registered on the interface's i18next instance — for example a customized `load-all-results` label.

  Atomic now loads those resources itself with `deep: true, overwrite: false`, the same
  non-destructive semantics the language-change path already used, so its strings act as defaults and
  consumer customizations win regardless of ordering.

## 3.60.7

### Patch Changes

- Updated dependencies [[`3d91eec`](https://github.com/coveo/ui-kit/commit/3d91eecae945b274ef9a3b8f9d714fabd05e9970)]:
  - @coveo/headless@3.55.2
  - @coveo/atomic-legacy@0.1.1

## 3.60.6

### Patch Changes

- Updated dependencies [[`7373b67`](https://github.com/coveo/ui-kit/commit/7373b67f8f2747021e718525c1501c0804e07dfd)]:
  - @coveo/atomic-legacy@0.1.0
  - @coveo/headless@3.55.1

## 3.60.5

### Patch Changes

- [#8178](https://github.com/coveo/ui-kit/pull/8178) [`64e9884`](https://github.com/coveo/ui-kit/commit/64e988411fce135d72a529d3569cd0657c75a1e8) - Hide the decorative table loading placeholder from assistive technologies. The skeleton `atomic-result-table-placeholder` was exposed as an unlabeled `table` role, so screen readers announced an empty table during loading. It is now marked `aria-hidden`, leaving the actual results/products table as the only exposed table.

- [#8125](https://github.com/coveo/ui-kit/pull/8125) [`48407c4`](https://github.com/coveo/ui-kit/commit/48407c44a7859ff42bf4195d4a65d495aa54565e) - Optimized validation schema declarations in Lit components by declaring Bueno schemas as private static readonly class properties, reducing memory allocation when multiple instances of the same component are present on a page.

- [#8162](https://github.com/coveo/ui-kit/pull/8162) [`7ac71d6`](https://github.com/coveo/ui-kit/commit/7ac71d6f001239eaed0829048a5d6780b1484e21) - Prevent citation text overflow by breaking long words.

- Updated dependencies [[`7fd1533`](https://github.com/coveo/ui-kit/commit/7fd15334c494ef03d11016fbf673d97cd9108e8e)]:
  - @coveo/headless@3.55.0
  - @coveo/atomic-legacy@0.0.27

## 3.60.4

### Patch Changes

- [#8130](https://github.com/coveo/ui-kit/pull/8130) [`eef0070`](https://github.com/coveo/ui-kit/commit/eef007037b673884705545272de5abe3a13c0aaf) - Fixed a Safari rendering bug where smooth scrolling during page navigation could cause stale visual layers (white rectangles or previous-page content) to appear over search results. `scrollToTop()` no longer forces `behavior: 'smooth'`, instead deferring to the CSS `scroll-behavior` property on the scroll container (which defaults to instant). Users who want smooth scrolling can opt in via CSS.

- Updated dependencies [[`e463261`](https://github.com/coveo/ui-kit/commit/e463261abb4edb95a009cf416c484f09af0e010f), [`1dcb32f`](https://github.com/coveo/ui-kit/commit/1dcb32f02bc848b115a6016a083242cce9200cb2)]:
  - @coveo/headless@3.54.0
  - @coveo/atomic-legacy@0.0.26

## 3.60.3

### Patch Changes

- Updated dependencies [[`42f1e58`](https://github.com/coveo/ui-kit/commit/42f1e58bfbb5aeeee832d7da07b3bc77ededeff7), [`51e15d1`](https://github.com/coveo/ui-kit/commit/51e15d1435d7435a0701754d9e418d6d87d376c3)]:
  - @coveo/headless@3.53.2
  - @coveo/atomic-legacy@0.0.25

## 3.60.2

### Patch Changes

- [#8005](https://github.com/coveo/ui-kit/pull/8005) [`fe52658`](https://github.com/coveo/ui-kit/commit/fe5265887c0c26cf3ea3699a6560a729899d3c2a) - Announce when a generated answer cannot be produced.

- [#7997](https://github.com/coveo/ui-kit/pull/7997) [`0dd5704`](https://github.com/coveo/ui-kit/commit/0dd57045f21029ff175ff787637c98b9e5572bba) - Fixed thread component displaying gaps in the timeline when the questions are on multiple lines.

- [#7987](https://github.com/coveo/ui-kit/pull/7987) [`3273fe6`](https://github.com/coveo/ui-kit/commit/3273fe6a761f62ebddcc6794e9a76aaeca765ca9) - Fixed the low contrast between question title and the background color in the answer thread.

- [#8021](https://github.com/coveo/ui-kit/pull/8021) [`7325c0b`](https://github.com/coveo/ui-kit/commit/7325c0b771104e25c1b69143ff2d07a52f3befa1) - Fix Conversation ID and copy button alignment on mobile in the generated answer debug header by allowing the conversation ID text to wrap on narrow viewports, keeping the copy button within the card.

- [#7979](https://github.com/coveo/ui-kit/pull/7979) [`deac16e`](https://github.com/coveo/ui-kit/commit/deac16e906be7eeaf9d92360972d8ed7d52f1a82) - Fix two generated answer accessibility issues:
  - Strip markdown syntax from the aria-live announcement so screen readers read clean prose instead of raw markdown characters (e.g. `##`, `**`, `` ` ``).
  - Announce error states (e.g. "Answer could not be generated") assertively so the message is not skipped when a screen reader is already announcing "Generating answer".

## 3.60.1

### Patch Changes

- [#7911](https://github.com/coveo/ui-kit/pull/7911) [`6bd6624`](https://github.com/coveo/ui-kit/commit/6bd662476610fbe9815919551b6c40d2b0060c52) - Fix `atomic-generated-answer` not respecting `tabs-included`/`tabs-excluded` when generating answers. The component no longer sends answer-generation queries when it is hidden on the current tab, including on the initial load. The Answer API and Agent API generation paths now honor the generated answer `isEnabled` state, and `buildGeneratedAnswer`'s `initialState.isEnabled` is now applied.

- [#7966](https://github.com/coveo/ui-kit/pull/7966) [`67f493a`](https://github.com/coveo/ui-kit/commit/67f493ac422cbeb8b5d93e4cd42f65813b0fa6d3) - Fixed a visual glitch where the "See all results"/"See all products" button in
  the search suggestions showed a white box behind its label when hovered.

- [#7943](https://github.com/coveo/ui-kit/pull/7943) [`3ff284d`](https://github.com/coveo/ui-kit/commit/3ff284da1409b68425f20023ed6da45e422e8bc6) - removed the question title when a singular answer is generated

- Updated dependencies [[`6580723`](https://github.com/coveo/ui-kit/commit/65807231404d5f3357be02f91ff8dfadae694904), [`6bd6624`](https://github.com/coveo/ui-kit/commit/6bd662476610fbe9815919551b6c40d2b0060c52)]:
  - @coveo/headless@3.53.1
  - @coveo/atomic-legacy@0.0.24

## 3.60.0

### Minor Changes

- [#7855](https://github.com/coveo/ui-kit/pull/7855) [`9f61b23`](https://github.com/coveo/ui-kit/commit/9f61b23e2051ea4406e027eb638e3f0d2ffc2e50) - Display generated search queries in the agent stream of thought component

### Patch Changes

- [#7879](https://github.com/coveo/ui-kit/pull/7879) [`8b2ca19`](https://github.com/coveo/ui-kit/commit/8b2ca19531d3de43cf1959b21108e0775ca524c4) - A11y: Announce when all results have been loaded in `atomic-load-more-results`

- [#7786](https://github.com/coveo/ui-kit/pull/7786) [`a929f0f`](https://github.com/coveo/ui-kit/commit/a929f0fcc2ee9fbe39e9e69787c2fa94c9b677f5) - The breadbox "show more" button now displays the full text "Show N more filters" instead of "+ N", ensuring the visible label matches the accessible name for WCAG 2.5.3 Label in Name compliance.

- [#7848](https://github.com/coveo/ui-kit/pull/7848) [`50525cd`](https://github.com/coveo/ui-kit/commit/50525cd01a504042899a1de10e8b1c66626096e5) - Fix a11y issue with generated answer thread item component by making it set host attribute role as list item

- [#7878](https://github.com/coveo/ui-kit/pull/7878) [`6f93012`](https://github.com/coveo/ui-kit/commit/6f93012ed47ecb73508fe90479d755bd8126f7dc) - A11y: Fix atomic-modal dialog accessible name to exclude the close button. The `aria-labelledby` target now wraps only the title slot, and close buttons moved to a new `header-actions` slot.

- [#7875](https://github.com/coveo/ui-kit/pull/7875) [`c264e5c`](https://github.com/coveo/ui-kit/commit/c264e5c44d04d507dc46b614d3f9cd1efc053a3b) - Fixed keyboard focus being lost after clicking "Load more" in both `atomic-load-more-results` and `atomic-commerce-load-more-products`. Focus now correctly moves to the first newly-loaded item. The underlying issue was a timing problem in the shared `item-list-common` infrastructure where the focus target was evaluated before the new result element finished rendering its shadow DOM.

- [#7876](https://github.com/coveo/ui-kit/pull/7876) [`279b2ac`](https://github.com/coveo/ui-kit/commit/279b2ac82c4d0de62e468d3a9237c9496ddaf060) - Fixed focus escaping modal dialogs by ensuring `atomic-focus-trap` always receives a valid `scope` element. When no explicit scope is provided to `atomic-modal`, it now defaults to the interface element or `document.body` instead of `undefined`.

- [#7766](https://github.com/coveo/ui-kit/pull/7766) [`f81c617`](https://github.com/coveo/ui-kit/commit/f81c617d9de48df84d3ea7ff0f8bc9106c2cb057) - Fixed incorrect ARIA roles on `atomic-pager`, `atomic-commerce-pager`, and `atomic-insight-pager`. Removed `role="toolbar"` and `role="radiogroup"` wrappers, replaced radio input page buttons with plain buttons using `aria-current="page"` on the active page. The `<nav aria-label="Pagination">` landmark and all `::part()` selectors are preserved.

- [#7871](https://github.com/coveo/ui-kit/pull/7871) [`50a5c0a`](https://github.com/coveo/ui-kit/commit/50a5c0aa676f602ac3419f03042c4fc4ad8aa8f1) - chore(SFINT-6808): create visible debug header when debug mode is enabled for agent in atomic-generated-answer
  chore(SFINT-6808): fix the check if the debug mode is enabled for search agent

- [#7891](https://github.com/coveo/ui-kit/pull/7891) [`3dddb5e`](https://github.com/coveo/ui-kit/commit/3dddb5e5d70840bc5a71b5ac62b698896ffe508c) - Addition of a 300-character limit to the atomic ask follow up input component with a live character counter

- Updated dependencies [[`50a5c0a`](https://github.com/coveo/ui-kit/commit/50a5c0aa676f602ac3419f03042c4fc4ad8aa8f1), [`87bd287`](https://github.com/coveo/ui-kit/commit/87bd2875ae3fbfc2377e10d6a95f5a8b3c68516f)]:
  - @coveo/headless@3.53.0
  - @coveo/atomic-legacy@0.0.23

## 3.59.8

### Patch Changes

- [#7769](https://github.com/coveo/ui-kit/pull/7769) [`79b8306`](https://github.com/coveo/ui-kit/commit/79b8306c985418ad6be3b771e5e1de1028001df0) - A11y: Fix atomic-tab-manager tablist aria-label

## 3.59.7

### Patch Changes

- [#7739](https://github.com/coveo/ui-kit/pull/7739) [`a86044b`](https://github.com/coveo/ui-kit/commit/a86044b2ff7bd975e599ad4545f22219507c9e3e) - Improve accessibility of `atomic-did-you-mean` to comply with WCAG 4.1.3 (Status Messages). Query corrections are now announced by assistive technologies without requiring focus.

- Updated dependencies [[`2da911b`](https://github.com/coveo/ui-kit/commit/2da911b4ef71004d9d78b73d0797f1357bad333a), [`e870314`](https://github.com/coveo/ui-kit/commit/e8703145ba2a9b6fb10b3d3e00720e5cd37d376f), [`ddaf248`](https://github.com/coveo/ui-kit/commit/ddaf2489a8899ffb97516429007a7b1f0318683d), [`b5730e5`](https://github.com/coveo/ui-kit/commit/b5730e5415e424d1926533ba08cadbeb4b137781)]:
  - @coveo/headless@3.52.0
  - @coveo/atomic-legacy@0.0.22

## 3.59.6

### Patch Changes

- [#7764](https://github.com/coveo/ui-kit/pull/7764) [`043b310`](https://github.com/coveo/ui-kit/commit/043b31022692d059ac61c8ad1cedb1db164105fd) - Removed `aria-expanded` from the expandable text "Show more" button when it is a one-way reveal (non-collapsible). The attribute is preserved when `isCollapsible` is true, since that follows the disclosure pattern.

- Updated dependencies [[`a25786a`](https://github.com/coveo/ui-kit/commit/a25786abf99c9cd1168e193bd0c6ef5b296f22e9), [`fe7ee7d`](https://github.com/coveo/ui-kit/commit/fe7ee7db35b0cb8f36f08a6e0660a43940f402aa)]:
  - @coveo/headless@3.51.5
  - @coveo/atomic-legacy@0.0.21

## 3.59.5

### Patch Changes

- [#7712](https://github.com/coveo/ui-kit/pull/7712) [`9381bed`](https://github.com/coveo/ui-kit/commit/9381bed3f7fcc4612492fc88f82a3beea255c4c0) - Added `aria-expanded` to expandable text buttons, smart snippet show more/less buttons, and the generated answer show more/less button to implement the WAI-ARIA disclosure pattern.

- [#7742](https://github.com/coveo/ui-kit/pull/7742) [`9d0beef`](https://github.com/coveo/ui-kit/commit/9d0beefbdafbd482407461d1d9bf2a3419372732) - Fixed facet search to announce its result count through an ARIA live region when a query returns no matches (WCAG 4.1.3 Status Messages). Previously the "no matches found" state was only conveyed visually and was never announced to assistive technologies, since the announcer only fired when results were found.

- [#7723](https://github.com/coveo/ui-kit/pull/7723) [`7912a7b`](https://github.com/coveo/ui-kit/commit/7912a7b849d869a48c97a185695ff52adfecb037) - Ensure atomic-numeric-facet honour conditions properly

- [#7743](https://github.com/coveo/ui-kit/pull/7743) [`1524af9`](https://github.com/coveo/ui-kit/commit/1524af93f0ae325bc17d1daf88c77fca10fad655) - Fix status-message accessibility coverage by asserting exact live-region announcement strings in result-control Storybook tests, and fix pager i18n interpolation for the `pager-page-loaded` message.

- [#7749](https://github.com/coveo/ui-kit/pull/7749) [`16cebd8`](https://github.com/coveo/ui-kit/commit/16cebd8861d71aba8e809aac672817c3bd6f0173) - Wire `HiddenStateController` to selected search components so hosts collapse when empty and no longer introduce layout gaps.

## 3.59.4

### Patch Changes

- [#7710](https://github.com/coveo/ui-kit/pull/7710) [`dc52580`](https://github.com/coveo/ui-kit/commit/dc52580d3022234395948d3982af7c9f22598d16) - Pressing Escape in the search box (search, commerce and insight) now collapses the suggestions popup deterministically, preventing a late asynchronous query-suggestion fetch from re-opening it after dismissal.

- Updated dependencies [[`9bd57e7`](https://github.com/coveo/ui-kit/commit/9bd57e7de3b5e388d52192b3f4e47009a4e7cd81)]:
  - @coveo/headless@3.51.4
  - @coveo/atomic-legacy@0.0.20

## 3.59.3

### Patch Changes

- [#7659](https://github.com/coveo/ui-kit/pull/7659) [`fa08790`](https://github.com/coveo/ui-kit/commit/fa08790a38921292579a8e0bcf6b98a6b6e81323) - Implement the WAI-ARIA Tabs APG pattern for `atomic-insight-tab` and `atomic-ipx-tab`, including host-level tab semantics and keyboard navigation in the associated tablists.

## 3.59.2

### Patch Changes

- [#7717](https://github.com/coveo/ui-kit/pull/7717) [`380ad1b`](https://github.com/coveo/ui-kit/commit/380ad1bf0a79ab7dc92077af4c959d9cfa167356) Thanks [@alexprudhomme](https://github.com/alexprudhomme)! - CDN artifacts now resolve cross-package dependencies using commit-based paths, making each artifact self-contained and independent of version pointer availability.

- Updated dependencies [[`380ad1b`](https://github.com/coveo/ui-kit/commit/380ad1bf0a79ab7dc92077af4c959d9cfa167356)]:
  - @coveo/headless@3.51.3
  - @coveo/atomic-legacy@0.0.19

## 3.59.1

### Patch Changes

- [#7680](https://github.com/coveo/ui-kit/pull/7680) [`8417d69`](https://github.com/coveo/ui-kit/commit/8417d69e8997d18a474ead04ee441c4a947d277d) Thanks [@alexprudhomme](https://github.com/alexprudhomme)! - Add WAI-ARIA Carousel pattern attributes (`role="region"`, `aria-roledescription="carousel"`, `aria-live="polite"`) to the image carousel component for screen reader accessibility.

- [#7680](https://github.com/coveo/ui-kit/pull/7680) [`8417d69`](https://github.com/coveo/ui-kit/commit/8417d69e8997d18a474ead04ee441c4a947d277d) Thanks [@alexprudhomme](https://github.com/alexprudhomme)! - Add localized accessible label to the image carousel region using the product name (e.g., "Image gallery for {productName}"). The `label` prop on `CarouselProps` is now required, ensuring all callers provide a meaningful accessible name.

- [#7656](https://github.com/coveo/ui-kit/pull/7656) [`596b13f`](https://github.com/coveo/ui-kit/commit/596b13f2e796272b3a75ce912f6b9a64c405d74f) Thanks [@y-lakhdar](https://github.com/y-lakhdar)! - Fix search tab accessibility by aligning `atomic-tab-manager` and `atomic-tab-button` with the WAI-ARIA Tabs pattern, including proper `tablist`/`tab` semantics and keyboard navigation in tab stories.

- [#7701](https://github.com/coveo/ui-kit/pull/7701) [`00a318f`](https://github.com/coveo/ui-kit/commit/00a318fb43d2160af262650aec1b15b750cb1028) Thanks [@y-lakhdar](https://github.com/y-lakhdar)! - Improve accessibility of the generated answer feedback modal to comply with WCAG 4.1.3 (Status Messages). The success confirmation and validation errors are now announced by assistive technologies without requiring focus.

- [#7677](https://github.com/coveo/ui-kit/pull/7677) [`c869b8a`](https://github.com/coveo/ui-kit/commit/c869b8ad3eb7a147e315db932afcb56e0ec857e2) Thanks [@y-lakhdar](https://github.com/y-lakhdar)! - Allow dismissing the citation popover with the Escape key (WCAG 1.4.13 Content on Hover or Focus).

- [#7681](https://github.com/coveo/ui-kit/pull/7681) [`e3dc930`](https://github.com/coveo/ui-kit/commit/e3dc93002cda27b5ffb137a6f684561764aa0b5a) Thanks [@alexprudhomme](https://github.com/alexprudhomme)! - Add accessible label (`aria-label`) to the table layout used by result list and product list in table display mode.

- Updated dependencies [[`2abc0a0`](https://github.com/coveo/ui-kit/commit/2abc0a0cf854db560cf56e9337314c3736c45d88)]:
  - @coveo/headless@3.51.2
  - @coveo/atomic-legacy@0.0.18

## 3.59.0

### Minor Changes

- [#7577](https://github.com/coveo/ui-kit/pull/7577) [`d76a4db`](https://github.com/coveo/ui-kit/commit/d76a4dbcc458cce5c08f6fb5379a47192758c488) Thanks [@alexprudhomme](https://github.com/alexprudhomme)! - Added `disable-collapse` boolean attribute to `atomic-breadbox` and `atomic-commerce-breadbox` components. When set, all breadcrumbs are always displayed in a wrapping layout instead of being collapsed into a single row with a "+ N" show more button.

### Patch Changes

- [#7674](https://github.com/coveo/ui-kit/pull/7674) [`22d5730`](https://github.com/coveo/ui-kit/commit/22d5730333b4bc9f375a02f9072114bd26a8c077) Thanks [@y-lakhdar](https://github.com/y-lakhdar)! - Added `testStatusMessageA11y` Storybook helper for WCAG 4.1.3 (Status Messages) accessibility testing.

## 3.58.1

### Patch Changes

- [#7619](https://github.com/coveo/ui-kit/pull/7619) [`91c513a`](https://github.com/coveo/ui-kit/commit/91c513afce1d7cff8b1a19ab5cdb0783580e405f) Thanks [@mmitiche](https://github.com/mmitiche)! - exportparts added to export parts from atomic-generated-answer sub-components

- [#7637](https://github.com/coveo/ui-kit/pull/7637) [`d5d4d75`](https://github.com/coveo/ui-kit/commit/d5d4d75a882074bbeb5875ed95504a30ff84df91) Thanks [@renovate-coveo](https://github.com/apps/renovate-coveo)! - Update production dependencies

- Updated dependencies [[`d5d4d75`](https://github.com/coveo/ui-kit/commit/d5d4d75a882074bbeb5875ed95504a30ff84df91), [`821d429`](https://github.com/coveo/ui-kit/commit/821d429d3cc247e387cfb3e5834ddc8b65443142)]:
  - @coveo/headless@3.51.1
  - @coveo/atomic-legacy@0.0.17

## 3.58.0

### Minor Changes

- [#7479](https://github.com/coveo/ui-kit/pull/7479) [`2d44e5f`](https://github.com/coveo/ui-kit/commit/2d44e5f3982b4996f224bce14b449af9038dae42) Thanks [@mmitiche](https://github.com/mmitiche)! - Replaced `renderAgentGenerationSteps` functional component with new `atomic-agent-stream-of-thought` custom element that displays a persistent "stream of thought" timeline during answer generation. Steps appear progressively with spinner/checkmark indicators, auto-collapse after completion, and support expand/collapse interaction.

### Patch Changes

- [#7599](https://github.com/coveo/ui-kit/pull/7599) [`86bc84d`](https://github.com/coveo/ui-kit/commit/86bc84d5509990e992df9a43dfe9c62d4d28ef44) Thanks [@alexprudhomme](https://github.com/alexprudhomme)! - Fixed the "Show More" button aria-label in `atomic-commerce-breadbox` to read "Show N more filters" instead of "Show + N more filters".

- [#7594](https://github.com/coveo/ui-kit/pull/7594) [`f4b6b14`](https://github.com/coveo/ui-kit/commit/f4b6b1490109da992ef83cb985ee3a9212580fc7) Thanks [@alexprudhomme](https://github.com/alexprudhomme)! - Fixed "Not sure" button text overlapping borders in the generated answer feedback modal on iPhone devices by adding `whitespace-nowrap` to prevent text wrapping within the radio button options.

- [#7580](https://github.com/coveo/ui-kit/pull/7580) [`d4500b8`](https://github.com/coveo/ui-kit/commit/d4500b84970534148fe4836a800b9bd5a10c89d2) Thanks [@SimonMilord](https://github.com/SimonMilord)! - Make generated answer thread items toggle when the left timeline dot or pipe area is clicked.

- [#7566](https://github.com/coveo/ui-kit/pull/7566) [`d7d03a8`](https://github.com/coveo/ui-kit/commit/d7d03a82a31c4aa00a063fd093f487973f9ba7ae) Thanks [@SimonMilord](https://github.com/SimonMilord)! - Improving followup input visibility by setting a light gray background theme variable on generated answer content when follow-ups are enabled.

- [#7573](https://github.com/coveo/ui-kit/pull/7573) [`50746b4`](https://github.com/coveo/ui-kit/commit/50746b454a187fface00bf5996a77f0bd0ec6b99) Thanks [@SimonMilord](https://github.com/SimonMilord)! - changed atomic-neutral-lighter color

- Updated dependencies [[`41fdd60`](https://github.com/coveo/ui-kit/commit/41fdd609cb0b8b0d4b821f9818189fc49f727417), [`d12be29`](https://github.com/coveo/ui-kit/commit/d12be299fa235fe6810c268f2c89be296063ee60), [`8445bf2`](https://github.com/coveo/ui-kit/commit/8445bf241db3aab5f0cd148c43ac3f4425f22cb1), [`bd4bb98`](https://github.com/coveo/ui-kit/commit/bd4bb98837c2eb0acb7f38848c0d792f8bf1efa9)]:
  - @coveo/headless@3.51.0
  - @coveo/atomic-legacy@0.0.16

## 3.57.3

### Patch Changes

- [#7532](https://github.com/coveo/ui-kit/pull/7532) [`a6c0c42`](https://github.com/coveo/ui-kit/commit/a6c0c42b33be3068ba95ef1729576d7bc4674ba3) Thanks [@renovate-coveo](https://github.com/apps/renovate-coveo)! - fix(deps): update all production dependencies j:kit-282

## 3.57.2

### Patch Changes

- [#7490](https://github.com/coveo/ui-kit/pull/7490) [`21c4042`](https://github.com/coveo/ui-kit/commit/21c40423ce461e4dd960b91f1441407905b6111c) Thanks [@renovate-coveo](https://github.com/apps/renovate-coveo)! - - Bump coveo.analytics from 2.30.54 to 2.30.55
  - Bump cssnano from 7.1.5 to 7.1.7
  - Bump dompurify from 3.4.0 to 3.4.1
  - Bump i18next-http-backend from 3.0.4 to 3.0.5

- [#7454](https://github.com/coveo/ui-kit/pull/7454) [`cc116bf`](https://github.com/coveo/ui-kit/commit/cc116bf10f4708d9636eb3e0279af57a1e43e050) Thanks [@SimonMilord](https://github.com/SimonMilord)! - Treat blank streamed original generated-answer prefixes as empty in Headless state and prevent Atomic from rendering an empty answer card.

- [#7464](https://github.com/coveo/ui-kit/pull/7464) [`925acd8`](https://github.com/coveo/ui-kit/commit/925acd8912103422c19ae02fff22972634e14a28) Thanks [@mmitiche](https://github.com/mmitiche)! - Added generated answer inline link analytics support in Headless and Atomic, including a dedicated interactive inline-link controller and Atomic markdown link tracking/styling.

- Updated dependencies [[`a191d11`](https://github.com/coveo/ui-kit/commit/a191d119ea1913c76aacb266c1345be6e4eecbe0), [`cc116bf`](https://github.com/coveo/ui-kit/commit/cc116bf10f4708d9636eb3e0279af57a1e43e050), [`925acd8`](https://github.com/coveo/ui-kit/commit/925acd8912103422c19ae02fff22972634e14a28)]:
  - @coveo/headless@3.50.1
  - @coveo/atomic-legacy@0.0.15

## 3.57.1

### Patch Changes

- Updated dependencies [[`2453994`](https://github.com/coveo/ui-kit/commit/245399483d93d17cfc0d01f2f7b9eebcf2859089), [`861d8ca`](https://github.com/coveo/ui-kit/commit/861d8cae4cb73fee10c9fd753e5874baebf539bf)]:
  - @coveo/headless@3.50.0
  - @coveo/atomic-legacy@0.0.14

## 3.57.0

### Minor Changes

- [#7367](https://github.com/coveo/ui-kit/pull/7367) [`cd25dcd`](https://github.com/coveo/ui-kit/commit/cd25dcdf679dfd5385fdf6be2036484bd8922fe6) Thanks [@mmitiche](https://github.com/mmitiche)! - Made Ask Follow-Up Question input expandable to support long questions

### Patch Changes

- [#7423](https://github.com/coveo/ui-kit/pull/7423) [`f76c16f`](https://github.com/coveo/ui-kit/commit/f76c16f6f3dcde4e83563cebaf80c067901e5b34) Thanks [@renovate-coveo](https://github.com/apps/renovate-coveo)! - Bump production dependencies

- [#7428](https://github.com/coveo/ui-kit/pull/7428) [`9cbb35d`](https://github.com/coveo/ui-kit/commit/9cbb35d5ee3722c3ce07b0bb956e7577ba8f29c3) Thanks [@alexprudhomme](https://github.com/alexprudhomme)! - Fixed a bug where clicking the clear button on an expanded multi-line search textarea would collapse it without clearing the text.

- Updated dependencies [[`f76c16f`](https://github.com/coveo/ui-kit/commit/f76c16f6f3dcde4e83563cebaf80c067901e5b34), [`bd26438`](https://github.com/coveo/ui-kit/commit/bd264389ad421e622ab3a4ac3d324bd8e1fce60a), [`2dd45bc`](https://github.com/coveo/ui-kit/commit/2dd45bcdabd1ec7683cc1f341a9ba4747671e222), [`6db3fdb`](https://github.com/coveo/ui-kit/commit/6db3fdbc9e669dd4f3d4a0f900401700d86f7505), [`39c2c10`](https://github.com/coveo/ui-kit/commit/39c2c102e585df4861a65d6b6350c5ff35774e35)]:
  - @coveo/headless@3.49.4
  - @coveo/atomic-legacy@0.0.13

## 3.56.2

### Patch Changes

- [#7174](https://github.com/coveo/ui-kit/pull/7174) [`f488b2c`](https://github.com/coveo/ui-kit/commit/f488b2c71e3b0766852923b954606b335af1b71c) Thanks [@erocheleau](https://github.com/erocheleau)! - Use Storybook `userEvent` APIs in the generated answer story interaction instead of manual DOM event dispatching.

## 3.56.1

### Patch Changes

- Updated dependencies [[`f1924b8`](https://github.com/coveo/ui-kit/commit/f1924b800f40b0ed2f857ed18323ae85585854d3)]:
  - @coveo/headless@3.49.3
  - @coveo/atomic-legacy@0.0.12

## 3.56.0

### Minor Changes

- [#7353](https://github.com/coveo/ui-kit/pull/7353) [`736cc2e`](https://github.com/coveo/ui-kit/commit/736cc2ec8e6fe91fc2fc0262167bb3db23017e85) Thanks [@louis-bompart](https://github.com/louis-bompart)! - Add caching for svg loaded by the atomic-icon component, hence reducing the # of duplicate requests, and speeding up the overall rendering.

### Patch Changes

- [#7390](https://github.com/coveo/ui-kit/pull/7390) [`7b7de89`](https://github.com/coveo/ui-kit/commit/7b7de897f4c06e35e9c87189c2bc56cc078e6291) Thanks [@SimonMilord](https://github.com/SimonMilord)! - fixed issue where using the agent api was breaking the citation anchoring

- [#7416](https://github.com/coveo/ui-kit/pull/7416) [`71326a1`](https://github.com/coveo/ui-kit/commit/71326a1db95aadc112f82f6157c9e71341923d39) Thanks [@louis-bompart](https://github.com/louis-bompart)! - In the CDN, do not bundle components in index.esm.js

- [#7426](https://github.com/coveo/ui-kit/pull/7426) [`2b0e4f1`](https://github.com/coveo/ui-kit/commit/2b0e4f110c98bacf5857a1e404270620d21c3405) Thanks [@alexprudhomme](https://github.com/alexprudhomme)! - Fix Shift+Enter in search box triggering a query. Pressing Shift+Enter now inserts a newline in the textarea without submitting the search.

- Updated dependencies [[`7b7de89`](https://github.com/coveo/ui-kit/commit/7b7de897f4c06e35e9c87189c2bc56cc078e6291)]:
  - @coveo/headless@3.49.2
  - @coveo/atomic-legacy@0.0.11

## 3.55.3

### Patch Changes

- [#7386](https://github.com/coveo/ui-kit/pull/7386) [`eb3a528`](https://github.com/coveo/ui-kit/commit/eb3a528d35f1615f66b73a33c76c9b6cd2079141) Thanks [@SimonMilord](https://github.com/SimonMilord)! - Ensure CSS default size is "standard"

## 3.55.2

### Patch Changes

- [#7352](https://github.com/coveo/ui-kit/pull/7352) [`9e73544`](https://github.com/coveo/ui-kit/commit/9e735448af0b2b6ab663089896db2451d161ac58) Thanks [@SimonMilord](https://github.com/SimonMilord)! - fixed issue where code snippets in generated answer thread items overflow beyond the viewport

- [#7383](https://github.com/coveo/ui-kit/pull/7383) [`2f13df6`](https://github.com/coveo/ui-kit/commit/2f13df69138233334a858c405f0d11b88f30881c) Thanks [@louis-bompart](https://github.com/louis-bompart)! - Restore CSS customization that was accidentally removed in `atomic-generated-answer`

- [#7369](https://github.com/coveo/ui-kit/pull/7369) [`dc20822`](https://github.com/coveo/ui-kit/commit/dc208221da799c3608b9df6a6f84eb75bfefac78) Thanks [@louis-bompart](https://github.com/louis-bompart)! - Fix a CDN-only issue introduced in v3.55.0 that caused TailwindCSS utility classes containing a period to not apply (e.g. `.p-2.5`)

- [#7368](https://github.com/coveo/ui-kit/pull/7368) [`d059be1`](https://github.com/coveo/ui-kit/commit/d059be165116a1cdc99b85f87f210fb8646bd7e4) Thanks [@louis-bompart](https://github.com/louis-bompart)! - Fix a CDN-only issue introduced in v3.55.0 where transitive component imports were wrongfully treeshaked from the CDN output.

- Updated dependencies [[`5148ad6`](https://github.com/coveo/ui-kit/commit/5148ad665cdaf50a8118a45a03a48d4dbd8b456a)]:
  - @coveo/headless@3.49.1
  - @coveo/atomic-legacy@0.0.10

## 3.55.1

- chore: tweak rsbuild to ensure import.meta.url is preserved (#7358) ([e795e68](https://github.com/coveo/ui-kit/commits/e795e68)), closes [#7358](https://github.com/coveo/ui-kit/issues/7358)
- chore: update handlebars (#7354) ([cc542d0](https://github.com/coveo/ui-kit/commits/cc542d0)), closes [#7354](https://github.com/coveo/ui-kit/issues/7354)

## 3.55.0

- chore: explictly disable chromatic snapshot for stories w/o msw (#7348) ([ff67d83](https://github.com/coveo/ui-kit/commits/ff67d83)), closes [#7348](https://github.com/coveo/ui-kit/issues/7348)
- chore: replace biome with oxlint / oxfmt (#7328) ([3b8d688](https://github.com/coveo/ui-kit/commits/3b8d688)), closes [#7328](https://github.com/coveo/ui-kit/issues/7328)
- chore(atomic): streamline build process (#7229) ([219d2a8](https://github.com/coveo/ui-kit/commits/219d2a8)), closes [#7229](https://github.com/coveo/ui-kit/issues/7229)
- test(atomic): fix flaky `atomic-result-template` e2e test for instant results (#7320) ([9675e5f](https://github.com/coveo/ui-kit/commits/9675e5f)), closes [#7320](https://github.com/coveo/ui-kit/issues/7320)
- test(atomic): stabilize flaky commerce search box query suggestions e2e test (#7339) ([5845bc8](https://github.com/coveo/ui-kit/commits/5845bc8)), closes [#7339](https://github.com/coveo/ui-kit/issues/7339)
- fix(docs): ensuring documentation pages in storybook load correctly (#7335) ([fb16850](https://github.com/coveo/ui-kit/commits/fb16850)), closes [#7335](https://github.com/coveo/ui-kit/issues/7335)
- fix(headless): like and dislike logic refactored to fix state problems (#7318) ([fc3cc73](https://github.com/coveo/ui-kit/commits/fc3cc73)), closes [#7318](https://github.com/coveo/ui-kit/issues/7318)
- feat(atomic): improved doc for atomic-generated-answer (#7308) ([9cf847a](https://github.com/coveo/ui-kit/commits/9cf847a)), closes [#7308](https://github.com/coveo/ui-kit/issues/7308)

## 3.54.0

- fix: missing cdn outputs (#7309) ([040b1b1](https://github.com/coveo/ui-kit/commits/040b1b1)), closes [#7309](https://github.com/coveo/ui-kit/issues/7309)
- fix(atomic): various import fixes (#7327) ([9b9b030](https://github.com/coveo/ui-kit/commits/9b9b030)), closes [#7327](https://github.com/coveo/ui-kit/issues/7327)
- chore: removing jsxFactory from tsconfig (#7303) ([6467d8a](https://github.com/coveo/ui-kit/commits/6467d8a)), closes [#7303](https://github.com/coveo/ui-kit/issues/7303)
- chore(atomic-quickview-modal): add style template to Storybook helpers (#7274) ([d0796a8](https://github.com/coveo/ui-kit/commits/d0796a8)), closes [#7274](https://github.com/coveo/ui-kit/issues/7274)
- chore(atomic): unalias icon imports (#7326) ([4a203c6](https://github.com/coveo/ui-kit/commits/4a203c6)), closes [#7326](https://github.com/coveo/ui-kit/issues/7326)
- feat: enable focus delegation for search boxes (#7273) ([22963dd](https://github.com/coveo/ui-kit/commits/22963dd)), closes [#7273](https://github.com/coveo/ui-kit/issues/7273)
- test(atomic): prevent quickview modal from intercepting pointer events (#7321) ([b309e64](https://github.com/coveo/ui-kit/commits/b309e64)), closes [#7321](https://github.com/coveo/ui-kit/issues/7321)
- test(atomic): stabilize insight generated answer citation hover tests (#7319) ([5e99987](https://github.com/coveo/ui-kit/commits/5e99987)), closes [#7319](https://github.com/coveo/ui-kit/issues/7319)

## 3.53.3

- fix(atomic): Facet tabs included / excluded not working properly (#7248) ([871137d](https://github.com/coveo/ui-kit/commits/871137d)), closes [#7248](https://github.com/coveo/ui-kit/issues/7248)
- fix(atomic): Keep atomic-search-box id stable for element lifetime (#7266) ([5dc0608](https://github.com/coveo/ui-kit/commits/5dc0608)), closes [#7266](https://github.com/coveo/ui-kit/issues/7266)
- fix(Atomic): small styling polish on agent answers (#7301) ([e25eb0a](https://github.com/coveo/ui-kit/commits/e25eb0a)), closes [#7301](https://github.com/coveo/ui-kit/issues/7301)

## 3.53.2

- chore(deps): update tailwind to v4.1.18 j:kit-282 (#6214) ([17e0a51](https://github.com/coveo/ui-kit/commits/17e0a51)), closes [#6214](https://github.com/coveo/ui-kit/issues/6214)
- fix(deps): update all dependencies j:kit-282 (major) (#6195) ([a5df20c](https://github.com/coveo/ui-kit/commits/a5df20c)), closes [#6195](https://github.com/coveo/ui-kit/issues/6195)

## 3.53.1

- fix: use clickUri as citation url (#7265) ([a87ebb6](https://github.com/coveo/ui-kit/commits/a87ebb6)), closes [#7265](https://github.com/coveo/ui-kit/issues/7265)
- fix(atomic): generated answer components not exposed in the CDN (#7269) ([aaf4bf7](https://github.com/coveo/ui-kit/commits/aaf4bf7)), closes [#7269](https://github.com/coveo/ui-kit/issues/7269)
- fix(atomic): the query in the thread item component not truncating long queries beyond 3 lines (#725 ([5bc8fea](https://github.com/coveo/ui-kit/commits/5bc8fea)), closes [#7259](https://github.com/coveo/ui-kit/issues/7259)
- fix(commerce): prevent history loops in atomic commerce interface (#7254) ([11975dc](https://github.com/coveo/ui-kit/commits/11975dc)), closes [#7254](https://github.com/coveo/ui-kit/issues/7254)
- fix(deps): update all dependencies j:kit-282 (#6191) ([9ec6cc5](https://github.com/coveo/ui-kit/commits/9ec6cc5)), closes [#6191](https://github.com/coveo/ui-kit/issues/6191)
- fix(ipxModal): init with classes (#7264) ([73f494f](https://github.com/coveo/ui-kit/commits/73f494f)), closes [#7264](https://github.com/coveo/ui-kit/issues/7264)
- chore(atomic): clean up imports and remove deprecated TODOs in atomic-search-interface (#7234) ([1a60481](https://github.com/coveo/ui-kit/commits/1a60481)), closes [#7234](https://github.com/coveo/ui-kit/issues/7234)
- chore(deps): update dependency @biomejs/biome to v2.4.7 j:kit-282 (#6193) ([a72f939](https://github.com/coveo/ui-kit/commits/a72f939)), closes [#6193](https://github.com/coveo/ui-kit/issues/6193)
- ci: migrate npm publishing to OIDC trusted publishers (#7198) ([c97eff5](https://github.com/coveo/ui-kit/commits/c97eff5)), closes [#7198](https://github.com/coveo/ui-kit/issues/7198)
- feat(atomic, headless): added support for new error code turn limit reached from KGAS (#7262) ([ad46f6d](https://github.com/coveo/ui-kit/commits/ad46f6d)), closes [#7262](https://github.com/coveo/ui-kit/issues/7262)
- fix(atomic) Answer content shifts upward when generation steps component disappears after answer gen ([09b1697](https://github.com/coveo/ui-kit/commits/09b1697)), closes [#7258](https://github.com/coveo/ui-kit/issues/7258)
- fix(atomic) issue with the Atomic-generated-answer collapsible parameter is not working as expected ([ea7fcbd](https://github.com/coveo/ui-kit/commits/ea7fcbd)), closes [#7240](https://github.com/coveo/ui-kit/issues/7240)
- refactor(atomic): remove custom element tag generation script and update tag export method (#7235) ([b85c67d](https://github.com/coveo/ui-kit/commits/b85c67d)), closes [#7235](https://github.com/coveo/ui-kit/issues/7235)

## 3.53.0

- chore: cleaning atomic generated files (#7233) ([38add47](https://github.com/coveo/ui-kit/commits/38add47)), closes [#7233](https://github.com/coveo/ui-kit/issues/7233)
- chore: fix sb import (#7232) ([9ff04cf](https://github.com/coveo/ui-kit/commits/9ff04cf)), closes [#7232](https://github.com/coveo/ui-kit/issues/7232)
- chore: integrate MockCommerceApi for enhanced storybook testing (#7250) ([dcf1aa3](https://github.com/coveo/ui-kit/commits/dcf1aa3)), closes [#7250](https://github.com/coveo/ui-kit/issues/7250)
- chore: remove cypress from atomic (#7218) ([e9facf1](https://github.com/coveo/ui-kit/commits/e9facf1)), closes [#7218](https://github.com/coveo/ui-kit/issues/7218)
- chore: teardown stencil from @coveo/atomic (#7217) ([8bc6d9d](https://github.com/coveo/ui-kit/commits/8bc6d9d)), closes [#7217](https://github.com/coveo/ui-kit/issues/7217)
- chore(atomic-angular): turbod atomic-angular build (#7228) ([b803043](https://github.com/coveo/ui-kit/commits/b803043)), closes [#7228](https://github.com/coveo/ui-kit/issues/7228)
- fix(atomic) dislike button doesn't keep its red color after being clicked for Single turn CRGA and M ([18170d0](https://github.com/coveo/ui-kit/commits/18170d0)), closes [#7225](https://github.com/coveo/ui-kit/issues/7225)
- fix(headless, atomic): log correct answer ID in analytics for citations in follow-up answers. (#7226 ([b112e7f](https://github.com/coveo/ui-kit/commits/b112e7f)), closes [#7226](https://github.com/coveo/ui-kit/issues/7226)
- fix(SFINT-6672) made the generated answer disclaimer rendering no longer rely on streaming end (#722 ([6960537](https://github.com/coveo/ui-kit/commits/6960537)), closes [#7220](https://github.com/coveo/ui-kit/issues/7220)
- fix: compare totalNumberofChildResults to returned results, not 0 (offset by 1) (#7201) ([3332ec6](https://github.com/coveo/ui-kit/commits/3332ec6)), closes [#7201](https://github.com/coveo/ui-kit/issues/7201)
- fix(atomic): show previous questions label improved for a11y purposes (#7210) ([f599745](https://github.com/coveo/ui-kit/commits/f599745)), closes [#7210](https://github.com/coveo/ui-kit/issues/7210)
- feat(atomic): added support for when the agent cannot answer (#7215) ([e303aeb](https://github.com/coveo/ui-kit/commits/e303aeb)), closes [#7215](https://github.com/coveo/ui-kit/issues/7215)

## 3.52.1

- feat(atomic) creation of agent generation steps component (#7165) ([901ed24](https://github.com/coveo/ui-kit/commits/901ed24)), closes [#7165](https://github.com/coveo/ui-kit/issues/7165)
- feat(atomic) move feedback and copy buttons under the citations and removed question when followUps ([9ab5dcf](https://github.com/coveo/ui-kit/commits/9ab5dcf)), closes [#7212](https://github.com/coveo/ui-kit/issues/7212)
- fix(atomic) feedback buttons missing when the generated answer is short (#7193) ([6c515a0](https://github.com/coveo/ui-kit/commits/6c515a0)), closes [#7193](https://github.com/coveo/ui-kit/issues/7193)
- fix(storybook): brand images issue (#7208) ([ea03987](https://github.com/coveo/ui-kit/commits/ea03987)), closes [#7208](https://github.com/coveo/ui-kit/issues/7208)

## 3.52.0

- chore: eject angular build from Stencil (#7149) ([2c4d509](https://github.com/coveo/ui-kit/commits/2c4d509)), closes [#7149](https://github.com/coveo/ui-kit/issues/7149)
- chore: eject react build from Stencil (#7160) ([76aae89](https://github.com/coveo/ui-kit/commits/76aae89)), closes [#7160](https://github.com/coveo/ui-kit/issues/7160)
- chore: remove more stencil files (#7183) ([c5f0e5c](https://github.com/coveo/ui-kit/commits/c5f0e5c)), closes [#7183](https://github.com/coveo/ui-kit/issues/7183)
- chore: remove unused stencil files (#7168) ([609991d](https://github.com/coveo/ui-kit/commits/609991d)), closes [#7168](https://github.com/coveo/ui-kit/issues/7168)
- chore(agents): add managing-atomic-components Agent Skill (#7190) ([30362a6](https://github.com/coveo/ui-kit/commits/30362a6)), closes [#7190](https://github.com/coveo/ui-kit/issues/7190)
- chore(agents): simplify AGENTS.md (#7180) ([49990e1](https://github.com/coveo/ui-kit/commits/49990e1)), closes [#7180](https://github.com/coveo/ui-kit/issues/7180)
- chore(atomic): migrate atomic-insight-result-action to Lit (#7172) ([b18fbc1](https://github.com/coveo/ui-kit/commits/b18fbc1)), closes [#7172](https://github.com/coveo/ui-kit/issues/7172)
- chore(atomic): migrate atomic-insight-result-children-template to Lit (#7171) ([2a33af4](https://github.com/coveo/ui-kit/commits/2a33af4)), closes [#7171](https://github.com/coveo/ui-kit/issues/7171)
- chore(atomic): migrate atomic-insight-timeframe-facet to Lit (#7170) ([2df4fe7](https://github.com/coveo/ui-kit/commits/2df4fe7)), closes [#7170](https://github.com/coveo/ui-kit/issues/7170)
- chore(atomic): remove legacy Stencil files for atomic-insight-smart-snippet (#7169) ([01e84d3](https://github.com/coveo/ui-kit/commits/01e84d3)), closes [#7169](https://github.com/coveo/ui-kit/issues/7169)
- feat(atomic): generated answer thread component created (#7130) ([7a50658](https://github.com/coveo/ui-kit/commits/7a50658)), closes [#7130](https://github.com/coveo/ui-kit/issues/7130)
- feat(atomic): integration of follow up ui in atomic generated answer (#7159) ([d6200b3](https://github.com/coveo/ui-kit/commits/d6200b3)), closes [#7159](https://github.com/coveo/ui-kit/issues/7159)
- feat(atomic): make the Atomic Generated Answer component scrollable (#7105) ([de1d32f](https://github.com/coveo/ui-kit/commits/de1d32f)), closes [#7105](https://github.com/coveo/ui-kit/issues/7105)
- feat(headless): integration of ag-ui client to generate head and follow up answers (#7153) ([c8b6d3c](https://github.com/coveo/ui-kit/commits/c8b6d3c)), closes [#7153](https://github.com/coveo/ui-kit/issues/7153)
- feat(storybook): theming and search box integration (#7113) ([9a736b8](https://github.com/coveo/ui-kit/commits/9a736b8)), closes [#7113](https://github.com/coveo/ui-kit/issues/7113)

## 3.51.0

- chore: rework AGENTS.md files (#7133) ([ebfc712](https://github.com/coveo/ui-kit/commits/ebfc712)), closes [#7133](https://github.com/coveo/ui-kit/issues/7133)
- chore(atomic): add a legacy analytics story for atomic-generated-answer (#7135) ([b7deb5b](https://github.com/coveo/ui-kit/commits/b7deb5b)), closes [#7135](https://github.com/coveo/ui-kit/issues/7135)
- chore(atomic): migrate atomic-insight-generated-answer to Lit (#6934) ([165ad93](https://github.com/coveo/ui-kit/commits/165ad93)), closes [#6934](https://github.com/coveo/ui-kit/issues/6934)
- chore(atomic): migrate atomic-insight-result-attach-to-case-action to lit (#7056) ([9f6671a](https://github.com/coveo/ui-kit/commits/9f6671a)), closes [#7056](https://github.com/coveo/ui-kit/issues/7056)
- chore(atomic): migrate atomic-ipx-recs-list (#7069) ([64be4a6](https://github.com/coveo/ui-kit/commits/64be4a6)), closes [#7069](https://github.com/coveo/ui-kit/issues/7069)
- chore(atomic): migrate atomic-ipx-refine-modal (#7070) ([919bab0](https://github.com/coveo/ui-kit/commits/919bab0)), closes [#7070](https://github.com/coveo/ui-kit/issues/7070)
- feat(atomic): answer-content custom element created (#7121) ([1bd3025](https://github.com/coveo/ui-kit/commits/1bd3025)), closes [#7121](https://github.com/coveo/ui-kit/issues/7121)
- feat(atomic): refactored property accepted by renderFeedbackAndCopyButtons (#7119) ([25f5077](https://github.com/coveo/ui-kit/commits/25f5077)), closes [#7119](https://github.com/coveo/ui-kit/issues/7119)
- refactor(atomic): migrate atomic-ipx-refine-toggle to Lit (#7012) ([5051d8d](https://github.com/coveo/ui-kit/commits/5051d8d)), closes [#7012](https://github.com/coveo/ui-kit/issues/7012)

## 3.50.0

- feat(atomic): creation of generated-answer-thread-item component (#7086) ([306ec58](https://github.com/coveo/ui-kit/commits/306ec58)), closes [#7086](https://github.com/coveo/ui-kit/issues/7086)

## 3.49.0

- feat: optimize tree-shaking for Atomic React (#7063) ([108c8ec](https://github.com/coveo/ui-kit/commits/108c8ec)), closes [#7063](https://github.com/coveo/ui-kit/issues/7063)
- feat(atomic): creation of new render-follow-up-input component for multi-turn support (#7076) ([015669a](https://github.com/coveo/ui-kit/commits/015669a)), closes [#7076](https://github.com/coveo/ui-kit/issues/7076)
- feat(atomic): exposed agentId in the atomic generated answer component (#7114) ([c18a6fd](https://github.com/coveo/ui-kit/commits/c18a6fd)), closes [#7114](https://github.com/coveo/ui-kit/issues/7114)
- chore(atomic): migrate atomic-insight-folded-result-list (#7065) ([35a6012](https://github.com/coveo/ui-kit/commits/35a6012)), closes [#7065](https://github.com/coveo/ui-kit/issues/7065)
- chore(atomic): migrate atomic-insight-smart-snippet-suggestions to Lit (#6936) ([37863c0](https://github.com/coveo/ui-kit/commits/37863c0)), closes [#6936](https://github.com/coveo/ui-kit/issues/6936)
- chore(atomic): migrate atomic-recs-list (#7068) ([c335c2d](https://github.com/coveo/ui-kit/commits/c335c2d)), closes [#7068](https://github.com/coveo/ui-kit/issues/7068)

## 3.48.0

- refactor(atomic): migrate atomic-insight-user-actions-session to Lit (#6979) ([ab6a973](https://github.com/coveo/ui-kit/commits/ab6a973)), closes [#6979](https://github.com/coveo/ui-kit/issues/6979)
- refactor(atomic): migrate atomic-insight-user-actions-timeline to Lit (#6976) ([94f94fd](https://github.com/coveo/ui-kit/commits/94f94fd)), closes [#6976](https://github.com/coveo/ui-kit/issues/6976)
- refactor(atomic): rework atomic-ipx-body into a Lit functional component (#7010) ([a715bff](https://github.com/coveo/ui-kit/commits/a715bff)), closes [#7010](https://github.com/coveo/ui-kit/issues/7010)
- feat(atomic): made renderAnswerContent responsible of only displaying a single answer (#7077) ([4787a57](https://github.com/coveo/ui-kit/commits/4787a57)), closes [#7077](https://github.com/coveo/ui-kit/issues/7077)
- feat(atomic): migrate atomic-insight-user-actions-modal to Lit (#7018) ([2e4f183](https://github.com/coveo/ui-kit/commits/2e4f183)), closes [#7018](https://github.com/coveo/ui-kit/issues/7018)
- feat(atomic): migrate atomic-ipx-result-link to Lit (#7014) ([540c105](https://github.com/coveo/ui-kit/commits/540c105)), closes [#7014](https://github.com/coveo/ui-kit/issues/7014)
- fix(atomic): add missing interdependent imports in Atomic (#7084) ([2580e91](https://github.com/coveo/ui-kit/commits/2580e91)), closes [#7084](https://github.com/coveo/ui-kit/issues/7084)
- fix(atomic): include custom-elements.json in npm package (#7080) ([48e788e](https://github.com/coveo/ui-kit/commits/48e788e)), closes [#7080](https://github.com/coveo/ui-kit/issues/7080)
- fix(atomic): multi-class-map should handle empty class gracefuly (#7090) ([3c04374](https://github.com/coveo/ui-kit/commits/3c04374)), closes [#7090](https://github.com/coveo/ui-kit/issues/7090)
- chore: externalize atomic-suggestion-renderer (#7041) ([8534fd2](https://github.com/coveo/ui-kit/commits/8534fd2)), closes [#7041](https://github.com/coveo/ui-kit/issues/7041)
- chore: migrate atomic-insight-result-action-bar to Lit (#7057) ([8fe85d0](https://github.com/coveo/ui-kit/commits/8fe85d0)), closes [#7057](https://github.com/coveo/ui-kit/issues/7057)
- chore: migrate atomic-insight-result-attach-to-case-indicator to Lit (#7058) ([2bf54d2](https://github.com/coveo/ui-kit/commits/2bf54d2)), closes [#7058](https://github.com/coveo/ui-kit/issues/7058)
- chore: remove shim (#7045) ([c1ea712](https://github.com/coveo/ui-kit/commits/c1ea712)), closes [#7045](https://github.com/coveo/ui-kit/issues/7045)
- chore(atomic): allow multiple dev servers running at the same time (#7067) ([e4a152f](https://github.com/coveo/ui-kit/commits/e4a152f)), closes [#7067](https://github.com/coveo/ui-kit/issues/7067)
- chore(atomic): migrate atomic-generated-answer-feedback-modal to Lit (#6989) ([9e559f9](https://github.com/coveo/ui-kit/commits/9e559f9)), closes [#6989](https://github.com/coveo/ui-kit/issues/6989)
- chore(atomic): migrate atomic-insight-refine-modal to Lit (#6966) ([285d5df](https://github.com/coveo/ui-kit/commits/285d5df)), closes [#6966](https://github.com/coveo/ui-kit/issues/6966)
- chore(atomic): migrate atomic-insight-result-list (#7066) ([082366b](https://github.com/coveo/ui-kit/commits/082366b)), closes [#7066](https://github.com/coveo/ui-kit/issues/7066)
- chore(atomic): migrate atomic-insight-result-quickview-action to Lit (#7031) ([ec26e28](https://github.com/coveo/ui-kit/commits/ec26e28)), closes [#7031](https://github.com/coveo/ui-kit/issues/7031)
- chore(atomic): migrate atomic-insight-smart-snippet to Lit (#6893) ([bcab381](https://github.com/coveo/ui-kit/commits/bcab381)), closes [#6893](https://github.com/coveo/ui-kit/issues/6893)
- chore(atomic): migrate atomic-ipx-modal to Lit and make it public (#6967) ([9d2d295](https://github.com/coveo/ui-kit/commits/9d2d295)), closes [#6967](https://github.com/coveo/ui-kit/issues/6967)
- test: decommission cypress for core atomic (#7081) ([12d867e](https://github.com/coveo/ui-kit/commits/12d867e)), closes [#7081](https://github.com/coveo/ui-kit/issues/7081)

## 3.47.1

- fix(atomic): make standalone search box redirect event cancelable (#6982) ([965235b](https://github.com/coveo/ui-kit/commits/965235b)), closes [#6982](https://github.com/coveo/ui-kit/issues/6982)
- fix(atomic): redirectionUrl attribute update listeners should exit early if ran prior to the initial ([d05d093](https://github.com/coveo/ui-kit/commits/d05d093)), closes [#7051](https://github.com/coveo/ui-kit/issues/7051)
- fix(atomic): should bind checked to both prop & attr to ensure onChange correctly fire (#7049) ([5867477](https://github.com/coveo/ui-kit/commits/5867477)), closes [#7049](https://github.com/coveo/ui-kit/issues/7049)
- fix(atomic): use mouseenter instead of mouseover for suggestion hover (#7048) ([89046bc](https://github.com/coveo/ui-kit/commits/89046bc)), closes [#7048](https://github.com/coveo/ui-kit/issues/7048)
- chore(atomic): improve the test coverage to atomic-generated-answer public options (#7035) ([d820fc7](https://github.com/coveo/ui-kit/commits/d820fc7)), closes [#7035](https://github.com/coveo/ui-kit/issues/7035)
- chore(atomic): migrate atomic-insight-result-children to Lit (#7030) ([6393e96](https://github.com/coveo/ui-kit/commits/6393e96)), closes [#7030](https://github.com/coveo/ui-kit/issues/7030)
- chore(atomic): migrate atomic-ipx-embedded to Lit (#6968) ([24675cd](https://github.com/coveo/ui-kit/commits/24675cd)), closes [#6968](https://github.com/coveo/ui-kit/issues/6968)
- test(atomic): fix flaky e2e tests (#7029) ([0fccf10](https://github.com/coveo/ui-kit/commits/0fccf10)), closes [#7029](https://github.com/coveo/ui-kit/issues/7029)
- feat(headless): support spotlight content for commerce's Search feature COMHUB2-1373 (#7003) ([ea325a7](https://github.com/coveo/ui-kit/commits/ea325a7)), closes [#7003](https://github.com/coveo/ui-kit/issues/7003)

## 3.46.1

- refactor: Fix API response typing in mock implementations (Search, Commerce, Insight) (#6959) ([6611a47](https://github.com/coveo/ui-kit/commits/6611a47)), closes [#6959](https://github.com/coveo/ui-kit/issues/6959)
- refactor(atomic): migrate atomic-insight-facet from Stencil to Lit (#6972) ([ca3e9b6](https://github.com/coveo/ui-kit/commits/ca3e9b6)), closes [#6972](https://github.com/coveo/ui-kit/issues/6972)
- refactor(atomic): migrate atomic-insight-numeric-facet from Stencil to Lit (#6974) ([9f9af13](https://github.com/coveo/ui-kit/commits/9f9af13)), closes [#6974](https://github.com/coveo/ui-kit/issues/6974)
- feat(atomic): Update layout of the Atomic Generated Answer component to prepare for Multi turn CRGA ([23255d9](https://github.com/coveo/ui-kit/commits/23255d9)), closes [#6983](https://github.com/coveo/ui-kit/issues/6983)
- chore: ensure wc-toolkit is used where it needs to be used (#6997) ([fb6e5d7](https://github.com/coveo/ui-kit/commits/fb6e5d7)), closes [#6997](https://github.com/coveo/ui-kit/issues/6997)
- chore: remove outdated samples (Pages Router and Stencil) (#6958) ([76529fe](https://github.com/coveo/ui-kit/commits/76529fe)), closes [#6958](https://github.com/coveo/ui-kit/issues/6958)
- chore: removing old atomic-ipx-button.tsx (#7004) ([fb5052e](https://github.com/coveo/ui-kit/commits/fb5052e)), closes [#7004](https://github.com/coveo/ui-kit/issues/7004)
- chore(atomic): migrate atomic-insight-result to Lit (#6926) ([0f06893](https://github.com/coveo/ui-kit/commits/0f06893)), closes [#6926](https://github.com/coveo/ui-kit/issues/6926)
- chore(atomic): migrate atomic-quickview-modal to Lit (#6949) ([222ce5f](https://github.com/coveo/ui-kit/commits/222ce5f)), closes [#6949](https://github.com/coveo/ui-kit/issues/6949)
- fix: atomic Sort Expression not respecting tabs-included after Atomic version 3.39 (#6994) ([c8c8c44](https://github.com/coveo/ui-kit/commits/c8c8c44)), closes [#6994](https://github.com/coveo/ui-kit/issues/6994)
- fix: ensure atomic-timeframe is loaded when querying its fields (#6998) ([ea12aa0](https://github.com/coveo/ui-kit/commits/ea12aa0)), closes [#6998](https://github.com/coveo/ui-kit/issues/6998)
- fix: skip validation on hostConnect (#7005) ([ddc0ef6](https://github.com/coveo/ui-kit/commits/ddc0ef6)), closes [#7005](https://github.com/coveo/ui-kit/issues/7005)
- docs(storybook): fix crawling page unreliability (#7006) ([2ba6d94](https://github.com/coveo/ui-kit/commits/2ba6d94)), closes [#7006](https://github.com/coveo/ui-kit/issues/7006)

## 3.45.1

- fix: adjust css reference path (#6955) ([3ea4c20](https://github.com/coveo/ui-kit/commits/3ea4c20)), closes [#6955](https://github.com/coveo/ui-kit/issues/6955)
- fix: atomic-tab-manager & css parts (#6981) ([a96a6b1](https://github.com/coveo/ui-kit/commits/a96a6b1)), closes [#6981](https://github.com/coveo/ui-kit/issues/6981)
- fix: ensure item-link do set refCallback when its a ref (#6992) ([aeee615](https://github.com/coveo/ui-kit/commits/aeee615)), closes [#6992](https://github.com/coveo/ui-kit/issues/6992)
- fix(atomic): export VERSION from @coveo/headless/insight for atomic-insight-interface (#6901) ([7ee0c8a](https://github.com/coveo/ui-kit/commits/7ee0c8a)), closes [#6901](https://github.com/coveo/ui-kit/issues/6901)
- chore(atomic): applying documentation text standards to atomic (#6850) ([d535145](https://github.com/coveo/ui-kit/commits/d535145)), closes [#6850](https://github.com/coveo/ui-kit/issues/6850)
- chore(atomic): migrate atomic-citation from Stencil to Lit (#6752) ([b894d23](https://github.com/coveo/ui-kit/commits/b894d23)), closes [#6752](https://github.com/coveo/ui-kit/issues/6752)
- chore(atomic): migrate atomic-insight-history-toggle to Lit (#6849) ([f89c113](https://github.com/coveo/ui-kit/commits/f89c113)), closes [#6849](https://github.com/coveo/ui-kit/issues/6849)
- chore(atomic): migrate atomic-insight-refine-toggle to Lit (#6839) ([498bb09](https://github.com/coveo/ui-kit/commits/498bb09)), closes [#6839](https://github.com/coveo/ui-kit/issues/6839)
- chore(atomic): migrate atomic-insight-smart-snippet-feedback-modal to Lit (#6937) ([372e866](https://github.com/coveo/ui-kit/commits/372e866)), closes [#6937](https://github.com/coveo/ui-kit/issues/6937)
- chore(atomic): migrate atomic-ipx-button to Lit (#6894) ([fe95e69](https://github.com/coveo/ui-kit/commits/fe95e69)), closes [#6894](https://github.com/coveo/ui-kit/issues/6894)
- chore(atomic): migrate atomic-recs-result to Lit (#6929) ([f8d774e](https://github.com/coveo/ui-kit/commits/f8d774e)), closes [#6929](https://github.com/coveo/ui-kit/issues/6929)
- docs(atomic): add explanation on atomic component file structure (#6943) ([6db54ee](https://github.com/coveo/ui-kit/commits/6db54ee)), closes [#6943](https://github.com/coveo/ui-kit/issues/6943)
- docs(atomic): Create Storybook demo page for non-commerce recs (#6957) ([7a3be97](https://github.com/coveo/ui-kit/commits/7a3be97)), closes [#6957](https://github.com/coveo/ui-kit/issues/6957)
- docs(atomic): storybook crawling page (#6956) ([ee50841](https://github.com/coveo/ui-kit/commits/ee50841)), closes [#6956](https://github.com/coveo/ui-kit/issues/6956)
- refactor(atomic): migrate atomic-insight-search-box to Lit (#6881) ([ca2020a](https://github.com/coveo/ui-kit/commits/ca2020a)), closes [#6881](https://github.com/coveo/ui-kit/issues/6881)
- refactor(atomic): migrate atomic-timeframe-facet from Stencil to Lit (#6757) ([122ccc2](https://github.com/coveo/ui-kit/commits/122ccc2)), closes [#6757](https://github.com/coveo/ui-kit/issues/6757)
- refactor(atomic): return `nothing` directly instead of `html`${nothing}`` (#6947) ([819592e](https://github.com/coveo/ui-kit/commits/819592e)), closes [#6947](https://github.com/coveo/ui-kit/issues/6947)
- style(recommendations): update button color for improved accessibility (#6977) ([7a83d1b](https://github.com/coveo/ui-kit/commits/7a83d1b)), closes [#6977](https://github.com/coveo/ui-kit/issues/6977)
- ci(atomic): add ci check to avoid using light dom (#6942) ([66ed233](https://github.com/coveo/ui-kit/commits/66ed233)), closes [#6942](https://github.com/coveo/ui-kit/issues/6942)

## 3.45.0

- refactor(atomic): migrate atomic-insight-no-results to Lit (#6864) ([5e7f2a9](https://github.com/coveo/ui-kit/commits/5e7f2a9)), closes [#6864](https://github.com/coveo/ui-kit/issues/6864)
- refactor(atomic): migrate atomic-insight-pager to Lit (#6863) ([bbdb87b](https://github.com/coveo/ui-kit/commits/bbdb87b)), closes [#6863](https://github.com/coveo/ui-kit/issues/6863)
- refactor(atomic): migrate atomic-insight-query-error to Lit (#6867) ([8598f21](https://github.com/coveo/ui-kit/commits/8598f21)), closes [#6867](https://github.com/coveo/ui-kit/issues/6867)
- refactor(atomic): migrate atomic-insight-query-summary to Lit (#6868) ([2f273ec](https://github.com/coveo/ui-kit/commits/2f273ec)), closes [#6868](https://github.com/coveo/ui-kit/issues/6868)
- refactor(atomic): migrate atomic-insight-result-template to Lit (#6871) ([3f2db89](https://github.com/coveo/ui-kit/commits/3f2db89)), closes [#6871](https://github.com/coveo/ui-kit/issues/6871)
- refactor(atomic): migrate atomic-insight-user-actions-toggle to Lit (#6879) ([b195c16](https://github.com/coveo/ui-kit/commits/b195c16)), closes [#6879](https://github.com/coveo/ui-kit/issues/6879)
- refactor(atomic): migrate atomic-recs-error to Lit (#6887) ([8de3fa1](https://github.com/coveo/ui-kit/commits/8de3fa1)), closes [#6887](https://github.com/coveo/ui-kit/issues/6887)
- refactor(atomic): migrate atomic-result-placeholder to Lit (#6889) ([63f1297](https://github.com/coveo/ui-kit/commits/63f1297)), closes [#6889](https://github.com/coveo/ui-kit/issues/6889)
- refactor(atomic): migrate atomic-smart-snippet-answer to Lit (#6781) ([7e7623e](https://github.com/coveo/ui-kit/commits/7e7623e)), closes [#6781](https://github.com/coveo/ui-kit/issues/6781)
- refactor(atomic): migrate UserAction functional component to Lit (#6860) ([c8f9ebe](https://github.com/coveo/ui-kit/commits/c8f9ebe)), closes [#6860](https://github.com/coveo/ui-kit/issues/6860)
- refactor(atomic): optimize validation schema declarations in Lit components (#6832) ([53fc210](https://github.com/coveo/ui-kit/commits/53fc210)), closes [#6832](https://github.com/coveo/ui-kit/issues/6832)
- chore(atomic-category-facet): migrate UX notes (#6907) ([0b51465](https://github.com/coveo/ui-kit/commits/0b51465)), closes [#6907](https://github.com/coveo/ui-kit/issues/6907)
- chore(atomic-field-condition): bring over UX notes (#6914) ([0e644c5](https://github.com/coveo/ui-kit/commits/0e644c5)), closes [#6914](https://github.com/coveo/ui-kit/issues/6914)
- chore(atomic-numeric-facet): migrating ux notes (#6909) ([47cd4bc](https://github.com/coveo/ui-kit/commits/47cd4bc)), closes [#6909](https://github.com/coveo/ui-kit/issues/6909)
- chore(atomic-rating-facet): migrating ux notes (#6910) ([0fbddb7](https://github.com/coveo/ui-kit/commits/0fbddb7)), closes [#6910](https://github.com/coveo/ui-kit/issues/6910)
- chore(atomic-result-list): migrating ux notes (#6916) ([dabf198](https://github.com/coveo/ui-kit/commits/dabf198)), closes [#6916](https://github.com/coveo/ui-kit/issues/6916)
- chore(atomic-timeframe): migrating ux notes (#6911) ([90158cd](https://github.com/coveo/ui-kit/commits/90158cd)), closes [#6911](https://github.com/coveo/ui-kit/issues/6911)
- chore(atomic): fix mocked date in storybook (#6913) ([ae1c040](https://github.com/coveo/ui-kit/commits/ae1c040)), closes [#6913](https://github.com/coveo/ui-kit/issues/6913)
- chore(atomic): migrate atomic-insight-edit-toggle to Lit (#6848) ([827d868](https://github.com/coveo/ui-kit/commits/827d868)), closes [#6848](https://github.com/coveo/ui-kit/issues/6848)
- chore(atomic): migrate atomic-insight-full-search-button to Lit (#6841) ([61fe98f](https://github.com/coveo/ui-kit/commits/61fe98f)), closes [#6841](https://github.com/coveo/ui-kit/issues/6841)
- chore(atomic): migrate atomic-insight-layout to Lit (#6831) ([a3fe211](https://github.com/coveo/ui-kit/commits/a3fe211)), closes [#6831](https://github.com/coveo/ui-kit/issues/6831)
- chore(atomic): migrate atomic-recs-result-template to Lit (#6888) ([7b100b9](https://github.com/coveo/ui-kit/commits/7b100b9)), closes [#6888](https://github.com/coveo/ui-kit/issues/6888)
- chore(atomic): migrate atomic-smart-snippet-source to Lit (#6821) ([3d5c48c](https://github.com/coveo/ui-kit/commits/3d5c48c)), closes [#6821](https://github.com/coveo/ui-kit/issues/6821)
- chore(quantic): forgotten commit on SFINT-6544 (#6951) ([b86ef19](https://github.com/coveo/ui-kit/commits/b86ef19)), closes [#6951](https://github.com/coveo/ui-kit/issues/6951)
- fix: adding note to `filterFacetCount` (#6898) ([da9c1fe](https://github.com/coveo/ui-kit/commits/da9c1fe)), closes [#6898](https://github.com/coveo/ui-kit/issues/6898)
- fix(atomic-react): exclude insight components from search and commerce builds (#6851) ([c916ab9](https://github.com/coveo/ui-kit/commits/c916ab9)), closes [#6851](https://github.com/coveo/ui-kit/issues/6851)
- fix(atomic): remove aria-label from results per page toolbar for accessibility (#6939) ([2ee9eb3](https://github.com/coveo/ui-kit/commits/2ee9eb3)), closes [#6939](https://github.com/coveo/ui-kit/issues/6939)
- fix(atomic): When a citation title is null or undefined, there's a unhandled exception (#6801) ([4a8cd98](https://github.com/coveo/ui-kit/commits/4a8cd98)), closes [#6801](https://github.com/coveo/ui-kit/issues/6801)
- feat(atomic): migrate atomic-smart-snippet to Lit with Tailwind styles (#6858) ([a66a4d1](https://github.com/coveo/ui-kit/commits/a66a4d1)), closes [#6858](https://github.com/coveo/ui-kit/issues/6858)
- feat(atomic): migrate atomic-smart-snippet-feedback-modal to Lit (#6820) ([3bdac6f](https://github.com/coveo/ui-kit/commits/3bdac6f)), closes [#6820](https://github.com/coveo/ui-kit/issues/6820)
- test(atomic): add example chromatic pages for ipx & recs (#6897) ([46cee41](https://github.com/coveo/ui-kit/commits/46cee41)), closes [#6897](https://github.com/coveo/ui-kit/issues/6897)
- test(atomicGeneratedAnswer): added e2e tests for feedback modal in CRGA component (#6855) ([5a43547](https://github.com/coveo/ui-kit/commits/5a43547)), closes [#6855](https://github.com/coveo/ui-kit/issues/6855)
- docs(atomic): internal doc for playwright (#6927) ([fb88eb8](https://github.com/coveo/ui-kit/commits/fb88eb8)), closes [#6927](https://github.com/coveo/ui-kit/issues/6927)

## 3.44.0

- fix: atomic-pager showing non-existent page on last page (#6818) ([8a1f990](https://github.com/coveo/ui-kit/commits/8a1f990)), closes [#6818](https://github.com/coveo/ui-kit/issues/6818)
- fix(atomic): fix build to include missing assets in CDN (#6772) ([1228e51](https://github.com/coveo/ui-kit/commits/1228e51)), closes [#6772](https://github.com/coveo/ui-kit/issues/6772)
- fix(atomic): options in the feedback modal of CRGA no longer squeezed (#6854) ([e5a3782](https://github.com/coveo/ui-kit/commits/e5a3782)), closes [#6854](https://github.com/coveo/ui-kit/issues/6854)
- fix(atomic): race condition in atomic-tab-manager attribute reading during initialization (#6774) ([492c7eb](https://github.com/coveo/ui-kit/commits/492c7eb)), closes [#6774](https://github.com/coveo/ui-kit/issues/6774)
- fix(atomic): remove tab key trapping in radio button (#6895) ([79b30b1](https://github.com/coveo/ui-kit/commits/79b30b1)), closes [#6895](https://github.com/coveo/ui-kit/issues/6895)
- fix(atomic): revert dayjs custom imports (#6804) ([f3ac1ab](https://github.com/coveo/ui-kit/commits/f3ac1ab)), closes [#6804](https://github.com/coveo/ui-kit/issues/6804)
- fix(atomic): wait for parent of format component to be ready before sending event (#6816) ([92d72cd](https://github.com/coveo/ui-kit/commits/92d72cd)), closes [#6816](https://github.com/coveo/ui-kit/issues/6816)
- fix(numeric-facet): improve manual range attribute handling (#6896) ([895107b](https://github.com/coveo/ui-kit/commits/895107b)), closes [#6896](https://github.com/coveo/ui-kit/issues/6896)
- chore: migrate `no results` ux notes (#6904) ([64f0ef7](https://github.com/coveo/ui-kit/commits/64f0ef7)), closes [#6904](https://github.com/coveo/ui-kit/issues/6904)
- chore(atomic-color-facet): migrating ux notes (#6906) ([cff59c0](https://github.com/coveo/ui-kit/commits/cff59c0)), closes [#6906](https://github.com/coveo/ui-kit/issues/6906)
- chore(atomic-search-box): migrating ux notes (#6905) ([f270b99](https://github.com/coveo/ui-kit/commits/f270b99)), closes [#6905](https://github.com/coveo/ui-kit/issues/6905)
- chore(atomic): add script / CI job to validate light DOM styles in Lit components (#6807) ([3856fab](https://github.com/coveo/ui-kit/commits/3856fab)), closes [#6807](https://github.com/coveo/ui-kit/issues/6807)
- chore(atomic): migrate GeneratedAnswerCommon (#6759) ([fdc423b](https://github.com/coveo/ui-kit/commits/fdc423b)), closes [#6759](https://github.com/coveo/ui-kit/issues/6759)
- [Version Bump][skip ci]: ui-kit publish ([b2a83c4](https://github.com/coveo/ui-kit/commits/b2a83c4))
- Add Node.js 24 (Krypton LTS) support and update CI (#6756) ([1ee69fa](https://github.com/coveo/ui-kit/commits/1ee69fa)), closes [#6756](https://github.com/coveo/ui-kit/issues/6756)
- atomic (bug): ripple effect goes out of container (#6845) ([de1d663](https://github.com/coveo/ui-kit/commits/de1d663)), closes [#6845](https://github.com/coveo/ui-kit/issues/6845)
- chore (atomic): migrate atomic segmented facet to lit (#6736) ([0417ad2](https://github.com/coveo/ui-kit/commits/0417ad2)), closes [#6736](https://github.com/coveo/ui-kit/issues/6736)
- chore (atomic): migrated atomic-numeric-facet to lit (#6842) ([e8d5361](https://github.com/coveo/ui-kit/commits/e8d5361)), closes [#6842](https://github.com/coveo/ui-kit/issues/6842)
- Migrate timeframe-facet-common from Stencil JSX to Lit syntax (Step 1) (#6802) ([a71707f](https://github.com/coveo/ui-kit/commits/a71707f)), closes [#6802](https://github.com/coveo/ui-kit/issues/6802)
- refactor(atomic): declare/instantiate atomic-color-facet validation schema as private static readonl ([1e6f437](https://github.com/coveo/ui-kit/commits/1e6f437)), closes [#6788](https://github.com/coveo/ui-kit/issues/6788)
- refactor(atomic): migrate atomic-automatic-facet-generator to Lit (#6717) ([c60f22f](https://github.com/coveo/ui-kit/commits/c60f22f)), closes [#6717](https://github.com/coveo/ui-kit/issues/6717)
- refactor(atomic): migrate atomic-facet-manager to Lit (#6769) ([644ef71](https://github.com/coveo/ui-kit/commits/644ef71)), closes [#6769](https://github.com/coveo/ui-kit/issues/6769)
- refactor(atomic): migrate atomic-quickview to Lit (#6770) ([bacb2d0](https://github.com/coveo/ui-kit/commits/bacb2d0)), closes [#6770](https://github.com/coveo/ui-kit/issues/6770)
- refactor(atomic): migrate atomic-refine-modal to Lit (#6815) ([d7bc5ae](https://github.com/coveo/ui-kit/commits/d7bc5ae)), closes [#6815](https://github.com/coveo/ui-kit/issues/6815)
- refactor(atomic): migrate atomic-refine-toggle to Lit (#6777) ([1756269](https://github.com/coveo/ui-kit/commits/1756269)), closes [#6777](https://github.com/coveo/ui-kit/issues/6777)
- refactor(atomic): migrate atomic-result-table-placeholder to Lit (#6780) ([0ccc59f](https://github.com/coveo/ui-kit/commits/0ccc59f)), closes [#6780](https://github.com/coveo/ui-kit/issues/6780)
- refactor(atomic): migrate atomic-search-box (#6601) ([18356b4](https://github.com/coveo/ui-kit/commits/18356b4)), closes [#6601](https://github.com/coveo/ui-kit/issues/6601)
- refactor(atomic): migrate atomic-tab-bar from Stencil to Lit (#6710) ([d4ffd84](https://github.com/coveo/ui-kit/commits/d4ffd84)), closes [#6710](https://github.com/coveo/ui-kit/issues/6710)
- refactor(atomic): migrate atomic-tab-button from Stencil to Lit (#6711) ([5092b3e](https://github.com/coveo/ui-kit/commits/5092b3e)), closes [#6711](https://github.com/coveo/ui-kit/issues/6711)
- refactor(atomic): migrate atomic-tab-popover from Stencil to Lit (#6709) ([2793987](https://github.com/coveo/ui-kit/commits/2793987)), closes [#6709](https://github.com/coveo/ui-kit/issues/6709)
- feat: migrating ux-notes from docs to ui-kit for `atomic-load-more` (#6902) ([fd9c42b](https://github.com/coveo/ui-kit/commits/fd9c42b)), closes [#6902](https://github.com/coveo/ui-kit/issues/6902)
- feat(atomic): migrate atomic-facet-number-input to Lit (#6744) ([7f7d2c0](https://github.com/coveo/ui-kit/commits/7f7d2c0)), closes [#6744](https://github.com/coveo/ui-kit/issues/6744)
- feat(atomic): migrate atomic-generated-answer to Lit (#6715) ([1357389](https://github.com/coveo/ui-kit/commits/1357389)), closes [#6715](https://github.com/coveo/ui-kit/issues/6715)
- feat(atomic): migrate atomic-smart-snippet-collapse-wrapper to Lit (#6783) ([f9d4a20](https://github.com/coveo/ui-kit/commits/f9d4a20)), closes [#6783](https://github.com/coveo/ui-kit/issues/6783)
- feat(atomic): migrate atomic-smart-snippet-expandable-answer to Lit (#6785) ([e18bb76](https://github.com/coveo/ui-kit/commits/e18bb76)), closes [#6785](https://github.com/coveo/ui-kit/issues/6785)
- feat(atomic): migrate atomic-smart-snippet-suggestions to Lit (#6835) ([0a68bab](https://github.com/coveo/ui-kit/commits/0a68bab)), closes [#6835](https://github.com/coveo/ui-kit/issues/6835)
- feat(atomic): migrate atomic-timeframe to Lit (#6793) ([6e3cefb](https://github.com/coveo/ui-kit/commits/6e3cefb)), closes [#6793](https://github.com/coveo/ui-kit/issues/6793)
- test(atomic): add example insight page for doc + chromatic tests (#6836) ([95c253b](https://github.com/coveo/ui-kit/commits/95c253b)), closes [#6836](https://github.com/coveo/ui-kit/issues/6836)
- test(atomic): add missing Insight components to Storybook story for chromatic (#6852) ([e33233a](https://github.com/coveo/ui-kit/commits/e33233a)), closes [#6852](https://github.com/coveo/ui-kit/issues/6852)
- test(atomic): add unit tests for unfolded-item utility (#6833) ([383c22f](https://github.com/coveo/ui-kit/commits/383c22f)), closes [#6833](https://github.com/coveo/ui-kit/issues/6833)
- docs: update and Clarify Commerce Docs (#6692) ([802fe44](https://github.com/coveo/ui-kit/commits/802fe44)), closes [#6692](https://github.com/coveo/ui-kit/issues/6692)

## 3.43.0

- refactor(atomic): declare/instantiate atomic-color-facet validation schema as private static readonl ([1e6f437](https://github.com/coveo/ui-kit/commits/1e6f437)), closes [#6788](https://github.com/coveo/ui-kit/issues/6788)
- refactor(atomic): migrate atomic-automatic-facet-generator to Lit (#6717) ([c60f22f](https://github.com/coveo/ui-kit/commits/c60f22f)), closes [#6717](https://github.com/coveo/ui-kit/issues/6717)
- refactor(atomic): migrate atomic-facet-manager to Lit (#6769) ([644ef71](https://github.com/coveo/ui-kit/commits/644ef71)), closes [#6769](https://github.com/coveo/ui-kit/issues/6769)
- refactor(atomic): migrate atomic-quickview to Lit (#6770) ([bacb2d0](https://github.com/coveo/ui-kit/commits/bacb2d0)), closes [#6770](https://github.com/coveo/ui-kit/issues/6770)
- refactor(atomic): migrate atomic-refine-modal to Lit (#6815) ([d7bc5ae](https://github.com/coveo/ui-kit/commits/d7bc5ae)), closes [#6815](https://github.com/coveo/ui-kit/issues/6815)
- refactor(atomic): migrate atomic-refine-toggle to Lit (#6777) ([1756269](https://github.com/coveo/ui-kit/commits/1756269)), closes [#6777](https://github.com/coveo/ui-kit/issues/6777)
- refactor(atomic): migrate atomic-result-table-placeholder to Lit (#6780) ([0ccc59f](https://github.com/coveo/ui-kit/commits/0ccc59f)), closes [#6780](https://github.com/coveo/ui-kit/issues/6780)
- refactor(atomic): migrate atomic-search-box (#6601) ([18356b4](https://github.com/coveo/ui-kit/commits/18356b4)), closes [#6601](https://github.com/coveo/ui-kit/issues/6601)
- refactor(atomic): migrate atomic-tab-bar from Stencil to Lit (#6710) ([d4ffd84](https://github.com/coveo/ui-kit/commits/d4ffd84)), closes [#6710](https://github.com/coveo/ui-kit/issues/6710)
- refactor(atomic): migrate atomic-tab-button from Stencil to Lit (#6711) ([5092b3e](https://github.com/coveo/ui-kit/commits/5092b3e)), closes [#6711](https://github.com/coveo/ui-kit/issues/6711)
- refactor(atomic): migrate atomic-tab-popover from Stencil to Lit (#6709) ([2793987](https://github.com/coveo/ui-kit/commits/2793987)), closes [#6709](https://github.com/coveo/ui-kit/issues/6709)
- feat: migrating ux-notes from docs to ui-kit for `atomic-load-more` (#6902) ([fd9c42b](https://github.com/coveo/ui-kit/commits/fd9c42b)), closes [#6902](https://github.com/coveo/ui-kit/issues/6902)
- feat(atomic): migrate atomic-facet-number-input to Lit (#6744) ([7f7d2c0](https://github.com/coveo/ui-kit/commits/7f7d2c0)), closes [#6744](https://github.com/coveo/ui-kit/issues/6744)
- feat(atomic): migrate atomic-generated-answer to Lit (#6715) ([1357389](https://github.com/coveo/ui-kit/commits/1357389)), closes [#6715](https://github.com/coveo/ui-kit/issues/6715)
- feat(atomic): migrate atomic-smart-snippet-collapse-wrapper to Lit (#6783) ([f9d4a20](https://github.com/coveo/ui-kit/commits/f9d4a20)), closes [#6783](https://github.com/coveo/ui-kit/issues/6783)
- feat(atomic): migrate atomic-smart-snippet-expandable-answer to Lit (#6785) ([e18bb76](https://github.com/coveo/ui-kit/commits/e18bb76)), closes [#6785](https://github.com/coveo/ui-kit/issues/6785)
- feat(atomic): migrate atomic-smart-snippet-suggestions to Lit (#6835) ([0a68bab](https://github.com/coveo/ui-kit/commits/0a68bab)), closes [#6835](https://github.com/coveo/ui-kit/issues/6835)
- feat(atomic): migrate atomic-timeframe to Lit (#6793) ([6e3cefb](https://github.com/coveo/ui-kit/commits/6e3cefb)), closes [#6793](https://github.com/coveo/ui-kit/issues/6793)
- fix: atomic-pager showing non-existent page on last page (#6818) ([8a1f990](https://github.com/coveo/ui-kit/commits/8a1f990)), closes [#6818](https://github.com/coveo/ui-kit/issues/6818)
- fix(atomic): fix build to include missing assets in CDN (#6772) ([1228e51](https://github.com/coveo/ui-kit/commits/1228e51)), closes [#6772](https://github.com/coveo/ui-kit/issues/6772)
- fix(atomic): race condition in atomic-tab-manager attribute reading during initialization (#6774) ([492c7eb](https://github.com/coveo/ui-kit/commits/492c7eb)), closes [#6774](https://github.com/coveo/ui-kit/issues/6774)
- fix(atomic): remove tab key trapping in radio button (#6895) ([79b30b1](https://github.com/coveo/ui-kit/commits/79b30b1)), closes [#6895](https://github.com/coveo/ui-kit/issues/6895)
- fix(atomic): revert dayjs custom imports (#6804) ([f3ac1ab](https://github.com/coveo/ui-kit/commits/f3ac1ab)), closes [#6804](https://github.com/coveo/ui-kit/issues/6804)
- fix(atomic): wait for parent of format component to be ready before sending event (#6816) ([92d72cd](https://github.com/coveo/ui-kit/commits/92d72cd)), closes [#6816](https://github.com/coveo/ui-kit/issues/6816)
- fix(numeric-facet): improve manual range attribute handling (#6896) ([895107b](https://github.com/coveo/ui-kit/commits/895107b)), closes [#6896](https://github.com/coveo/ui-kit/issues/6896)
- test(atomic): add example insight page for doc + chromatic tests (#6836) ([95c253b](https://github.com/coveo/ui-kit/commits/95c253b)), closes [#6836](https://github.com/coveo/ui-kit/issues/6836)
- test(atomic): add missing Insight components to Storybook story for chromatic (#6852) ([e33233a](https://github.com/coveo/ui-kit/commits/e33233a)), closes [#6852](https://github.com/coveo/ui-kit/issues/6852)
- test(atomic): add unit tests for unfolded-item utility (#6833) ([383c22f](https://github.com/coveo/ui-kit/commits/383c22f)), closes [#6833](https://github.com/coveo/ui-kit/issues/6833)
- chore(atomic): add script / CI job to validate light DOM styles in Lit components (#6807) ([3856fab](https://github.com/coveo/ui-kit/commits/3856fab)), closes [#6807](https://github.com/coveo/ui-kit/issues/6807)
- chore(atomic): migrate GeneratedAnswerCommon (#6759) ([fdc423b](https://github.com/coveo/ui-kit/commits/fdc423b)), closes [#6759](https://github.com/coveo/ui-kit/issues/6759)
- Add Node.js 24 (Krypton LTS) support and update CI (#6756) ([1ee69fa](https://github.com/coveo/ui-kit/commits/1ee69fa)), closes [#6756](https://github.com/coveo/ui-kit/issues/6756)
- atomic (bug): ripple effect goes out of container (#6845) ([de1d663](https://github.com/coveo/ui-kit/commits/de1d663)), closes [#6845](https://github.com/coveo/ui-kit/issues/6845)
- chore (atomic): migrate atomic segmented facet to lit (#6736) ([0417ad2](https://github.com/coveo/ui-kit/commits/0417ad2)), closes [#6736](https://github.com/coveo/ui-kit/issues/6736)
- chore (atomic): migrated atomic-numeric-facet to lit (#6842) ([e8d5361](https://github.com/coveo/ui-kit/commits/e8d5361)), closes [#6842](https://github.com/coveo/ui-kit/issues/6842)
- Migrate timeframe-facet-common from Stencil JSX to Lit syntax (Step 1) (#6802) ([a71707f](https://github.com/coveo/ui-kit/commits/a71707f)), closes [#6802](https://github.com/coveo/ui-kit/issues/6802)
- docs: update and Clarify Commerce Docs (#6692) ([802fe44](https://github.com/coveo/ui-kit/commits/802fe44)), closes [#6692](https://github.com/coveo/ui-kit/issues/6692)

## 3.42.1

- test(atomic): Create test shell for timeframe-facet-common (Step 0: Stencil→Lit migration) (#6797) ([43115dd](https://github.com/coveo/ui-kit/commits/43115dd)), closes [#6797](https://github.com/coveo/ui-kit/issues/6797)
- chore: publish all storybook on chromatic (#6758) ([b84a0bd](https://github.com/coveo/ui-kit/commits/b84a0bd)), closes [#6758](https://github.com/coveo/ui-kit/issues/6758)
- chore: seed all picsum pictures (#6755) ([62aa6e0](https://github.com/coveo/ui-kit/commits/62aa6e0)), closes [#6755](https://github.com/coveo/ui-kit/issues/6755)
- refactor(atomic): migrate atomic-category-facet from Stencil to Lit (#6690) ([acb6d28](https://github.com/coveo/ui-kit/commits/acb6d28)), closes [#6690](https://github.com/coveo/ui-kit/issues/6690)
- refactor(atomic): migrate atomic-did-you-mean to Lit (#6749) ([ea3d558](https://github.com/coveo/ui-kit/commits/ea3d558)), closes [#6749](https://github.com/coveo/ui-kit/issues/6749)
- refactor(atomic): migrate atomic-folded-result-list to Lit (#6718) ([3eb45da](https://github.com/coveo/ui-kit/commits/3eb45da)), closes [#6718](https://github.com/coveo/ui-kit/issues/6718)
- refactor(atomic): migrate atomic-insight-tabs to Lit (#6741) ([a3cb198](https://github.com/coveo/ui-kit/commits/a3cb198)), closes [#6741](https://github.com/coveo/ui-kit/issues/6741)
- refactor(atomic): migrate atomic-notifications to Lit (#6747) ([68ef911](https://github.com/coveo/ui-kit/commits/68ef911)), closes [#6747](https://github.com/coveo/ui-kit/issues/6747)
- refactor(atomic): migrate atomic-result-fields-list to Lit (#6667) ([75ed908](https://github.com/coveo/ui-kit/commits/75ed908)), closes [#6667](https://github.com/coveo/ui-kit/issues/6667)
- refactor(atomic): migrate atomic-table-element (#6750) ([22b56e8](https://github.com/coveo/ui-kit/commits/22b56e8)), closes [#6750](https://github.com/coveo/ui-kit/issues/6750)

## 3.42.0

- refactor(atomic): migrate atomic-color-facet to Lit (#6498) ([5f64b78](https://github.com/coveo/ui-kit/commits/5f64b78)), closes [#6498](https://github.com/coveo/ui-kit/issues/6498)
- refactor(atomic): migrate atomic-format-\* components (#6705) ([7a95a98](https://github.com/coveo/ui-kit/commits/7a95a98)), closes [#6705](https://github.com/coveo/ui-kit/issues/6705)
- refactor(atomic): migrate atomic-ipx-tabs from Stencil to Lit (#6743) ([6133654](https://github.com/coveo/ui-kit/commits/6133654)), closes [#6743](https://github.com/coveo/ui-kit/issues/6743)
- refactor(atomic): migrate atomic-rating-range-facet from Stencil to Lit (#6641) ([9b34a63](https://github.com/coveo/ui-kit/commits/9b34a63)), closes [#6641](https://github.com/coveo/ui-kit/issues/6641)
- refactor(atomic): migrate atomic-result-children to Lit (#6700) ([2e78a7b](https://github.com/coveo/ui-kit/commits/2e78a7b)), closes [#6700](https://github.com/coveo/ui-kit/issues/6700)
- refactor(atomic): migrate atomic-result-icon to Lit (#6672) ([190ed0b](https://github.com/coveo/ui-kit/commits/190ed0b)), closes [#6672](https://github.com/coveo/ui-kit/issues/6672)
- refactor(atomic): migrate atomic-result-printable-uri (#6673) ([b0f394d](https://github.com/coveo/ui-kit/commits/b0f394d)), closes [#6673](https://github.com/coveo/ui-kit/issues/6673)
- refactor(atomic): migrate atomic-result-rating to Lit (#6455) ([7c62356](https://github.com/coveo/ui-kit/commits/7c62356)), closes [#6455](https://github.com/coveo/ui-kit/issues/6455)
- refactor(atomic): migrate FacetSegmentedValue functional component to Lit (#6545) ([cf772ad](https://github.com/coveo/ui-kit/commits/cf772ad)), closes [#6545](https://github.com/coveo/ui-kit/issues/6545)
- docs: migrating facet manager documentation (#6564) ([dcc72ce](https://github.com/coveo/ui-kit/commits/dcc72ce)), closes [#6564](https://github.com/coveo/ui-kit/issues/6564)
- docs(atomic): Migrating `atomic-did-you-mean` doc to storybook (#6669) ([b104d1c](https://github.com/coveo/ui-kit/commits/b104d1c)), closes [#6669](https://github.com/coveo/ui-kit/issues/6669)
- docs(atomic): Migrating `atomic-facet` to storybook (#6721) ([36c0507](https://github.com/coveo/ui-kit/commits/36c0507)), closes [#6721](https://github.com/coveo/ui-kit/issues/6721)
- feat(atomic): add localization for datepicker placeholder text (#6729) ([fa02e71](https://github.com/coveo/ui-kit/commits/fa02e71)), closes [#6729](https://github.com/coveo/ui-kit/issues/6729)
- feat(atomic): made the citation tooltip hoverable (#6693) ([d0aab18](https://github.com/coveo/ui-kit/commits/d0aab18)), closes [#6693](https://github.com/coveo/ui-kit/issues/6693)
- feat(atomic): migrate atomic-popover from Stencil to Lit (#6638) ([1b1186d](https://github.com/coveo/ui-kit/commits/1b1186d)), closes [#6638](https://github.com/coveo/ui-kit/issues/6638)
- feat(atomic): migrate atomic-rating-facet from Stencil to Lit (#6640) ([5b23931](https://github.com/coveo/ui-kit/commits/5b23931)), closes [#6640](https://github.com/coveo/ui-kit/issues/6640)
- feat(atomic): migration of functional generated content components to lit (#6668) ([561bcb6](https://github.com/coveo/ui-kit/commits/561bcb6)), closes [#6668](https://github.com/coveo/ui-kit/issues/6668)
- fix(atomic): css from atomic-result-image should only affect itself (#6722) ([c3f5e42](https://github.com/coveo/ui-kit/commits/c3f5e42)), closes [#6722](https://github.com/coveo/ui-kit/issues/6722)
- chore: add rich search page Storybook story with comprehensive Search API coverage (#6731) ([c79fdb2](https://github.com/coveo/ui-kit/commits/c79fdb2)), closes [#6731](https://github.com/coveo/ui-kit/issues/6731)
- chore: basic setup w/ chromatic (#6725) ([93cfdfa](https://github.com/coveo/ui-kit/commits/93cfdfa)), closes [#6725](https://github.com/coveo/ui-kit/issues/6725)
- chore: set server host to 127.0.0.1 in Vite config (#6714) ([bb49295](https://github.com/coveo/ui-kit/commits/bb49295)), closes [#6714](https://github.com/coveo/ui-kit/issues/6714)
- chore: setup msw for commerce page stories (#6730) ([f395640](https://github.com/coveo/ui-kit/commits/f395640)), closes [#6730](https://github.com/coveo/ui-kit/issues/6730)
- chore(atomic): Migrate atomic-result-link from Stencil to Lit (#6456) ([3768a66](https://github.com/coveo/ui-kit/commits/3768a66)), closes [#6456](https://github.com/coveo/ui-kit/issues/6456)
- chore(chromatic): disable turbosnap (#6733) ([91398bf](https://github.com/coveo/ui-kit/commits/91398bf)), closes [#6733](https://github.com/coveo/ui-kit/issues/6733)
- test(atomic): add unit tests for atomic search store (#6688) ([aa0c3a1](https://github.com/coveo/ui-kit/commits/aa0c3a1)), closes [#6688](https://github.com/coveo/ui-kit/issues/6688)

## 3.41.0

- [Version Bump][skip ci]: ui-kit publish ([cfc527e](https://github.com/coveo/ui-kit/commits/cfc527e))
- Migrate atomic-breadbox from Stencil to Lit (#6492) ([f219d75](https://github.com/coveo/ui-kit/commits/f219d75)), closes [#6492](https://github.com/coveo/ui-kit/issues/6492)
- Remove dead facet-placeholder Lit functional component files (#6680) ([8b07ec1](https://github.com/coveo/ui-kit/commits/8b07ec1)), closes [#6680](https://github.com/coveo/ui-kit/issues/6680)
- Revert "Remove dead facet-placeholder Lit functional component files" (#6699) ([eff3777](https://github.com/coveo/ui-kit/commits/eff3777)), closes [#6699](https://github.com/coveo/ui-kit/issues/6699)
- refactor: migrate atomic-no-results from Stencil to Lit (#6322) ([1ec8894](https://github.com/coveo/ui-kit/commits/1ec8894)), closes [#6322](https://github.com/coveo/ui-kit/issues/6322)
- refactor: migrate SmartSnippetSuggestions Functional Components (#6599) ([eae59d3](https://github.com/coveo/ui-kit/commits/eae59d3)), closes [#6599](https://github.com/coveo/ui-kit/issues/6599)
- refactor(atomic): create FoldedItemListContextController for Lit migration (#6626) ([9dcc08f](https://github.com/coveo/ui-kit/commits/9dcc08f)), closes [#6626](https://github.com/coveo/ui-kit/issues/6626)
- refactor(atomic): migrate atomic-result-date (#6670) ([3e90ee8](https://github.com/coveo/ui-kit/commits/3e90ee8)), closes [#6670](https://github.com/coveo/ui-kit/issues/6670)
- refactor(atomic): Migrate atomic-result-image component to Lit (#6671) ([b853176](https://github.com/coveo/ui-kit/commits/b853176)), closes [#6671](https://github.com/coveo/ui-kit/issues/6671)
- refactor(atomic): migrate atomic-result-localized-text to Lit (#6628) ([0580b82](https://github.com/coveo/ui-kit/commits/0580b82)), closes [#6628](https://github.com/coveo/ui-kit/issues/6628)
- refactor(atomic): migrate atomic-result-multi-value-text to Lit (#6629) ([c5a0b96](https://github.com/coveo/ui-kit/commits/c5a0b96)), closes [#6629](https://github.com/coveo/ui-kit/issues/6629)
- refactor(atomic): migrate atomic-result-timespan to Lit (#6649) ([dcfea43](https://github.com/coveo/ui-kit/commits/dcfea43)), closes [#6649](https://github.com/coveo/ui-kit/issues/6649)
- refactor(atomic): migrate atomic-tab to Lit (#6603) ([291e15e](https://github.com/coveo/ui-kit/commits/291e15e)), closes [#6603](https://github.com/coveo/ui-kit/issues/6603)
- refactor(atomic): migrate atomic-tab-manager (#6674) ([bc93cfe](https://github.com/coveo/ui-kit/commits/bc93cfe)), closes [#6674](https://github.com/coveo/ui-kit/issues/6674)
- refactor(atomic): migrate CopyButton functional component to Lit (#6598) ([99e999e](https://github.com/coveo/ui-kit/commits/99e999e)), closes [#6598](https://github.com/coveo/ui-kit/issues/6598)
- refactor(atomic): migrate FeedbackButton functional component to Lit (#6597) ([8954622](https://github.com/coveo/ui-kit/commits/8954622)), closes [#6597](https://github.com/coveo/ui-kit/issues/6597)
- refactor(atomic): migrate RetryPrompt functional component to Lit (#6577) ([380459a](https://github.com/coveo/ui-kit/commits/380459a)), closes [#6577](https://github.com/coveo/ui-kit/issues/6577)
- refactor(atomic): migrate ShowButton functional component to Lit (#6578) ([8792769](https://github.com/coveo/ui-kit/commits/8792769)), closes [#6578](https://github.com/coveo/ui-kit/issues/6578)
- refactor(atomic): Migrate SmartSnippet functional components (#6602) ([5272f61](https://github.com/coveo/ui-kit/commits/5272f61)), closes [#6602](https://github.com/coveo/ui-kit/issues/6602)
- refactor(atomic): migrate Switch functional component to Lit (#6596) ([74db620](https://github.com/coveo/ui-kit/commits/74db620)), closes [#6596](https://github.com/coveo/ui-kit/issues/6596)
- refactor(atomic): migrate tab-button to Lit functional component (#6647) ([35bca5a](https://github.com/coveo/ui-kit/commits/35bca5a)), closes [#6647](https://github.com/coveo/ui-kit/issues/6647)
- refactor(atomic): refactor SmartSnippetFeedbackModal functional components (#6600) ([3901326](https://github.com/coveo/ui-kit/commits/3901326)), closes [#6600](https://github.com/coveo/ui-kit/issues/6600)
- refactor(atomic): Wait for QuickviewIframe to be connected before accessing contentDocument (#6665) ([60ae658](https://github.com/coveo/ui-kit/commits/60ae658)), closes [#6665](https://github.com/coveo/ui-kit/issues/6665)
- test(atomic): add `satisfies` to controller fixture defaults for type safety (#6648) ([985a6a8](https://github.com/coveo/ui-kit/commits/985a6a8)), closes [#6648](https://github.com/coveo/ui-kit/issues/6648)
- test(atomic): add unit tests for ResultTemplateProvider class (#6689) ([1e5e655](https://github.com/coveo/ui-kit/commits/1e5e655)), closes [#6689](https://github.com/coveo/ui-kit/issues/6689)
- test(atomic): migrate functional component tests to use renderFunctionFixture (#6656) ([296d09a](https://github.com/coveo/ui-kit/commits/296d09a)), closes [#6656](https://github.com/coveo/ui-kit/issues/6656)
- chore: fix dev mode (#6622) ([97c0649](https://github.com/coveo/ui-kit/commits/97c0649)), closes [#6622](https://github.com/coveo/ui-kit/issues/6622)
- chore: migrate tab-common (#6675) ([3a513ea](https://github.com/coveo/ui-kit/commits/3a513ea)), closes [#6675](https://github.com/coveo/ui-kit/issues/6675)
- chore(atomic): migrate atomic-automatic-facet to Lit (#6576) ([7918ede](https://github.com/coveo/ui-kit/commits/7918ede)), closes [#6576](https://github.com/coveo/ui-kit/issues/6576)
- chore(atomic): Migrate atomic-quickview-sidebar to Lit (#6662) ([2de3694](https://github.com/coveo/ui-kit/commits/2de3694)), closes [#6662](https://github.com/coveo/ui-kit/issues/6662)
- chore(atomic): Migrate QuickviewIframe from Stencil to Lit (#6583) ([eda6022](https://github.com/coveo/ui-kit/commits/eda6022)), closes [#6583](https://github.com/coveo/ui-kit/issues/6583)
- chore(atomic): Prepare atomic-quickview-sidebar to migration to Lit (#6636) ([2eb7f08](https://github.com/coveo/ui-kit/commits/2eb7f08)), closes [#6636](https://github.com/coveo/ui-kit/issues/6636)
- chore(fix): flaky breadbox e2e tests (#6657) ([610d539](https://github.com/coveo/ui-kit/commits/610d539)), closes [#6657](https://github.com/coveo/ui-kit/issues/6657)
- feat(atomic): Add support for return types in the once util function (#6684) ([e986e72](https://github.com/coveo/ui-kit/commits/e986e72)), closes [#6684](https://github.com/coveo/ui-kit/issues/6684)
- feat(atomic): migrate atomic-segmented-facet-scrollable to Lit (#6513) ([09ca553](https://github.com/coveo/ui-kit/commits/09ca553)), closes [#6513](https://github.com/coveo/ui-kit/issues/6513)
- feat(atomic): migrate atomic-sort-dropdown to Lit (#6658) ([f9a0b1e](https://github.com/coveo/ui-kit/commits/f9a0b1e)), closes [#6658](https://github.com/coveo/ui-kit/issues/6658)
- feat(atomic): migrate atomic-sort-expression from Stencil to Lit (#6653) ([871ded9](https://github.com/coveo/ui-kit/commits/871ded9)), closes [#6653](https://github.com/coveo/ui-kit/issues/6653)
- fix(atomic): don't remove field-condition, hide it instead (#6623) ([d8832b3](https://github.com/coveo/ui-kit/commits/d8832b3)), closes [#6623](https://github.com/coveo/ui-kit/issues/6623)

## 3.40.0

- refactor: migrate atomic-no-results from Stencil to Lit (#6322) ([1ec8894](https://github.com/coveo/ui-kit/commits/1ec8894)), closes [#6322](https://github.com/coveo/ui-kit/issues/6322)
- refactor: migrate SmartSnippetSuggestions Functional Components (#6599) ([eae59d3](https://github.com/coveo/ui-kit/commits/eae59d3)), closes [#6599](https://github.com/coveo/ui-kit/issues/6599)
- refactor(atomic): create FoldedItemListContextController for Lit migration (#6626) ([9dcc08f](https://github.com/coveo/ui-kit/commits/9dcc08f)), closes [#6626](https://github.com/coveo/ui-kit/issues/6626)
- refactor(atomic): migrate atomic-result-date (#6670) ([3e90ee8](https://github.com/coveo/ui-kit/commits/3e90ee8)), closes [#6670](https://github.com/coveo/ui-kit/issues/6670)
- refactor(atomic): Migrate atomic-result-image component to Lit (#6671) ([b853176](https://github.com/coveo/ui-kit/commits/b853176)), closes [#6671](https://github.com/coveo/ui-kit/issues/6671)
- refactor(atomic): migrate atomic-result-localized-text to Lit (#6628) ([0580b82](https://github.com/coveo/ui-kit/commits/0580b82)), closes [#6628](https://github.com/coveo/ui-kit/issues/6628)
- refactor(atomic): migrate atomic-result-multi-value-text to Lit (#6629) ([c5a0b96](https://github.com/coveo/ui-kit/commits/c5a0b96)), closes [#6629](https://github.com/coveo/ui-kit/issues/6629)
- refactor(atomic): migrate atomic-result-timespan to Lit (#6649) ([dcfea43](https://github.com/coveo/ui-kit/commits/dcfea43)), closes [#6649](https://github.com/coveo/ui-kit/issues/6649)
- refactor(atomic): migrate atomic-tab to Lit (#6603) ([291e15e](https://github.com/coveo/ui-kit/commits/291e15e)), closes [#6603](https://github.com/coveo/ui-kit/issues/6603)
- refactor(atomic): migrate atomic-tab-manager (#6674) ([bc93cfe](https://github.com/coveo/ui-kit/commits/bc93cfe)), closes [#6674](https://github.com/coveo/ui-kit/issues/6674)
- refactor(atomic): migrate CopyButton functional component to Lit (#6598) ([99e999e](https://github.com/coveo/ui-kit/commits/99e999e)), closes [#6598](https://github.com/coveo/ui-kit/issues/6598)
- refactor(atomic): migrate FeedbackButton functional component to Lit (#6597) ([8954622](https://github.com/coveo/ui-kit/commits/8954622)), closes [#6597](https://github.com/coveo/ui-kit/issues/6597)
- refactor(atomic): migrate RetryPrompt functional component to Lit (#6577) ([380459a](https://github.com/coveo/ui-kit/commits/380459a)), closes [#6577](https://github.com/coveo/ui-kit/issues/6577)
- refactor(atomic): migrate ShowButton functional component to Lit (#6578) ([8792769](https://github.com/coveo/ui-kit/commits/8792769)), closes [#6578](https://github.com/coveo/ui-kit/issues/6578)
- refactor(atomic): Migrate SmartSnippet functional components (#6602) ([5272f61](https://github.com/coveo/ui-kit/commits/5272f61)), closes [#6602](https://github.com/coveo/ui-kit/issues/6602)
- refactor(atomic): migrate Switch functional component to Lit (#6596) ([74db620](https://github.com/coveo/ui-kit/commits/74db620)), closes [#6596](https://github.com/coveo/ui-kit/issues/6596)
- refactor(atomic): migrate tab-button to Lit functional component (#6647) ([35bca5a](https://github.com/coveo/ui-kit/commits/35bca5a)), closes [#6647](https://github.com/coveo/ui-kit/issues/6647)
- refactor(atomic): refactor SmartSnippetFeedbackModal functional components (#6600) ([3901326](https://github.com/coveo/ui-kit/commits/3901326)), closes [#6600](https://github.com/coveo/ui-kit/issues/6600)
- refactor(atomic): Wait for QuickviewIframe to be connected before accessing contentDocument (#6665) ([60ae658](https://github.com/coveo/ui-kit/commits/60ae658)), closes [#6665](https://github.com/coveo/ui-kit/issues/6665)
- Migrate atomic-breadbox from Stencil to Lit (#6492) ([f219d75](https://github.com/coveo/ui-kit/commits/f219d75)), closes [#6492](https://github.com/coveo/ui-kit/issues/6492)
- Remove dead facet-placeholder Lit functional component files (#6680) ([8b07ec1](https://github.com/coveo/ui-kit/commits/8b07ec1)), closes [#6680](https://github.com/coveo/ui-kit/issues/6680)
- Revert "Remove dead facet-placeholder Lit functional component files" (#6699) ([eff3777](https://github.com/coveo/ui-kit/commits/eff3777)), closes [#6699](https://github.com/coveo/ui-kit/issues/6699)
- test(atomic): add `satisfies` to controller fixture defaults for type safety (#6648) ([985a6a8](https://github.com/coveo/ui-kit/commits/985a6a8)), closes [#6648](https://github.com/coveo/ui-kit/issues/6648)
- test(atomic): add unit tests for ResultTemplateProvider class (#6689) ([1e5e655](https://github.com/coveo/ui-kit/commits/1e5e655)), closes [#6689](https://github.com/coveo/ui-kit/issues/6689)
- test(atomic): migrate functional component tests to use renderFunctionFixture (#6656) ([296d09a](https://github.com/coveo/ui-kit/commits/296d09a)), closes [#6656](https://github.com/coveo/ui-kit/issues/6656)
- chore: fix dev mode (#6622) ([97c0649](https://github.com/coveo/ui-kit/commits/97c0649)), closes [#6622](https://github.com/coveo/ui-kit/issues/6622)
- chore: migrate tab-common (#6675) ([3a513ea](https://github.com/coveo/ui-kit/commits/3a513ea)), closes [#6675](https://github.com/coveo/ui-kit/issues/6675)
- chore(atomic): migrate atomic-automatic-facet to Lit (#6576) ([7918ede](https://github.com/coveo/ui-kit/commits/7918ede)), closes [#6576](https://github.com/coveo/ui-kit/issues/6576)
- chore(atomic): Migrate atomic-quickview-sidebar to Lit (#6662) ([2de3694](https://github.com/coveo/ui-kit/commits/2de3694)), closes [#6662](https://github.com/coveo/ui-kit/issues/6662)
- chore(atomic): Migrate QuickviewIframe from Stencil to Lit (#6583) ([eda6022](https://github.com/coveo/ui-kit/commits/eda6022)), closes [#6583](https://github.com/coveo/ui-kit/issues/6583)
- chore(atomic): Prepare atomic-quickview-sidebar to migration to Lit (#6636) ([2eb7f08](https://github.com/coveo/ui-kit/commits/2eb7f08)), closes [#6636](https://github.com/coveo/ui-kit/issues/6636)
- chore(fix): flaky breadbox e2e tests (#6657) ([610d539](https://github.com/coveo/ui-kit/commits/610d539)), closes [#6657](https://github.com/coveo/ui-kit/issues/6657)
- feat(atomic): Add support for return types in the once util function (#6684) ([e986e72](https://github.com/coveo/ui-kit/commits/e986e72)), closes [#6684](https://github.com/coveo/ui-kit/issues/6684)
- feat(atomic): migrate atomic-segmented-facet-scrollable to Lit (#6513) ([09ca553](https://github.com/coveo/ui-kit/commits/09ca553)), closes [#6513](https://github.com/coveo/ui-kit/issues/6513)
- feat(atomic): migrate atomic-sort-dropdown to Lit (#6658) ([f9a0b1e](https://github.com/coveo/ui-kit/commits/f9a0b1e)), closes [#6658](https://github.com/coveo/ui-kit/issues/6658)
- feat(atomic): migrate atomic-sort-expression from Stencil to Lit (#6653) ([871ded9](https://github.com/coveo/ui-kit/commits/871ded9)), closes [#6653](https://github.com/coveo/ui-kit/issues/6653)
- fix(atomic): don't remove field-condition, hide it instead (#6623) ([d8832b3](https://github.com/coveo/ui-kit/commits/d8832b3)), closes [#6623](https://github.com/coveo/ui-kit/issues/6623)

## 3.39.1

- fix: ensure vanilla children components are all defined prior to allow initialization to proceed (#6 ([67f0854](https://github.com/coveo/ui-kit/commits/67f0854)), closes [#6592](https://github.com/coveo/ui-kit/issues/6592)
- fix(atomic): double analytics on show-more button in result-children components (#6574) ([c26507d](https://github.com/coveo/ui-kit/commits/c26507d)), closes [#6574](https://github.com/coveo/ui-kit/issues/6574)
- bug: reactive rendering for atomic pager documentation (#6213) ([b104b03](https://github.com/coveo/ui-kit/commits/b104b03)), closes [#6213](https://github.com/coveo/ui-kit/issues/6213)
- refactor(atomic): migrate ShowHideButton functional component to Lit (#6551) ([1d6ca46](https://github.com/coveo/ui-kit/commits/1d6ca46)), closes [#6551](https://github.com/coveo/ui-kit/issues/6551)
- chore: add vitest.rootConfig to VS Code settings for Atomic (#6565) ([21c9f57](https://github.com/coveo/ui-kit/commits/21c9f57)), closes [#6565](https://github.com/coveo/ui-kit/issues/6565)
- chore: update storybook (#6570) ([ae22902](https://github.com/coveo/ui-kit/commits/ae22902)), closes [#6570](https://github.com/coveo/ui-kit/issues/6570)
- chore(atomic): migrate atomic-field-condition (#6451) ([1262a14](https://github.com/coveo/ui-kit/commits/1262a14)), closes [#6451](https://github.com/coveo/ui-kit/issues/6451)
- chore(atomic): migrate atomic-result-badge to Lit (#6552) ([0b1d2f9](https://github.com/coveo/ui-kit/commits/0b1d2f9)), closes [#6552](https://github.com/coveo/ui-kit/issues/6552)
- chore(atomic): Refactor quickview-word-highlight (#6555) ([42014bd](https://github.com/coveo/ui-kit/commits/42014bd)), closes [#6555](https://github.com/coveo/ui-kit/issues/6555)

## 3.39.0

- fix: atomic-result-list display prop validation to warn instead of error (#6437) ([26b6fd1](https://github.com/coveo/ui-kit/commits/26b6fd1)), closes [#6437](https://github.com/coveo/ui-kit/issues/6437)
- fix(a11y): fix nested-interactive elements for instant items (#6535) ([c3acb1f](https://github.com/coveo/ui-kit/commits/c3acb1f)), closes [#6535](https://github.com/coveo/ui-kit/issues/6535)
- fix(atomic): Safari click event propagation for query suggestions (#6554) ([9dddc1a](https://github.com/coveo/ui-kit/commits/9dddc1a)), closes [#6554](https://github.com/coveo/ui-kit/issues/6554)
- chore (atomic): migrated atomic-result-html to lit (#6538) ([b76337c](https://github.com/coveo/ui-kit/commits/b76337c)), closes [#6538](https://github.com/coveo/ui-kit/issues/6538)
- Migrate CollectionGuard functional component from Stencil to Lit (#6448) ([b05f128](https://github.com/coveo/ui-kit/commits/b05f128)), closes [#6448](https://github.com/coveo/ui-kit/issues/6448)
- chore: add Storybook MCP addon for AI agent integration (#6530) ([0d8ab1d](https://github.com/coveo/ui-kit/commits/0d8ab1d)), closes [#6530](https://github.com/coveo/ui-kit/issues/6530)
- chore: typo in vi.mock (#6537) ([7e801d8](https://github.com/coveo/ui-kit/commits/7e801d8)), closes [#6537](https://github.com/coveo/ui-kit/issues/6537)
- chore(atomic): add prop validation to atomic-facet (#6320) ([ffb79d5](https://github.com/coveo/ui-kit/commits/ffb79d5)), closes [#6320](https://github.com/coveo/ui-kit/issues/6320)
- chore(atomic): migrate atomic-focus-trap from Stencil to Lit (#6450) ([1a56993](https://github.com/coveo/ui-kit/commits/1a56993)), closes [#6450](https://github.com/coveo/ui-kit/issues/6450)
- feat: migrating handwritten documentation from docs.coveo.com (#6528) ([f5400d6](https://github.com/coveo/ui-kit/commits/f5400d6)), closes [#6528](https://github.com/coveo/ui-kit/issues/6528)

## 3.38.0

- docs: correct JSDoc grammar and terminology across packages (#6531) ([356975a](https://github.com/coveo/ui-kit/commits/356975a)), closes [#6531](https://github.com/coveo/ui-kit/issues/6531)
- chore: address security vulnerability by updating pino to version 10 (#6315) ([df9a0de](https://github.com/coveo/ui-kit/commits/df9a0de)), closes [#6315](https://github.com/coveo/ui-kit/issues/6315)
- chore: refactor Storybook shadow DOM queries using beforeEach hook to augment canvas (#6420) ([cb14e17](https://github.com/coveo/ui-kit/commits/cb14e17)), closes [#6420](https://github.com/coveo/ui-kit/issues/6420)
- chore: remove stencil-generated build artifacts from git tracking (#6500) ([e9f418f](https://github.com/coveo/ui-kit/commits/e9f418f)), closes [#6500](https://github.com/coveo/ui-kit/issues/6500)
- chore: shard ut in ci (#6505) ([9191ae8](https://github.com/coveo/ui-kit/commits/9191ae8)), closes [#6505](https://github.com/coveo/ui-kit/issues/6505)
- chore: solve `vi.mock(...).mockReturnValue()` is not a function. (#6520) ([c445ff7](https://github.com/coveo/ui-kit/commits/c445ff7)), closes [#6520](https://github.com/coveo/ui-kit/issues/6520)
- chore: update to Vitest 4 (#6327) ([344847a](https://github.com/coveo/ui-kit/commits/344847a)), closes [#6327](https://github.com/coveo/ui-kit/issues/6327)
- chore(atomic): migrate atomic-result-number (#6188) ([4baa234](https://github.com/coveo/ui-kit/commits/4baa234)), closes [#6188](https://github.com/coveo/ui-kit/issues/6188)
- chore(atomic): migrate ChildrenWrapper (#6446) ([439295d](https://github.com/coveo/ui-kit/commits/439295d)), closes [#6446](https://github.com/coveo/ui-kit/issues/6446)
- chore(atomic): migrate ResultChildrenGuard (#6447) ([101d727](https://github.com/coveo/ui-kit/commits/101d727)), closes [#6447](https://github.com/coveo/ui-kit/issues/6447)
- fix(atomic): allow multiple slotted components in atomic-commerce-search-box (#6461) ([7e8f726](https://github.com/coveo/ui-kit/commits/7e8f726)), closes [#6461](https://github.com/coveo/ui-kit/issues/6461)
- fix(atomic): searchHub/originLevel1 ignored in atomic-recs-interface initialize options (#6503) ([5e749f8](https://github.com/coveo/ui-kit/commits/5e749f8)), closes [#6503](https://github.com/coveo/ui-kit/issues/6503)
- chore (atomic): migrated atomic query error to lit (#6334) ([b57d672](https://github.com/coveo/ui-kit/commits/b57d672)), closes [#6334](https://github.com/coveo/ui-kit/issues/6334)
- Fix aside landmark accessibility: Add unique aria-labels to all aside elements (#6509) ([e4d8bfc](https://github.com/coveo/ui-kit/commits/e4d8bfc)), closes [#6509](https://github.com/coveo/ui-kit/issues/6509)
- Migrate atomic-numeric-range from Stencil to Lit (#6430) ([df456c9](https://github.com/coveo/ui-kit/commits/df456c9)), closes [#6430](https://github.com/coveo/ui-kit/issues/6430)
- Migrate ColorFacetCheckbox from Stencil to Lit (#6459) ([1ca729e](https://github.com/coveo/ui-kit/commits/1ca729e)), closes [#6459](https://github.com/coveo/ui-kit/issues/6459)
- Migrate SortContainer functional component from Stencil to Lit (#6458) ([5da7d61](https://github.com/coveo/ui-kit/commits/5da7d61)), closes [#6458](https://github.com/coveo/ui-kit/issues/6458)
- test: move a11y from playwright to storybook exclusively (#6474) ([8178da1](https://github.com/coveo/ui-kit/commits/8178da1)), closes [#6474](https://github.com/coveo/ui-kit/issues/6474)
- test: setup msw for atomic-commerce-search-box-instant-products (#6510) ([4a152cf](https://github.com/coveo/ui-kit/commits/4a152cf)), closes [#6510](https://github.com/coveo/ui-kit/issues/6510)
- test(atomic): replace potentially dangerous test URL with safe dummy domain (#6445) ([42837e2](https://github.com/coveo/ui-kit/commits/42837e2)), closes [#6445](https://github.com/coveo/ui-kit/issues/6445)
- feat(atomic): create placeholder Generate Answer button for builder preview (#6201) ([70f384f](https://github.com/coveo/ui-kit/commits/70f384f)), closes [#6201](https://github.com/coveo/ui-kit/issues/6201)

## 3.37.3

- test: manage REST API mocking through utilities wrapping MSW (#6177) ([1434a17](https://github.com/coveo/ui-kit/commits/1434a17)), closes [#6177](https://github.com/coveo/ui-kit/issues/6177)
- chore: do not run a11y automatically on stories (#6220) ([6751e86](https://github.com/coveo/ui-kit/commits/6751e86)), closes [#6220](https://github.com/coveo/ui-kit/issues/6220)
- chore(atomic): migrate atomic-load-more-results (#6217) ([ffc26c1](https://github.com/coveo/ui-kit/commits/ffc26c1)), closes [#6217](https://github.com/coveo/ui-kit/issues/6217)
- chore(atomic): migrate atomic-recs-interface (#6337) ([fc956f2](https://github.com/coveo/ui-kit/commits/fc956f2)), closes [#6337](https://github.com/coveo/ui-kit/issues/6337)
- chore(atomic): migrate atomic-result-text (#6206) ([3521050](https://github.com/coveo/ui-kit/commits/3521050)), closes [#6206](https://github.com/coveo/ui-kit/issues/6206)
- chore(atomic): migrate atomic-text (#6205) ([bf2294c](https://github.com/coveo/ui-kit/commits/bf2294c)), closes [#6205](https://github.com/coveo/ui-kit/issues/6205)
- docs:(atomic commerce): Add an intro page for atomic commerce (#6338) ([3bbce15](https://github.com/coveo/ui-kit/commits/3bbce15)), closes [#6338](https://github.com/coveo/ui-kit/issues/6338)

## 3.37.2

- fix(atomic): prevent facets from closing when active values are selected (#6208) ([47d1b97](https://github.com/coveo/ui-kit/commits/47d1b97)), closes [#6208](https://github.com/coveo/ui-kit/issues/6208)
- chore: improve workspace copilot instructions / prompts & atomic component boilerplates (#6165) ([7b06c77](https://github.com/coveo/ui-kit/commits/7b06c77)), closes [#6165](https://github.com/coveo/ui-kit/issues/6165)
- chore(atomic): migrate `atomic-html` (#6202) ([d204f17](https://github.com/coveo/ui-kit/commits/d204f17)), closes [#6202](https://github.com/coveo/ui-kit/issues/6202)
- chore(atomic): migrate atomic-result-list (#6189) ([eace955](https://github.com/coveo/ui-kit/commits/eace955)), closes [#6189](https://github.com/coveo/ui-kit/issues/6189)
- [Version Bump][skip ci]: ui-kit publish ([b33d02f](https://github.com/coveo/ui-kit/commits/b33d02f))
- chore (atomic): migrated atomic-result-children-template to lit (#6199) ([c0f6684](https://github.com/coveo/ui-kit/commits/c0f6684)), closes [#6199](https://github.com/coveo/ui-kit/issues/6199)
- ci: migrate to pnpm (#6135) ([00e44cd](https://github.com/coveo/ui-kit/commits/00e44cd)), closes [#6135](https://github.com/coveo/ui-kit/issues/6135)

## 3.37.1

- ci: migrate to pnpm (#6135) ([00e44cd](https://github.com/coveo/ui-kit/commits/00e44cd)), closes [#6135](https://github.com/coveo/ui-kit/issues/6135)
- chore(atomic): migrate `atomic-html` (#6202) ([d204f17](https://github.com/coveo/ui-kit/commits/d204f17)), closes [#6202](https://github.com/coveo/ui-kit/issues/6202)

## 3.37.0

- chore(atomic): add tests for display-options (#6148) ([b15b00c](https://github.com/coveo/ui-kit/commits/b15b00c)), closes [#6148](https://github.com/coveo/ui-kit/issues/6148)
- chore(atomic): improve item section stories (#6209) ([cb92e2d](https://github.com/coveo/ui-kit/commits/cb92e2d)), closes [#6209](https://github.com/coveo/ui-kit/issues/6209)
- chore(atomic): migrate atomic-external to lit (#6184) ([9235b73](https://github.com/coveo/ui-kit/commits/9235b73)), closes [#6184](https://github.com/coveo/ui-kit/issues/6184)
- chore(atomic): migrate atomic-facet (#5995) ([bbd2ea2](https://github.com/coveo/ui-kit/commits/bbd2ea2)), closes [#5995](https://github.com/coveo/ui-kit/issues/5995)
- chore(atomic): migrate atomic-result (#6134) ([006e0a8](https://github.com/coveo/ui-kit/commits/006e0a8)), closes [#6134](https://github.com/coveo/ui-kit/issues/6134)
- chore(atomic): migrate item-list-guard (#6196) ([bd74dc5](https://github.com/coveo/ui-kit/commits/bd74dc5)), closes [#6196](https://github.com/coveo/ui-kit/issues/6196)
- feat(atomic): accessibility updates (LENS-3853) (#6130) ([75b21af](https://github.com/coveo/ui-kit/commits/75b21af)), closes [#6130](https://github.com/coveo/ui-kit/issues/6130)
- feat(atomic): accessibility updates (locales) (#6200) ([ab843ee](https://github.com/coveo/ui-kit/commits/ab843ee)), closes [#6200](https://github.com/coveo/ui-kit/issues/6200)

## 3.36.0

- chore: enable MSW in dev (#6175) ([da90479](https://github.com/coveo/ui-kit/commits/da90479)), closes [#6175](https://github.com/coveo/ui-kit/issues/6175)
- chore(atomic): add custom lit converter for arrays (#6171) ([59d448c](https://github.com/coveo/ui-kit/commits/59d448c)), closes [#6171](https://github.com/coveo/ui-kit/issues/6171)
- chore(atomic): add mockConsole testing util (#6132) ([29d2a31](https://github.com/coveo/ui-kit/commits/29d2a31)), closes [#6132](https://github.com/coveo/ui-kit/issues/6132)
- chore(atomic): allow multiple default and named slots (#6107) ([568c441](https://github.com/coveo/ui-kit/commits/568c441)), closes [#6107](https://github.com/coveo/ui-kit/issues/6107)
- chore(atomic): migrate atomic-result-section-\* (#6113) ([d9eb32d](https://github.com/coveo/ui-kit/commits/d9eb32d)), closes [#6113](https://github.com/coveo/ui-kit/issues/6113)
- chore(atomic): migrate tab guard (#6197) ([1bc5f19](https://github.com/coveo/ui-kit/commits/1bc5f19)), closes [#6197](https://github.com/coveo/ui-kit/issues/6197)
- chore(atomic): rename ItemTemplateProvider (#6172) ([fc08bfc](https://github.com/coveo/ui-kit/commits/fc08bfc)), closes [#6172](https://github.com/coveo/ui-kit/issues/6172)
- chore(storybook): do use play over systematic afterEach (#6176) ([7224e9c](https://github.com/coveo/ui-kit/commits/7224e9c)), closes [#6176](https://github.com/coveo/ui-kit/issues/6176)
- chore (atomic): migrated atomic-result-template to lit (#6159) ([4b6574d](https://github.com/coveo/ui-kit/commits/4b6574d)), closes [#6159](https://github.com/coveo/ui-kit/issues/6159)
- feat(atomic): accessibility updates (LENS-3856) (#6160) ([7135cf5](https://github.com/coveo/ui-kit/commits/7135cf5)), closes [#6160](https://github.com/coveo/ui-kit/issues/6160)

## 3.35.5

- chore: setup MSW with Storybook and replace playwright network mocking (#6000) ([010586c](https://github.com/coveo/ui-kit/commits/010586c)), closes [#6000](https://github.com/coveo/ui-kit/issues/6000)

## 3.35.3

- fix(atomic-react): fix table layout (#6146) ([2cdc290](https://github.com/coveo/ui-kit/commits/2cdc290)), closes [#6146](https://github.com/coveo/ui-kit/issues/6146)
- chore (atomic): migrate ResultTemplateCommon (#6103) ([775960b](https://github.com/coveo/ui-kit/commits/775960b)), closes [#6103](https://github.com/coveo/ui-kit/issues/6103)
- chore: use docker for faster playwright setup (#6139) ([59cab65](https://github.com/coveo/ui-kit/commits/59cab65)), closes [#6139](https://github.com/coveo/ui-kit/issues/6139)
- chore(atomic insight): migrate atomic-insight-interface (#5889) ([5aaf044](https://github.com/coveo/ui-kit/commits/5aaf044)), closes [#5889](https://github.com/coveo/ui-kit/issues/5889)
- chore(atomic): mark Stencil functional components as deprecated (#6127) ([fdc0931](https://github.com/coveo/ui-kit/commits/fdc0931)), closes [#6127](https://github.com/coveo/ui-kit/issues/6127)
- chore(atomic): migrate atomic-search-box-instant-results (#6104) ([34aebcb](https://github.com/coveo/ui-kit/commits/34aebcb)), closes [#6104](https://github.com/coveo/ui-kit/issues/6104)
- chore(atomic): migrate atomic-search-box-query-suggestions (#6071) ([8ec8876](https://github.com/coveo/ui-kit/commits/8ec8876)), closes [#6071](https://github.com/coveo/ui-kit/issues/6071)
- chore(atomic): migrate result-template-decorators to reactive controllers (#6096) ([036092d](https://github.com/coveo/ui-kit/commits/036092d)), closes [#6096](https://github.com/coveo/ui-kit/issues/6096)
- chore(atomic): spy on mocks when possible (#6122) ([8de2d0d](https://github.com/coveo/ui-kit/commits/8de2d0d)), closes [#6122](https://github.com/coveo/ui-kit/issues/6122)
- feat(atomic): accessibility updates (LENS-3760) (#6117) ([5ef4bf9](https://github.com/coveo/ui-kit/commits/5ef4bf9)), closes [#6117](https://github.com/coveo/ui-kit/issues/6117)
- feat(atomic): add per-facet customization of the all categories button (#6111) ([045ac16](https://github.com/coveo/ui-kit/commits/045ac16)), closes [#6111](https://github.com/coveo/ui-kit/issues/6111)
- feat(atomic): set atomic version in analytics configuration when initializing interface with search ([b3e1736](https://github.com/coveo/ui-kit/commits/b3e1736)), closes [#6115](https://github.com/coveo/ui-kit/issues/6115)

## 3.34.0

- chore: more cleanup of dependencies in multiples packages (#6119) ([ff6c837](https://github.com/coveo/ui-kit/commits/ff6c837)), closes [#6119](https://github.com/coveo/ui-kit/issues/6119)
- chore(atomic): add missing console method mocks to avoid polluting test logs (#6099) ([94e6006](https://github.com/coveo/ui-kit/commits/94e6006)), closes [#6099](https://github.com/coveo/ui-kit/issues/6099)
- chore(atomic): add tests for sections.ts (#6110) ([6fb97ed](https://github.com/coveo/ui-kit/commits/6fb97ed)), closes [#6110](https://github.com/coveo/ui-kit/issues/6110)
- chore(atomic): add unit tests for buildQuickviewPreviewBar (#6098) ([272ceb1](https://github.com/coveo/ui-kit/commits/272ceb1)), closes [#6098](https://github.com/coveo/ui-kit/issues/6098)
- chore(atomic): add validate props reactive controller (#6100) ([45222ed](https://github.com/coveo/ui-kit/commits/45222ed)), closes [#6100](https://github.com/coveo/ui-kit/issues/6100)
- chore(atomic): disable flaky facet tests (#6118) ([1e8ec10](https://github.com/coveo/ui-kit/commits/1e8ec10)), closes [#6118](https://github.com/coveo/ui-kit/issues/6118)
- chore(atomic): migrate atomic-relevance-inspector (#6089) ([af85860](https://github.com/coveo/ui-kit/commits/af85860)), closes [#6089](https://github.com/coveo/ui-kit/issues/6089)
- chore(atomic): migrate atomic-search-box-recent-queries (#6080) ([a9fe081](https://github.com/coveo/ui-kit/commits/a9fe081)), closes [#6080](https://github.com/coveo/ui-kit/issues/6080)
- chore(atomic): migrate atomic-search-interface (#5990) ([feafe1d](https://github.com/coveo/ui-kit/commits/feafe1d)), closes [#5990](https://github.com/coveo/ui-kit/issues/5990)
- chore(atomic): move item layout and custom render logic in reactive controllers (#6112) ([ae125ca](https://github.com/coveo/ui-kit/commits/ae125ca)), closes [#6112](https://github.com/coveo/ui-kit/issues/6112)
- chore(deps): update tailwind to v4.1.13 j:kit-282 (#6037) ([7f2de6a](https://github.com/coveo/ui-kit/commits/7f2de6a)), closes [#6037](https://github.com/coveo/ui-kit/issues/6037)
- fix(atomic): ensure fieldsToInclude always get updated/registered when changed and during init (#610 ([4a7feb6](https://github.com/coveo/ui-kit/commits/4a7feb6)), closes [#6105](https://github.com/coveo/ui-kit/issues/6105)
- chore (atomic): migrated atomic-pager to lit (#6084) ([c894ef6](https://github.com/coveo/ui-kit/commits/c894ef6)), closes [#6084](https://github.com/coveo/ui-kit/issues/6084)
- feat(atomic commerce): Use 'product' instead of 'result' consistently in public strings (#6097) ([e2e8e2b](https://github.com/coveo/ui-kit/commits/e2e8e2b)), closes [#6097](https://github.com/coveo/ui-kit/issues/6097)

## 3.33.8

- chore(atomic commerce): deprecate language property and add updateLocale method on atomic-commerce-i ([fb9007a](https://github.com/coveo/ui-kit/commits/fb9007a)), closes [#6054](https://github.com/coveo/ui-kit/issues/6054)
- chore(atomic): add tests for depends-on (#6093) ([b3ff08c](https://github.com/coveo/ui-kit/commits/b3ff08c)), closes [#6093](https://github.com/coveo/ui-kit/issues/6093)
- chore(atomic): add tests for format-common (#6094) ([4d6d9f2](https://github.com/coveo/ui-kit/commits/4d6d9f2)), closes [#6094](https://github.com/coveo/ui-kit/issues/6094)
- chore(atomic): add tests for sections.ts (#6095) ([219ba43](https://github.com/coveo/ui-kit/commits/219ba43)), closes [#6095](https://github.com/coveo/ui-kit/issues/6095)
- chore(atomic): extract layout/breakpoint logic to reactive controllers (#6074) ([7b8cb1a](https://github.com/coveo/ui-kit/commits/7b8cb1a)), closes [#6074](https://github.com/coveo/ui-kit/issues/6074)
- chore(atomic): refactor suggestions-common.ts (#6068) ([73e65ae](https://github.com/coveo/ui-kit/commits/73e65ae)), closes [#6068](https://github.com/coveo/ui-kit/issues/6068)
- chore(atomic): render atomic search interface fixture children in real slots (#6083) ([8b86f3c](https://github.com/coveo/ui-kit/commits/8b86f3c)), closes [#6083](https://github.com/coveo/ui-kit/issues/6083)
- chore(atomic): render search box suggestion components as slotted children (#6085) ([f156a8d](https://github.com/coveo/ui-kit/commits/f156a8d)), closes [#6085](https://github.com/coveo/ui-kit/issues/6085)
- chore(storybook): make logo click redirect to introduction page (#6092) ([f68a2ba](https://github.com/coveo/ui-kit/commits/f68a2ba)), closes [#6092](https://github.com/coveo/ui-kit/issues/6092)
- chore (commerce): e2e tests cleanup (#6090) ([1a83fe6](https://github.com/coveo/ui-kit/commits/1a83fe6)), closes [#6090](https://github.com/coveo/ui-kit/issues/6090)
- chore (commerce): harmonize atomic commerce query summary tests to follow structure from atomic sear ([48c0888](https://github.com/coveo/ui-kit/commits/48c0888)), closes [#6069](https://github.com/coveo/ui-kit/issues/6069)

## 3.33.7

- chore: cleanup dependencies in atomic package (#6070) ([0ac5bd8](https://github.com/coveo/ui-kit/commits/0ac5bd8)), closes [#6070](https://github.com/coveo/ui-kit/issues/6070)
- chore: remove unused dev dependencies from root package.json (#6058) ([98b9e67](https://github.com/coveo/ui-kit/commits/98b9e67)), closes [#6058](https://github.com/coveo/ui-kit/issues/6058)
- chore(atomic): add missing tests for utility functions (#6046) ([db98f39](https://github.com/coveo/ui-kit/commits/db98f39)), closes [#6046](https://github.com/coveo/ui-kit/issues/6046)
- chore(atomic): add UT for suggestions-common.ts (#6051) ([42e9638](https://github.com/coveo/ui-kit/commits/42e9638)), closes [#6051](https://github.com/coveo/ui-kit/issues/6051)
- chore(atomic): migrate atomic-modal (#6033) ([5fd1a2b](https://github.com/coveo/ui-kit/commits/5fd1a2b)), closes [#6033](https://github.com/coveo/ui-kit/issues/6033)
- chore(atomic): remove border-color fallback from global styles (#6012) ([92d78a0](https://github.com/coveo/ui-kit/commits/92d78a0)), closes [#6012](https://github.com/coveo/ui-kit/issues/6012)
- chore(query summary): migrate atomic-query-summary (#6025) ([25218e2](https://github.com/coveo/ui-kit/commits/25218e2)), closes [#6025](https://github.com/coveo/ui-kit/issues/6025)

## 3.33.6

- [Version Bump][skip ci]: ui-kit publish ([a3fb13e](https://github.com/coveo/ui-kit/commits/a3fb13e))
- chore(atomic): harmonize descriptions in component ut / e2e (#6044) ([4c30048](https://github.com/coveo/ui-kit/commits/4c30048)), closes [#6044](https://github.com/coveo/ui-kit/issues/6044)
- chore(atomic): move computeNumberOfStars into dedicated rating-utils file (#6045) ([0b6ca95](https://github.com/coveo/ui-kit/commits/0b6ca95)), closes [#6045](https://github.com/coveo/ui-kit/issues/6045)

## 3.33.5

- chore(atomic): harmonize descriptions in component ut / e2e (#6044) ([4c30048](https://github.com/coveo/ui-kit/commits/4c30048)), closes [#6044](https://github.com/coveo/ui-kit/issues/6044)
- chore(atomic): move computeNumberOfStars into dedicated rating-utils file (#6045) ([0b6ca95](https://github.com/coveo/ui-kit/commits/0b6ca95)), closes [#6045](https://github.com/coveo/ui-kit/issues/6045)

## 3.33.4

- chore: deduplicate dependencies in create-atomic-\* (#6029) ([ba54e8e](https://github.com/coveo/ui-kit/commits/ba54e8e)), closes [#6029](https://github.com/coveo/ui-kit/issues/6029)
- chore: fix vitest config (#6019) ([bd83d59](https://github.com/coveo/ui-kit/commits/bd83d59)), closes [#6019](https://github.com/coveo/ui-kit/issues/6019)
- chore(atomic commerce): rework atomic-commerce-search-interface unit tests (#6036) ([79e7bcb](https://github.com/coveo/ui-kit/commits/79e7bcb)), closes [#6036](https://github.com/coveo/ui-kit/issues/6036)
- chore(atomic insight): migrate IconButton functional component (#5976) ([8b47cb0](https://github.com/coveo/ui-kit/commits/8b47cb0)), closes [#5976](https://github.com/coveo/ui-kit/issues/5976)
- chore(atomic): use cssnano instead of lightningcss for minification (#6047) ([0d03e37](https://github.com/coveo/ui-kit/commits/0d03e37)), closes [#6047](https://github.com/coveo/ui-kit/issues/6047)
- docs: Fixed broken links (#5957) ([6c63261](https://github.com/coveo/ui-kit/commits/6c63261)), closes [#5957](https://github.com/coveo/ui-kit/issues/5957)
- (docs): Remove request duration info on the atomic-commerce-query-summary component (#6007) ([009880b](https://github.com/coveo/ui-kit/commits/009880b)), closes [#6007](https://github.com/coveo/ui-kit/issues/6007)

## 3.33.3

- fix(atomic commerce): missing min-height for atomic-product-excerpt/description (#5969) ([d2100f1](https://github.com/coveo/ui-kit/commits/d2100f1)), closes [#5969](https://github.com/coveo/ui-kit/issues/5969)
- fix(atomic commerce): prevent scroll to top on product children selection/hover in grid mode (#5997) ([5fc0927](https://github.com/coveo/ui-kit/commits/5fc0927)), closes [#5997](https://github.com/coveo/ui-kit/issues/5997)
- fix(atomic): fix product children placement in grid mode (#5949) ([42b40cc](https://github.com/coveo/ui-kit/commits/42b40cc)), closes [#5949](https://github.com/coveo/ui-kit/issues/5949)
- chore(atomic): deduplicate item list styles (#5944) ([9288f5b](https://github.com/coveo/ui-kit/commits/9288f5b)), closes [#5944](https://github.com/coveo/ui-kit/issues/5944)
- chore(atomic): migrate atomic-\*-section-actions styles (#5937) ([64b67bf](https://github.com/coveo/ui-kit/commits/64b67bf)), closes [#5937](https://github.com/coveo/ui-kit/issues/5937)
- chore(atomic): migrate atomic-\*-section-badges styles (#5938) ([f1dd16d](https://github.com/coveo/ui-kit/commits/f1dd16d)), closes [#5938](https://github.com/coveo/ui-kit/issues/5938)
- chore(atomic): migrate atomic-\*-section-children styles (#5945) ([94eed6f](https://github.com/coveo/ui-kit/commits/94eed6f)), closes [#5945](https://github.com/coveo/ui-kit/issues/5945)
- chore(atomic): migrate atomic-\*-section-emphasized styles (#5902) ([ac50552](https://github.com/coveo/ui-kit/commits/ac50552)), closes [#5902](https://github.com/coveo/ui-kit/issues/5902)
- chore(atomic): migrate atomic-\*-section-excerpt styles (#5936) ([ee24f8b](https://github.com/coveo/ui-kit/commits/ee24f8b)), closes [#5936](https://github.com/coveo/ui-kit/issues/5936)
- chore(atomic): migrate atomic-\*-section-metadata styles (#5935) ([793842a](https://github.com/coveo/ui-kit/commits/793842a)), closes [#5935](https://github.com/coveo/ui-kit/issues/5935)
- chore(atomic): migrate atomic-\*-section-title styles (#5939) ([7446e74](https://github.com/coveo/ui-kit/commits/7446e74)), closes [#5939](https://github.com/coveo/ui-kit/issues/5939)
- chore(atomic): migrate atomic-\*-section-visual styles (#5941) ([e92dd0e](https://github.com/coveo/ui-kit/commits/e92dd0e)), closes [#5941](https://github.com/coveo/ui-kit/issues/5941)
- chore(atomic): migrate template system common styles to custom utilities (#5907) ([f230cfe](https://github.com/coveo/ui-kit/commits/f230cfe)), closes [#5907](https://github.com/coveo/ui-kit/issues/5907)
- chore(atomic): remove unused template from component generation script (#5991) ([beedda1](https://github.com/coveo/ui-kit/commits/beedda1)), closes [#5991](https://github.com/coveo/ui-kit/issues/5991)
- chore(deps): update tailwind to v4.1.12 j:kit-282 (#5960) ([8f4654f](https://github.com/coveo/ui-kit/commits/8f4654f)), closes [#5960](https://github.com/coveo/ui-kit/issues/5960)
- docs: document default slot of `atomic-commerce-layout` (#5979) ([ad23431](https://github.com/coveo/ui-kit/commits/ad23431)), closes [#5979](https://github.com/coveo/ui-kit/issues/5979)
- refactor(atomic): rewrite `injectStylesForNowShadowDom` as `LightDomMixin` to expose `injectStyles` ([e994ef8](https://github.com/coveo/ui-kit/commits/e994ef8)), closes [#5987](https://github.com/coveo/ui-kit/issues/5987)
- ci: stop building storybook twice (#5977) ([bcfdb15](https://github.com/coveo/ui-kit/commits/bcfdb15)), closes [#5977](https://github.com/coveo/ui-kit/issues/5977) [#5733](https://github.com/coveo/ui-kit/issues/5733)

## 3.33.2

- fix: expose rga internals for angular availability (#5958) ([d452d4f](https://github.com/coveo/ui-kit/commits/d452d4f)), closes [#5958](https://github.com/coveo/ui-kit/issues/5958)
- fix(atomic commerce): fix loader not detecting components in template elements (#5900) ([d375af8](https://github.com/coveo/ui-kit/commits/d375af8)), closes [#5900](https://github.com/coveo/ui-kit/issues/5900)
- fix(atomic-react): make `atomic-commerce-layout` work in atomic-react (#5956) ([c14b812](https://github.com/coveo/ui-kit/commits/c14b812)), closes [#5956](https://github.com/coveo/ui-kit/issues/5956)
- fix(atomic): add variable to control number of rows in atomic-commerce-recommendation-list (#5952) ([0c3aaea](https://github.com/coveo/ui-kit/commits/0c3aaea)), closes [#5952](https://github.com/coveo/ui-kit/issues/5952)
- fix(atomic): atomic-commerce-facets not rerendering when the controller changes (#5932) ([3f2634b](https://github.com/coveo/ui-kit/commits/3f2634b)), closes [#5932](https://github.com/coveo/ui-kit/issues/5932)
- fix(atomic): fully hide modal on close (#5954) ([01f96a0](https://github.com/coveo/ui-kit/commits/01f96a0)), closes [#5954](https://github.com/coveo/ui-kit/issues/5954)
- chore: migrate to storybook9 (#5916) ([b26bff1](https://github.com/coveo/ui-kit/commits/b26bff1)), closes [#5916](https://github.com/coveo/ui-kit/issues/5916)
- chore(atomic): migrate atomic-\*-section-bottom-metadata styles (#5940) ([dc575f4](https://github.com/coveo/ui-kit/commits/dc575f4)), closes [#5940](https://github.com/coveo/ui-kit/issues/5940)
- chore(atomic): migrate atomic-search-layout (#5877) ([b2172dd](https://github.com/coveo/ui-kit/commits/b2172dd)), closes [#5877](https://github.com/coveo/ui-kit/issues/5877)
- refactor(atomic): decouple the lang folder generation from the atomic-search-interface (#5971) ([ffab1e6](https://github.com/coveo/ui-kit/commits/ffab1e6)), closes [#5971](https://github.com/coveo/ui-kit/issues/5971)
- docs(atomic): intro and example pages for commerce (#5929) ([ef096f9](https://github.com/coveo/ui-kit/commits/ef096f9)), closes [#5929](https://github.com/coveo/ui-kit/issues/5929)

## 3.33.1

- chore: address forgotten PR comments (#5923) ([079ffaa](https://github.com/coveo/ui-kit/commits/079ffaa)), closes [#5923](https://github.com/coveo/ui-kit/issues/5923) [#5911](https://github.com/coveo/ui-kit/issues/5911)
- chore(atomic): add common utilities for sections (#5904) ([24961c6](https://github.com/coveo/ui-kit/commits/24961c6)), closes [#5904](https://github.com/coveo/ui-kit/issues/5904)
- chore(atomic): avoid running tailwind styles processing build step on custom utilities (#5894) ([15921eb](https://github.com/coveo/ui-kit/commits/15921eb)), closes [#5894](https://github.com/coveo/ui-kit/issues/5894)
- chore(atomic): make isCollapsible false by default in `atomic-product-description` (#5963) ([6b5b4fb](https://github.com/coveo/ui-kit/commits/6b5b4fb)), closes [#5963](https://github.com/coveo/ui-kit/issues/5963)
- chore(atomic): migrate common facet stylesheets to CSSStylesheet objects (#5895) ([376aa43](https://github.com/coveo/ui-kit/commits/376aa43)), closes [#5895](https://github.com/coveo/ui-kit/issues/5895)
- docs(atomic): internal contributing documentation (#5873) ([9e3f116](https://github.com/coveo/ui-kit/commits/9e3f116)), closes [#5873](https://github.com/coveo/ui-kit/issues/5873)
- fix: limit date input max to `9999-12-31` by default (#5926) ([816ff15](https://github.com/coveo/ui-kit/commits/816ff15)), closes [#5926](https://github.com/coveo/ui-kit/issues/5926)
- fix(atomic): make 'more results for' clickable in commerce facet search - regular and category facet ([854da58](https://github.com/coveo/ui-kit/commits/854da58)), closes [#5943](https://github.com/coveo/ui-kit/issues/5943)
- fix(atomic): make product children click open the product page (#5953) ([91e6d02](https://github.com/coveo/ui-kit/commits/91e6d02)), closes [#5953](https://github.com/coveo/ui-kit/issues/5953)
- fix(atomic): show No label on breadcrumbs when no facet name (#5934) ([c0a48ac](https://github.com/coveo/ui-kit/commits/c0a48ac)), closes [#5934](https://github.com/coveo/ui-kit/issues/5934)
- fix(atomic): timeframe facet e2e test (#5950) ([beb9256](https://github.com/coveo/ui-kit/commits/beb9256)), closes [#5950](https://github.com/coveo/ui-kit/issues/5950)
- refactor(atomic): remove displayIf directive; render nothing instead (#5920) ([8a7cc3c](https://github.com/coveo/ui-kit/commits/8a7cc3c)), closes [#5920](https://github.com/coveo/ui-kit/issues/5920)

## 3.33.0

- chore: misc type annot & jsdoc (#5914) ([5c80e12](https://github.com/coveo/ui-kit/commits/5c80e12)), closes [#5914](https://github.com/coveo/ui-kit/issues/5914)
- chore(atomic commerce): remove InitializeBindingsMixin on atomic commerce components (#5861) ([ffa37af](https://github.com/coveo/ui-kit/commits/ffa37af)), closes [#5861](https://github.com/coveo/ui-kit/issues/5861)
- chore(atomic): add styles support to ItemSectionMixin (#5901) ([4dbee2e](https://github.com/coveo/ui-kit/commits/4dbee2e)), closes [#5901](https://github.com/coveo/ui-kit/issues/5901)
- chore(atomic): adjust generate-component and templates for css-in-js (#5874) ([f565c74](https://github.com/coveo/ui-kit/commits/f565c74)), closes [#5874](https://github.com/coveo/ui-kit/issues/5874)
- chore(atomic): convert .css.tw component stylesheets to css-in-js (#5868) ([240cf04](https://github.com/coveo/ui-kit/commits/240cf04)), closes [#5868](https://github.com/coveo/ui-kit/issues/5868)
- chore(atomic): remove deprecation mark on initializeBindings (#5886) ([b4dc9fa](https://github.com/coveo/ui-kit/commits/b4dc9fa)), closes [#5886](https://github.com/coveo/ui-kit/issues/5886)
- chore(atomic): remove extra stylesheet for refine modals (#5791) ([e52b612](https://github.com/coveo/ui-kit/commits/e52b612)), closes [#5791](https://github.com/coveo/ui-kit/issues/5791)
- chore(atomic): rework mdx template (#5870) ([ee123c0](https://github.com/coveo/ui-kit/commits/ee123c0)), closes [#5870](https://github.com/coveo/ui-kit/issues/5870)
- chore(test): accessibility violations (#5917) ([4146434](https://github.com/coveo/ui-kit/commits/4146434)), closes [#5917](https://github.com/coveo/ui-kit/issues/5917)
- fix: do not wait for 1st discover to avoid race conditions (#5899) ([6d5da1f](https://github.com/coveo/ui-kit/commits/6d5da1f)), closes [#5899](https://github.com/coveo/ui-kit/issues/5899)
- fix: move store & searchOrListing to private (#5912) ([a7f6dca](https://github.com/coveo/ui-kit/commits/a7f6dca)), closes [#5912](https://github.com/coveo/ui-kit/issues/5912)
- fix: require slotId for recommendation-list (#5913) ([cca67eb](https://github.com/coveo/ui-kit/commits/cca67eb)), closes [#5913](https://github.com/coveo/ui-kit/issues/5913)
- fix(atomic commerce): keep atomic-commerce-facet-numeric values visible while loading new values (#5 ([9c85c3e](https://github.com/coveo/ui-kit/commits/9c85c3e)), closes [#5860](https://github.com/coveo/ui-kit/issues/5860)
- fix(atomic): fix error with atomic-product-link when selecting instant product (#5843) ([8f536a8](https://github.com/coveo/ui-kit/commits/8f536a8)), closes [#5843](https://github.com/coveo/ui-kit/issues/5843)
- fix(headless commerce): keep reference to original response ID in product & send correct response ID ([a80458f](https://github.com/coveo/ui-kit/commits/a80458f)), closes [#5879](https://github.com/coveo/ui-kit/issues/5879)
- feat: deprecate `AtomicProductText.enableHighlight` and `AtomicCommerceInterface.reflectStateInUrl` ([6d04e1b](https://github.com/coveo/ui-kit/commits/6d04e1b)), closes [#5911](https://github.com/coveo/ui-kit/issues/5911)
- feat: remove conditions attribute to fit with jsdoc (#5910) ([353d5c2](https://github.com/coveo/ui-kit/commits/353d5c2)), closes [#5910](https://github.com/coveo/ui-kit/issues/5910)
- feat(quickview): provide title to iframe (#5908) ([9671931](https://github.com/coveo/ui-kit/commits/9671931)), closes [#5908](https://github.com/coveo/ui-kit/issues/5908)
- docs: broken links (#5825) ([6976ef9](https://github.com/coveo/ui-kit/commits/6976ef9)), closes [#5825](https://github.com/coveo/ui-kit/issues/5825)
- docs(atomic): adjust atomic-results-per-page documentation (#5875) ([228c927](https://github.com/coveo/ui-kit/commits/228c927)), closes [#5875](https://github.com/coveo/ui-kit/issues/5875)
- docs(atomic): change storybook titles to proper use cases (#5856) ([5a4b25e](https://github.com/coveo/ui-kit/commits/5a4b25e)), closes [#5856](https://github.com/coveo/ui-kit/issues/5856)
- docs(atomic): permanentid in lower case (#5864) ([8b35655](https://github.com/coveo/ui-kit/commits/8b35655)), closes [#5864](https://github.com/coveo/ui-kit/issues/5864)
- docs(atomic): sortCriteria combination for Atomic (#5855) ([aaa8773](https://github.com/coveo/ui-kit/commits/aaa8773)), closes [#5855](https://github.com/coveo/ui-kit/issues/5855)
- refactor(atomic): simplify atomic-commerce-layout (#5876) ([90b8a27](https://github.com/coveo/ui-kit/commits/90b8a27)), closes [#5876](https://github.com/coveo/ui-kit/issues/5876)
- test(atomic): fix broken e2e tests (#5881) ([648ded2](https://github.com/coveo/ui-kit/commits/648ded2)), closes [#5881](https://github.com/coveo/ui-kit/issues/5881)

## 3.32.3

- chore(atomic): add Playwright tests for generated answer citations (#5772) ([53d5075](https://github.com/coveo/ui-kit/commits/53d5075)), closes [#5772](https://github.com/coveo/ui-kit/issues/5772)
- chore(atomic): migrate atomic-results-per-page (#5807) ([8f46a79](https://github.com/coveo/ui-kit/commits/8f46a79)), closes [#5807](https://github.com/coveo/ui-kit/issues/5807)
- fix(atomic): badly formatted aria-label on facet values (#5863) ([51b8e34](https://github.com/coveo/ui-kit/commits/51b8e34)), closes [#5863](https://github.com/coveo/ui-kit/issues/5863)
- fix(atomic): commerce-layout margin (#5862) ([ba48ee5](https://github.com/coveo/ui-kit/commits/ba48ee5)), closes [#5862](https://github.com/coveo/ui-kit/issues/5862)
- docs(atomic): standardize storybook (#5854) ([54b9400](https://github.com/coveo/ui-kit/commits/54b9400)), closes [#5854](https://github.com/coveo/ui-kit/issues/5854)

## 3.32.2

- fix(atomic): use commerce headless version instead of search version (#5827) ([eb91994](https://github.com/coveo/ui-kit/commits/eb91994)), closes [#5827](https://github.com/coveo/ui-kit/issues/5827)

## 3.32.1

- fix: observer stencil more and always (#5853) ([aae3cee](https://github.com/coveo/ui-kit/commits/aae3cee)), closes [#5853](https://github.com/coveo/ui-kit/issues/5853)
- fix(atomic): improve product children layout for any child count (#5826) ([029b11d](https://github.com/coveo/ui-kit/commits/029b11d)), closes [#5826](https://github.com/coveo/ui-kit/issues/5826)
- chore(atomic): add postcss/tailwindcss support for CSSStylesheets (#5808) ([c1cda14](https://github.com/coveo/ui-kit/commits/c1cda14)), closes [#5808](https://github.com/coveo/ui-kit/issues/5808)
- chore(atomic): atomic-product-multi-value-text font size override not applied correctly (#5806) ([e613f7f](https://github.com/coveo/ui-kit/commits/e613f7f)), closes [#5806](https://github.com/coveo/ui-kit/issues/5806) [github.com/coveo/ui-kit/pull/5802/files#diff-913ab5c20cb2c3af53f6e5de776c7b0cd155ecfbae2b4fdf6e241cefee4c0a91](https://github.com/coveo/ui-kit/pull/5802/files#diff-913ab5c20cb2c3af53f6e5de776c7b0cd155ecfbae2b4fdf6e241cefee4c0a91)
- perf: remove initializePopover unused code from commerce facets (#5847) ([c45ce38](https://github.com/coveo/ui-kit/commits/c45ce38)), closes [#5847](https://github.com/coveo/ui-kit/issues/5847)
- style: lint forgotten files (#5848) ([8b77db5](https://github.com/coveo/ui-kit/commits/8b77db5)), closes [#5848](https://github.com/coveo/ui-kit/issues/5848)

## 3.32.0

- chore: fix atomic dev command (#5813) ([ff5a3b5](https://github.com/coveo/ui-kit/commits/ff5a3b5)), closes [#5813](https://github.com/coveo/ui-kit/issues/5813)
- chore: migrate atomic-product-section-\* from Stencil to Lit (#5707) ([b7fe622](https://github.com/coveo/ui-kit/commits/b7fe622)), closes [#5707](https://github.com/coveo/ui-kit/issues/5707) [#5697](https://github.com/coveo/ui-kit/issues/5697)
- chore: migrate from master to main (#5822) ([5372fa4](https://github.com/coveo/ui-kit/commits/5372fa4)), closes [#5822](https://github.com/coveo/ui-kit/issues/5822)
- chore: update dependencies (major) (#5793) ([8cbf5bc](https://github.com/coveo/ui-kit/commits/8cbf5bc)), closes [#5793](https://github.com/coveo/ui-kit/issues/5793)
- chore(atomic): fix failing atomic-commerce-breadbox e2e tests (#5839) ([9a98005](https://github.com/coveo/ui-kit/commits/9a98005)), closes [#5839](https://github.com/coveo/ui-kit/issues/5839)
- chore(atomic): migrate all commerce facets (#5750) ([93f09ad](https://github.com/coveo/ui-kit/commits/93f09ad)), closes [#5750](https://github.com/coveo/ui-kit/issues/5750)
- chore(atomic): migrate atomic-aria-live (#5753) ([1707e4b](https://github.com/coveo/ui-kit/commits/1707e4b)), closes [#5753](https://github.com/coveo/ui-kit/issues/5753)
- chore(atomic): migrate atomic-product-description (#5747) ([8974972](https://github.com/coveo/ui-kit/commits/8974972)), closes [#5747](https://github.com/coveo/ui-kit/issues/5747)
- chore(atomic): migrate atomic-product-field-condition (#5722) ([5a0e0a9](https://github.com/coveo/ui-kit/commits/5a0e0a9)), closes [#5722](https://github.com/coveo/ui-kit/issues/5722)
- chore(atomic): migrate atomic-product-image (#5731) ([be03980](https://github.com/coveo/ui-kit/commits/be03980)), closes [#5731](https://github.com/coveo/ui-kit/issues/5731)
- chore(atomic): migrate atomic-product-rating from Stencil to Lit (#5716) ([9d27353](https://github.com/coveo/ui-kit/commits/9d27353)), closes [#5716](https://github.com/coveo/ui-kit/issues/5716) [#5696](https://github.com/coveo/ui-kit/issues/5696)
- chore(atomic): mock console error (#5792) ([dc5c5ca](https://github.com/coveo/ui-kit/commits/dc5c5ca)), closes [#5792](https://github.com/coveo/ui-kit/issues/5792)
- chore(atomic): remove atomic-commerce-load-more-products unnecessary stylesheets (#5799) ([56bf0dc](https://github.com/coveo/ui-kit/commits/56bf0dc)), closes [#5799](https://github.com/coveo/ui-kit/issues/5799)
- chore(atomic): remove atomic-commerce-query-summary unnecessary stylesheets (#5797) ([effb9aa](https://github.com/coveo/ui-kit/commits/effb9aa)), closes [#5797](https://github.com/coveo/ui-kit/issues/5797)
- chore(atomic): remove atomic-commerce-sort-dropdown unnecessary stylesheets (#5800) ([83cae07](https://github.com/coveo/ui-kit/commits/83cae07)), closes [#5800](https://github.com/coveo/ui-kit/issues/5800)
- chore(atomic): remove atomic-icon unnecessary stylesheets (#5795) ([a4101f1](https://github.com/coveo/ui-kit/commits/a4101f1)), closes [#5795](https://github.com/coveo/ui-kit/issues/5795)
- chore(atomic): remove atomic-product-description/excerpt unnecessary stylesheets (#5796) ([8f16e45](https://github.com/coveo/ui-kit/commits/8f16e45)), closes [#5796](https://github.com/coveo/ui-kit/issues/5796)
- chore(atomic): remove atomic-product-multi-value-text unnecessary stylesheets (#5801) ([1f2258b](https://github.com/coveo/ui-kit/commits/1f2258b)), closes [#5801](https://github.com/coveo/ui-kit/issues/5801)
- chore(atomic): remove atomic-product-price unnecessary stylesheets (#5802) ([50321ec](https://github.com/coveo/ui-kit/commits/50321ec)), closes [#5802](https://github.com/coveo/ui-kit/issues/5802)
- chore(atomic): remove commerce interfaces unnecessary stylesheets (#5794) ([5bcab92](https://github.com/coveo/ui-kit/commits/5bcab92)), closes [#5794](https://github.com/coveo/ui-kit/issues/5794)
- chore(deps): lock file maintenance j:kit-282 (#5810) ([c408fd2](https://github.com/coveo/ui-kit/commits/c408fd2)), closes [#5810](https://github.com/coveo/ui-kit/issues/5810)
- test(atomic): add search interface fixture (#5786) ([2508f3c](https://github.com/coveo/ui-kit/commits/2508f3c)), closes [#5786](https://github.com/coveo/ui-kit/issues/5786)
- test(atomic): hopefully reduce flakiness in this file (#5838) ([c364ede](https://github.com/coveo/ui-kit/commits/c364ede)), closes [#5838](https://github.com/coveo/ui-kit/issues/5838)
- fix(atomic): correct Traditional Chinese translation for "search" (#5814) ([aeda47b](https://github.com/coveo/ui-kit/commits/aeda47b)), closes [#5814](https://github.com/coveo/ui-kit/issues/5814)
- fix(atomic): ensure component styles dont break when using @import rules (#5790) ([dbdab38](https://github.com/coveo/ui-kit/commits/dbdab38)), closes [#5790](https://github.com/coveo/ui-kit/issues/5790)
- fix(atomic): ensure CoveoAtomic.version is defined (#5777) ([c512b81](https://github.com/coveo/ui-kit/commits/c512b81)), closes [#5777](https://github.com/coveo/ui-kit/issues/5777)
- fix(atomic): inject tailwind properties in withTailwindStyles decorator instead of default theme (#5 ([b96a0aa](https://github.com/coveo/ui-kit/commits/b96a0aa)), closes [#5760](https://github.com/coveo/ui-kit/issues/5760)
- fix(atomic): prevent infinite loading in ChildrenUpdateCompleteMixin when child components have erro ([c8c66d8](https://github.com/coveo/ui-kit/commits/c8c66d8)), closes [#5829](https://github.com/coveo/ui-kit/issues/5829)
- fix(atomic): remove not working expandable-text part (#5824) ([bf3a34c](https://github.com/coveo/ui-kit/commits/bf3a34c)), closes [#5824](https://github.com/coveo/ui-kit/issues/5824)
- fix(deps): update all dependencies j:kit-282 (#5770) ([214bb00](https://github.com/coveo/ui-kit/commits/214bb00)), closes [#5770](https://github.com/coveo/ui-kit/issues/5770)
- fix(headless): bubble api error to the state after renew access token fails (#5589) ([8348a39](https://github.com/coveo/ui-kit/commits/8348a39)), closes [#5589](https://github.com/coveo/ui-kit/issues/5589)
- feat: Migrate monorepo build system from NX to Turborepo (#5733) ([e7e1237](https://github.com/coveo/ui-kit/commits/e7e1237)), closes [#5733](https://github.com/coveo/ui-kit/issues/5733)
- feat(atomic): add logic for pdf citation anchoring with page number (#5788) ([56d3242](https://github.com/coveo/ui-kit/commits/56d3242)), closes [#5788](https://github.com/coveo/ui-kit/issues/5788)
- refactor(atomic): change interface-common into a reactiveController (#5773) ([220482c](https://github.com/coveo/ui-kit/commits/220482c)), closes [#5773](https://github.com/coveo/ui-kit/issues/5773)

## 3.31.1

- chore: allow prerelease on CI (#5756) ([de2c411](https://github.com/coveo/ui-kit/commits/de2c411)), closes [#5756](https://github.com/coveo/ui-kit/issues/5756)
- chore: enable noUnusedVariables rule (#5670) ([6809d57](https://github.com/coveo/ui-kit/commits/6809d57)), closes [#5670](https://github.com/coveo/ui-kit/issues/5670)
- chore(atomic): add SlotsForNoShadowDOM mixin (#5664) ([4b54d2b](https://github.com/coveo/ui-kit/commits/4b54d2b)), closes [#5664](https://github.com/coveo/ui-kit/issues/5664)
- chore(atomic): deprecate internal ArrayProp (#5778) ([a78af0e](https://github.com/coveo/ui-kit/commits/a78af0e)), closes [#5778](https://github.com/coveo/ui-kit/issues/5778)
- chore(atomic): migrate atomic-product-excerpt (#5735) ([7d5a246](https://github.com/coveo/ui-kit/commits/7d5a246)), closes [#5735](https://github.com/coveo/ui-kit/issues/5735)
- chore(atomic): migrate atomic-product-link (#5618) ([20e0245](https://github.com/coveo/ui-kit/commits/20e0245)), closes [#5618](https://github.com/coveo/ui-kit/issues/5618)
- chore(atomic): migrate atomic-product-multi-value-text (#5739) ([99f9284](https://github.com/coveo/ui-kit/commits/99f9284)), closes [#5739](https://github.com/coveo/ui-kit/issues/5739)
- chore(atomic): migrate atomic-product-numeric-field-value (#5745) ([487f65a](https://github.com/coveo/ui-kit/commits/487f65a)), closes [#5745](https://github.com/coveo/ui-kit/issues/5745)
- chore(atomic): migrate atomic-product-price (#5744) ([a09bdf6](https://github.com/coveo/ui-kit/commits/a09bdf6)), closes [#5744](https://github.com/coveo/ui-kit/issues/5744)
- chore(atomic): migrate image-carousel and image-carousel-indicators (#5729) ([ac43d3a](https://github.com/coveo/ui-kit/commits/ac43d3a)), closes [#5729](https://github.com/coveo/ui-kit/issues/5729)
- refactor(atomic): move common/interface/item.ts to relevant folder (#5766) ([916cd26](https://github.com/coveo/ui-kit/commits/916cd26)), closes [#5766](https://github.com/coveo/ui-kit/issues/5766)
- doc(atomic): expose tab-popover and tab-bar parts in the atomic-tab-manager public documentation (#5 ([2def40e](https://github.com/coveo/ui-kit/commits/2def40e)), closes [#5765](https://github.com/coveo/ui-kit/issues/5765)
- feat(atomic): add disableCitationAnchoring property (#5660) ([b038209](https://github.com/coveo/ui-kit/commits/b038209)), closes [#5660](https://github.com/coveo/ui-kit/issues/5660)
- fix(atomic commerce): fix status section placeholders sizing (#5752) ([b9a94ab](https://github.com/coveo/ui-kit/commits/b9a94ab)), closes [#5752](https://github.com/coveo/ui-kit/issues/5752)
- fix(atomic commerce): update mobileBreakpoint in store from atomic-commerce-layout value when availa ([83e04df](https://github.com/coveo/ui-kit/commits/83e04df)), closes [#5737](https://github.com/coveo/ui-kit/issues/5737)
- fix(atomic): add back type declaration (#5746) ([2e3c5c3](https://github.com/coveo/ui-kit/commits/2e3c5c3)), closes [#5746](https://github.com/coveo/ui-kit/issues/5746)
- fix(atomic): always add fileType to the list of fieldsToIncludeInCitations (#5748) ([dcc8482](https://github.com/coveo/ui-kit/commits/dcc8482)), closes [#5748](https://github.com/coveo/ui-kit/issues/5748)
- fix(atomic): remove useless side-effects imports (#5692) ([edce9b8](https://github.com/coveo/ui-kit/commits/edce9b8)), closes [#5692](https://github.com/coveo/ui-kit/issues/5692)
- chore(atomic-angular, atomic-react, auth, bueno, headless-react): remove unused exports, code and de ([6f8efc1](https://github.com/coveo/ui-kit/commits/6f8efc1)), closes [#5690](https://github.com/coveo/ui-kit/issues/5690)

## 3.30.0

- fix(atomic commerce): fix price font size in table display (#5682) ([e4f0574](https://github.com/coveo/ui-kit/commits/e4f0574)), closes [#5682](https://github.com/coveo/ui-kit/issues/5682)
- fix(atomic): add data to filterProtocol for fallback images (#5626) ([dbda419](https://github.com/coveo/ui-kit/commits/dbda419)), closes [#5626](https://github.com/coveo/ui-kit/issues/5626)
- fix(atomic): clear keyboard active descendant when search box input changes due to keypress (#5724) ([3906b15](https://github.com/coveo/ui-kit/commits/3906b15)), closes [#5724](https://github.com/coveo/ui-kit/issues/5724)
- fix(atomic): fix placeholders not showing for atomic-product (#5620) ([e25491c](https://github.com/coveo/ui-kit/commits/e25491c)), closes [#5620](https://github.com/coveo/ui-kit/issues/5620)
- fix(atomic): have only a single h1 in the refine modal (#5681) ([6d5f1e2](https://github.com/coveo/ui-kit/commits/6d5f1e2)), closes [#5681](https://github.com/coveo/ui-kit/issues/5681) [developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/Heading_Elements#avoid_using_multiple_h1](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/Heading_Elements#avoid_using_multiple_h1)
- fix(deps): update all dependencies j:kit-282 (#5723) ([6c032c9](https://github.com/coveo/ui-kit/commits/6c032c9)), closes [#5723](https://github.com/coveo/ui-kit/issues/5723)
- chore: enable biome on tw.css files (#5669) ([c359bfa](https://github.com/coveo/ui-kit/commits/c359bfa)), closes [#5669](https://github.com/coveo/ui-kit/issues/5669)
- chore: enable recommended biome rules for entire repo (#5662) ([015a764](https://github.com/coveo/ui-kit/commits/015a764)), closes [#5662](https://github.com/coveo/ui-kit/issues/5662)
- chore: introduce knip to root (#5687) ([77cf23e](https://github.com/coveo/ui-kit/commits/77cf23e)), closes [#5687](https://github.com/coveo/ui-kit/issues/5687)
- chore(atomic): migrate atomic-commerce-refine-modal (#5543) ([1b0a4b3](https://github.com/coveo/ui-kit/commits/1b0a4b3)), closes [#5543](https://github.com/coveo/ui-kit/issues/5543)
- chore(atomic): migrate atomic-commere-query-error (#5570) ([85d3010](https://github.com/coveo/ui-kit/commits/85d3010)), closes [#5570](https://github.com/coveo/ui-kit/issues/5570)
- chore(atomic): migrate atomic-product-children (#5624) ([0be84d8](https://github.com/coveo/ui-kit/commits/0be84d8)), closes [#5624](https://github.com/coveo/ui-kit/issues/5624)
- chore(deps): lock file maintenance j:kit-282 (#5684) ([33edaac](https://github.com/coveo/ui-kit/commits/33edaac)), closes [#5684](https://github.com/coveo/ui-kit/issues/5684)
- build: fix windows build by calling npx instead of direct executable (#5678) ([022af85](https://github.com/coveo/ui-kit/commits/022af85)), closes [#5678](https://github.com/coveo/ui-kit/issues/5678)
- feat(atomic): add warning when numberOfQueries clashes with maxWithQuery in query suggestions (#5649 ([8a21c30](https://github.com/coveo/ui-kit/commits/8a21c30)), closes [#5649](https://github.com/coveo/ui-kit/issues/5649)

## 3.29.1

- chore(atomic): enable biome recommended rules (#5582) ([595a264](https://github.com/coveo/ui-kit/commits/595a264)), closes [#5582](https://github.com/coveo/ui-kit/issues/5582)
- chore(atomic): make atomic build 5x faster (#5657) ([9afec32](https://github.com/coveo/ui-kit/commits/9afec32)), closes [#5657](https://github.com/coveo/ui-kit/issues/5657)
- chore(atomic): migrate item-link (#5607) ([b65e6d0](https://github.com/coveo/ui-kit/commits/b65e6d0)), closes [#5607](https://github.com/coveo/ui-kit/issues/5607)
- chore(atomic): revert lightning css upgrade (#5622) ([f7120f5](https://github.com/coveo/ui-kit/commits/f7120f5)), closes [#5622](https://github.com/coveo/ui-kit/issues/5622)
- chore(deps): Revert "chore(deps): update vite to v3.2.3 j:kit-282" (#5487) ([b9ad867](https://github.com/coveo/ui-kit/commits/b9ad867)), closes [#5487](https://github.com/coveo/ui-kit/issues/5487)
- chore(deps): update tailwind to v4.1.11 j:kit-282 (#5603) ([73dff13](https://github.com/coveo/ui-kit/commits/73dff13)), closes [#5603](https://github.com/coveo/ui-kit/issues/5603)
- chore(deps): update vite to v3.2.4 j:kit-282 (#5604) ([8e8dd6a](https://github.com/coveo/ui-kit/commits/8e8dd6a)), closes [#5604](https://github.com/coveo/ui-kit/issues/5604)
- test(atomic): simpler query-summary tests (#5654) ([8314c49](https://github.com/coveo/ui-kit/commits/8314c49)), closes [#5654](https://github.com/coveo/ui-kit/issues/5654)
- feat(atomic): add text fragments for HTML citation anchoring (#5572) ([86d1231](https://github.com/coveo/ui-kit/commits/86d1231)), closes [#5572](https://github.com/coveo/ui-kit/issues/5572)
- fix(deps): update all dependencies j:kit-282 (#5605) ([8132ed8](https://github.com/coveo/ui-kit/commits/8132ed8)), closes [#5605](https://github.com/coveo/ui-kit/issues/5605)

## 3.28.0

- chore(atomic commerce): migrate atomic-commerce-load-more-products to Lit (#5551) ([9a77990](https://github.com/coveo/ui-kit/commits/9a77990)), closes [#5551](https://github.com/coveo/ui-kit/issues/5551)
- chore(atomic commerce): migrate atomic-commerce-recommendation-interface (#5483) ([f8c6add](https://github.com/coveo/ui-kit/commits/f8c6add)), closes [#5483](https://github.com/coveo/ui-kit/issues/5483)
- chore(atomic): make atomic-product-text light dom (#5596) ([624f34d](https://github.com/coveo/ui-kit/commits/624f34d)), closes [#5596](https://github.com/coveo/ui-kit/issues/5596)
- chore(atomic): migrate atomic-commerce-no-products (#5550) ([a29a641](https://github.com/coveo/ui-kit/commits/a29a641)), closes [#5550](https://github.com/coveo/ui-kit/issues/5550)
- chore(atomic): migrate atomic-commerce-products-per-page (#5525) ([1ef71f1](https://github.com/coveo/ui-kit/commits/1ef71f1)), closes [#5525](https://github.com/coveo/ui-kit/issues/5525)
- chore(atomic): migrate atomic-commerce-refine-toggle (#5557) ([c758e56](https://github.com/coveo/ui-kit/commits/c758e56)), closes [#5557](https://github.com/coveo/ui-kit/issues/5557)
- chore(atomic): migrate atomic-commerce-text (#5464) ([4f3f990](https://github.com/coveo/ui-kit/commits/4f3f990)), closes [#5464](https://github.com/coveo/ui-kit/issues/5464)
- chore(atomic): migrate atomic-layout-section (#5564) ([9ad6b72](https://github.com/coveo/ui-kit/commits/9ad6b72)), closes [#5564](https://github.com/coveo/ui-kit/issues/5564)
- chore(atomic): migrate atomic-product-text (#5465) ([91c0773](https://github.com/coveo/ui-kit/commits/91c0773)), closes [#5465](https://github.com/coveo/ui-kit/issues/5465)
- chore(atomic): migrate expandable-text.tsx (#5562) ([df6c8a3](https://github.com/coveo/ui-kit/commits/df6c8a3)), closes [#5562](https://github.com/coveo/ui-kit/issues/5562)
- chore(atomic): migrate query-error/show-more.tsx (#5539) ([d7a2bdb](https://github.com/coveo/ui-kit/commits/d7a2bdb)), closes [#5539](https://github.com/coveo/ui-kit/issues/5539)
- chore(atomic): migrate query-error/title.tsx (#5540) ([48cf271](https://github.com/coveo/ui-kit/commits/48cf271)), closes [#5540](https://github.com/coveo/ui-kit/issues/5540)
- fix: bring back getAllFacets method (#5588) ([961cf46](https://github.com/coveo/ui-kit/commits/961cf46)), closes [#5588](https://github.com/coveo/ui-kit/issues/5588)
- fix(atomic): broaden autoloader shadowDOM sniffing (#5533) ([9833a8b](https://github.com/coveo/ui-kit/commits/9833a8b)), closes [#5533](https://github.com/coveo/ui-kit/issues/5533)
- fix(atomic): do not use reactive properties prematurely (#5592) ([591d31c](https://github.com/coveo/ui-kit/commits/591d31c)), closes [#5592](https://github.com/coveo/ui-kit/issues/5592)
- fix(atomic): Ensure special characters in breadcrumb label display correctly (#5534) ([fc6b952](https://github.com/coveo/ui-kit/commits/fc6b952)), closes [#5534](https://github.com/coveo/ui-kit/issues/5534)
- fix(atomic): fix "see all results" button deleting the query in the search box (#5587) ([6888a4e](https://github.com/coveo/ui-kit/commits/6888a4e)), closes [#5587](https://github.com/coveo/ui-kit/issues/5587)
- fix(atomic): properly applyCorrection for didYouMean component (#5528) ([5facbaf](https://github.com/coveo/ui-kit/commits/5facbaf)), closes [#5528](https://github.com/coveo/ui-kit/issues/5528)
- docs(atomic): add missing Usage documentation for various components (#5569) ([51bfa6a](https://github.com/coveo/ui-kit/commits/51bfa6a)), closes [#5569](https://github.com/coveo/ui-kit/issues/5569)
- docs(atomic): add reusable canvas with github component (#5568) ([05db57f](https://github.com/coveo/ui-kit/commits/05db57f)), closes [#5568](https://github.com/coveo/ui-kit/issues/5568)
- ci: enable back flaky test (#5580) ([230c3b9](https://github.com/coveo/ui-kit/commits/230c3b9)), closes [#5580](https://github.com/coveo/ui-kit/issues/5580)
- ci: fix flaky button unit test (#5579) ([7bb0ec8](https://github.com/coveo/ui-kit/commits/7bb0ec8)), closes [#5579](https://github.com/coveo/ui-kit/issues/5579)
- ci: skip rightfully failing test in instant-products (#5563) ([69436da](https://github.com/coveo/ui-kit/commits/69436da)), closes [#5563](https://github.com/coveo/ui-kit/issues/5563)
- feat(atomic): add Biome plugin to enforce explicit locale in toLocaleString (#5581) ([1b99503](https://github.com/coveo/ui-kit/commits/1b99503)), closes [#5581](https://github.com/coveo/ui-kit/issues/5581)
- feat(atomic): add fieldsToIncludeInCitations property (#5553) ([bc804cc](https://github.com/coveo/ui-kit/commits/bc804cc)), closes [#5553](https://github.com/coveo/ui-kit/issues/5553)

## 3.27.4

- chore: add support for using copilot prompts/instructions from atomic (#5552) ([da155af](https://github.com/coveo/ui-kit/commits/da155af)), closes [#5552](https://github.com/coveo/ui-kit/issues/5552)
- chore(atomic): merge fakeSummary controllers together (#5545) ([9620066](https://github.com/coveo/ui-kit/commits/9620066)), closes [#5545](https://github.com/coveo/ui-kit/issues/5545)
- chore(atomic): migrate atomic-commerce-breadbox (#5459) ([817e7b5](https://github.com/coveo/ui-kit/commits/817e7b5)), closes [#5459](https://github.com/coveo/ui-kit/issues/5459)
- chore(atomic): migrate atomic-commerce-did-you-mean (#5523) ([5357de3](https://github.com/coveo/ui-kit/commits/5357de3)), closes [#5523](https://github.com/coveo/ui-kit/issues/5523)
- chore(atomic): migrate atomic-product (#5398) ([6cd9e95](https://github.com/coveo/ui-kit/commits/6cd9e95)), closes [#5398](https://github.com/coveo/ui-kit/issues/5398)
- chore(atomic): migrate LoadMoreContainer functional component to Lit (#5514) ([2804c88](https://github.com/coveo/ui-kit/commits/2804c88)), closes [#5514](https://github.com/coveo/ui-kit/issues/5514)
- chore(atomic): migrate LoadMoreProgressBar functional component to Lit (#5517) ([441b994](https://github.com/coveo/ui-kit/commits/441b994)), closes [#5517](https://github.com/coveo/ui-kit/issues/5517)
- chore(atomic): migrate LoadMoreSummary functional component to Lit (#5516) ([3fb3cc9](https://github.com/coveo/ui-kit/commits/3fb3cc9)), closes [#5516](https://github.com/coveo/ui-kit/issues/5516)
- chore(atomic): migrate magnifying-glass.tsx (#5492) ([97104d0](https://github.com/coveo/ui-kit/commits/97104d0)), closes [#5492](https://github.com/coveo/ui-kit/issues/5492)
- chore(atomic): migrate no-items.tsx (#5499) ([2fda8af](https://github.com/coveo/ui-kit/commits/2fda8af)), closes [#5499](https://github.com/coveo/ui-kit/issues/5499)
- chore(atomic): migrate no-items/container.tsx (#5493) ([e6336d9](https://github.com/coveo/ui-kit/commits/e6336d9)), closes [#5493](https://github.com/coveo/ui-kit/issues/5493)
- chore(atomic): migrate no-items/guard.tsx (#5494) ([fb43ef0](https://github.com/coveo/ui-kit/commits/fb43ef0)), closes [#5494](https://github.com/coveo/ui-kit/issues/5494)
- chore(atomic): migrate no-items/tips.tsx (#5491) ([058fb31](https://github.com/coveo/ui-kit/commits/058fb31)), closes [#5491](https://github.com/coveo/ui-kit/issues/5491)
- chore(atomic): migrate query-error/container.tsx (#5529) ([26a3a08](https://github.com/coveo/ui-kit/commits/26a3a08)), closes [#5529](https://github.com/coveo/ui-kit/issues/5529)
- chore(atomic): migrate query-error/description (#5530) ([53310a2](https://github.com/coveo/ui-kit/commits/53310a2)), closes [#5530](https://github.com/coveo/ui-kit/issues/5530)
- chore(atomic): migrate query-error/details (#5531) ([2b4f029](https://github.com/coveo/ui-kit/commits/2b4f029)), closes [#5531](https://github.com/coveo/ui-kit/issues/5531)
- chore(atomic): migrate query-error/guard (#5536) ([04a355b](https://github.com/coveo/ui-kit/commits/04a355b)), closes [#5536](https://github.com/coveo/ui-kit/issues/5536)
- chore(atomic): migrate query-error/icon.tsx (#5537) ([4931cfc](https://github.com/coveo/ui-kit/commits/4931cfc)), closes [#5537](https://github.com/coveo/ui-kit/issues/5537)
- chore(atomic): migrate query-error/link.tsx (#5538) ([b7b3e4b](https://github.com/coveo/ui-kit/commits/b7b3e4b)), closes [#5538](https://github.com/coveo/ui-kit/issues/5538)
- chore(atomic): migrate refine-modal/guard.tsx (#5526) ([5af75a8](https://github.com/coveo/ui-kit/commits/5af75a8)), closes [#5526](https://github.com/coveo/ui-kit/issues/5526)
- chore(atomic): migrate refine-modal/modal.tsx (#5505) ([41fd2d1](https://github.com/coveo/ui-kit/commits/41fd2d1)), closes [#5505](https://github.com/coveo/ui-kit/issues/5505)
- chore(atomic): move product template components directly under commerce components folder (#5479) ([77bbee6](https://github.com/coveo/ui-kit/commits/77bbee6)), closes [#5479](https://github.com/coveo/ui-kit/issues/5479)
- chore(atomic): refactor load-more button and spec (#5542) ([fba84e8](https://github.com/coveo/ui-kit/commits/fba84e8)), closes [#5542](https://github.com/coveo/ui-kit/issues/5542)
- chore(atomic): remove style management from bindings (#5445) ([3d7ee54](https://github.com/coveo/ui-kit/commits/3d7ee54)), closes [#5445](https://github.com/coveo/ui-kit/issues/5445)
- chore(lint): integrate biome (#5507) ([53bcada](https://github.com/coveo/ui-kit/commits/53bcada)), closes [#5507](https://github.com/coveo/ui-kit/issues/5507)
- ci: hopefully fix flakiness from options.spec.ts (#5558) ([ce971e4](https://github.com/coveo/ui-kit/commits/ce971e4)), closes [#5558](https://github.com/coveo/ui-kit/issues/5558)
- fix(atomic): disable scrolling for load-more-button & ensure sb queries does not scroll wrongly (#54 ([4891da3](https://github.com/coveo/ui-kit/commits/4891da3)), closes [#5461](https://github.com/coveo/ui-kit/issues/5461)
- test(atomic): skip flaky result list test (#5549) ([5fde5df](https://github.com/coveo/ui-kit/commits/5fde5df)), closes [#5549](https://github.com/coveo/ui-kit/issues/5549)

## 3.27.3

- chore(atomic): make product/item context controllers generic (#5511) ([153636d](https://github.com/coveo/ui-kit/commits/153636d)), closes [#5511](https://github.com/coveo/ui-kit/issues/5511)
- chore(atomic): migrate atomic-commerce-layout (#5444) ([49f57b0](https://github.com/coveo/ui-kit/commits/49f57b0)), closes [#5444](https://github.com/coveo/ui-kit/issues/5444)
- chore(atomic): migrate atomic-commerce-query-summary (#5480) ([d21d37f](https://github.com/coveo/ui-kit/commits/d21d37f)), closes [#5480](https://github.com/coveo/ui-kit/issues/5480)
- chore(atomic): migrate atomic-commerce-recommendation-list to Lit (#5156) ([38e84af](https://github.com/coveo/ui-kit/commits/38e84af)), closes [#5156](https://github.com/coveo/ui-kit/issues/5156)
- chore(atomic): migrate atomic-commerce-search-box (#5189) ([94a8a70](https://github.com/coveo/ui-kit/commits/94a8a70)), closes [#5189](https://github.com/coveo/ui-kit/issues/5189)
- chore(atomic): migrate atomic-product-template (#5376) ([6eb35aa](https://github.com/coveo/ui-kit/commits/6eb35aa)), closes [#5376](https://github.com/coveo/ui-kit/issues/5376)
- chore(atomic): migrate auto-correction.tsx (#5490) ([59183ab](https://github.com/coveo/ui-kit/commits/59183ab)), closes [#5490](https://github.com/coveo/ui-kit/issues/5490)
- chore(atomic): migrate correction.tsx (#5488) ([916c365](https://github.com/coveo/ui-kit/commits/916c365)), closes [#5488](https://github.com/coveo/ui-kit/issues/5488)
- chore(atomic): migrate items-per-page/choices.tsx (#5498) ([59a1687](https://github.com/coveo/ui-kit/commits/59a1687)), closes [#5498](https://github.com/coveo/ui-kit/issues/5498)
- chore(atomic): migrate items-per-page/label.tsx (#5496) ([8cb6acd](https://github.com/coveo/ui-kit/commits/8cb6acd)), closes [#5496](https://github.com/coveo/ui-kit/issues/5496)
- chore(atomic): migrate query-correction/guard.tsx (#5489) ([7b75f44](https://github.com/coveo/ui-kit/commits/7b75f44)), closes [#5489](https://github.com/coveo/ui-kit/issues/5489)
- chore(atomic): migrate refine-modal/body.tsx (#5502) ([fda43fc](https://github.com/coveo/ui-kit/commits/fda43fc)), closes [#5502](https://github.com/coveo/ui-kit/issues/5502)
- chore(atomic): migrate refine-modal/button.tsx (#5503) ([497e1d7](https://github.com/coveo/ui-kit/commits/497e1d7)), closes [#5503](https://github.com/coveo/ui-kit/issues/5503)
- chore(atomic): migrate refine-modal/filters.tsx (#5504) ([a1208dd](https://github.com/coveo/ui-kit/commits/a1208dd)), closes [#5504](https://github.com/coveo/ui-kit/issues/5504)
- chore(atomic): migrate refine-modal/sort.tsx (#5508) ([0c04279](https://github.com/coveo/ui-kit/commits/0c04279)), closes [#5508](https://github.com/coveo/ui-kit/issues/5508)
- chore(atomic): prefix functional components with `render` (#5500) ([d83490f](https://github.com/coveo/ui-kit/commits/d83490f)), closes [#5500](https://github.com/coveo/ui-kit/issues/5500)
- chore(atomic): support @mapProperty decorator for CEM (#5471) ([4361a56](https://github.com/coveo/ui-kit/commits/4361a56)), closes [#5471](https://github.com/coveo/ui-kit/issues/5471)
- chore(deps): update tailwind to v4.1.10 j:kit-282 (#5521) ([30c3d55](https://github.com/coveo/ui-kit/commits/30c3d55)), closes [#5521](https://github.com/coveo/ui-kit/issues/5521)
- docs(atomic): document slot in no-items components (#5519) ([1aa8309](https://github.com/coveo/ui-kit/commits/1aa8309)), closes [#5519](https://github.com/coveo/ui-kit/issues/5519)
- fix: ensure deterministic build outputs by sorting filesystem operations (#5470) ([ec7b28f](https://github.com/coveo/ui-kit/commits/ec7b28f)), closes [#5470](https://github.com/coveo/ui-kit/issues/5470)
- fix(deps): update all dependencies j:kit-282 (#5522) ([ee7a9ab](https://github.com/coveo/ui-kit/commits/ee7a9ab)), closes [#5522](https://github.com/coveo/ui-kit/issues/5522)
- fix(headless commerce): support show more / show less on root category facet values (#5466) ([90229d6](https://github.com/coveo/ui-kit/commits/90229d6)), closes [#5466](https://github.com/coveo/ui-kit/issues/5466)
- test(atomic): update breadbox e2e test for backend data changes (#5486) ([1da4d6e](https://github.com/coveo/ui-kit/commits/1da4d6e)), closes [#5486](https://github.com/coveo/ui-kit/issues/5486)

## 3.27.2

- chore: add missing props in renderSubmitButton (#5454) ([9f04aeb](https://github.com/coveo/ui-kit/commits/9f04aeb)), closes [#5454](https://github.com/coveo/ui-kit/issues/5454)
- chore: add proper props for renderTextAreaClearButton (#5453) ([7342eee](https://github.com/coveo/ui-kit/commits/7342eee)), closes [#5453](https://github.com/coveo/ui-kit/issues/5453)
- chore(atomic commerce): migrate atomic-product-list (#5374) ([39a35b4](https://github.com/coveo/ui-kit/commits/39a35b4)), closes [#5374](https://github.com/coveo/ui-kit/issues/5374)
- chore(atomic): add commerce-layout mixin (#5443) ([62a69d3](https://github.com/coveo/ui-kit/commits/62a69d3)), closes [#5443](https://github.com/coveo/ui-kit/issues/5443)
- chore(atomic): add tests for common store (#5467) ([2186f9a](https://github.com/coveo/ui-kit/commits/2186f9a)), closes [#5467](https://github.com/coveo/ui-kit/issues/5467)
- chore(atomic): add unit for CommonAtomicInterfaceHelper class (#5429) ([5ebb93b](https://github.com/coveo/ui-kit/commits/5ebb93b)), closes [#5429](https://github.com/coveo/ui-kit/issues/5429)
- chore(atomic): add unit tests for i18n util functions (#5440) ([b9c21e9](https://github.com/coveo/ui-kit/commits/b9c21e9)), closes [#5440](https://github.com/coveo/ui-kit/issues/5440)
- chore(atomic): adjust breadbox functional components (#5474) ([975b87c](https://github.com/coveo/ui-kit/commits/975b87c)), closes [#5474](https://github.com/coveo/ui-kit/issues/5474)
- chore(atomic): fix empty space & fontWeight in query-summary higlights (#5481) ([8961300](https://github.com/coveo/ui-kit/commits/8961300)), closes [#5481](https://github.com/coveo/ui-kit/issues/5481)
- chore(atomic): migrate item-list decorators (#5420) ([8f0f8be](https://github.com/coveo/ui-kit/commits/8f0f8be)), closes [#5420](https://github.com/coveo/ui-kit/issues/5420)
- chore(atomic): migrate product-template-decorators (#5419) ([6761efc](https://github.com/coveo/ui-kit/commits/6761efc)), closes [#5419](https://github.com/coveo/ui-kit/issues/5419)
- chore(atomic): migrate trigger-correction.tsx (#5484) ([a555b34](https://github.com/coveo/ui-kit/commits/a555b34)), closes [#5484](https://github.com/coveo/ui-kit/issues/5484)
- chore(atomic): remove "results" part from query-summary components (#5482) ([f56ad91](https://github.com/coveo/ui-kit/commits/f56ad91)), closes [#5482](https://github.com/coveo/ui-kit/issues/5482)
- chore(atomic): remove unused argument from parseDate function (#5478) ([4f6717c](https://github.com/coveo/ui-kit/commits/4f6717c)), closes [#5478](https://github.com/coveo/ui-kit/issues/5478)
- chore(atomic): wait for search box to be defined before dispatching the suggestions (#5455) ([cc490e8](https://github.com/coveo/ui-kit/commits/cc490e8)), closes [#5455](https://github.com/coveo/ui-kit/issues/5455)
- chore(deps): update vite to v3.2.3 j:kit-282 (#5475) ([32f2b2e](https://github.com/coveo/ui-kit/commits/32f2b2e)), closes [#5475](https://github.com/coveo/ui-kit/issues/5475)
- fix: disable flaky test in atomic-commerce-search-box-recent-queries (#5450) ([984ad0c](https://github.com/coveo/ui-kit/commits/984ad0c)), closes [#5450](https://github.com/coveo/ui-kit/issues/5450)
- fix(atomic): make atomic-modal z-9999 again and add export part (#5442) ([d64c8a4](https://github.com/coveo/ui-kit/commits/d64c8a4)), closes [#5442](https://github.com/coveo/ui-kit/issues/5442) [github.com/coveo/ui-kit/pull/4923/files#diff-6b031fa24d832d36ac612e09a26a392a945ec26f66d04a49e6f20fb6e746c923](https://github.com/coveo/ui-kit/pull/4923/files#diff-6b031fa24d832d36ac612e09a26a392a945ec26f66d04a49e6f20fb6e746c923)
- fix(atomic): rating facet breadcrumb will now properly show as stars (#5462) ([aeffff4](https://github.com/coveo/ui-kit/commits/aeffff4)), closes [#5462](https://github.com/coveo/ui-kit/issues/5462)
- fix(atomic): remove title from search box submit button (#5456) ([a876bb6](https://github.com/coveo/ui-kit/commits/a876bb6)), closes [#5456](https://github.com/coveo/ui-kit/issues/5456) [github.com/coveo/ui-kit/pull/5205#issuecomment-2851475812](https://github.com/coveo/ui-kit/pull/5205#issuecomment-2851475812)
- fix(deps): update all dependencies j:kit-282 (#5476) ([c5ea600](https://github.com/coveo/ui-kit/commits/c5ea600)), closes [#5476](https://github.com/coveo/ui-kit/issues/5476)
- test(atomic): standardize tests for query-suggestions, recent-queries & instant-products (#5421) ([1c726cc](https://github.com/coveo/ui-kit/commits/1c726cc)), closes [#5421](https://github.com/coveo/ui-kit/issues/5421)

## 3.27.1

- chore(atomic commerce): add tests for createCommerceRecommendationStore (#5433) ([1c8addd](https://github.com/coveo/ui-kit/commits/1c8addd)), closes [#5433](https://github.com/coveo/ui-kit/issues/5433)
- chore(atomic commerce): migrate facet search input (#5403) ([5b2a256](https://github.com/coveo/ui-kit/commits/5b2a256)), closes [#5403](https://github.com/coveo/ui-kit/issues/5403)
- chore(atomic): add tests for getAtomicEnvironment and setCoveoGlobal (#5430) ([8ba4112](https://github.com/coveo/ui-kit/commits/8ba4112)), closes [#5430](https://github.com/coveo/ui-kit/issues/5430)
- chore(atomic): add tests for isInDocument util function (#5434) ([d285e3c](https://github.com/coveo/ui-kit/commits/d285e3c)), closes [#5434](https://github.com/coveo/ui-kit/issues/5434)
- chore(atomic): add tests for loadDayjsLocale (#5431) ([ebe472d](https://github.com/coveo/ui-kit/commits/ebe472d)), closes [#5431](https://github.com/coveo/ui-kit/issues/5431)
- chore(atomic): clearer interface for search box suggestions components (#5417) ([433c88b](https://github.com/coveo/ui-kit/commits/433c88b)), closes [#5417](https://github.com/coveo/ui-kit/issues/5417) [github.com/coveo/ui-kit/pull/5342#discussion_r2116097327](https://github.com/coveo/ui-kit/pull/5342#discussion_r2116097327)
- chore(atomic): migrate item-text utils (#5418) ([3d04b00](https://github.com/coveo/ui-kit/commits/3d04b00)), closes [#5418](https://github.com/coveo/ui-kit/issues/5418)
- chore(atomic): migrate query-summary/guard.tsx (#5386) ([abd8df2](https://github.com/coveo/ui-kit/commits/abd8df2)), closes [#5386](https://github.com/coveo/ui-kit/issues/5386)
- chore(atomic): migrate query-summary/utils.tsx (#5388) ([843c24c](https://github.com/coveo/ui-kit/commits/843c24c)), closes [#5388](https://github.com/coveo/ui-kit/issues/5388)
- chore(atomic): remove TemplateResult[] from Lit interface (#5424) ([83e9572](https://github.com/coveo/ui-kit/commits/83e9572)), closes [#5424](https://github.com/coveo/ui-kit/issues/5424)
- chore(deps): update tailwind to v4.1.8 j:kit-282 (#5438) ([4667267](https://github.com/coveo/ui-kit/commits/4667267)), closes [#5438](https://github.com/coveo/ui-kit/issues/5438)
- chore(deps): update vite to v3.2.1 j:kit-282 (#5410) ([02b0045](https://github.com/coveo/ui-kit/commits/02b0045)), closes [#5410](https://github.com/coveo/ui-kit/issues/5410)
- chore(headless): stop bundling ESM headless for NPM (#5346) ([7de844f](https://github.com/coveo/ui-kit/commits/7de844f)), closes [#5346](https://github.com/coveo/ui-kit/issues/5346)
- fix(deps): update all dependencies j:kit-282 (#5068) ([2a0d833](https://github.com/coveo/ui-kit/commits/2a0d833)), closes [#5068](https://github.com/coveo/ui-kit/issues/5068)
- fix(deps): update all dependencies j:kit-282 (#5437) ([0c87df0](https://github.com/coveo/ui-kit/commits/0c87df0)), closes [#5437](https://github.com/coveo/ui-kit/issues/5437)
- test(atomic): add missing unit tests (#5435) ([823bdcc](https://github.com/coveo/ui-kit/commits/823bdcc)), closes [#5435](https://github.com/coveo/ui-kit/issues/5435)
- docs(atomic): better spacing for search box suggestions storybook doc (#5416) ([6773038](https://github.com/coveo/ui-kit/commits/6773038)), closes [#5416](https://github.com/coveo/ui-kit/issues/5416)

## 3.27.0

- [Version Bump][skip ci]: ui-kit publish ([4c36602](https://github.com/coveo/ui-kit/commits/4c36602))
- chore(headless,bueno): externalize all packages on node outputs (#4921) ([bc46996](https://github.com/coveo/ui-kit/commits/bc46996)), closes [#4921](https://github.com/coveo/ui-kit/issues/4921)
- chore: add script to replicate CDN for local/automated testing (#5301) ([2290f9b](https://github.com/coveo/ui-kit/commits/2290f9b)), closes [#5301](https://github.com/coveo/ui-kit/issues/5301)
- chore: migrate atomic-commerce-search-box-recent-queries (#5342) ([a535b4e](https://github.com/coveo/ui-kit/commits/a535b4e)), closes [#5342](https://github.com/coveo/ui-kit/issues/5342)
- chore: migrate facet value checkbox (#5328) ([151c135](https://github.com/coveo/ui-kit/commits/151c135)), closes [#5328](https://github.com/coveo/ui-kit/issues/5328)
- chore: migrate facet-value (#5324) ([fbd720e](https://github.com/coveo/ui-kit/commits/fbd720e)), closes [#5324](https://github.com/coveo/ui-kit/issues/5324)
- chore: migrate facet-value-highlight (#5327) ([861254e](https://github.com/coveo/ui-kit/commits/861254e)), closes [#5327](https://github.com/coveo/ui-kit/issues/5327)
- chore: skip flaky atomic-commerce-search-box test (#5385) ([9358f0b](https://github.com/coveo/ui-kit/commits/9358f0b)), closes [#5385](https://github.com/coveo/ui-kit/issues/5385)
- chore: skip flaky product-multi-value-text test (#5377) ([02f8a4e](https://github.com/coveo/ui-kit/commits/02f8a4e)), closes [#5377](https://github.com/coveo/ui-kit/issues/5377)
- chore(atomic): add product-template dependencies (#5375) ([8bb76ae](https://github.com/coveo/ui-kit/commits/8bb76ae)), closes [#5375](https://github.com/coveo/ui-kit/issues/5375)
- chore(atomic): migrate atomic-commerce-search-box-instant-products (#5360) ([1672b15](https://github.com/coveo/ui-kit/commits/1672b15)), closes [#5360](https://github.com/coveo/ui-kit/issues/5360)
- chore(atomic): migrate breadcrumb-clear-all.tsx (#5351) ([7c2a686](https://github.com/coveo/ui-kit/commits/7c2a686)), closes [#5351](https://github.com/coveo/ui-kit/issues/5351)
- chore(atomic): migrate breadcrumb-content.tsx (#5355) ([3c6040e](https://github.com/coveo/ui-kit/commits/3c6040e)), closes [#5355](https://github.com/coveo/ui-kit/issues/5355)
- chore(atomic): migrate breadcrumb-show-less.tsx (#5357) ([491cc71](https://github.com/coveo/ui-kit/commits/491cc71)), closes [#5357](https://github.com/coveo/ui-kit/issues/5357)
- chore(atomic): migrate breadcrumb-show-more.tsx (#5358) ([c4d92c9](https://github.com/coveo/ui-kit/commits/c4d92c9)), closes [#5358](https://github.com/coveo/ui-kit/issues/5358)
- chore(atomic): migrate query-summary/container.tsx (#5389) ([3eae25f](https://github.com/coveo/ui-kit/commits/3eae25f)), closes [#5389](https://github.com/coveo/ui-kit/issues/5389)
- chore(atomic): only export functions from utils, stencil-utils and dom-utils once (#5392) ([5728151](https://github.com/coveo/ui-kit/commits/5728151)), closes [#5392](https://github.com/coveo/ui-kit/issues/5392)
- chore(atomic): use local CDN setup for CI playwright tests (#5359) ([e6e0296](https://github.com/coveo/ui-kit/commits/e6e0296)), closes [#5359](https://github.com/coveo/ui-kit/issues/5359)
- chore(deps): update vite j:kit-282 (#5363) ([eb41b2c](https://github.com/coveo/ui-kit/commits/eb41b2c)), closes [#5363](https://github.com/coveo/ui-kit/issues/5363)
- fix(atomic): Ensure that only the correct range facets are included in SAPI requests based on active ([8c3dc8e](https://github.com/coveo/ui-kit/commits/8c3dc8e)), closes [#5390](https://github.com/coveo/ui-kit/issues/5390)
- fix(atomic): localize various counts (#5379) ([75c18ad](https://github.com/coveo/ui-kit/commits/75c18ad)), closes [#5379](https://github.com/coveo/ui-kit/issues/5379)
- fix(atomic): move exclusion button out of aria-hidden label to restore accessibility (#5382) ([c57bb9b](https://github.com/coveo/ui-kit/commits/c57bb9b)), closes [#5382](https://github.com/coveo/ui-kit/issues/5382)
- fix(atomic): refactor smart snippets to ensure their internally used custom elements are defined in ([2bf6e11](https://github.com/coveo/ui-kit/commits/2bf6e11)), closes [#5367](https://github.com/coveo/ui-kit/issues/5367) [github.com/coveo/ui-kit/pull/5070/files#diff-0798d397c8638f343629aab4b0a7f18e1ba1cfdbf4d77e37883dfdcc3198cdb3](https://github.com/coveo/ui-kit/pull/5070/files#diff-0798d397c8638f343629aab4b0a7f18e1ba1cfdbf4d77e37883dfdcc3198cdb3)
- fix(atomic): restore smart-snippets styling to pre-Tailwind v4 appearance (#5378) ([38353c8](https://github.com/coveo/ui-kit/commits/38353c8)), closes [#5378](https://github.com/coveo/ui-kit/issues/5378)
- docs(atomic): add cookie management for consent on Storybook (#5250) ([dfaf5f6](https://github.com/coveo/ui-kit/commits/dfaf5f6)), closes [#5250](https://github.com/coveo/ui-kit/issues/5250)
- docs(atomic): remove parts from recent-queries documentation (#5394) ([401bd09](https://github.com/coveo/ui-kit/commits/401bd09)), closes [#5394](https://github.com/coveo/ui-kit/issues/5394)
- test(atomic): add implementation to console spies (#5384) ([9b3c4b6](https://github.com/coveo/ui-kit/commits/9b3c4b6)), closes [#5384](https://github.com/coveo/ui-kit/issues/5384)
- test(atomic): add missing spy to avoid unnecessary warnings in the console (#5387) ([ce6bba9](https://github.com/coveo/ui-kit/commits/ce6bba9)), closes [#5387](https://github.com/coveo/ui-kit/issues/5387)
- feat: add autoloader targeting (#5370) ([54bdaef](https://github.com/coveo/ui-kit/commits/54bdaef)), closes [#5370](https://github.com/coveo/ui-kit/issues/5370)

## 3.26.0

- chore: add script to replicate CDN for local/automated testing (#5301) ([2290f9b](https://github.com/coveo/ui-kit/commits/2290f9b)), closes [#5301](https://github.com/coveo/ui-kit/issues/5301)
- chore: migrate atomic-commerce-search-box-recent-queries (#5342) ([a535b4e](https://github.com/coveo/ui-kit/commits/a535b4e)), closes [#5342](https://github.com/coveo/ui-kit/issues/5342)
- chore: migrate facet value checkbox (#5328) ([151c135](https://github.com/coveo/ui-kit/commits/151c135)), closes [#5328](https://github.com/coveo/ui-kit/issues/5328)
- chore: migrate facet-value (#5324) ([fbd720e](https://github.com/coveo/ui-kit/commits/fbd720e)), closes [#5324](https://github.com/coveo/ui-kit/issues/5324)
- chore: migrate facet-value-highlight (#5327) ([861254e](https://github.com/coveo/ui-kit/commits/861254e)), closes [#5327](https://github.com/coveo/ui-kit/issues/5327)
- chore: skip flaky atomic-commerce-search-box test (#5385) ([9358f0b](https://github.com/coveo/ui-kit/commits/9358f0b)), closes [#5385](https://github.com/coveo/ui-kit/issues/5385)
- chore: skip flaky product-multi-value-text test (#5377) ([02f8a4e](https://github.com/coveo/ui-kit/commits/02f8a4e)), closes [#5377](https://github.com/coveo/ui-kit/issues/5377)
- chore(atomic): add product-template dependencies (#5375) ([8bb76ae](https://github.com/coveo/ui-kit/commits/8bb76ae)), closes [#5375](https://github.com/coveo/ui-kit/issues/5375)
- chore(atomic): migrate atomic-commerce-search-box-instant-products (#5360) ([1672b15](https://github.com/coveo/ui-kit/commits/1672b15)), closes [#5360](https://github.com/coveo/ui-kit/issues/5360)
- chore(atomic): migrate breadcrumb-clear-all.tsx (#5351) ([7c2a686](https://github.com/coveo/ui-kit/commits/7c2a686)), closes [#5351](https://github.com/coveo/ui-kit/issues/5351)
- chore(atomic): migrate breadcrumb-content.tsx (#5355) ([3c6040e](https://github.com/coveo/ui-kit/commits/3c6040e)), closes [#5355](https://github.com/coveo/ui-kit/issues/5355)
- chore(atomic): migrate breadcrumb-show-less.tsx (#5357) ([491cc71](https://github.com/coveo/ui-kit/commits/491cc71)), closes [#5357](https://github.com/coveo/ui-kit/issues/5357)
- chore(atomic): migrate breadcrumb-show-more.tsx (#5358) ([c4d92c9](https://github.com/coveo/ui-kit/commits/c4d92c9)), closes [#5358](https://github.com/coveo/ui-kit/issues/5358)
- chore(atomic): migrate query-summary/container.tsx (#5389) ([3eae25f](https://github.com/coveo/ui-kit/commits/3eae25f)), closes [#5389](https://github.com/coveo/ui-kit/issues/5389)
- chore(atomic): only export functions from utils, stencil-utils and dom-utils once (#5392) ([5728151](https://github.com/coveo/ui-kit/commits/5728151)), closes [#5392](https://github.com/coveo/ui-kit/issues/5392)
- chore(atomic): use local CDN setup for CI playwright tests (#5359) ([e6e0296](https://github.com/coveo/ui-kit/commits/e6e0296)), closes [#5359](https://github.com/coveo/ui-kit/issues/5359)
- chore(deps): update vite j:kit-282 (#5363) ([eb41b2c](https://github.com/coveo/ui-kit/commits/eb41b2c)), closes [#5363](https://github.com/coveo/ui-kit/issues/5363)
- fix(atomic): Ensure that only the correct range facets are included in SAPI requests based on active ([8c3dc8e](https://github.com/coveo/ui-kit/commits/8c3dc8e)), closes [#5390](https://github.com/coveo/ui-kit/issues/5390)
- fix(atomic): localize various counts (#5379) ([75c18ad](https://github.com/coveo/ui-kit/commits/75c18ad)), closes [#5379](https://github.com/coveo/ui-kit/issues/5379)
- fix(atomic): move exclusion button out of aria-hidden label to restore accessibility (#5382) ([c57bb9b](https://github.com/coveo/ui-kit/commits/c57bb9b)), closes [#5382](https://github.com/coveo/ui-kit/issues/5382)
- fix(atomic): refactor smart snippets to ensure their internally used custom elements are defined in ([2bf6e11](https://github.com/coveo/ui-kit/commits/2bf6e11)), closes [#5367](https://github.com/coveo/ui-kit/issues/5367) [github.com/coveo/ui-kit/pull/5070/files#diff-0798d397c8638f343629aab4b0a7f18e1ba1cfdbf4d77e37883dfdcc3198cdb3](https://github.com/coveo/ui-kit/pull/5070/files#diff-0798d397c8638f343629aab4b0a7f18e1ba1cfdbf4d77e37883dfdcc3198cdb3)
- fix(atomic): restore smart-snippets styling to pre-Tailwind v4 appearance (#5378) ([38353c8](https://github.com/coveo/ui-kit/commits/38353c8)), closes [#5378](https://github.com/coveo/ui-kit/issues/5378)
- docs(atomic): add cookie management for consent on Storybook (#5250) ([dfaf5f6](https://github.com/coveo/ui-kit/commits/dfaf5f6)), closes [#5250](https://github.com/coveo/ui-kit/issues/5250)
- docs(atomic): remove parts from recent-queries documentation (#5394) ([401bd09](https://github.com/coveo/ui-kit/commits/401bd09)), closes [#5394](https://github.com/coveo/ui-kit/issues/5394)
- test(atomic): add implementation to console spies (#5384) ([9b3c4b6](https://github.com/coveo/ui-kit/commits/9b3c4b6)), closes [#5384](https://github.com/coveo/ui-kit/issues/5384)
- test(atomic): add missing spy to avoid unnecessary warnings in the console (#5387) ([ce6bba9](https://github.com/coveo/ui-kit/commits/ce6bba9)), closes [#5387](https://github.com/coveo/ui-kit/issues/5387)
- chore(headless,bueno): externalize all packages on node outputs (#4921) ([bc46996](https://github.com/coveo/ui-kit/commits/bc46996)), closes [#4921](https://github.com/coveo/ui-kit/issues/4921)
- feat: add autoloader targeting (#5370) ([54bdaef](https://github.com/coveo/ui-kit/commits/54bdaef)), closes [#5370](https://github.com/coveo/ui-kit/issues/5370)

## 3.25.0

- chore: add facet-container functional component (#5309) ([41f1eb2](https://github.com/coveo/ui-kit/commits/41f1eb2)), closes [#5309](https://github.com/coveo/ui-kit/issues/5309)
- chore: migrate facet-common (#5325) ([2807727](https://github.com/coveo/ui-kit/commits/2807727)), closes [#5325](https://github.com/coveo/ui-kit/issues/5325)
- chore: migrate facet-show-more-less (#5220) ([effd0e4](https://github.com/coveo/ui-kit/commits/effd0e4)), closes [#5220](https://github.com/coveo/ui-kit/issues/5220)
- chore: migrate facet-value-exclude (#5326) ([200b045](https://github.com/coveo/ui-kit/commits/200b045)), closes [#5326](https://github.com/coveo/ui-kit/issues/5326)
- chore: skip flaky test in cypress search box (#5364) ([c0efe50](https://github.com/coveo/ui-kit/commits/c0efe50)), closes [#5364](https://github.com/coveo/ui-kit/issues/5364)
- chore(atomic): migrate breadcrumb-button.tsx (#5350) ([6cb2876](https://github.com/coveo/ui-kit/commits/6cb2876)), closes [#5350](https://github.com/coveo/ui-kit/issues/5350)
- chore(atomic): migrate breadcrumb-container.tsx (#5352) ([e4ba2aa](https://github.com/coveo/ui-kit/commits/e4ba2aa)), closes [#5352](https://github.com/coveo/ui-kit/issues/5352)
- chore(atomic): migrate carousel (#5343) ([befd28e](https://github.com/coveo/ui-kit/commits/befd28e)), closes [#5343](https://github.com/coveo/ui-kit/issues/5343)
- chore(atomic): migrate display-table.tsx (#5274) ([9debf19](https://github.com/coveo/ui-kit/commits/9debf19)), closes [#5274](https://github.com/coveo/ui-kit/issues/5274)
- chore(atomic): migrate FocusTargetController class (#5300) ([1b5c2a8](https://github.com/coveo/ui-kit/commits/1b5c2a8)), closes [#5300](https://github.com/coveo/ui-kit/issues/5300)
- chore(atomic): migrate instant-item.tsx (#5349) ([7666f0c](https://github.com/coveo/ui-kit/commits/7666f0c)), closes [#5349](https://github.com/coveo/ui-kit/issues/5349)
- chore(atomic): remove VNode type from breadcrumb interface (#5356) ([4f62235](https://github.com/coveo/ui-kit/commits/4f62235)), closes [#5356](https://github.com/coveo/ui-kit/issues/5356)
- chore(atomic): simplify build process (#5310) ([edc7f24](https://github.com/coveo/ui-kit/commits/edc7f24)), closes [#5310](https://github.com/coveo/ui-kit/issues/5310)
- feat(headless): explicit null trackingId if not specified (#5316) ([b04a573](https://github.com/coveo/ui-kit/commits/b04a573)), closes [#5316](https://github.com/coveo/ui-kit/issues/5316)
- docs(atomic): fix bad link in query-suggestions storybook (#5348) ([e0420ca](https://github.com/coveo/ui-kit/commits/e0420ca)), closes [#5348](https://github.com/coveo/ui-kit/issues/5348)
- fix(atomic): add back version export everywhere (#5330) ([dc880bb](https://github.com/coveo/ui-kit/commits/dc880bb)), closes [#5330](https://github.com/coveo/ui-kit/issues/5330)
- fix(atomic): correctly localize tab label and don't localize tab name (#5339) ([6653341](https://github.com/coveo/ui-kit/commits/6653341)), closes [#5339](https://github.com/coveo/ui-kit/issues/5339)

## 3.24.3

- chore(atomic): migrate atomic-commerce-search-box-query-suggestions (#5205) ([1c9df4d](https://github.com/coveo/ui-kit/commits/1c9df4d)), closes [#5205](https://github.com/coveo/ui-kit/issues/5205)
- chore(atomic): migrate recent-queries.tsx (#5255) ([7af6692](https://github.com/coveo/ui-kit/commits/7af6692)), closes [#5255](https://github.com/coveo/ui-kit/issues/5255)
- fix(atomic): reduce scope of dispatchSearchBoxSuggestionsEvent to only relevant search boxes (#5253) ([d78ba42](https://github.com/coveo/ui-kit/commits/d78ba42)), closes [#5253](https://github.com/coveo/ui-kit/issues/5253) [#5205](https://github.com/coveo/ui-kit/issues/5205)

## 3.24.2

- chore(atomic): add tests for ItemListCommon class (#5278) ([55e3697](https://github.com/coveo/ui-kit/commits/55e3697)), closes [#5278](https://github.com/coveo/ui-kit/issues/5278)
- fix(deps): update dependency typescript to v5.8.3 j:kit-282 (#5269) ([83d3475](https://github.com/coveo/ui-kit/commits/83d3475)), closes [#5269](https://github.com/coveo/ui-kit/issues/5269)

## 3.24.1

- fix(atomic): add missing import in atom (#5304) ([dac920d](https://github.com/coveo/ui-kit/commits/dac920d)), closes [#5304](https://github.com/coveo/ui-kit/issues/5304)
- fix(atomic): ensure **all** custom-elements are scanned (#5302) ([fdeed93](https://github.com/coveo/ui-kit/commits/fdeed93)), closes [#5302](https://github.com/coveo/ui-kit/issues/5302)
- fix(atomic): ensure cdn files includes a hash (#5306) ([fd03c71](https://github.com/coveo/ui-kit/commits/fd03c71)), closes [#5306](https://github.com/coveo/ui-kit/issues/5306) [#5305](https://github.com/coveo/ui-kit/issues/5305) [#5304](https://github.com/coveo/ui-kit/issues/5304) [#5303](https://github.com/coveo/ui-kit/issues/5303) [#5302](https://github.com/coveo/ui-kit/issues/5302)
- fix(atomic): ensure context root is declared when context is used (#5305) ([89ff82e](https://github.com/coveo/ui-kit/commits/89ff82e)), closes [#5305](https://github.com/coveo/ui-kit/issues/5305)
- fix(atomic): fix atomic-recs-result-template rendering error (#5313) ([7b4dd8a](https://github.com/coveo/ui-kit/commits/7b4dd8a)), closes [#5313](https://github.com/coveo/ui-kit/issues/5313) [github.com/coveo/ui-kit/pull/5070/files#diff-869c29501cc46796f3035d2f9e0b3d564509824dd998c0c24d49efe4f2dd0423](https://github.com/coveo/ui-kit/pull/5070/files#diff-869c29501cc46796f3035d2f9e0b3d564509824dd998c0c24d49efe4f2dd0423)
- chore(atomic): add tests for ProductTemplateProvider class (#5276) ([e3734b4](https://github.com/coveo/ui-kit/commits/e3734b4)), closes [#5276](https://github.com/coveo/ui-kit/issues/5276)
- chore(atomic): add tests for TemplateProvider class (#5275) ([10bc2a7](https://github.com/coveo/ui-kit/commits/10bc2a7)), closes [#5275](https://github.com/coveo/ui-kit/issues/5275)
- chore(atomic): migrate display-grid.tsx (#5273) ([f0c3ed8](https://github.com/coveo/ui-kit/commits/f0c3ed8)), closes [#5273](https://github.com/coveo/ui-kit/issues/5273)
- chore(atomic): migrate display-wrapper.tsx (#5266) ([a839b9c](https://github.com/coveo/ui-kit/commits/a839b9c)), closes [#5266](https://github.com/coveo/ui-kit/issues/5266)
- chore(atomic): migrate placeholders.tsx (#5272) ([fe37143](https://github.com/coveo/ui-kit/commits/fe37143)), closes [#5272](https://github.com/coveo/ui-kit/issues/5272)
- test(atomic): improve stability around suggestions/sb (#5303) ([99c7a3f](https://github.com/coveo/ui-kit/commits/99c7a3f)), closes [#5303](https://github.com/coveo/ui-kit/issues/5303)
- docs(atomic): Storybook intro and crawling pages (#5293) ([57bb336](https://github.com/coveo/ui-kit/commits/57bb336)), closes [#5293](https://github.com/coveo/ui-kit/issues/5293)

## 3.24.0

- chore: add checkbox render function (#5215) ([fdb0da7](https://github.com/coveo/ui-kit/commits/fdb0da7)), closes [#5215](https://github.com/coveo/ui-kit/issues/5215)
- chore: add new directive to assign multiple classes to a component (#5214) ([2fff349](https://github.com/coveo/ui-kit/commits/2fff349)), closes [#5214](https://github.com/coveo/ui-kit/issues/5214)
- chore: migrate facet header render function (#5217) ([c89d263](https://github.com/coveo/ui-kit/commits/c89d263)), closes [#5217](https://github.com/coveo/ui-kit/issues/5217)
- chore: migrate facet-search-matches (#5221) ([424ec3e](https://github.com/coveo/ui-kit/commits/424ec3e)), closes [#5221](https://github.com/coveo/ui-kit/issues/5221)
- chore: migrate facet-value-group (#5222) ([6b22990](https://github.com/coveo/ui-kit/commits/6b22990)), closes [#5222](https://github.com/coveo/ui-kit/issues/5222)
- chore: update vite (#5261) ([5a73a68](https://github.com/coveo/ui-kit/commits/5a73a68)), closes [#5261](https://github.com/coveo/ui-kit/issues/5261)
- chore(atomic): add commerce-search-box storybook fixture (#5254) ([163dd4b](https://github.com/coveo/ui-kit/commits/163dd4b)), closes [#5254](https://github.com/coveo/ui-kit/issues/5254)
- chore(atomic): add commerce-search-box vitest fixture (#5252) ([aaaf885](https://github.com/coveo/ui-kit/commits/aaaf885)), closes [#5252](https://github.com/coveo/ui-kit/issues/5252)
- chore(atomic): fix error handling with bindings decorator (#5227) ([7d5d9ac](https://github.com/coveo/ui-kit/commits/7d5d9ac)), closes [#5227](https://github.com/coveo/ui-kit/issues/5227)
- chore(atomic): migrate atomic-commerce-pager to Lit (#5016) ([3b92750](https://github.com/coveo/ui-kit/commits/3b92750)), closes [#5016](https://github.com/coveo/ui-kit/issues/5016)
- chore(atomic): migrate search box text area (#5249) ([410ab08](https://github.com/coveo/ui-kit/commits/410ab08)), closes [#5249](https://github.com/coveo/ui-kit/issues/5249)
- chore(atomic): migrate search-box-wrapper.tsx (#5246) ([8fe10d3](https://github.com/coveo/ui-kit/commits/8fe10d3)), closes [#5246](https://github.com/coveo/ui-kit/issues/5246)
- chore(atomic): migrate submit-button.tsx (#5247) ([54cea86](https://github.com/coveo/ui-kit/commits/54cea86)), closes [#5247](https://github.com/coveo/ui-kit/issues/5247)
- chore(atomic): migrate suggestion-manager for Lit usage (#5242) ([a7bfaa6](https://github.com/coveo/ui-kit/commits/a7bfaa6)), closes [#5242](https://github.com/coveo/ui-kit/issues/5242)
- chore(atomic): move RedirectionPayload to common (#5241) ([0dddc67](https://github.com/coveo/ui-kit/commits/0dddc67)), closes [#5241](https://github.com/coveo/ui-kit/issues/5241)
- chore(deps): update vite j:kit-282 (#5031) ([532ea61](https://github.com/coveo/ui-kit/commits/532ea61)), closes [#5031](https://github.com/coveo/ui-kit/issues/5031)
- fix(atomic): ensure atomic-insight-tab popover buttons get truncated (#5206) ([62da4fc](https://github.com/coveo/ui-kit/commits/62da4fc)), closes [#5206](https://github.com/coveo/ui-kit/issues/5206)
- fix(atomic): ensure correct path for locales (#5260) ([94b2d80](https://github.com/coveo/ui-kit/commits/94b2d80)), closes [#5260](https://github.com/coveo/ui-kit/issues/5260)
- fix(atomic): ensure pagination section children are always centered (#5240) ([c359478](https://github.com/coveo/ui-kit/commits/c359478)), closes [#5240](https://github.com/coveo/ui-kit/issues/5240)
- fix(atomic): ensure Stencil "late" ShadowDOM are observed. (#5267) ([5a292c9](https://github.com/coveo/ui-kit/commits/5a292c9)), closes [#5267](https://github.com/coveo/ui-kit/issues/5267)
- test: skip no-products flaky test (#5237) ([adc290e](https://github.com/coveo/ui-kit/commits/adc290e)), closes [#5237](https://github.com/coveo/ui-kit/issues/5237)
- test(atomic): bump vitest timeout to 3 seconds (#5232) ([87522bb](https://github.com/coveo/ui-kit/commits/87522bb)), closes [#5232](https://github.com/coveo/ui-kit/issues/5232)
- test(atomic): mark fixture interface as ready (#5228) ([9844023](https://github.com/coveo/ui-kit/commits/9844023)), closes [#5228](https://github.com/coveo/ui-kit/issues/5228)
- test(atomic): remove `globals: true` in vitest config (#5238) ([5557363](https://github.com/coveo/ui-kit/commits/5557363)), closes [#5238](https://github.com/coveo/ui-kit/issues/5238)
- test(atomic): skip flaky folded result list test (#5258) ([ed9ef9f](https://github.com/coveo/ui-kit/commits/ed9ef9f)), closes [#5258](https://github.com/coveo/ui-kit/issues/5258)
- feat(insight): add analytics on copyToClipboard and sendToFeed (#5235) ([c94943c](https://github.com/coveo/ui-kit/commits/c94943c)), closes [#5235](https://github.com/coveo/ui-kit/issues/5235)

## 3.23.0

- [Version Bump][skip ci]: ui-kit publish ([084ad17](https://github.com/coveo/ui-kit/commits/084ad17))
- [Version Bump][skip ci]: ui-kit publish ([dd9325e](https://github.com/coveo/ui-kit/commits/dd9325e))
- [Version Bump][skip ci]: ui-kit publish ([4c08d65](https://github.com/coveo/ui-kit/commits/4c08d65))
- [Version Bump][skip ci]: ui-kit publish ([d3b46a5](https://github.com/coveo/ui-kit/commits/d3b46a5))
- [Version Bump][skip ci]: ui-kit publish ([d9abb20](https://github.com/coveo/ui-kit/commits/d9abb20))
- [Version Bump][skip ci]: ui-kit publish ([ea556e6](https://github.com/coveo/ui-kit/commits/ea556e6))
- [Version Bump][skip ci]: ui-kit publish ([2110a9e](https://github.com/coveo/ui-kit/commits/2110a9e))
- [Version Bump][skip ci]: ui-kit publish ([c2ba448](https://github.com/coveo/ui-kit/commits/c2ba448))
- [Version Bump][skip ci]: ui-kit publish ([e8b1c6a](https://github.com/coveo/ui-kit/commits/e8b1c6a))
- [Version Bump][skip ci]: ui-kit publish ([05f5f59](https://github.com/coveo/ui-kit/commits/05f5f59))
- chore(atomic, headless): make typescript 5 an optional peer dependency (#5126) ([17ed3a2](https://github.com/coveo/ui-kit/commits/17ed3a2)), closes [#5126](https://github.com/coveo/ui-kit/issues/5126)
- chore(atomic,quantic): move tests scripts orchestrations to nx (#5197) ([22bf157](https://github.com/coveo/ui-kit/commits/22bf157)), closes [#5197](https://github.com/coveo/ui-kit/issues/5197)
- fix(headless, atomic): ensure components are enabled/disabled correctly when an invalid tab id is pr ([1a6fc46](https://github.com/coveo/ui-kit/commits/1a6fc46)), closes [#4944](https://github.com/coveo/ui-kit/issues/4944)
- chore: add missing ref on button render function (#5213) ([7bd99ec](https://github.com/coveo/ui-kit/commits/7bd99ec)), closes [#5213](https://github.com/coveo/ui-kit/issues/5213)
- chore: author & sign generated ci commit (#5149) ([1c22fb1](https://github.com/coveo/ui-kit/commits/1c22fb1)), closes [#5149](https://github.com/coveo/ui-kit/issues/5149)
- chore: ensure repo build on windows (#5177) ([f00be85](https://github.com/coveo/ui-kit/commits/f00be85)), closes [#5177](https://github.com/coveo/ui-kit/issues/5177)
- chore: move vendor directory (#5128) ([d6c39dd](https://github.com/coveo/ui-kit/commits/d6c39dd)), closes [#5128](https://github.com/coveo/ui-kit/issues/5128)
- chore: remove jsx from some utils files (#5147) ([12b920d](https://github.com/coveo/ui-kit/commits/12b920d)), closes [#5147](https://github.com/coveo/ui-kit/issues/5147)
- chore: skip copy button test suite (#5199) ([1cdc15a](https://github.com/coveo/ui-kit/commits/1cdc15a)), closes [#5199](https://github.com/coveo/ui-kit/issues/5199)
- chore(atomic): add a boolean converter for Lit (#5121) ([9dab7ae](https://github.com/coveo/ui-kit/commits/9dab7ae)), closes [#5121](https://github.com/coveo/ui-kit/issues/5121)
- chore(atomic): add ChildrenUpdateCompleteMixin mixin (#5110) ([ea24ea5](https://github.com/coveo/ui-kit/commits/ea24ea5)), closes [#5110](https://github.com/coveo/ui-kit/issues/5110)
- chore(atomic): add component error custom element (#5043) ([de7b876](https://github.com/coveo/ui-kit/commits/de7b876)), closes [#5043](https://github.com/coveo/ui-kit/issues/5043)
- chore(atomic): add internal element for rendering search box suggestion elements (#5178) ([e344191](https://github.com/coveo/ui-kit/commits/e344191)), closes [#5178](https://github.com/coveo/ui-kit/issues/5178)
- chore(atomic): add vitest timeout for playwright locators (#5201) ([8b7d46b](https://github.com/coveo/ui-kit/commits/8b7d46b)), closes [#5201](https://github.com/coveo/ui-kit/issues/5201)
- chore(atomic): add withTailwindStyles decorator (#5106) ([5d92351](https://github.com/coveo/ui-kit/commits/5d92351)), closes [#5106](https://github.com/coveo/ui-kit/issues/5106)
- chore(atomic): enable ripple styles for lit components (#5138) ([5946a9e](https://github.com/coveo/ui-kit/commits/5946a9e)), closes [#5138](https://github.com/coveo/ui-kit/issues/5138)
- chore(atomic): escape backslashes in css (#5172) ([65eb58e](https://github.com/coveo/ui-kit/commits/65eb58e)), closes [#5172](https://github.com/coveo/ui-kit/issues/5172)
- chore(atomic): fix init issue for lit components when using initializeBindingsMixin (#5225) ([2c502af](https://github.com/coveo/ui-kit/commits/2c502af)), closes [#5225](https://github.com/coveo/ui-kit/issues/5225)
- chore(atomic): fix initialization issues when combining Lit interfaces with Stencil components (#507 ([1190f8c](https://github.com/coveo/ui-kit/commits/1190f8c)), closes [#5070](https://github.com/coveo/ui-kit/issues/5070)
- chore(atomic): improve build for lit components (#5148) ([dfc925b](https://github.com/coveo/ui-kit/commits/dfc925b)), closes [#5148](https://github.com/coveo/ui-kit/issues/5148)
- chore(atomic): improvements for vitest, tailwind & storybook (#5157) ([42d30d7](https://github.com/coveo/ui-kit/commits/42d30d7)), closes [#5157](https://github.com/coveo/ui-kit/issues/5157)
- chore(atomic): migrate atomic-commerce-interface to Lit (#5017) ([7f03f9b](https://github.com/coveo/ui-kit/commits/7f03f9b)), closes [#5017](https://github.com/coveo/ui-kit/issues/5017)
- chore(atomic): migrate atomic-commerce-sort-dropdown (#5127) ([8bac154](https://github.com/coveo/ui-kit/commits/8bac154)), closes [#5127](https://github.com/coveo/ui-kit/issues/5127)
- chore(atomic): migrate atomic-icon (#4998) ([cace446](https://github.com/coveo/ui-kit/commits/cace446)), closes [#4998](https://github.com/coveo/ui-kit/issues/4998)
- chore(atomic): prettier generated lit files (#5168) ([827ab7a](https://github.com/coveo/ui-kit/commits/827ab7a)), closes [#5168](https://github.com/coveo/ui-kit/issues/5168)
- chore(atomic): remove 'children' from FunctionalComponentWithChildren interface (#5133) ([d0bb710](https://github.com/coveo/ui-kit/commits/d0bb710)), closes [#5133](https://github.com/coveo/ui-kit/issues/5133)
- chore(atomic): remove focus-visible polyfill (#5118) ([66a809a](https://github.com/coveo/ui-kit/commits/66a809a)), closes [#5118](https://github.com/coveo/ui-kit/issues/5118) [github.com/coveo/ui-kit/pull/5017#discussion_r2017881924](https://github.com/coveo/ui-kit/pull/5017#discussion_r2017881924)
- chore(atomic): replace AriaLiveRegion decorator with a lit controller (#5202) ([71189fc](https://github.com/coveo/ui-kit/commits/71189fc)), closes [#5202](https://github.com/coveo/ui-kit/issues/5202)
- chore(atomic): watch headless in atomic dev mode (#5190) ([e71f7b4](https://github.com/coveo/ui-kit/commits/e71f7b4)), closes [#5190](https://github.com/coveo/ui-kit/issues/5190)
- chore(deps): update tailwind to v4.0.15 j:kit-282 (#5112) ([d575699](https://github.com/coveo/ui-kit/commits/d575699)), closes [#5112](https://github.com/coveo/ui-kit/issues/5112)
- chore(deps): update vitest (#5188) ([749ab46](https://github.com/coveo/ui-kit/commits/749ab46)), closes [#5188](https://github.com/coveo/ui-kit/issues/5188)
- chore(react19): allow react19 w/ `@coveo/headless-react`, bump to 19 everywhereish. (#5171) ([823974d](https://github.com/coveo/ui-kit/commits/823974d)), closes [#5171](https://github.com/coveo/ui-kit/issues/5171)
- test(insight): adds wait for results in refine modal tests (#5211) ([0fddcd3](https://github.com/coveo/ui-kit/commits/0fddcd3)), closes [#5211](https://github.com/coveo/ui-kit/issues/5211)
- ci: more explicit nx build cache (#5051) ([8170c8b](https://github.com/coveo/ui-kit/commits/8170c8b)), closes [#5051](https://github.com/coveo/ui-kit/issues/5051) [github.com/coveo/ui-kit/blob/0bb6ae688ed45139dc67cdb21e2691d6ea741e96/nx.json#L48](https://github.com/coveo/ui-kit/blob/0bb6ae688ed45139dc67cdb21e2691d6ea741e96/nx.json#L48)
- ci: skip flaky test (#5224) ([49fef96](https://github.com/coveo/ui-kit/commits/49fef96)), closes [#5224](https://github.com/coveo/ui-kit/issues/5224)
- fix(atomic-icon): move css to components layer (#5169) ([1622060](https://github.com/coveo/ui-kit/commits/1622060)), closes [#5169](https://github.com/coveo/ui-kit/issues/5169)
- fix(atomic-icon): split resourceURL logic for lit (#5131) ([e701eb9](https://github.com/coveo/ui-kit/commits/e701eb9)), closes [#5131](https://github.com/coveo/ui-kit/issues/5131)
- fix(atomic): do not clear search box input when clearing recent queries (#5103) ([bb563a7](https://github.com/coveo/ui-kit/commits/bb563a7)), closes [#5103](https://github.com/coveo/ui-kit/issues/5103)
- fix(atomic): do not override `shouldUpdate` when binding state to controller (#5154) ([e83e064](https://github.com/coveo/ui-kit/commits/e83e064)), closes [#5154](https://github.com/coveo/ui-kit/issues/5154)
- fix(atomic): ensure modals are not crawled by google bot (#5095) ([2d9fa1b](https://github.com/coveo/ui-kit/commits/2d9fa1b)), closes [#5095](https://github.com/coveo/ui-kit/issues/5095)
- fix(atomic): localize facet value counts in aria-labels (#5122) ([58915ba](https://github.com/coveo/ui-kit/commits/58915ba)), closes [#5122](https://github.com/coveo/ui-kit/issues/5122)
- fix(autoloader): fix import path for searchElementMap (#5181) ([c209c1e](https://github.com/coveo/ui-kit/commits/c209c1e)), closes [#5181](https://github.com/coveo/ui-kit/issues/5181)
- fix(autoloader): wrap initial discovery and observer setup in DOMContentLoaded event (#5180) ([58655b4](https://github.com/coveo/ui-kit/commits/58655b4)), closes [#5180](https://github.com/coveo/ui-kit/issues/5180)
- fix(deps): update all dependencies j:kit-282 (major) (#5069) ([44fede8](https://github.com/coveo/ui-kit/commits/44fede8)), closes [#5069](https://github.com/coveo/ui-kit/issues/5069)
- feat(atomic): localize tab name & label (#5071) ([6556c5c](https://github.com/coveo/ui-kit/commits/6556c5c)), closes [#5071](https://github.com/coveo/ui-kit/issues/5071)

## 3.22.9

- chore: add missing ref on button render function (#5213) ([7bd99ec](https://github.com/coveo/ui-kit/commits/7bd99ec)), closes [#5213](https://github.com/coveo/ui-kit/issues/5213)
- chore: skip copy button test suite (#5199) ([1cdc15a](https://github.com/coveo/ui-kit/commits/1cdc15a)), closes [#5199](https://github.com/coveo/ui-kit/issues/5199)
- chore(atomic): add vitest timeout for playwright locators (#5201) ([8b7d46b](https://github.com/coveo/ui-kit/commits/8b7d46b)), closes [#5201](https://github.com/coveo/ui-kit/issues/5201)
- chore(atomic): fix init issue for lit components when using initializeBindingsMixin (#5225) ([2c502af](https://github.com/coveo/ui-kit/commits/2c502af)), closes [#5225](https://github.com/coveo/ui-kit/issues/5225)
- chore(atomic): migrate atomic-commerce-interface to Lit (#5017) ([7f03f9b](https://github.com/coveo/ui-kit/commits/7f03f9b)), closes [#5017](https://github.com/coveo/ui-kit/issues/5017)
- chore(atomic): migrate atomic-commerce-sort-dropdown (#5127) ([8bac154](https://github.com/coveo/ui-kit/commits/8bac154)), closes [#5127](https://github.com/coveo/ui-kit/issues/5127)
- chore(atomic): replace AriaLiveRegion decorator with a lit controller (#5202) ([71189fc](https://github.com/coveo/ui-kit/commits/71189fc)), closes [#5202](https://github.com/coveo/ui-kit/issues/5202)
- [Version Bump][skip ci]: ui-kit publish ([dd9325e](https://github.com/coveo/ui-kit/commits/dd9325e))
- chore(atomic,quantic): move tests scripts orchestrations to nx (#5197) ([22bf157](https://github.com/coveo/ui-kit/commits/22bf157)), closes [#5197](https://github.com/coveo/ui-kit/issues/5197)
- test(insight): adds wait for results in refine modal tests (#5211) ([0fddcd3](https://github.com/coveo/ui-kit/commits/0fddcd3)), closes [#5211](https://github.com/coveo/ui-kit/issues/5211)
- ci: skip flaky test (#5224) ([49fef96](https://github.com/coveo/ui-kit/commits/49fef96)), closes [#5224](https://github.com/coveo/ui-kit/issues/5224)

## 3.22.8

- chore: add missing ref on button render function (#5213) ([7bd99ec](https://github.com/coveo/ui-kit/commits/7bd99ec)), closes [#5213](https://github.com/coveo/ui-kit/issues/5213)
- chore: skip copy button test suite (#5199) ([1cdc15a](https://github.com/coveo/ui-kit/commits/1cdc15a)), closes [#5199](https://github.com/coveo/ui-kit/issues/5199)
- chore(atomic): add vitest timeout for playwright locators (#5201) ([8b7d46b](https://github.com/coveo/ui-kit/commits/8b7d46b)), closes [#5201](https://github.com/coveo/ui-kit/issues/5201)
- chore(atomic): fix init issue for lit components when using initializeBindingsMixin (#5225) ([2c502af](https://github.com/coveo/ui-kit/commits/2c502af)), closes [#5225](https://github.com/coveo/ui-kit/issues/5225)
- chore(atomic): migrate atomic-commerce-interface to Lit (#5017) ([7f03f9b](https://github.com/coveo/ui-kit/commits/7f03f9b)), closes [#5017](https://github.com/coveo/ui-kit/issues/5017)
- chore(atomic): migrate atomic-commerce-sort-dropdown (#5127) ([8bac154](https://github.com/coveo/ui-kit/commits/8bac154)), closes [#5127](https://github.com/coveo/ui-kit/issues/5127)
- test(insight): adds wait for results in refine modal tests (#5211) ([0fddcd3](https://github.com/coveo/ui-kit/commits/0fddcd3)), closes [#5211](https://github.com/coveo/ui-kit/issues/5211)
- ci: skip flaky test (#5224) ([49fef96](https://github.com/coveo/ui-kit/commits/49fef96)), closes [#5224](https://github.com/coveo/ui-kit/issues/5224)
- chore(atomic,quantic): move tests scripts orchestrations to nx (#5197) ([22bf157](https://github.com/coveo/ui-kit/commits/22bf157)), closes [#5197](https://github.com/coveo/ui-kit/issues/5197)

## 3.22.7

- chore(atomic): add internal element for rendering search box suggestion elements (#5178) ([e344191](https://github.com/coveo/ui-kit/commits/e344191)), closes [#5178](https://github.com/coveo/ui-kit/issues/5178)
- chore(atomic): watch headless in atomic dev mode (#5190) ([e71f7b4](https://github.com/coveo/ui-kit/commits/e71f7b4)), closes [#5190](https://github.com/coveo/ui-kit/issues/5190)
- chore(deps): update vitest (#5188) ([749ab46](https://github.com/coveo/ui-kit/commits/749ab46)), closes [#5188](https://github.com/coveo/ui-kit/issues/5188)
- fix(autoloader): wrap initial discovery and observer setup in DOMContentLoaded event (#5180) ([58655b4](https://github.com/coveo/ui-kit/commits/58655b4)), closes [#5180](https://github.com/coveo/ui-kit/issues/5180)

## 3.22.6

- fix(autoloader): fix import path for searchElementMap (#5181) ([c209c1e](https://github.com/coveo/ui-kit/commits/c209c1e)), closes [#5181](https://github.com/coveo/ui-kit/issues/5181)

## 3.22.5

- chore: author & sign generated ci commit (#5149) ([1c22fb1](https://github.com/coveo/ui-kit/commits/1c22fb1)), closes [#5149](https://github.com/coveo/ui-kit/issues/5149)
- chore: ensure repo build on windows (#5177) ([f00be85](https://github.com/coveo/ui-kit/commits/f00be85)), closes [#5177](https://github.com/coveo/ui-kit/issues/5177)
- chore: remove jsx from some utils files (#5147) ([12b920d](https://github.com/coveo/ui-kit/commits/12b920d)), closes [#5147](https://github.com/coveo/ui-kit/issues/5147)
- chore(atomic): add a boolean converter for Lit (#5121) ([9dab7ae](https://github.com/coveo/ui-kit/commits/9dab7ae)), closes [#5121](https://github.com/coveo/ui-kit/issues/5121)
- chore(atomic): escape backslashes in css (#5172) ([65eb58e](https://github.com/coveo/ui-kit/commits/65eb58e)), closes [#5172](https://github.com/coveo/ui-kit/issues/5172)
- chore(atomic): improve build for lit components (#5148) ([dfc925b](https://github.com/coveo/ui-kit/commits/dfc925b)), closes [#5148](https://github.com/coveo/ui-kit/issues/5148)
- chore(atomic): improvements for vitest, tailwind & storybook (#5157) ([42d30d7](https://github.com/coveo/ui-kit/commits/42d30d7)), closes [#5157](https://github.com/coveo/ui-kit/issues/5157)
- chore(atomic): prettier generated lit files (#5168) ([827ab7a](https://github.com/coveo/ui-kit/commits/827ab7a)), closes [#5168](https://github.com/coveo/ui-kit/issues/5168)
- chore(react19): allow react19 w/ `@coveo/headless-react`, bump to 19 everywhereish. (#5171) ([823974d](https://github.com/coveo/ui-kit/commits/823974d)), closes [#5171](https://github.com/coveo/ui-kit/issues/5171)
- fix(atomic-icon): move css to components layer (#5169) ([1622060](https://github.com/coveo/ui-kit/commits/1622060)), closes [#5169](https://github.com/coveo/ui-kit/issues/5169)
- fix(atomic): do not override `shouldUpdate` when binding state to controller (#5154) ([e83e064](https://github.com/coveo/ui-kit/commits/e83e064)), closes [#5154](https://github.com/coveo/ui-kit/issues/5154)
- fix(atomic): localize facet value counts in aria-labels (#5122) ([58915ba](https://github.com/coveo/ui-kit/commits/58915ba)), closes [#5122](https://github.com/coveo/ui-kit/issues/5122)

## 3.22.4

- chore(atomic): enable ripple styles for lit components (#5138) ([5946a9e](https://github.com/coveo/ui-kit/commits/5946a9e)), closes [#5138](https://github.com/coveo/ui-kit/issues/5138)
- chore(atomic): remove 'children' from FunctionalComponentWithChildren interface (#5133) ([d0bb710](https://github.com/coveo/ui-kit/commits/d0bb710)), closes [#5133](https://github.com/coveo/ui-kit/issues/5133)

## 3.22.3

- [Version Bump][skip ci]: ui-kit publish ([c2ba448](https://github.com/coveo/ui-kit/commits/c2ba448))
- chore(atomic): remove focus-visible polyfill (#5118) ([66a809a](https://github.com/coveo/ui-kit/commits/66a809a)), closes [#5118](https://github.com/coveo/ui-kit/issues/5118) [github.com/coveo/ui-kit/pull/5017#discussion_r2017881924](https://github.com/coveo/ui-kit/pull/5017#discussion_r2017881924)
- fix(atomic-icon): split resourceURL logic for lit (#5131) ([e701eb9](https://github.com/coveo/ui-kit/commits/e701eb9)), closes [#5131](https://github.com/coveo/ui-kit/issues/5131)

## 3.22.2

- chore(atomic): remove focus-visible polyfill (#5118) ([66a809a](https://github.com/coveo/ui-kit/commits/66a809a)), closes [#5118](https://github.com/coveo/ui-kit/issues/5118) [github.com/coveo/ui-kit/pull/5017#discussion_r2017881924](https://github.com/coveo/ui-kit/pull/5017#discussion_r2017881924)
- fix(atomic-icon): split resourceURL logic for lit (#5131) ([e701eb9](https://github.com/coveo/ui-kit/commits/e701eb9)), closes [#5131](https://github.com/coveo/ui-kit/issues/5131)

## 3.22.1

- chore: move vendor directory (#5128) ([d6c39dd](https://github.com/coveo/ui-kit/commits/d6c39dd)), closes [#5128](https://github.com/coveo/ui-kit/issues/5128)

## 3.22.0

- chore(atomic): add ChildrenUpdateCompleteMixin mixin (#5110) ([ea24ea5](https://github.com/coveo/ui-kit/commits/ea24ea5)), closes [#5110](https://github.com/coveo/ui-kit/issues/5110)
- chore(atomic): add component error custom element (#5043) ([de7b876](https://github.com/coveo/ui-kit/commits/de7b876)), closes [#5043](https://github.com/coveo/ui-kit/issues/5043)
- chore(atomic): add withTailwindStyles decorator (#5106) ([5d92351](https://github.com/coveo/ui-kit/commits/5d92351)), closes [#5106](https://github.com/coveo/ui-kit/issues/5106)
- chore(atomic): fix initialization issues when combining Lit interfaces with Stencil components (#507 ([1190f8c](https://github.com/coveo/ui-kit/commits/1190f8c)), closes [#5070](https://github.com/coveo/ui-kit/issues/5070)
- chore(atomic): migrate atomic-icon (#4998) ([cace446](https://github.com/coveo/ui-kit/commits/cace446)), closes [#4998](https://github.com/coveo/ui-kit/issues/4998)
- chore(deps): update tailwind to v4.0.15 j:kit-282 (#5112) ([d575699](https://github.com/coveo/ui-kit/commits/d575699)), closes [#5112](https://github.com/coveo/ui-kit/issues/5112)
- chore(atomic, headless): make typescript 5 an optional peer dependency (#5126) ([17ed3a2](https://github.com/coveo/ui-kit/commits/17ed3a2)), closes [#5126](https://github.com/coveo/ui-kit/issues/5126)
- fix(headless, atomic): ensure components are enabled/disabled correctly when an invalid tab id is pr ([1a6fc46](https://github.com/coveo/ui-kit/commits/1a6fc46)), closes [#4944](https://github.com/coveo/ui-kit/issues/4944)
- ci: more explicit nx build cache (#5051) ([8170c8b](https://github.com/coveo/ui-kit/commits/8170c8b)), closes [#5051](https://github.com/coveo/ui-kit/issues/5051) [github.com/coveo/ui-kit/blob/0bb6ae688ed45139dc67cdb21e2691d6ea741e96/nx.json#L48](https://github.com/coveo/ui-kit/blob/0bb6ae688ed45139dc67cdb21e2691d6ea741e96/nx.json#L48)
- fix(atomic): do not clear search box input when clearing recent queries (#5103) ([bb563a7](https://github.com/coveo/ui-kit/commits/bb563a7)), closes [#5103](https://github.com/coveo/ui-kit/issues/5103)
- fix(atomic): ensure modals are not crawled by google bot (#5095) ([2d9fa1b](https://github.com/coveo/ui-kit/commits/2d9fa1b)), closes [#5095](https://github.com/coveo/ui-kit/issues/5095)
- fix(deps): update all dependencies j:kit-282 (major) (#5069) ([44fede8](https://github.com/coveo/ui-kit/commits/44fede8)), closes [#5069](https://github.com/coveo/ui-kit/issues/5069)
- feat(atomic): localize tab name & label (#5071) ([6556c5c](https://github.com/coveo/ui-kit/commits/6556c5c)), closes [#5071](https://github.com/coveo/ui-kit/issues/5071)

## 3.21.1

- fix(atomic): clear suggestions when clicking the x button (#5098) ([483c2aa](https://github.com/coveo/ui-kit/commits/483c2aa)), closes [#5098](https://github.com/coveo/ui-kit/issues/5098)
- chore: bunch o' updates (#5082) ([e036cab](https://github.com/coveo/ui-kit/commits/e036cab)), closes [#5082](https://github.com/coveo/ui-kit/issues/5082)
- chore(atomic): fix flaky tests (#5088) ([cb22463](https://github.com/coveo/ui-kit/commits/cb22463)), closes [#5088](https://github.com/coveo/ui-kit/issues/5088)

## 3.21.0

- chore: isolate tailwind dependency (#5076) ([2990827](https://github.com/coveo/ui-kit/commits/2990827)), closes [#5076](https://github.com/coveo/ui-kit/issues/5076)
- chore: split release:phase1 & release:phase3 in two phases (#5042) ([e00bd41](https://github.com/coveo/ui-kit/commits/e00bd41)), closes [#5042](https://github.com/coveo/ui-kit/issues/5042)
- chore(atomic): add decorator for bindings (#5025) ([749daef](https://github.com/coveo/ui-kit/commits/749daef)), closes [#5025](https://github.com/coveo/ui-kit/issues/5025)
- chore(atomic): add injectStylesForNoShadowDOM decorator (#5037) ([4f749c6](https://github.com/coveo/ui-kit/commits/4f749c6)), closes [#5037](https://github.com/coveo/ui-kit/issues/5037)
- chore(atomic): fix flaky theming smoke tests (#5072) ([2c39a87](https://github.com/coveo/ui-kit/commits/2c39a87)), closes [#5072](https://github.com/coveo/ui-kit/issues/5072)
- chore(atomic): fix storybook & vitest integration with tailwindcss (#5061) ([ca83e1c](https://github.com/coveo/ui-kit/commits/ca83e1c)), closes [#5061](https://github.com/coveo/ui-kit/issues/5061)
- fix(atomic): fix overflowing tables in generated answer components (#5059) ([da19807](https://github.com/coveo/ui-kit/commits/da19807)), closes [#5059](https://github.com/coveo/ui-kit/issues/5059)
- feat(atomic): expose atomic and headless version through the dynamic CDN export (#5039) ([d66887f](https://github.com/coveo/ui-kit/commits/d66887f)), closes [#5039](https://github.com/coveo/ui-kit/issues/5039)

## 3.20.4

- test(atomic): add insight panel playwright tests (#5028) ([bd8487b](https://github.com/coveo/ui-kit/commits/bd8487b)), closes [#5028](https://github.com/coveo/ui-kit/issues/5028)
- test(atomic): add testing helpers (#5024) ([f3ca88a](https://github.com/coveo/ui-kit/commits/f3ca88a)), closes [#5024](https://github.com/coveo/ui-kit/issues/5024) [#4998](https://github.com/coveo/ui-kit/issues/4998)
- chore: build working again on windows (#4954) ([d406941](https://github.com/coveo/ui-kit/commits/d406941)), closes [#4954](https://github.com/coveo/ui-kit/issues/4954)
- chore(atomic): use nothing instead of undefined for functional components (#5038) ([e71cdf1](https://github.com/coveo/ui-kit/commits/e71cdf1)), closes [#5038](https://github.com/coveo/ui-kit/issues/5038)
- fix(atomic): missing "backdrop" part for `atomic-insight-user-actions-modal` (#5026) ([b3dcfa2](https://github.com/coveo/ui-kit/commits/b3dcfa2)), closes [#5026](https://github.com/coveo/ui-kit/issues/5026) [#5022](https://github.com/coveo/ui-kit/issues/5022)

## 3.20.3

- fix(atomic): Added missed "backdrop" part to the exported parts in the refine modal (#5022) ([afe9f4e](https://github.com/coveo/ui-kit/commits/afe9f4e)), closes [#5022](https://github.com/coveo/ui-kit/issues/5022)
- fix(atomic): fix class title and overflow when message is too long (#5035) ([b7ea563](https://github.com/coveo/ui-kit/commits/b7ea563)), closes [#5035](https://github.com/coveo/ui-kit/issues/5035)
- fix(deps): update all dependencies j:kit-282 (#5032) ([38b18f5](https://github.com/coveo/ui-kit/commits/38b18f5)), closes [#5032](https://github.com/coveo/ui-kit/issues/5032)
- test(atomic): exclude lit console warning in cypress assert (#5021) ([b5789e6](https://github.com/coveo/ui-kit/commits/b5789e6)), closes [#5021](https://github.com/coveo/ui-kit/issues/5021)
- chore: better names commerce storybook utilities (#5015) ([d54cb53](https://github.com/coveo/ui-kit/commits/d54cb53)), closes [#5015](https://github.com/coveo/ui-kit/issues/5015)

## 3.20.1

- ci: replace RESOURCE_URL in stencil build (#5019) ([457e03e](https://github.com/coveo/ui-kit/commits/457e03e)), closes [#5019](https://github.com/coveo/ui-kit/issues/5019)
- chore: fix generate-component import (#5014) ([064ca84](https://github.com/coveo/ui-kit/commits/064ca84)), closes [#5014](https://github.com/coveo/ui-kit/issues/5014)
- chore(atomic): do not augment node.d.ts (#5013) ([7a80a7a](https://github.com/coveo/ui-kit/commits/7a80a7a)), closes [#5013](https://github.com/coveo/ui-kit/issues/5013)

## 3.20.0

- chore: update vite dependencies (#5010) ([b1f8764](https://github.com/coveo/ui-kit/commits/b1f8764)), closes [#5010](https://github.com/coveo/ui-kit/issues/5010)
- chore(atomic): add interfaces for functional lit components (#5000) ([66c7f30](https://github.com/coveo/ui-kit/commits/66c7f30)), closes [#5000](https://github.com/coveo/ui-kit/issues/5000)
- chore(atomic): deprecate accessibility-utils (#4999) ([880a126](https://github.com/coveo/ui-kit/commits/880a126)), closes [#4999](https://github.com/coveo/ui-kit/issues/4999)
- chore(atomic): fix display-if directive for lit components (#4988) ([d6ef356](https://github.com/coveo/ui-kit/commits/d6ef356)), closes [#4988](https://github.com/coveo/ui-kit/issues/4988)
- chore(atomic): fix lit functional button (#4989) ([5f81597](https://github.com/coveo/ui-kit/commits/5f81597)), closes [#4989](https://github.com/coveo/ui-kit/issues/4989)
- chore(atomic): fix storybook integration for lit components (#4990) ([60c25db](https://github.com/coveo/ui-kit/commits/60c25db)), closes [#4990](https://github.com/coveo/ui-kit/issues/4990)
- chore(atomic): fix tsc path transformer for declaration files (#4984) ([ed12109](https://github.com/coveo/ui-kit/commits/ed12109)), closes [#4984](https://github.com/coveo/ui-kit/issues/4984) [github.com/microsoft/TypeScript/issues/29543#issuecomment-456873917](https://github.com/microsoft/TypeScript/issues/29543#issuecomment-456873917)
- chore(atomic): generate .tw.css files instead of .css in component generate command (#5006) ([727a7b9](https://github.com/coveo/ui-kit/commits/727a7b9)), closes [#5006](https://github.com/coveo/ui-kit/issues/5006)
- chore(atomic): migrate to Tailwind V4 (#4923) ([0965a64](https://github.com/coveo/ui-kit/commits/0965a64)), closes [#4923](https://github.com/coveo/ui-kit/issues/4923)
- chore(atomic): remove useless FocusTargetController from pager components (#5002) ([2ea3008](https://github.com/coveo/ui-kit/commits/2ea3008)), closes [#5002](https://github.com/coveo/ui-kit/issues/5002)
- chore(atomic): replace lit-html with lit (#4985) ([edda81c](https://github.com/coveo/ui-kit/commits/edda81c)), closes [#4985](https://github.com/coveo/ui-kit/issues/4985)
- chore(atomic): update getAssetPath (#4946) ([eed82ab](https://github.com/coveo/ui-kit/commits/eed82ab)), closes [#4946](https://github.com/coveo/ui-kit/issues/4946) [github.com/coveo/ui-kit/pull/4946/files#diff-59124eddaa5017c075b045fd7028286720966faf8a9ff0f7a3807e08f23862c7R4-R13](https://github.com/coveo/ui-kit/pull/4946/files#diff-59124eddaa5017c075b045fd7028286720966faf8a9ff0f7a3807e08f23862c7R4-R13)
- chore(bueno): improve exports, externalize dependencies from bundles (#4987) ([ab8931e](https://github.com/coveo/ui-kit/commits/ab8931e)), closes [#4987](https://github.com/coveo/ui-kit/issues/4987)
- test(atomic): styling smoke tests (#4978) ([9065972](https://github.com/coveo/ui-kit/commits/9065972)), closes [#4978](https://github.com/coveo/ui-kit/issues/4978)
- test(atomic): write unit tests for load more functional button (#5001) ([2f5ed05](https://github.com/coveo/ui-kit/commits/2f5ed05)), closes [#5001](https://github.com/coveo/ui-kit/issues/5001)
- fix(atomic): use mixin to fetch bindings (#4979) ([1b4a20f](https://github.com/coveo/ui-kit/commits/1b4a20f)), closes [#4979](https://github.com/coveo/ui-kit/issues/4979)
- fix(deps): update all dependencies j:kit-282 (#4974) ([0181892](https://github.com/coveo/ui-kit/commits/0181892)), closes [#4974](https://github.com/coveo/ui-kit/issues/4974)
- fix(deps): update all dependencies j:kit-282 (#5008) ([ae6b710](https://github.com/coveo/ui-kit/commits/ae6b710)), closes [#5008](https://github.com/coveo/ui-kit/issues/5008)
- docs(atomic,headless): update filter facet count documentation (#4980) ([a783022](https://github.com/coveo/ui-kit/commits/a783022)), closes [#4980](https://github.com/coveo/ui-kit/issues/4980)
- feat(atomic): provide a custom no answer message (#4977) ([3f264d0](https://github.com/coveo/ui-kit/commits/3f264d0)), closes [#4977](https://github.com/coveo/ui-kit/issues/4977)

## 3.19.1

- fix(atomic): add isMobile to insight store (#4959) ([73341a3](https://github.com/coveo/ui-kit/commits/73341a3)), closes [#4959](https://github.com/coveo/ui-kit/issues/4959)
- fix(atomic): don't redirect when hovering a instant result & pressing Enter (#4938) ([eea90a2](https://github.com/coveo/ui-kit/commits/eea90a2)), closes [#4938](https://github.com/coveo/ui-kit/issues/4938)
- fix(atomic): using `_blank` target on custom recommendation link template opens two tabs on click (# ([de34ef6](https://github.com/coveo/ui-kit/commits/de34ef6)), closes [#4953](https://github.com/coveo/ui-kit/issues/4953) [github.com/coveo/ui-kit/blob/de34ef61e1fecedd40b53f8761f5df697b4be1dc/packages/atomic/src/components/common/item-list/display-grid.tsx#L26](https://github.com/coveo/ui-kit/blob/de34ef61e1fecedd40b53f8761f5df697b4be1dc/packages/atomic/src/components/common/item-list/display-grid.tsx#L26)

## 3.19.0

- fix(answerConfigurationId): remove internal tag (#4922) ([c8dd23b](https://github.com/coveo/ui-kit/commits/c8dd23b)), closes [#4922](https://github.com/coveo/ui-kit/issues/4922)
- fix(atomic): fix broken generated types (#4932) ([1c8d484](https://github.com/coveo/ui-kit/commits/1c8d484)), closes [#4932](https://github.com/coveo/ui-kit/issues/4932)
- fix(atomic): search-box announces new suggestions even when count stays the same (#4950) ([ff21fd0](https://github.com/coveo/ui-kit/commits/ff21fd0)), closes [#4950](https://github.com/coveo/ui-kit/issues/4950)
- fix(deps): update all dependencies j:kit-282 (#4957) ([8302720](https://github.com/coveo/ui-kit/commits/8302720)), closes [#4957](https://github.com/coveo/ui-kit/issues/4957)
- chore(atomic): move `CommerceBindings` type to .ts file (#4937) ([808f891](https://github.com/coveo/ui-kit/commits/808f891)), closes [#4937](https://github.com/coveo/ui-kit/issues/4937)
- chore(deps): update vite to v2.1.9 j:kit-282 (#4956) ([ab2acbd](https://github.com/coveo/ui-kit/commits/ab2acbd)), closes [#4956](https://github.com/coveo/ui-kit/issues/4956)
- feat(atomic): add button function for lit components (#4857) ([b64e226](https://github.com/coveo/ui-kit/commits/b64e226)), closes [#4857](https://github.com/coveo/ui-kit/issues/4857)
- feat(atomic): add heading function for lit components (#4861) ([33fae2f](https://github.com/coveo/ui-kit/commits/33fae2f)), closes [#4861](https://github.com/coveo/ui-kit/issues/4861)

## 3.18.0

- chore: fix failing atomic test due to source change (#4909) ([ac4da32](https://github.com/coveo/ui-kit/commits/ac4da32)), closes [#4909](https://github.com/coveo/ui-kit/issues/4909)
- chore: script to create new setup for atomic component (#4913) ([f872a49](https://github.com/coveo/ui-kit/commits/f872a49)), closes [#4913](https://github.com/coveo/ui-kit/issues/4913) [#4914](https://github.com/coveo/ui-kit/issues/4914)
- chore(atomic): add index & lazy-index file in every use case (#4927) ([cf5ce1d](https://github.com/coveo/ui-kit/commits/cf5ce1d)), closes [#4927](https://github.com/coveo/ui-kit/issues/4927)
- chore(atomic): better dev mode (#4920) ([3ba383c](https://github.com/coveo/ui-kit/commits/3ba383c)), closes [#4920](https://github.com/coveo/ui-kit/issues/4920)
- chore(atomic): bundle lit dependencies for CDN build (#4908) ([87681ca](https://github.com/coveo/ui-kit/commits/87681ca)), closes [#4908](https://github.com/coveo/ui-kit/issues/4908)
- chore(deps): update dependency vite to v5.4.14 j:kit-282 (#4902) ([e0b448b](https://github.com/coveo/ui-kit/commits/e0b448b)), closes [#4902](https://github.com/coveo/ui-kit/issues/4902)
- chore(tests): fix flakiness issue (#4905) ([ab7f0d5](https://github.com/coveo/ui-kit/commits/ab7f0d5)), closes [#4905](https://github.com/coveo/ui-kit/issues/4905) [github.com/cypress-io/cypress/issues/29085#issuecomment-2040258080](https://github.com/cypress-io/cypress/issues/29085#issuecomment-2040258080) [docs.cypress.io/app/references/changelog#13-7-3](https://docs.cypress.io/app/references/changelog#13-7-3) [github.com/coveo/ui-kit/pull/4905#discussion_r1933951647](https://github.com/coveo/ui-kit/pull/4905#discussion_r1933951647)
- test(atomic): add lit checkbox tests (#4899) ([694475f](https://github.com/coveo/ui-kit/commits/694475f)), closes [#4899](https://github.com/coveo/ui-kit/issues/4899)
- test(atomic): add tests to binding decorators (#4911) ([12c4aac](https://github.com/coveo/ui-kit/commits/12c4aac)), closes [#4911](https://github.com/coveo/ui-kit/issues/4911)
- test(atomic): test radio-button render function (#4896) ([7c5ac43](https://github.com/coveo/ui-kit/commits/7c5ac43)), closes [#4896](https://github.com/coveo/ui-kit/issues/4896)
- fix(atomic-react): stop exporting atomicResultChildren and atomicResultChildrenTemplate (#4931) ([c0d2f08](https://github.com/coveo/ui-kit/commits/c0d2f08)), closes [#4931](https://github.com/coveo/ui-kit/issues/4931)
- fix(atomic): hide unhydrated results (#4900) ([5bb6b51](https://github.com/coveo/ui-kit/commits/5bb6b51)), closes [#4900](https://github.com/coveo/ui-kit/issues/4900)
- fix(atomic): reset dependent numeric / date facet input when parent facet is cleared (#4851) ([b30b8a2](https://github.com/coveo/ui-kit/commits/b30b8a2)), closes [#4851](https://github.com/coveo/ui-kit/issues/4851)
- fix(deps): update all dependencies j:kit-282 (#4903) ([192cf67](https://github.com/coveo/ui-kit/commits/192cf67)), closes [#4903](https://github.com/coveo/ui-kit/issues/4903)
- fix(deps): update all dependencies j:kit-282 (#4933) ([9016283](https://github.com/coveo/ui-kit/commits/9016283)), closes [#4933](https://github.com/coveo/ui-kit/issues/4933)
- feat(atomic-hosted-page): migrate from stencil to lit (#4897) ([bf6bed4](https://github.com/coveo/ui-kit/commits/bf6bed4)), closes [#4897](https://github.com/coveo/ui-kit/issues/4897)
- fix(headless+atomic): make recent queries case insensitive + display recent query even if it fully m ([6ceebaa](https://github.com/coveo/ui-kit/commits/6ceebaa)), closes [#4854](https://github.com/coveo/ui-kit/issues/4854)

## 3.17.0

- chore: add tailwind styles support for lit components (#4862) ([6537c36](https://github.com/coveo/ui-kit/commits/6537c36)), closes [#4862](https://github.com/coveo/ui-kit/issues/4862) [github.com/coveo/ui-kit/pull/4804#issue-2751560151](https://github.com/coveo/ui-kit/pull/4804#issue-2751560151) [github.com/coveo/ui-kit/pull/4804#discussion_r1894392106](https://github.com/coveo/ui-kit/pull/4804#discussion_r1894392106) [#4804](https://github.com/coveo/ui-kit/issues/4804)
- chore: convert externalpackagemappings script to js (#4907) ([6aa41a8](https://github.com/coveo/ui-kit/commits/6aa41a8)), closes [#4907](https://github.com/coveo/ui-kit/issues/4907)
- chore: keep css imports intact (#4901) ([fe1f002](https://github.com/coveo/ui-kit/commits/fe1f002)), closes [#4901](https://github.com/coveo/ui-kit/issues/4901)
- chore(atomic): various utils fixes (#4878) ([0bd99f2](https://github.com/coveo/ui-kit/commits/0bd99f2)), closes [#4878](https://github.com/coveo/ui-kit/issues/4878)
- feat(atomic): add binding decorators (#4891) ([e5ac52c](https://github.com/coveo/ui-kit/commits/e5ac52c)), closes [#4891](https://github.com/coveo/ui-kit/issues/4891)
- test(atomic): add test for watch decorator (#4894) ([0abb2af](https://github.com/coveo/ui-kit/commits/0abb2af)), closes [#4894](https://github.com/coveo/ui-kit/issues/4894)
- test(atomic): test localized-string directive (#4895) ([0161af2](https://github.com/coveo/ui-kit/commits/0161af2)), closes [#4895](https://github.com/coveo/ui-kit/issues/4895)

## 3.16.0

- chore(atomic): add SVG transformer (#4867) ([a331579](https://github.com/coveo/ui-kit/commits/a331579)), closes [#4867](https://github.com/coveo/ui-kit/issues/4867)
- chore(atomic): add ts-lit-plugin (#4874) ([c0babd0](https://github.com/coveo/ui-kit/commits/c0babd0)), closes [#4874](https://github.com/coveo/ui-kit/issues/4874)
- chore(atomic): migrate unit tests to vitest/browser (#4865) ([5030ca2](https://github.com/coveo/ui-kit/commits/5030ca2)), closes [#4865](https://github.com/coveo/ui-kit/issues/4865)
- chore(deps): update all dependencies (major) j:kit-282 (major) (#4882) ([fe632d0](https://github.com/coveo/ui-kit/commits/fe632d0)), closes [#4882](https://github.com/coveo/ui-kit/issues/4882)
- feat(atomic): add @watch decorator for Lit components (#4875) ([3400ea7](https://github.com/coveo/ui-kit/commits/3400ea7)), closes [#4875](https://github.com/coveo/ui-kit/issues/4875)
- feat(atomic): add Lit equivalent for `@MapProp` decorator (#4850) ([5d907b1](https://github.com/coveo/ui-kit/commits/5d907b1)), closes [#4850](https://github.com/coveo/ui-kit/issues/4850)
- feat(atomic): add localizedString directive (#4852) ([b7be913](https://github.com/coveo/ui-kit/commits/b7be913)), closes [#4852](https://github.com/coveo/ui-kit/issues/4852)
- feat(atomic): add radio-button function for lit components (#4864) ([c813a3f](https://github.com/coveo/ui-kit/commits/c813a3f)), closes [#4864](https://github.com/coveo/ui-kit/issues/4864)
- fix(atomic): add separate part name for active tab (#4868) ([7c2491c](https://github.com/coveo/ui-kit/commits/7c2491c)), closes [#4868](https://github.com/coveo/ui-kit/issues/4868)
- fix(deps): update all dependencies j:kit-282 (#4881) ([9cac893](https://github.com/coveo/ui-kit/commits/9cac893)), closes [#4881](https://github.com/coveo/ui-kit/issues/4881)
- fix(headless): don't leak pagination state to productSuggest call (#4667) ([b69cf0a](https://github.com/coveo/ui-kit/commits/b69cf0a)), closes [#4667](https://github.com/coveo/ui-kit/issues/4667)

## 3.15.3

- fix(atomic): revert getAssetPath change (#4870) ([8961432](https://github.com/coveo/ui-kit/commits/8961432)), closes [#4870](https://github.com/coveo/ui-kit/issues/4870)

## 3.15.2

- refactor(atomic): replace @stencil/store with in-house implementation (#4814) ([cc9cd0f](https://github.com/coveo/ui-kit/commits/cc9cd0f)), closes [#4814](https://github.com/coveo/ui-kit/issues/4814) [github.com/coveo/ui-kit/pull/4814#discussion_r1901058283](https://github.com/coveo/ui-kit/pull/4814#discussion_r1901058283)

## 3.15.1

- refactor(atomic): split the atomic store into composable parts (#4806) ([de2a920](https://github.com/coveo/ui-kit/commits/de2a920)), closes [#4806](https://github.com/coveo/ui-kit/issues/4806)

## 3.15.0

- chore: relocate dist/components to dist/atomic/components (#4859) ([d854df2](https://github.com/coveo/ui-kit/commits/d854df2)), closes [#4859](https://github.com/coveo/ui-kit/issues/4859)
- fix(atomic): show warning when facet displayValuesAs is not checkbox and enableExclusion is set to t ([eec0326](https://github.com/coveo/ui-kit/commits/eec0326)), closes [#4855](https://github.com/coveo/ui-kit/issues/4855)
- feat(atomic): replace getAssetPath (#4844) ([4aa0206](https://github.com/coveo/ui-kit/commits/4aa0206)), closes [#4844](https://github.com/coveo/ui-kit/issues/4844)

## 3.14.0

- fix(atomic): make toggling highlight of individual keywords work again in quickview modal (#4838) ([df0db66](https://github.com/coveo/ui-kit/commits/df0db66)), closes [#4838](https://github.com/coveo/ui-kit/issues/4838)
- fix(deps): update all dependencies j:kit-282 (#4847) ([e42499f](https://github.com/coveo/ui-kit/commits/e42499f)), closes [#4847](https://github.com/coveo/ui-kit/issues/4847)
- fix(insight): literally just a single character! (#4841) ([7b7e2b8](https://github.com/coveo/ui-kit/commits/7b7e2b8)), closes [#4841](https://github.com/coveo/ui-kit/issues/4841)
- fix(insight): some ui fixes for insight panel (#4845) ([03db330](https://github.com/coveo/ui-kit/commits/03db330)), closes [#4845](https://github.com/coveo/ui-kit/issues/4845)
- feat: add `displayIf` directive (#4846) ([d9c9856](https://github.com/coveo/ui-kit/commits/d9c9856)), closes [#4846](https://github.com/coveo/ui-kit/issues/4846)
- feat(genqa): add collapsible height option to the component (#4817) ([db77dd0](https://github.com/coveo/ui-kit/commits/db77dd0)), closes [#4817](https://github.com/coveo/ui-kit/issues/4817)
- chore: fix desynced package-lock (#4842) ([7ae9c0f](https://github.com/coveo/ui-kit/commits/7ae9c0f)), closes [#4842](https://github.com/coveo/ui-kit/issues/4842)
- chore: remove unused dependencies (#4825) ([5b3a877](https://github.com/coveo/ui-kit/commits/5b3a877)), closes [#4825](https://github.com/coveo/ui-kit/issues/4825)
- chore: setup lit cohabitation (#4834) ([ed66ba0](https://github.com/coveo/ui-kit/commits/ed66ba0)), closes [#4834](https://github.com/coveo/ui-kit/issues/4834) [#4787](https://github.com/coveo/ui-kit/issues/4787)
- chore(atomic): replace HTMLStencilElement with HTMLElement (#4835) ([d695190](https://github.com/coveo/ui-kit/commits/d695190)), closes [#4835](https://github.com/coveo/ui-kit/issues/4835)

## 3.13.0

- chore: remove experimental FollowQ component (#4788) ([03ae25c](https://github.com/coveo/ui-kit/commits/03ae25c)), closes [#4788](https://github.com/coveo/ui-kit/issues/4788)
- chore(atomic): make tabs officially public (#4824) ([9078d06](https://github.com/coveo/ui-kit/commits/9078d06)), closes [#4824](https://github.com/coveo/ui-kit/issues/4824)
- fix(atomic): fix accessibility issues with pager/results per page buttons (#4761) ([4c50969](https://github.com/coveo/ui-kit/commits/4c50969)), closes [#4761](https://github.com/coveo/ui-kit/issues/4761)
- fix(atomic): fix IPX with high zoom levels (#4805) ([13eba4e](https://github.com/coveo/ui-kit/commits/13eba4e)), closes [#4805](https://github.com/coveo/ui-kit/issues/4805)
- fix(atomic): make all components start with `atomic-` (#4823) ([0f33d58](https://github.com/coveo/ui-kit/commits/0f33d58)), closes [#4823](https://github.com/coveo/ui-kit/issues/4823)
- fix(deps): update all dependencies j:kit-282 (#4753) ([8a2cae4](https://github.com/coveo/ui-kit/commits/8a2cae4)), closes [#4753](https://github.com/coveo/ui-kit/issues/4753)
- fix(deps): update all dependencies j:kit-282 (#4808) ([c1ad91c](https://github.com/coveo/ui-kit/commits/c1ad91c)), closes [#4808](https://github.com/coveo/ui-kit/issues/4808)
- fix(deps): update all dependencies j:kit-282 (#4810) ([fb2c7c6](https://github.com/coveo/ui-kit/commits/fb2c7c6)), closes [#4810](https://github.com/coveo/ui-kit/issues/4810)
- fix(deps): update all dependencies j:kit-282 (#4818) ([dac0953](https://github.com/coveo/ui-kit/commits/dac0953)), closes [#4818](https://github.com/coveo/ui-kit/issues/4818)
- fix(deps): update all dependencies j:kit-282 (major) (#4754) ([0a3e0d5](https://github.com/coveo/ui-kit/commits/0a3e0d5)), closes [#4754](https://github.com/coveo/ui-kit/issues/4754)
- fix(deps): update all dependencies j:kit-282 (major) (#4813) ([4023170](https://github.com/coveo/ui-kit/commits/4023170)), closes [#4813](https://github.com/coveo/ui-kit/issues/4813)
- feat(atomic): add arrow key navigation to atomic-tab/atomic-insight-tab (#4799) ([5e7b15f](https://github.com/coveo/ui-kit/commits/5e7b15f)), closes [#4799](https://github.com/coveo/ui-kit/issues/4799)
- test(atomic): add tests for atomic-product-numeric-field-value (#4779) ([5411883](https://github.com/coveo/ui-kit/commits/5411883)), closes [#4779](https://github.com/coveo/ui-kit/issues/4779)

## 3.12.1

- fix(atomic): accessibility issues on "More" tab list (#4774) ([212b46e](https://github.com/coveo/ui-kit/commits/212b46e)), closes [#4774](https://github.com/coveo/ui-kit/issues/4774)
- fix(atomic): disable next and previous quickview button at edges (#4762) ([4812865](https://github.com/coveo/ui-kit/commits/4812865)), closes [#4762](https://github.com/coveo/ui-kit/issues/4762)
- fix(atomic): fix error when hovering recent result containing double quotes (#4760) ([0e89ee9](https://github.com/coveo/ui-kit/commits/0e89ee9)), closes [#4760](https://github.com/coveo/ui-kit/issues/4760)
- fix(atomic): fix missing hover effect on more tab button (#4772) ([d6dc16d](https://github.com/coveo/ui-kit/commits/d6dc16d)), closes [#4772](https://github.com/coveo/ui-kit/issues/4772)

## 3.12.0

- chore: add atomic loader to CDN deployment config (#4686) ([7a7e0ba](https://github.com/coveo/ui-kit/commits/7a7e0ba)), closes [#4686](https://github.com/coveo/ui-kit/issues/4686)
- chore(deps): update @babel packages j:kit-282 (#4739) ([1e348ba](https://github.com/coveo/ui-kit/commits/1e348ba)), closes [#4739](https://github.com/coveo/ui-kit/issues/4739)
- chore(deps): update @nx packages to v19.8.11 j:kit-282 (#4740) ([b115560](https://github.com/coveo/ui-kit/commits/b115560)), closes [#4740](https://github.com/coveo/ui-kit/issues/4740)
- chore(deps): update all dependencies j:kit-282 (#4705) ([34921b9](https://github.com/coveo/ui-kit/commits/34921b9)), closes [#4705](https://github.com/coveo/ui-kit/issues/4705) [#8203](https://github.com/coveo/ui-kit/issues/8203)
- chore(deps): update all dependencies j:kit-282 (major) (#4748) ([cc95ed7](https://github.com/coveo/ui-kit/commits/cc95ed7)), closes [#4748](https://github.com/coveo/ui-kit/issues/4748)
- feat(atomic): add experimental component for follow-up questions (#4729) ([3d52be2](https://github.com/coveo/ui-kit/commits/3d52be2)), closes [#4729](https://github.com/coveo/ui-kit/issues/4729)
- feat(atomic): improve atomic-tab overflow behaviour (#4725) ([5ce1ab5](https://github.com/coveo/ui-kit/commits/5ce1ab5)), closes [#4725](https://github.com/coveo/ui-kit/issues/4725)
- feat(headless-react): create providers with definition (#4709) ([dfba10c](https://github.com/coveo/ui-kit/commits/dfba10c)), closes [#4709](https://github.com/coveo/ui-kit/issues/4709)
- feat(insight): remove text-xs from badge (#4736) ([cfd880f](https://github.com/coveo/ui-kit/commits/cfd880f)), closes [#4736](https://github.com/coveo/ui-kit/issues/4736)
- test(atomic): fix flaky atomic did you mean tests (#4723) ([ea85966](https://github.com/coveo/ui-kit/commits/ea85966)), closes [#4723](https://github.com/coveo/ui-kit/issues/4723)
- fix(atomic): actually use alt field value (#4695) ([efee724](https://github.com/coveo/ui-kit/commits/efee724)), closes [#4695](https://github.com/coveo/ui-kit/issues/4695)
- fix(deps): update dependency dompurify to v3.2.0 j:kit-282 (#4724) ([290a8b6](https://github.com/coveo/ui-kit/commits/290a8b6)), closes [#4724](https://github.com/coveo/ui-kit/issues/4724)
- feat(atomic, headless): add support for sort criteria alphanumericNatural (#4493) ([c5a50cf](https://github.com/coveo/ui-kit/commits/c5a50cf)), closes [#4493](https://github.com/coveo/ui-kit/issues/4493)
- docs(atomic): fix empty html tab in storybook (#4693) ([a920c5c](https://github.com/coveo/ui-kit/commits/a920c5c)), closes [#4693](https://github.com/coveo/ui-kit/issues/4693) [#4236](https://github.com/coveo/ui-kit/issues/4236)

## 3.11.1

- fix(atomic): add space after ':' in breadcrumb buttons (#4683) ([af13331](https://github.com/coveo/ui-kit/commits/af13331)), closes [#4683](https://github.com/coveo/ui-kit/issues/4683)
- fix(atomic): remove carousel arrows when only one page of Recommendations exists (#4647) ([0554dd3](https://github.com/coveo/ui-kit/commits/0554dd3)), closes [#4647](https://github.com/coveo/ui-kit/issues/4647)
- test(atomic): replace `atomic-quickview` Cypress tests with Playwright (#4549) ([fdf0616](https://github.com/coveo/ui-kit/commits/fdf0616)), closes [#4549](https://github.com/coveo/ui-kit/issues/4549)
- test(commerce ssr): setup smoke tests on commerce SSR sample (#4665) ([6550a8e](https://github.com/coveo/ui-kit/commits/6550a8e)), closes [#4665](https://github.com/coveo/ui-kit/issues/4665)
- chore: add build to deployment composante + nightly flag (#4655) ([587494d](https://github.com/coveo/ui-kit/commits/587494d)), closes [#4655](https://github.com/coveo/ui-kit/issues/4655)

## 3.11.0

- feat(atomic): Add insight result attach-to-case component (#4499) ([ea6085c](https://github.com/coveo/ui-kit/commits/ea6085c)), closes [#4499](https://github.com/coveo/ui-kit/issues/4499)
- feat(headless): add applyCorrection function in didYouMean (#4609) ([ac505ad](https://github.com/coveo/ui-kit/commits/ac505ad)), closes [#4609](https://github.com/coveo/ui-kit/issues/4609)
- docs(atomic): hide a component (#4648) ([d823590](https://github.com/coveo/ui-kit/commits/d823590)), closes [#4648](https://github.com/coveo/ui-kit/issues/4648)

## 3.10.0

- [Version Bump][skip ci]: ui-kit publish ([afbd8fc](https://github.com/coveo/ui-kit/commits/afbd8fc))
- [Version Bump][skip ci]: ui-kit publish ([4e3d244](https://github.com/coveo/ui-kit/commits/4e3d244))
- feat(atomic, commerce): create atomic-product-multi-value-text component (#4224) ([949d6ca](https://github.com/coveo/ui-kit/commits/949d6ca)), closes [#4224](https://github.com/coveo/ui-kit/issues/4224)
- feat(atomic,insight): update locales.json and insights.html to support viewed by customer (#4586) ([38fa9f7](https://github.com/coveo/ui-kit/commits/38fa9f7)), closes [#4586](https://github.com/coveo/ui-kit/issues/4586)
- fix(atomic): add tooltip to insight tabs (#4596) ([2b7404f](https://github.com/coveo/ui-kit/commits/2b7404f)), closes [#4596](https://github.com/coveo/ui-kit/issues/4596)
- fix(atomic): atomic-product layout in grid mode consistent on all screen sizes (#4527) ([94c445f](https://github.com/coveo/ui-kit/commits/94c445f)), closes [#4527](https://github.com/coveo/ui-kit/issues/4527)
- fix(atomic): fix clicks for recommendation lists in grid display mode (#4623) ([38970c3](https://github.com/coveo/ui-kit/commits/38970c3)), closes [#4623](https://github.com/coveo/ui-kit/issues/4623)
- fix(atomic): replace set polyfill in-house for size optimization (#4550) ([5d60308](https://github.com/coveo/ui-kit/commits/5d60308)), closes [#4550](https://github.com/coveo/ui-kit/issues/4550) [github.com/coveo/ui-kit/pull/4550/files#diff-6645f74803c2f8ab05a9005edf28232fd1942de4f1acc45c0d9f284f07f59833L7-R7](https://github.com/coveo/ui-kit/pull/4550/files#diff-6645f74803c2f8ab05a9005edf28232fd1942de4f1acc45c0d9f284f07f59833L7-R7) [github.com/coveo/ui-kit/pull/4550/files#diff-6645f74803c2f8ab05a9005edf28232fd1942de4f1acc45c0d9f284f07f59833L182-R182](https://github.com/coveo/ui-kit/pull/4550/files#diff-6645f74803c2f8ab05a9005edf28232fd1942de4f1acc45c0d9f284f07f59833L182-R182)
- docs(atomic): generated answer update (#4632) ([9952c20](https://github.com/coveo/ui-kit/commits/9952c20)), closes [#4632](https://github.com/coveo/ui-kit/issues/4632) [github.com/coveo/ui-kit/pull/4622/files#r1827700968](https://github.com/coveo/ui-kit/pull/4622/files#r1827700968)
- feat(atomic): add variable for collapsed rga height (#4622) ([5aa719f](https://github.com/coveo/ui-kit/commits/5aa719f)), closes [#4622](https://github.com/coveo/ui-kit/issues/4622)
- feat(commerce): exclude unused location facets properties (#4574) ([0b25980](https://github.com/coveo/ui-kit/commits/0b25980)), closes [#4574](https://github.com/coveo/ui-kit/issues/4574)
- chore: allow running on node 22 (#4605) ([573b7f3](https://github.com/coveo/ui-kit/commits/573b7f3)), closes [#4605](https://github.com/coveo/ui-kit/issues/4605)
- chore(atomic): add tests + stories for atomic-commerce-product-list (#4486) ([49638b9](https://github.com/coveo/ui-kit/commits/49638b9)), closes [#4486](https://github.com/coveo/ui-kit/issues/4486)
- test(atomic): atomic-commerce-search-box-instant-products (#4567) ([f222e89](https://github.com/coveo/ui-kit/commits/f222e89)), closes [#4567](https://github.com/coveo/ui-kit/issues/4567)

## 3.9.0

- [Version Bump][skip ci]: ui-kit publish ([4e3d244](https://github.com/coveo/ui-kit/commits/4e3d244))
- feat(atomic, commerce): create atomic-product-multi-value-text component (#4224) ([949d6ca](https://github.com/coveo/ui-kit/commits/949d6ca)), closes [#4224](https://github.com/coveo/ui-kit/issues/4224)
- feat(atomic,insight): update locales.json and insights.html to support viewed by customer (#4586) ([38fa9f7](https://github.com/coveo/ui-kit/commits/38fa9f7)), closes [#4586](https://github.com/coveo/ui-kit/issues/4586)
- fix(atomic): add tooltip to insight tabs (#4596) ([2b7404f](https://github.com/coveo/ui-kit/commits/2b7404f)), closes [#4596](https://github.com/coveo/ui-kit/issues/4596)
- fix(atomic): atomic-product layout in grid mode consistent on all screen sizes (#4527) ([94c445f](https://github.com/coveo/ui-kit/commits/94c445f)), closes [#4527](https://github.com/coveo/ui-kit/issues/4527)
- fix(atomic): fix clicks for recommendation lists in grid display mode (#4623) ([38970c3](https://github.com/coveo/ui-kit/commits/38970c3)), closes [#4623](https://github.com/coveo/ui-kit/issues/4623)
- fix(atomic): replace set polyfill in-house for size optimization (#4550) ([5d60308](https://github.com/coveo/ui-kit/commits/5d60308)), closes [#4550](https://github.com/coveo/ui-kit/issues/4550) [github.com/coveo/ui-kit/pull/4550/files#diff-6645f74803c2f8ab05a9005edf28232fd1942de4f1acc45c0d9f284f07f59833L7-R7](https://github.com/coveo/ui-kit/pull/4550/files#diff-6645f74803c2f8ab05a9005edf28232fd1942de4f1acc45c0d9f284f07f59833L7-R7) [github.com/coveo/ui-kit/pull/4550/files#diff-6645f74803c2f8ab05a9005edf28232fd1942de4f1acc45c0d9f284f07f59833L182-R182](https://github.com/coveo/ui-kit/pull/4550/files#diff-6645f74803c2f8ab05a9005edf28232fd1942de4f1acc45c0d9f284f07f59833L182-R182)
- docs(atomic): generated answer update (#4632) ([9952c20](https://github.com/coveo/ui-kit/commits/9952c20)), closes [#4632](https://github.com/coveo/ui-kit/issues/4632) [github.com/coveo/ui-kit/pull/4622/files#r1827700968](https://github.com/coveo/ui-kit/pull/4622/files#r1827700968)
- feat(atomic): add variable for collapsed rga height (#4622) ([5aa719f](https://github.com/coveo/ui-kit/commits/5aa719f)), closes [#4622](https://github.com/coveo/ui-kit/issues/4622)
- feat(commerce): exclude unused location facets properties (#4574) ([0b25980](https://github.com/coveo/ui-kit/commits/0b25980)), closes [#4574](https://github.com/coveo/ui-kit/issues/4574)
- chore: allow running on node 22 (#4605) ([573b7f3](https://github.com/coveo/ui-kit/commits/573b7f3)), closes [#4605](https://github.com/coveo/ui-kit/issues/4605)
- chore(atomic): add tests + stories for atomic-commerce-product-list (#4486) ([49638b9](https://github.com/coveo/ui-kit/commits/49638b9)), closes [#4486](https://github.com/coveo/ui-kit/issues/4486)
- test(atomic): atomic-commerce-search-box-instant-products (#4567) ([f222e89](https://github.com/coveo/ui-kit/commits/f222e89)), closes [#4567](https://github.com/coveo/ui-kit/issues/4567)

## 3.8.0

- feat(atomic, commerce): create atomic-product-multi-value-text component (#4224) ([949d6ca](https://github.com/coveo/ui-kit/commits/949d6ca)), closes [#4224](https://github.com/coveo/ui-kit/issues/4224)
- feat(atomic,insight): update locales.json and insights.html to support viewed by customer (#4586) ([38fa9f7](https://github.com/coveo/ui-kit/commits/38fa9f7)), closes [#4586](https://github.com/coveo/ui-kit/issues/4586)
- fix(atomic): add tooltip to insight tabs (#4596) ([2b7404f](https://github.com/coveo/ui-kit/commits/2b7404f)), closes [#4596](https://github.com/coveo/ui-kit/issues/4596)
- fix(atomic): atomic-product layout in grid mode consistent on all screen sizes (#4527) ([94c445f](https://github.com/coveo/ui-kit/commits/94c445f)), closes [#4527](https://github.com/coveo/ui-kit/issues/4527)
- fix(atomic): fix clicks for recommendation lists in grid display mode (#4623) ([38970c3](https://github.com/coveo/ui-kit/commits/38970c3)), closes [#4623](https://github.com/coveo/ui-kit/issues/4623)
- fix(atomic): replace set polyfill in-house for size optimization (#4550) ([5d60308](https://github.com/coveo/ui-kit/commits/5d60308)), closes [#4550](https://github.com/coveo/ui-kit/issues/4550) [github.com/coveo/ui-kit/pull/4550/files#diff-6645f74803c2f8ab05a9005edf28232fd1942de4f1acc45c0d9f284f07f59833L7-R7](https://github.com/coveo/ui-kit/pull/4550/files#diff-6645f74803c2f8ab05a9005edf28232fd1942de4f1acc45c0d9f284f07f59833L7-R7) [github.com/coveo/ui-kit/pull/4550/files#diff-6645f74803c2f8ab05a9005edf28232fd1942de4f1acc45c0d9f284f07f59833L182-R182](https://github.com/coveo/ui-kit/pull/4550/files#diff-6645f74803c2f8ab05a9005edf28232fd1942de4f1acc45c0d9f284f07f59833L182-R182)
- docs(atomic): generated answer update (#4632) ([9952c20](https://github.com/coveo/ui-kit/commits/9952c20)), closes [#4632](https://github.com/coveo/ui-kit/issues/4632) [github.com/coveo/ui-kit/pull/4622/files#r1827700968](https://github.com/coveo/ui-kit/pull/4622/files#r1827700968)
- feat(atomic): add variable for collapsed rga height (#4622) ([5aa719f](https://github.com/coveo/ui-kit/commits/5aa719f)), closes [#4622](https://github.com/coveo/ui-kit/issues/4622)
- feat(commerce): exclude unused location facets properties (#4574) ([0b25980](https://github.com/coveo/ui-kit/commits/0b25980)), closes [#4574](https://github.com/coveo/ui-kit/issues/4574)
- chore: allow running on node 22 (#4605) ([573b7f3](https://github.com/coveo/ui-kit/commits/573b7f3)), closes [#4605](https://github.com/coveo/ui-kit/issues/4605)
- chore(atomic): add tests + stories for atomic-commerce-product-list (#4486) ([49638b9](https://github.com/coveo/ui-kit/commits/49638b9)), closes [#4486](https://github.com/coveo/ui-kit/issues/4486)
- test(atomic): atomic-commerce-search-box-instant-products (#4567) ([f222e89](https://github.com/coveo/ui-kit/commits/f222e89)), closes [#4567](https://github.com/coveo/ui-kit/issues/4567)

## 3.7.0

- feat(atomic): support highlights in atomic-product-description (#4541) ([5c235a8](https://github.com/coveo/ui-kit/commits/5c235a8)), closes [#4541](https://github.com/coveo/ui-kit/issues/4541)
- chore: promote the v3 branch when publishing on v3 (#4585) ([7b9144d](https://github.com/coveo/ui-kit/commits/7b9144d)), closes [#4585](https://github.com/coveo/ui-kit/issues/4585) [#4584](https://github.com/coveo/ui-kit/issues/4584)
- chore: remove rollup-plugin-replace-with-ast package (#4591) ([34cd096](https://github.com/coveo/ui-kit/commits/34cd096)), closes [#4591](https://github.com/coveo/ui-kit/issues/4591)
- ci: reenable tests disabled in #4294 (#4306) ([ebf55db](https://github.com/coveo/ui-kit/commits/ebf55db)), closes [#4294](https://github.com/coveo/ui-kit/issues/4294) [#4306](https://github.com/coveo/ui-kit/issues/4306)
- feat(atomic, headless): leverage totalNumberOfChildResults in folded results (#4513) ([9dc3af1](https://github.com/coveo/ui-kit/commits/9dc3af1)), closes [#4513](https://github.com/coveo/ui-kit/issues/4513)
- feat(atomic,headless): add Quickview Support for Insight (#4479) ([95ac6a8](https://github.com/coveo/ui-kit/commits/95ac6a8)), closes [#4479](https://github.com/coveo/ui-kit/issues/4479)
- fix(headless,commerce): clear manual ranges on clearAllCoreFacets (#4593) ([208cd63](https://github.com/coveo/ui-kit/commits/208cd63)), closes [#4593](https://github.com/coveo/ui-kit/issues/4593)
- fix(atomic-angular): add @Prop decorator to @MapProp props so they are generated in the angular-outp ([dc2faaf](https://github.com/coveo/ui-kit/commits/dc2faaf)), closes [#4548](https://github.com/coveo/ui-kit/issues/4548)
- fix(atomic-numeric-facet storybook): storybook bug fix for numeric facet (#4565) ([2dbad78](https://github.com/coveo/ui-kit/commits/2dbad78)), closes [#4565](https://github.com/coveo/ui-kit/issues/4565)
- fix(atomic): allow atomic loader to be deployed to the CDN (#4568) ([b579cb0](https://github.com/coveo/ui-kit/commits/b579cb0)), closes [#4568](https://github.com/coveo/ui-kit/issues/4568)

## 3.6.2

- chore(deps): bump rollup (#4525) ([874286e](https://github.com/coveo/ui-kit/commits/874286e)), closes [#4525](https://github.com/coveo/ui-kit/issues/4525)
- fix(atomic): broken HTML because of formatting in CRGA markdown heading (#4522) ([9e15c6c](https://github.com/coveo/ui-kit/commits/9e15c6c)), closes [#4522](https://github.com/coveo/ui-kit/issues/4522) [github.com/coveo/ui-kit/blob/main/packages/atomic/src/components/common/generated-answer/generated-content/markdown-utils.ts#L50](https://github.com/coveo/ui-kit/blob/main/packages/atomic/src/components/common/generated-answer/generated-content/markdown-utils.ts#L50)
- fix(atomic): delete ./loader/package.json when building atomic (#4539) ([c39f716](https://github.com/coveo/ui-kit/commits/c39f716)), closes [#4539](https://github.com/coveo/ui-kit/issues/4539)
- fix(atomic): fix layout issue on product variants with imageSize set to none (#4521) ([cbfca7f](https://github.com/coveo/ui-kit/commits/cbfca7f)), closes [#4521](https://github.com/coveo/ui-kit/issues/4521)
- fix(atomic): prevent clicks on atomic-product-image indicators from opening the product page (#4534) ([4d53962](https://github.com/coveo/ui-kit/commits/4d53962)), closes [#4534](https://github.com/coveo/ui-kit/issues/4534)
- fix(atomic): prevent touch events on atomic-product-children from opening the product page (#4533) ([7739951](https://github.com/coveo/ui-kit/commits/7739951)), closes [#4533](https://github.com/coveo/ui-kit/issues/4533)
- fix(insight): error "getAllFacets is undefined" in insight panel interface (#4474) ([836ef3a](https://github.com/coveo/ui-kit/commits/836ef3a)), closes [#4474](https://github.com/coveo/ui-kit/issues/4474)
- feat(atomic): remove imageAltField as an array option & use image alt field prior to image not found ([ee7e1d9](https://github.com/coveo/ui-kit/commits/ee7e1d9)), closes [#4511](https://github.com/coveo/ui-kit/issues/4511)
- test(atomic): fix failing atomic-color-facet test because of source change (#4543) ([c423e15](https://github.com/coveo/ui-kit/commits/c423e15)), closes [#4543](https://github.com/coveo/ui-kit/issues/4543)

## 3.4.0

- fix(atomic): add hover effect for atomic-product clickable element in mobile/grid (#4519) ([0828b1f](https://github.com/coveo/ui-kit/commits/0828b1f)), closes [#4519](https://github.com/coveo/ui-kit/issues/4519)
- fix(atomic): fix product image not always respect imageSize on grid display mode (#4520) ([95b6571](https://github.com/coveo/ui-kit/commits/95b6571)), closes [#4520](https://github.com/coveo/ui-kit/issues/4520)
- fix(atomic): hide carousel buttons when image size is set to icon (#4518) ([479cc41](https://github.com/coveo/ui-kit/commits/479cc41)), closes [#4518](https://github.com/coveo/ui-kit/issues/4518)
- test(atomic): fix flaky atomic did you mean tests (#4516) ([ec36b2e](https://github.com/coveo/ui-kit/commits/ec36b2e)), closes [#4516](https://github.com/coveo/ui-kit/issues/4516)
- test(atomic): skip quickview cypress tests (#4532) ([bb65136](https://github.com/coveo/ui-kit/commits/bb65136)), closes [#4532](https://github.com/coveo/ui-kit/issues/4532)
- feat(atomic): added logic to send analytics when opening user actions (#4512) ([06bea5a](https://github.com/coveo/ui-kit/commits/06bea5a)), closes [#4512](https://github.com/coveo/ui-kit/issues/4512)
- feat(didyoumean): allow shifting queryCorrectionMode on the fly (#4305) ([7b007a2](https://github.com/coveo/ui-kit/commits/7b007a2)), closes [#4305](https://github.com/coveo/ui-kit/issues/4305)
- feat(ipx): add exportparts to atomic-ipx-body (#4523) ([70754a0](https://github.com/coveo/ui-kit/commits/70754a0)), closes [#4523](https://github.com/coveo/ui-kit/issues/4523)
- ci(atomic): run only affected E2E tests in atomic (#4484) ([497ede3](https://github.com/coveo/ui-kit/commits/497ede3)), closes [#4484](https://github.com/coveo/ui-kit/issues/4484)

## 3.3.0

- test(atomic): add tests & stories for atomic-product-image (#4469) ([bc09766](https://github.com/coveo/ui-kit/commits/bc09766)), closes [#4469](https://github.com/coveo/ui-kit/issues/4469)
- test(atomic): add tests for atomic-product-price (#4441) ([09c56b4](https://github.com/coveo/ui-kit/commits/09c56b4)), closes [#4441](https://github.com/coveo/ui-kit/issues/4441)
- test(atomic): fix flaky atomic-external tests (#4515) ([d207ff5](https://github.com/coveo/ui-kit/commits/d207ff5)), closes [#4515](https://github.com/coveo/ui-kit/issues/4515)
- fix(atomic, headless): use `next` as default value for queryCorrectionMode (#4495) ([ddce004](https://github.com/coveo/ui-kit/commits/ddce004)), closes [#4495](https://github.com/coveo/ui-kit/issues/4495)
- fix(quantic,atomic): fixed timezone issue with user actions timeline (#4514) ([1142855](https://github.com/coveo/ui-kit/commits/1142855)), closes [#4514](https://github.com/coveo/ui-kit/issues/4514)
- feat(headless): change citation from custom to click event (#4492) ([1cc5aee](https://github.com/coveo/ui-kit/commits/1cc5aee)), closes [#4492](https://github.com/coveo/ui-kit/issues/4492)
- fix(atomic): atomic-product-image crashes when giving an invalid image-alt-field value (#4482) ([1fb3864](https://github.com/coveo/ui-kit/commits/1fb3864)), closes [#4482](https://github.com/coveo/ui-kit/issues/4482)
- fix(atomic): atomic-product-image fallback image is not using 1:1 ratio (#4483) ([816f529](https://github.com/coveo/ui-kit/commits/816f529)), closes [#4483](https://github.com/coveo/ui-kit/issues/4483)
- fix(atomic): dim unselected facet value (#4410) ([5ba9101](https://github.com/coveo/ui-kit/commits/5ba9101)), closes [#4410](https://github.com/coveo/ui-kit/issues/4410)
- fix(atomic): fix styling issues with atomic tabs (#4498) ([6d17ed7](https://github.com/coveo/ui-kit/commits/6d17ed7)), closes [#4498](https://github.com/coveo/ui-kit/issues/4498)
- fix(atomic): improve error message for atomic-tabs without name (#4497) ([a25bc35](https://github.com/coveo/ui-kit/commits/a25bc35)), closes [#4497](https://github.com/coveo/ui-kit/issues/4497)
- fix(atomic): prevent quickview from reopening when changing tab (#4508) ([35ab282](https://github.com/coveo/ui-kit/commits/35ab282)), closes [#4508](https://github.com/coveo/ui-kit/issues/4508)
- fix(atomic): show atomic-tab-manager dropdown based on available space instead of fixed breakpoint ( ([78a429c](https://github.com/coveo/ui-kit/commits/78a429c)), closes [#4502](https://github.com/coveo/ui-kit/issues/4502)
- fix(genqa): fix rga feedback position with chrome (#4480) ([e2585e4](https://github.com/coveo/ui-kit/commits/e2585e4)), closes [#4480](https://github.com/coveo/ui-kit/issues/4480)
- chore: Add CI healthcheck for CDN builds (#4458) ([904df53](https://github.com/coveo/ui-kit/commits/904df53)), closes [#4458](https://github.com/coveo/ui-kit/issues/4458)
- chore(atomic): fix atomic-tab-manager flaky test (#4507) ([42645c8](https://github.com/coveo/ui-kit/commits/42645c8)), closes [#4507](https://github.com/coveo/ui-kit/issues/4507)

## 3.2.4

- test(atomic): add tests for atomic-commerce-recommendation-list (#4437) ([74dff0d](https://github.com/coveo/ui-kit/commits/74dff0d)), closes [#4437](https://github.com/coveo/ui-kit/issues/4437)
- test(atomic): add tests for generated answer tab support (#4447) ([7ab3dae](https://github.com/coveo/ui-kit/commits/7ab3dae)), closes [#4447](https://github.com/coveo/ui-kit/issues/4447)
- test(atomic): move recs-interface, recs-list and external to playwright (#4425) ([ef53640](https://github.com/coveo/ui-kit/commits/ef53640)), closes [#4425](https://github.com/coveo/ui-kit/issues/4425)
- test(atomic): rewrite "show more" facet tests in playwright (#4465) ([025804a](https://github.com/coveo/ui-kit/commits/025804a)), closes [#4465](https://github.com/coveo/ui-kit/issues/4465)
- fix(atomic): remove product currency glitch on render (#4408) ([ff39242](https://github.com/coveo/ui-kit/commits/ff39242)), closes [#4408](https://github.com/coveo/ui-kit/issues/4408)
- chore(atomic): only build atomic-react generated file during build mode (#4463) ([ce63c06](https://github.com/coveo/ui-kit/commits/ce63c06)), closes [#4463](https://github.com/coveo/ui-kit/issues/4463)

## 3.2.3

- chore(atomic): fix tsconfig resolution for the e2e folders (#4462) ([2a037ff](https://github.com/coveo/ui-kit/commits/2a037ff)), closes [#4462](https://github.com/coveo/ui-kit/issues/4462)

## 3.2.1

- docs: document headless, atomic, and atomic-react entry points (#4455) ([3853bdc](https://github.com/coveo/ui-kit/commits/3853bdc)), closes [#4455](https://github.com/coveo/ui-kit/issues/4455)
- fix: use correct pjson for bueno version replacement (#4454) ([bab0883](https://github.com/coveo/ui-kit/commits/bab0883)), closes [#4454](https://github.com/coveo/ui-kit/issues/4454)

## 3.2.0

- chore(atomic, headless): make bueno external (#4433) ([e1f7f2d](https://github.com/coveo/ui-kit/commits/e1f7f2d)), closes [#4433](https://github.com/coveo/ui-kit/issues/4433)
- chore(headless,atomic): add type "module" to atomic, atomic-react and headless (#4442) ([21896c3](https://github.com/coveo/ui-kit/commits/21896c3)), closes [#4442](https://github.com/coveo/ui-kit/issues/4442) [github.com/coveo/ui-kit/pull/4449/files#diff-75f80b97846615f5b074710648b8191f74aa4f00fd1536c45bc344b284ca8e87](https://github.com/coveo/ui-kit/pull/4449/files#diff-75f80b97846615f5b074710648b8191f74aa4f00fd1536c45bc344b284ca8e87)
- feat: add answer configuration id to atomic-insight-generated-answer (#4451) ([6b7c2bd](https://github.com/coveo/ui-kit/commits/6b7c2bd)), closes #4451
- feat(atomic): add tab support for atomic-generated-answer (#4285) ([744fb61](https://github.com/coveo/ui-kit/commits/744fb61)), closes [#4285](https://github.com/coveo/ui-kit/issues/4285)
- feat(atomic): atomic insight user actions toggle component created (#4298) ([bad4ff5](https://github.com/coveo/ui-kit/commits/bad4ff5)), closes [#4298](https://github.com/coveo/ui-kit/issues/4298)
- test(atomic): add tests for atomic-product-rating (#4440) ([498beff](https://github.com/coveo/ui-kit/commits/498beff)), closes [#4440](https://github.com/coveo/ui-kit/issues/4440)
- test(atomic): add tests for product link (#4203) ([b62f3c7](https://github.com/coveo/ui-kit/commits/b62f3c7)), closes [#4203](https://github.com/coveo/ui-kit/issues/4203)
- fix(atomic): bad search box layout when removing textarea prop (#4435) ([70d9378](https://github.com/coveo/ui-kit/commits/70d9378)), closes [#4435](https://github.com/coveo/ui-kit/issues/4435)
- fix(atomic): enable/disable facet based on tab with updateActiveTab action (#4313) ([08fe92a](https://github.com/coveo/ui-kit/commits/08fe92a)), closes [#4313](https://github.com/coveo/ui-kit/issues/4313) [#4311](https://github.com/coveo/ui-kit/issues/4311)
- fix(atomic): remove unnecessary css (#4397) ([1ee2897](https://github.com/coveo/ui-kit/commits/1ee2897)), closes [#4397](https://github.com/coveo/ui-kit/issues/4397)

## 3.1.1

- chore: ensure absolute paths are not resolved as local when building for the CDN (#4434) ([b9ee6e1](https://github.com/coveo/ui-kit/commits/b9ee6e1)), closes [#4434](https://github.com/coveo/ui-kit/issues/4434)

## 3.1.0

- fix(atomic, atomic-react): use root-relative URL for CDN (#4431) ([39313ea](https://github.com/coveo/ui-kit/commits/39313ea)), closes [#4431](https://github.com/coveo/ui-kit/issues/4431)
- feat(atomic): add label prop on NoItems functional component (#4390) ([7946199](https://github.com/coveo/ui-kit/commits/7946199)), closes [#4390](https://github.com/coveo/ui-kit/issues/4390)

## 3.0.0

- chore!: update node engine definition in all exported packages (#4330) ([d6d8a1a](https://github.com/coveo/ui-kit/commits/d6d8a1a)), closes [#4330](https://github.com/coveo/ui-kit/issues/4330)
- chore(atomic)!: externalize dependencies (#4393) ([b599477](https://github.com/coveo/ui-kit/commits/b599477)), closes [#4393](https://github.com/coveo/ui-kit/issues/4393)
- chore(atomic)!: remove i18n compatibilityJSON v3 option (#4403) ([d5f36cf](https://github.com/coveo/ui-kit/commits/d5f36cf)), closes [#4403](https://github.com/coveo/ui-kit/issues/4403)
- chore(headless, atomic, quantic)!: remove deprecated functions/properties (#4350) ([8de5406](https://github.com/coveo/ui-kit/commits/8de5406)), closes [#4350](https://github.com/coveo/ui-kit/issues/4350)
- chore(headless, atomic)!: remove deprecated product recommendations (#4349) ([475a217](https://github.com/coveo/ui-kit/commits/475a217)), closes [#4349](https://github.com/coveo/ui-kit/issues/4349)
- chore(headless)!: add export field in package.json (#4392) ([a834c2f](https://github.com/coveo/ui-kit/commits/a834c2f)), closes [#4392](https://github.com/coveo/ui-kit/issues/4392)
- chore(headless)!: Remove TestUtils export (#4329) ([310cf53](https://github.com/coveo/ui-kit/commits/310cf53)), closes [#4329](https://github.com/coveo/ui-kit/issues/4329)
- feat!: remove the organizationEndpoints configuration option (#4339) ([d3e1041](https://github.com/coveo/ui-kit/commits/d3e1041)), closes [#4339](https://github.com/coveo/ui-kit/issues/4339)
- feat(atomic)!: delete atomic-load-more-children-results and put functionality in atomic-result-child ([b12331f](https://github.com/coveo/ui-kit/commits/b12331f)), closes [#4341](https://github.com/coveo/ui-kit/issues/4341)
- feat(atomic)!: make textarea search box the default and only behavior (#4332) ([5890858](https://github.com/coveo/ui-kit/commits/5890858)), closes [#4332](https://github.com/coveo/ui-kit/issues/4332)
- feat(atomic)!: remove gridCellLinkTarget property (#4378) ([4861e7d](https://github.com/coveo/ui-kit/commits/4861e7d)), closes [#4378](https://github.com/coveo/ui-kit/issues/4378)
- feat(headless)!: rga rephrase logic removed from headless (#4413) ([79d3bc2](https://github.com/coveo/ui-kit/commits/79d3bc2)), closes [#4413](https://github.com/coveo/ui-kit/issues/4413)
- feat(headless)!: use next as default analyticsMode (#4394) ([3dd775e](https://github.com/coveo/ui-kit/commits/3dd775e)), closes [#4394](https://github.com/coveo/ui-kit/issues/4394)
- fix(atomic, commerce): prevent event propagation when clicking product show more description button ([b014414](https://github.com/coveo/ui-kit/commits/b014414)), closes [#4389](https://github.com/coveo/ui-kit/issues/4389)
- fix(atomic)!: export the real SearchBoxSuggestionsEvent with a mandatory generic (#4326) ([413304b](https://github.com/coveo/ui-kit/commits/413304b)), closes [#4326](https://github.com/coveo/ui-kit/issues/4326)
- fix(atomic)!: replace locales key remove-filter-on with remove-inclusion-filter-on (#4327) ([00ed882](https://github.com/coveo/ui-kit/commits/00ed882)), closes [#4327](https://github.com/coveo/ui-kit/issues/4327)
- fix(headless)!: clean up deprecated feedback methods (#4404) ([45e9f2d](https://github.com/coveo/ui-kit/commits/45e9f2d)), closes [#4404](https://github.com/coveo/ui-kit/issues/4404)
- chore: update tsconfigs to match node version (#4402) ([e5bf6b8](https://github.com/coveo/ui-kit/commits/e5bf6b8)), closes [#4402](https://github.com/coveo/ui-kit/issues/4402)
- chore(atomic): replace @internal tags with @alpha tags in commerce components JS doc annotations (#4 ([1060eb5](https://github.com/coveo/ui-kit/commits/1060eb5)), closes [#4382](https://github.com/coveo/ui-kit/issues/4382)
- fix(atomic): disable pager next button when reaching last pasge (#4370) ([916da71](https://github.com/coveo/ui-kit/commits/916da71)), closes [#4370](https://github.com/coveo/ui-kit/issues/4370)
- fix(atomic): do not add click outside of grid layout (#4355) ([5bf5895](https://github.com/coveo/ui-kit/commits/5bf5895)), closes [#4355](https://github.com/coveo/ui-kit/issues/4355)
- fix(atomic): field sort should be applied when selected (#4308) ([bf682ce](https://github.com/coveo/ui-kit/commits/bf682ce)), closes [#4308](https://github.com/coveo/ui-kit/issues/4308)
- fix(atomic): fix atomic-commerce product card click invalid selector (#4367) ([5758029](https://github.com/coveo/ui-kit/commits/5758029)), closes [#4367](https://github.com/coveo/ui-kit/issues/4367)
- fix(atomic): fix commerce facets being re-attached to the DOM (#4372) ([aa0802c](https://github.com/coveo/ui-kit/commits/aa0802c)), closes [#4372](https://github.com/coveo/ui-kit/issues/4372)
- fix(atomic): fix ipx button without label (#4318) ([4520eee](https://github.com/coveo/ui-kit/commits/4520eee)), closes [#4318](https://github.com/coveo/ui-kit/issues/4318)
- fix(atomic): use getter instead of fn (#4396) ([dcb4585](https://github.com/coveo/ui-kit/commits/dcb4585)), closes [#4396](https://github.com/coveo/ui-kit/issues/4396)
- fix(Headless): enable/disable facet based on tab with updateActiveTab action (#4311) ([0c37dcd](https://github.com/coveo/ui-kit/commits/0c37dcd)), closes [#4311](https://github.com/coveo/ui-kit/issues/4311)
- feat(atomic): add tab support for atomic-result-list and atomic-folded-result-list (#4281) ([8f484e0](https://github.com/coveo/ui-kit/commits/8f484e0)), closes [#4281](https://github.com/coveo/ui-kit/issues/4281)
- feat(atomic): add value-rating-icon part to atomic-result-rating (#4388) ([6c5078c](https://github.com/coveo/ui-kit/commits/6c5078c)), closes [#4388](https://github.com/coveo/ui-kit/issues/4388)
- feat(atomic): atomic user actions session component created (#4262) ([e2a7bdb](https://github.com/coveo/ui-kit/commits/e2a7bdb)), closes [#4262](https://github.com/coveo/ui-kit/issues/4262)
- feat(atomic): exposes product-id on atomic-com-recs-list (#4317) ([8f77114](https://github.com/coveo/ui-kit/commits/8f77114)), closes [#4317](https://github.com/coveo/ui-kit/issues/4317)
- feat(atomic): user actions timeline component created (#4272) ([7c110bc](https://github.com/coveo/ui-kit/commits/7c110bc)), closes [#4272](https://github.com/coveo/ui-kit/issues/4272)
- test: run only on chrome (#4335) ([a380ae6](https://github.com/coveo/ui-kit/commits/a380ae6)), closes [#4335](https://github.com/coveo/ui-kit/issues/4335)
- test(atomic): fix no-results test for folded children results (#4409) ([bc04659](https://github.com/coveo/ui-kit/commits/bc04659)), closes [#4409](https://github.com/coveo/ui-kit/issues/4409)

### BREAKING CHANGE

- add export field in package.json (#4392)
- clean up deprecated feedback methods (#4404)
- delete atomic-load-more-children-results and put functionality in atomic-result-children (#4341)
- export the real SearchBoxSuggestionsEvent with a mandatory generic (#4326)
- externalize dependencies (#4393)
- make textarea search box the default and only behavior (#4332)
- remove deprecated functions/properties (#4350)
- remove deprecated product recommendations (#4349)
- remove gridCellLinkTarget property (#4378)
- remove i18n compatibilityJSON v3 option (#4403)
- Remove TestUtils export (#4329)
- remove the organizationEndpoints configuration option (#4339)
- replace locales key remove-filter-on with remove-inclusion-filter-on (#4327)
- rga rephrase logic removed from headless (#4413)
- update node engine definition in all exported packages (#4330)
- use next as default analyticsMode (#4394)

## 2.78.0

### Bug Fixes

- **atomic:** Facets don't update correctly in the refine modal when changing tabs ([#4280](https://github.com/coveo/ui-kit/issues/4280)) ([221e1bc](https://github.com/coveo/ui-kit/commits/221e1bcce68f5d74e092edf561dd6b401178c3e3))
- **atomic:** prevent item click when carousel buttons are clicked ([#4297](https://github.com/coveo/ui-kit/issues/4297)) ([67d0416](https://github.com/coveo/ui-kit/commits/67d0416470b8b1fa77488da4bd8e534ffcc715eb))
- **atomic:** search-box suggestions should be resilient to search-box redirection-url changes ([#4289](https://github.com/coveo/ui-kit/issues/4289)) ([19cabeb](https://github.com/coveo/ui-kit/commits/19cabeb2665a21a71f883c731ef4d5167cb1841d))

### Features

- **atomic:** allow user to customize grid card click behavior/links ([#4287](https://github.com/coveo/ui-kit/issues/4287)) ([e5961ca](https://github.com/coveo/ui-kit/commits/e5961ca33490499a2916bb9eb8818d360ff85c18)), closes [#4267](https://github.com/coveo/ui-kit/issues/4267)
- **headless commerce ssr:** add SSR FacetGenerator ([#4290](https://github.com/coveo/ui-kit/issues/4290)) ([3f957f9](https://github.com/coveo/ui-kit/commits/3f957f9334708501a5fbaf73720e1646e6ea4611))

## 2.77.1

### Bug Fixes

- **refine-modal:** include facets from atomic-external ([#4219](https://github.com/coveo/ui-kit/issues/4219)) ([107c56b](https://github.com/coveo/ui-kit/commits/107c56b2d4a1467847210db05b1726b36ad4b50c))

## 2.77.0

### Bug Fixes

- **atomic:** use the hrefTemplate value in atomic-product-link ([#4259](https://github.com/coveo/ui-kit/issues/4259)) ([03513ee](https://github.com/coveo/ui-kit/commits/03513ee97ca0b62fbda75846866d116052bf6acc))

### Features

- **atomic:** add tab support for atomic-smart-snippet ([#4221](https://github.com/coveo/ui-kit/issues/4221)) ([9f228d3](https://github.com/coveo/ui-kit/commits/9f228d3e5948cc0a265c32500781e92dc53a42ae))
- **atomic:** add tab support for atomic-sort-dropdown ([#4222](https://github.com/coveo/ui-kit/issues/4222)) ([f7a9061](https://github.com/coveo/ui-kit/commits/f7a90615d80967d63669231c4a4b00e4f96e9864))
- **genqa:** add rephrase buttons as an option ([#4246](https://github.com/coveo/ui-kit/issues/4246)) ([03d065b](https://github.com/coveo/ui-kit/commits/03d065b17b21bf97c8639585d460f9c11d0ee56c))
- **genqa:** update citations ([#4243](https://github.com/coveo/ui-kit/issues/4243)) ([54948d8](https://github.com/coveo/ui-kit/commits/54948d800c1b77bd0edce8fd297d5d7aa03a7733))

## 2.76.1

## 2.76.0

### Bug Fixes

- **atomic:** clear min/max for atomic-timeframe-facet when clearing filters ([#4240](https://github.com/coveo/ui-kit/issues/4240)) ([d97b04d](https://github.com/coveo/ui-kit/commits/d97b04de97e3b0fb45943249e330054179ff892a))

### Features

- **atomic:** add tab-manager support for facet components ([#4210](https://github.com/coveo/ui-kit/issues/4210)) ([600ee80](https://github.com/coveo/ui-kit/commits/600ee803edd1ae2e87c5aa75524fbd0bab96ca96))

## 2.75.0

### Features

- **atomic-commerce:** products-per-page ([#4107](https://github.com/coveo/ui-kit/issues/4107)) ([81e31cf](https://github.com/coveo/ui-kit/commits/81e31cff63c19f19b12babd4b10aa5b2e60c19e6))
- **atomic:** add atomic-tab-manager component ([#4196](https://github.com/coveo/ui-kit/issues/4196)) ([523ab9b](https://github.com/coveo/ui-kit/commits/523ab9be9ba9bf8d14ef304d98726680bea63b71))

## 2.74.0

### Bug Fixes

- enhance focus handling for search-box components ([#4027](https://github.com/coveo/ui-kit/issues/4027)) ([d5f04b7](https://github.com/coveo/ui-kit/commits/d5f04b70ee32ecd1879496448471c408c281ed6d))
- ensure quickview minimize ([#4193](https://github.com/coveo/ui-kit/issues/4193)) ([c366764](https://github.com/coveo/ui-kit/commits/c366764255de30b29bb14bb5f6439bca8164c97a))

### Features

- answerapi-generated-answer (#4157) ([aafe3fe](https://github.com/coveo/ui-kit/commits/aafe3fed4a9ba3962a3edd73288a59ed1ecb5b1e))
- **atomic:** format commerce numeric facet for price with currency by default ([#4201](https://github.com/coveo/ui-kit/issues/4201)) ([bf6e2de](https://github.com/coveo/ui-kit/commits/bf6e2de55692d31808ea031eb6e2d90eb70ac3b5))

## 2.73.0

### Bug Fixes

- add atomic version in the analytics initial config for Headless ([#4171](https://github.com/coveo/ui-kit/issues/4171)) ([a72c3ac](https://github.com/coveo/ui-kit/commits/a72c3ac349f62e819c77aeef4ed2e85b97375a2c))
- **atomic/commerce:** fix breadbox labels / values ([#4178](https://github.com/coveo/ui-kit/issues/4178)) ([6ab1e3b](https://github.com/coveo/ui-kit/commits/6ab1e3bd374c6257908f69c7882c227c348fbce6))
- **atomic:** breaking change in `SearchBoxSuggestionsEvent` ([#4186](https://github.com/coveo/ui-kit/issues/4186)) ([8e7f6ab](https://github.com/coveo/ui-kit/commits/8e7f6abd820f5074fb28324cfbf8dc8532201e4a))
- **deps:** update stencil j:kit-282 ([#3833](https://github.com/coveo/ui-kit/issues/3833)) ([095ab4b](https://github.com/coveo/ui-kit/commits/095ab4b7ca97b21dc01fc488b9f91ee12f9705f1))
- **headless:** separate manual numeric facet in a separate slice for commerce ([#4183](https://github.com/coveo/ui-kit/issues/4183)) ([3c58454](https://github.com/coveo/ui-kit/commits/3c58454d0b6776d0988ef61011db7930be819bba))
- interpolate page# in pageNumber label ([#4190](https://github.com/coveo/ui-kit/issues/4190)) ([d2719b4](https://github.com/coveo/ui-kit/commits/d2719b4077f1fd2893304bf961fd597be6489592))
- **storybook:** add min & preset value for nbOfVal (facets) ([#4191](https://github.com/coveo/ui-kit/issues/4191)) ([edac684](https://github.com/coveo/ui-kit/commits/edac6847811f94f7c2fe33cc1859b81f83c53bf3))

### Features

- **answer:** knowledge controller preparation ([#4129](https://github.com/coveo/ui-kit/issues/4129)) ([3e1b7d1](https://github.com/coveo/ui-kit/commits/3e1b7d1e8df18d07949e2a51b54e63920eb37b3a))
- **atomic:** clickable "More matches for {query}" in facetSearch ([#4154](https://github.com/coveo/ui-kit/issues/4154)) ([a389b40](https://github.com/coveo/ui-kit/commits/a389b402e2022486d8ba68d7538421603a3016b5))
- **genqa:** new feedback modal ([#4092](https://github.com/coveo/ui-kit/issues/4092)) ([7bf9bfe](https://github.com/coveo/ui-kit/commits/7bf9bfecfa2f01a250ebf13897d5322472873855))

## 2.72.0

### Bug Fixes

- **atomic/commerce:** facet / facetState mismatch when rendering generated facets ([#4152](https://github.com/coveo/ui-kit/issues/4152)) ([a55b748](https://github.com/coveo/ui-kit/commits/a55b7488ff42c32f3ef756e0edae5e798d9b4649))
- **atomic/commerce:** fix url manager ([#4151](https://github.com/coveo/ui-kit/issues/4151)) ([d5991f5](https://github.com/coveo/ui-kit/commits/d5991f57581712eec670df3b23483cc3f1fc5382))
- **atomic:** make sure to escape any HTML generated by the AI model ([#4100](https://github.com/coveo/ui-kit/issues/4100)) ([18d9646](https://github.com/coveo/ui-kit/commits/18d964601db04728ffe38bf9863a103ac8a71cba))

### Features

- **atomic:** add new atomic-commerce-refine-toggle component ([#4155](https://github.com/coveo/ui-kit/issues/4155)) ([71d81ba](https://github.com/coveo/ui-kit/commits/71d81ba6a60c8ab83a2d744cb56097d85f691383))
- **atomic:** use "product" instead of "result" in commerce components ([#4139](https://github.com/coveo/ui-kit/issues/4139)) ([e63610e](https://github.com/coveo/ui-kit/commits/e63610e13a6d9a7d6926a9e902262d7f99639dde))

## 2.71.0

### Features

- **commerce:** add atomic-commerce-breadbox ([#4121](https://github.com/coveo/ui-kit/issues/4121)) ([d96287a](https://github.com/coveo/ui-kit/commits/d96287a7efb853f575700fe982b898ab6c1e7744))

## 2.70.1

### Bug Fixes

- **atomic:** add RGA rich formatting to the insight interface ([#4106](https://github.com/coveo/ui-kit/issues/4106)) ([5817e37](https://github.com/coveo/ui-kit/commits/5817e37d497f9f5ea8e3ce1b7a3378b3be15abfa))
- **atomic:** support `gridCellLinkTarget` prop on `DisplayGrid` component ([#4122](https://github.com/coveo/ui-kit/issues/4122)) ([e3c7528](https://github.com/coveo/ui-kit/commits/e3c75288da2589669fd420dd02dc5b228a03faf5))
- **commerce:** expose child product directly on `promoteChildToParent` ([#4128](https://github.com/coveo/ui-kit/issues/4128)) ([d333812](https://github.com/coveo/ui-kit/commits/d3338121f6e49477424faec1d520c9ac53e11af3))
- **commerce:** remove `executeFirstSearch` & friend from commerce engine ([#4095](https://github.com/coveo/ui-kit/issues/4095)) ([64cda10](https://github.com/coveo/ui-kit/commits/64cda1085a8be29e92e8965222962c0c90762d89))

### Features

- **headless commerce:** create use & export commerce-specific actions & loaders ([#4124](https://github.com/coveo/ui-kit/issues/4124)) ([ce6fb7e](https://github.com/coveo/ui-kit/commits/ce6fb7ee5e23f10840b4cc654544e7dde05d80d2))

## 2.69.0

### Bug Fixes

- **atomic:** add query-summary E2E tests ([#4102](https://github.com/coveo/ui-kit/issues/4102)) ([6f73da7](https://github.com/coveo/ui-kit/commits/6f73da703b5d948b713680d187f03da1d207976a))
- **atomic:** adjust product-list placeholder ([#4108](https://github.com/coveo/ui-kit/issues/4108)) ([9b28869](https://github.com/coveo/ui-kit/commits/9b288691bd05dac40ac87e244d0c892379469535))
- **atomic:** clear recent searches on keyboard enter keypress ([#4072](https://github.com/coveo/ui-kit/issues/4072)) ([9ab7ba5](https://github.com/coveo/ui-kit/commits/9ab7ba5f43197e7691051daf45dc955f8a87d8af))
- **atomic:** escape searchQuery in regex ([#4116](https://github.com/coveo/ui-kit/issues/4116)) ([dbd33a1](https://github.com/coveo/ui-kit/commits/dbd33a18b8eab4ff3c34aa2cd2069f7c043c7f96))
- **atomic:** fix atomic-commerce-search-box needlessly requesting suggestions when input is disabled ([#4096](https://github.com/coveo/ui-kit/issues/4096)) ([49e9415](https://github.com/coveo/ui-kit/commits/49e9415a601924996d87f1062ea87fed231dcb36))
- **atomic:** resolve result to full collection in context of folded result list ([#4119](https://github.com/coveo/ui-kit/issues/4119)) ([360b604](https://github.com/coveo/ui-kit/commits/360b604badd96f21c20701e55a109cb8a0766a75))
- **headless:** update product interface to reflect how the commerce api behaves ([#4104](https://github.com/coveo/ui-kit/issues/4104)) ([5e514c5](https://github.com/coveo/ui-kit/commits/5e514c5bf642e709c6bd897f693ec42174026c24))

### Features

- **atomic:** add alt text field on atomic-result-image ([#4056](https://github.com/coveo/ui-kit/issues/4056)) ([3d69e97](https://github.com/coveo/ui-kit/commits/3d69e976a380c8f71b9a6720be19920cc7fe4447))
- **atomic:** add identifier on atomic commerce generated facets ([#4112](https://github.com/coveo/ui-kit/issues/4112)) ([b2a4406](https://github.com/coveo/ui-kit/commits/b2a4406f6f94d6d724811ce430484b02eb9d48f5))
- **commerce:** make summary a sub-controller ([#4082](https://github.com/coveo/ui-kit/issues/4082)) ([cfcc9d9](https://github.com/coveo/ui-kit/commits/cfcc9d9b2557345a0a96e271a0dba9cb549812b4))

## 2.68.1

### Bug Fixes

- **atomic:** collapsed answer gradient colour ([#4081](https://github.com/coveo/ui-kit/issues/4081)) ([56da0e3](https://github.com/coveo/ui-kit/commits/56da0e3db32bb31ea375f4e2d47dbcb23d6e38cd))
- **atomic:** fallback language to commerce engine value instead of always defaulting to english ([#4094](https://github.com/coveo/ui-kit/issues/4094)) ([fc4c312](https://github.com/coveo/ui-kit/commits/fc4c31293738589d5c4142c8a2f0de1a23b11c6e))
- **atomic:** use currency from context instead of prop for atomic-product-price ([#4091](https://github.com/coveo/ui-kit/issues/4091)) ([1bfee6b](https://github.com/coveo/ui-kit/commits/1bfee6b4a314a86a5b2049bc09ff810019312552))
- expose atomic-commerce-load-more-products to react ([#4097](https://github.com/coveo/ui-kit/issues/4097)) ([d7214c7](https://github.com/coveo/ui-kit/commits/d7214c7b988e169ccb4bb9b84a4b471721f329cb))

## 2.68.0

### Bug Fixes

- **atomic:** fix facet and product list loading state ([#4080](https://github.com/coveo/ui-kit/issues/4080)) ([6500ea1](https://github.com/coveo/ui-kit/commits/6500ea15c61326ca6425028c3f6df0016cf2ecb3))

### Features

- **atomic:** add excerpt and product name highlights ([#4046](https://github.com/coveo/ui-kit/issues/4046)) ([fe412e0](https://github.com/coveo/ui-kit/commits/fe412e0077084e4ed4b5da8f7c7210e1f0dc8de8))

## 2.67.0

### Bug Fixes

- **atomic:** fix collapse-facets-after support for atomic-commerce-facets ([#4075](https://github.com/coveo/ui-kit/issues/4075)) ([bf72e1e](https://github.com/coveo/ui-kit/commits/bf72e1ee965823fe6c60e14ce5ac95e90e8809f1))
- **atomic:** fix grid system for commerce when no results or error ([#4058](https://github.com/coveo/ui-kit/issues/4058)) ([7d0bddc](https://github.com/coveo/ui-kit/commits/7d0bddc2fb88e7d07c570738a73d93882229cdcd))
- **atomic:** no break word for product-price + truncate/wrap ([#4055](https://github.com/coveo/ui-kit/issues/4055)) ([a538557](https://github.com/coveo/ui-kit/commits/a538557f9129c7f1c946df671069e01a4953154d))
- **atomic:** remove boundary validation on numeric inputs ([#4073](https://github.com/coveo/ui-kit/issues/4073)) ([51848ee](https://github.com/coveo/ui-kit/commits/51848ee2e2b8484a1d07d469a38a037c907cbe1e))

### Features

- **atomic commerce:** add interactive product controller support ([#4026](https://github.com/coveo/ui-kit/issues/4026)) ([a07f4b9](https://github.com/coveo/ui-kit/commits/a07f4b9eafd14931c917baf39ec10edaba5ec11c))
- **headless:** enforce organization endpoints usage for headless commerce ([#4060](https://github.com/coveo/ui-kit/issues/4060)) ([8bb77af](https://github.com/coveo/ui-kit/commits/8bb77af019e326380a424646b226055f36038d2e))

## 2.66.0

### Bug Fixes

- **atomic:** add label on atomic-pager radiogroup ([#3983](https://github.com/coveo/ui-kit/issues/3983)) ([a4d87f8](https://github.com/coveo/ui-kit/commits/a4d87f8ed0848b29f7dd2c205a1a6292bae68c30))
- **atomic:** fix some padding and margin issue for commerce facets ([#4011](https://github.com/coveo/ui-kit/issues/4011)) ([c109b74](https://github.com/coveo/ui-kit/commits/c109b74daa6e1df0e67f4740f817d38dcaae904c))
- **atomic:** improve translation for "clear" in multiple languages ([#4051](https://github.com/coveo/ui-kit/issues/4051)) ([cb3ff8b](https://github.com/coveo/ui-kit/commits/cb3ff8b32ffb964aa67e5bb54357f3d0ca37e9b3))
- **atomic:** prevent facet value checkbox and label overlap ([#3984](https://github.com/coveo/ui-kit/issues/3984)) ([80b50a1](https://github.com/coveo/ui-kit/commits/80b50a1ad06519663aa7cf7867ed4945d2ee8ec6))
- calculate limits based on domain and input values ([#4043](https://github.com/coveo/ui-kit/issues/4043)) ([6512d7a](https://github.com/coveo/ui-kit/commits/6512d7a31b3f386770d562f3692cc0abc9a87b57))
- **Commerce Atomic:** add commerce category facet ([#4008](https://github.com/coveo/ui-kit/issues/4008)) ([804b5af](https://github.com/coveo/ui-kit/commits/804b5af40e7c97db261328ae8566b92cbf4f211a)), closes github.com/coveo/ui-kit/compare/KIT-3197...KIT-3200#diff-755504d8edb4af1c62f81e58f159ff3861c8ebe161f133941bbfd4e0ffebbb70
- **Commerce Atomic:** ensure facet collapse ([#4009](https://github.com/coveo/ui-kit/issues/4009)) ([e8b2e5e](https://github.com/coveo/ui-kit/commits/e8b2e5ed3d5d15c0b0c716181b5351f020af2064))
- **Commerce Atomic:** prevent recs carousel buttons from overlapping with text ([#3976](https://github.com/coveo/ui-kit/issues/3976)) ([52cb8e2](https://github.com/coveo/ui-kit/commits/52cb8e235c83ebdf876592c353149c64efc9ae67))

### Features

- **atomic,headless:** support for atomic-commerce-did-you-mean ([#4029](https://github.com/coveo/ui-kit/issues/4029)) ([5e860a5](https://github.com/coveo/ui-kit/commits/5e860a52ea93a7fa7fa442a5c9612ba5febadaf1))
- **atomic:** add commerce-no-products component ([#4013](https://github.com/coveo/ui-kit/issues/4013)) ([5374847](https://github.com/coveo/ui-kit/commits/5374847bc2ac08a168317586fa0380d12cd283cf))
- **atomic:** add date facet ([#4024](https://github.com/coveo/ui-kit/issues/4024)) ([ea5c9b1](https://github.com/coveo/ui-kit/commits/ea5c9b1443311048d1f2cfb80a174c6f6023816d))
- **Commerce Headless:** change the way selectors are exposed ([#4016](https://github.com/coveo/ui-kit/issues/4016)) ([534e1c2](https://github.com/coveo/ui-kit/commits/534e1c2d402c740de0e5f824b7cf6854eeb1f1fd))
- **commerce:** atomic-product-field-condition ([#3959](https://github.com/coveo/ui-kit/issues/3959)) ([5e14eec](https://github.com/coveo/ui-kit/commits/5e14eec2b037a7cbe9842dc8ffac73645d2b6741)), closes [#3956](https://github.com/coveo/ui-kit/issues/3956)
- simplify the arguments for the `setRanges()` method in numeric and date facets ([#4042](https://github.com/coveo/ui-kit/issues/4042)) ([20c0978](https://github.com/coveo/ui-kit/commits/20c0978a783122e55ebe4de975d34abc45817fce))

## 2.65.5

## 2.65.4

## 2.65.3

## 2.65.2

## 2.65.1

## 2.65.0

### Bug Fixes

- always include suggestions popup in the DOM ([#3860](https://github.com/coveo/ui-kit/issues/3860)) ([c13d91f](https://github.com/coveo/ui-kit/commits/c13d91f9c380bc690ddbb73ef12e0862808711ef))
- **atomic:** answer generation component glitch ([#3841](https://github.com/coveo/ui-kit/issues/3841)) ([71d3aa5](https://github.com/coveo/ui-kit/commits/71d3aa54fb6879550da4f527baa5f033c247cdc2))
- **atomic:** separator should not be consider for ARIA ([#3846](https://github.com/coveo/ui-kit/issues/3846)) ([329a914](https://github.com/coveo/ui-kit/commits/329a91472de21f1e4344e53e247c092526876dbd))

### Features

- **Commerce Atomic:** add atomic-commerce-interface ([#3868](https://github.com/coveo/ui-kit/issues/3868)) ([4527419](https://github.com/coveo/ui-kit/commits/45274198ea6af6e1d4a2acd6472dbf706b279588))
- **Commerce Atomic:** add atomic-commerce-result-list ([#3872](https://github.com/coveo/ui-kit/issues/3872)) ([8db0aee](https://github.com/coveo/ui-kit/commits/8db0aee7690a70f517e136c206c7c20d926086d0))
- **Commerce Atomic:** add standalone searchbox ([#3875](https://github.com/coveo/ui-kit/issues/3875)) ([e1f2b6f](https://github.com/coveo/ui-kit/commits/e1f2b6f23eb30be4972a7e46a7878515004cec46))
- **Commerce Atomic:** setup search box skeleton ([#3861](https://github.com/coveo/ui-kit/issues/3861)) ([d6c87b5](https://github.com/coveo/ui-kit/commits/d6c87b50ecf266574d1062861c345c7827d19090))
- **genQA:** add part attribute to rephrase buttons container ([#3831](https://github.com/coveo/ui-kit/issues/3831)) ([d2c062d](https://github.com/coveo/ui-kit/commits/d2c062dcf10372bd5c72bb522ba07e1ec9549c5b))
- **genQa:** change feedback buttons position for small layout ([#3847](https://github.com/coveo/ui-kit/issues/3847)) ([38e101c](https://github.com/coveo/ui-kit/commits/38e101c2e64a79bb6ea6560060ba711070ceea32))

## 2.64.1

### Bug Fixes

- **genqa:** fix rephrase buttons for very small layout ([#3830](https://github.com/coveo/ui-kit/issues/3830)) ([79fbccc](https://github.com/coveo/ui-kit/commits/79fbccc14e75556e845c871e1c13e57920110208))

## 2.64.0

### Bug Fixes

- **deps:** update stencil j:kit-282 ([#3764](https://github.com/coveo/ui-kit/issues/3764)) ([82b6948](https://github.com/coveo/ui-kit/commits/82b694835e9e0a29859590f16bd64a8e028eb888))

### Features

- add nonce support ([#3791](https://github.com/coveo/ui-kit/issues/3791)) ([fc4be2e](https://github.com/coveo/ui-kit/commits/fc4be2e7cbeb5815e43105a8584a7bfd0db82682))

## 2.63.1

## 2.63.0

### Features

- **atomic:** add part attribute for genQA component ([#3753](https://github.com/coveo/ui-kit/issues/3753)) ([0a55222](https://github.com/coveo/ui-kit/commits/0a55222e982d7fa384fa402b1b7c00d8e2625f6f))
- **atomic:** add rga disclaimer ([#3761](https://github.com/coveo/ui-kit/issues/3761)) ([d6c8b34](https://github.com/coveo/ui-kit/commits/d6c8b34e654cd72df053d1aae184ec045ffb5d8f))

## 2.62.3

## 2.62.1

## 2.62.0

### Bug Fixes

- **deps:** update dependency @stencil/core to v4.13.0 j:kit-282 ([#3725](https://github.com/coveo/ui-kit/issues/3725)) ([aee2015](https://github.com/coveo/ui-kit/commits/aee20158c892bf1ec73ea3e66c2cdfa6823420c1))

### Features

- **atomic:** style rephrase buttons and add auto option ([#3702](https://github.com/coveo/ui-kit/issues/3702)) ([cdae484](https://github.com/coveo/ui-kit/commits/cdae48449176e4913f61b461fab689dbc604e25f))

## 2.61.0

### Features

- **atomic:** add sort-criteria to timeframe facet ([#3692](https://github.com/coveo/ui-kit/issues/3692)) ([1a6f1ab](https://github.com/coveo/ui-kit/commits/1a6f1ab9c943a2b977bdece4c39cbfd1d3dda3de))

## 2.60.5

### Bug Fixes

- **atomic:** fix query suggestions mismatch on searchbox disabled + manual input clear ([#3699](https://github.com/coveo/ui-kit/issues/3699)) ([7e23c3a](https://github.com/coveo/ui-kit/commits/7e23c3a8b4f9711d927799e5d7463c4e16c97214))

## 2.60.3

### Bug Fixes

- **atomic:** add missing end label ([#3689](https://github.com/coveo/ui-kit/issues/3689)) ([4b404ab](https://github.com/coveo/ui-kit/commits/4b404abe5398f0b06047365b400bc981a273ce90))

### Features

- **quantic|atomic:** update genQA answer section title ([#3674](https://github.com/coveo/ui-kit/issues/3674)) ([1aaeb08](https://github.com/coveo/ui-kit/commits/1aaeb08802fd71ad9bdc98c213c830f676088adb))

## 2.60.0

### Bug Fixes

- **atomic:** fix search disabled check for query suggestion ([#3669](https://github.com/coveo/ui-kit/issues/3669)) ([8b4bb3d](https://github.com/coveo/ui-kit/commits/8b4bb3d14c876bb4b39be51f8ccb8e2add41f7ca))
- **deps:** update stencil j:kit-282 ([#3635](https://github.com/coveo/ui-kit/issues/3635)) ([63b333e](https://github.com/coveo/ui-kit/commits/63b333eb5ef5b5017288883102503fd47863357b))

### Features

- **atomic,headless:** remove customData & middleware iff analyticsMode=next ([#3670](https://github.com/coveo/ui-kit/issues/3670)) ([ac15f5c](https://github.com/coveo/ui-kit/commits/ac15f5c11c89fd6af30a92d6abf7c6a5b984b8e5))

## 2.59.0

### Features

- **auto-facet:** bump max count to 20 ([#3642](https://github.com/coveo/ui-kit/issues/3642)) ([069a4be](https://github.com/coveo/ui-kit/commits/069a4be48522b65ae4c582162757fe1e441b1db7))
- **IPX:** add PageView in IPX actions history ([#3607](https://github.com/coveo/ui-kit/issues/3607)) ([155f04c](https://github.com/coveo/ui-kit/commits/155f04c66c2961c55ea337c0e37f2c1cee1bb1d2)), closes [github.com/coveo/coveo.analytics.js/blob/master/src/coveoua/browser.ts#L29](https://github.com/coveo/coveo.analytics.js/blob/master/src/coveoua/browser.ts#L29)

## 2.58.1

## 2.58.0

### Bug Fixes

- **deps:** update stencil j:kit-282 ([#3578](https://github.com/coveo/ui-kit/issues/3578)) ([a5b645d](https://github.com/coveo/ui-kit/commits/a5b645d4f5395c9942af38feb5cfc2c08585405d))
- **refine-modal:** Sort facets values based on their DOM position ([#3619](https://github.com/coveo/ui-kit/issues/3619)) ([3cf03af](https://github.com/coveo/ui-kit/commits/3cf03afc9f28065d94fa723a4b2c417585d67d30))

### Features

- **atomic:** exposes numberOfFoldedResults ([#3597](https://github.com/coveo/ui-kit/issues/3597)) ([3da9ac6](https://github.com/coveo/ui-kit/commits/3da9ac63984eef223e5a766ff1371435b9c1dc9c))

## 2.57.2

### Bug Fixes

- **atomic:** ensure redirection on instant result click ([#3585](https://github.com/coveo/ui-kit/issues/3585)) ([b47e3cb](https://github.com/coveo/ui-kit/commits/b47e3cb7b2a4febd98132d0e22ed22e45ae478af))
- **atomic:** improve query suggestions selection ([#3582](https://github.com/coveo/ui-kit/issues/3582)) ([f8b06e9](https://github.com/coveo/ui-kit/commits/f8b06e926fcba970c334696080bac543686e2a61))

## 2.57.1

### Bug Fixes

- **deps:** update all dependencies j:kit-282 ([#3576](https://github.com/coveo/ui-kit/issues/3576)) ([4887772](https://github.com/coveo/ui-kit/commits/48877723d6f8c5e5446a48296326519f009ae850))

## 2.57.0

### Bug Fixes

- **atomic:** fix facet order in modal refine ([#3572](https://github.com/coveo/ui-kit/issues/3572)) ([9dc777e](https://github.com/coveo/ui-kit/commits/9dc777ea622d8d763ca4f628f87f733bf0d50d49))
- **atomic:** fix input minimum length behaving incorrectly with clear button ([#3564](https://github.com/coveo/ui-kit/issues/3564)) ([eda7dfa](https://github.com/coveo/ui-kit/commits/eda7dfa3cfd320edaa6a5d48e03655b5adf1796b))

### Features

- **atomic:** add shadow part of result-multi-value-text list element ([#3567](https://github.com/coveo/ui-kit/issues/3567)) ([9c94377](https://github.com/coveo/ui-kit/commits/9c9437722223f707a6dead944e45d721ff8a1bc4))
- **headless,atomic:** expose and leverage user defined label in administration tool for facets ([#3566](https://github.com/coveo/ui-kit/issues/3566)) ([5848396](https://github.com/coveo/ui-kit/commits/58483961a702887b54a5a51625a267753d727d6f))

## 2.56.0

### Bug Fixes

- **atomic:** fix insight search box width ([#3550](https://github.com/coveo/ui-kit/issues/3550)) ([797d50c](https://github.com/coveo/ui-kit/commits/797d50cd98d4f8e3ecff764fde6be01836cc849a))
- **deps:** update all dependencies j:kit-282 ([#3535](https://github.com/coveo/ui-kit/issues/3535)) ([8cbc113](https://github.com/coveo/ui-kit/commits/8cbc113c323134c73ec9643260ee4580289e891b))

### Features

- **headless,atomic:** migrate framework versions from customData to source w/ next analytics ([#3544](https://github.com/coveo/ui-kit/issues/3544)) ([b4c9262](https://github.com/coveo/ui-kit/commits/b4c9262e89cf0e02d9f7392a3f1f198a5e61c64e))

## 2.55.1

### Bug Fixes

- **atomic:** quick fix for failing color-facet cypress test ([#3541](https://github.com/coveo/ui-kit/issues/3541)) ([e368df8](https://github.com/coveo/ui-kit/commits/e368df80a47de8f0d9d3d72b24cb8d32085f7d16))

## 2.55.0

### Bug Fixes

- **deps:** update all dependencies j:kit-282 ([#3522](https://github.com/coveo/ui-kit/issues/3522)) ([59c3ac7](https://github.com/coveo/ui-kit/commits/59c3ac76c8a5c4d61cb2fa7cfc90fd2b901b0535))

### Features

- **atomic:** change insight searchbox to be expandable by default ([#3524](https://github.com/coveo/ui-kit/issues/3524)) ([7372a2b](https://github.com/coveo/ui-kit/commits/7372a2bb1ce745c7442c3a50e161cf8a1b28ace8))
- **atomic:** cRGA refactor + atomic-insight-generated-answer component ([#3514](https://github.com/coveo/ui-kit/issues/3514)) ([043a2c8](https://github.com/coveo/ui-kit/commits/043a2c8c60e97b9aad4311f01cb0c96cc4ad2940))
- **headless,atomic:** support new query correction system ([#3530](https://github.com/coveo/ui-kit/issues/3530)) ([1d81780](https://github.com/coveo/ui-kit/commits/1d81780b25f2e4159fcc3810461b6f2173776089))

## 2.54.0

### Bug Fixes

- **atomic:** set end of range to end of day when applying facet date input ([#3517](https://github.com/coveo/ui-kit/issues/3517)) ([c67f3e1](https://github.com/coveo/ui-kit/commits/c67f3e1e539ba4c21d96186c30b1794c2789614c))
- **error:** added margin at the buttom of the error component ([#3486](https://github.com/coveo/ui-kit/issues/3486)) ([5eb2c8c](https://github.com/coveo/ui-kit/commits/5eb2c8c473a90184bb5987304f8ac6a55d64ac1e))
- **rga:** ensure svgs does not include static colors ([#3515](https://github.com/coveo/ui-kit/issues/3515)) ([d7c44e7](https://github.com/coveo/ui-kit/commits/d7c44e71d8f9d6e22125873c6c5fcf0ce85f8df2))

### Features

- **atomic:** add suggestion delay option for atomic search box ([#3510](https://github.com/coveo/ui-kit/issues/3510)) ([bc52812](https://github.com/coveo/ui-kit/commits/bc528120bcdeaf4f57f37713913b3fc6f34e0182))

## 2.53.0

### Bug Fixes

- **atomic:** center various icons ([#3491](https://github.com/coveo/ui-kit/issues/3491)) ([518b37b](https://github.com/coveo/ui-kit/commits/518b37b428454b13fdc055b609246c94a1187d8d))
- **deps:** update stencil j:kit-282 ([#3492](https://github.com/coveo/ui-kit/issues/3492)) ([83dfb8d](https://github.com/coveo/ui-kit/commits/83dfb8dbbd89524a694bcd39ce807143a073ac2c))

### Features

- **rga:** hide copy to clipboard button when Clipboard API is not defined ([#3499](https://github.com/coveo/ui-kit/issues/3499)) ([6672909](https://github.com/coveo/ui-kit/commits/66729095b6dcf54c3b3bcc82c6ab1e5142991712))

## 2.52.1

### Bug Fixes

- **exclude:** use unexclude actionCause when unexcluding ([#3478](https://github.com/coveo/ui-kit/issues/3478)) ([8f7071e](https://github.com/coveo/ui-kit/commits/8f7071e0b0e15fee425b60db81cc7bd5ffddebec))
- **exclusion:** add missing locales for accessibility ([#3480](https://github.com/coveo/ui-kit/issues/3480)) ([8277b29](https://github.com/coveo/ui-kit/commits/8277b297fb95a7e0137a85ab1ae8d855db42e2ec))

## 2.52.0

### Bug Fixes

- **atomic:** icons in textarea search box are not centered ([#3468](https://github.com/coveo/ui-kit/issues/3468)) ([bffe657](https://github.com/coveo/ui-kit/commits/bffe65760b2c52db79787a552dfe07434c2d292e))
- **breadcrumbs:** include/exclude aria labels ([#3469](https://github.com/coveo/ui-kit/issues/3469)) ([ce4f5a3](https://github.com/coveo/ui-kit/commits/ce4f5a3586e8070855ae5be27bfd66f0c3176d13))

### Features

- **atomic:** support core facet value exclusion ([#3103](https://github.com/coveo/ui-kit/issues/3103)) ([7b678c3](https://github.com/coveo/ui-kit/commits/7b678c3ba9ff8733fe6d0c6897679c4f2d67a213))

## 2.51.1

### Bug Fixes

- **atomic-search-box:** close suggestions when clicking search button ([#3448](https://github.com/coveo/ui-kit/issues/3448)) ([7cb5aa5](https://github.com/coveo/ui-kit/commits/7cb5aa5b7ff3fd622c411eb2ffa324011c5d9621))
- **atomic:** improve accessibility for generated answer ([#3435](https://github.com/coveo/ui-kit/issues/3435)) ([59296d5](https://github.com/coveo/ui-kit/commits/59296d5d874e8bf2b097eef23297b26516361edb))
- **deps:** update dependency @stencil/core to v4.8.1 j:kit-282 ([#3451](https://github.com/coveo/ui-kit/issues/3451)) ([b5874d6](https://github.com/coveo/ui-kit/commits/b5874d6784ff2b7cfc71b4dc8f477592e6b0ad32))

## 2.51.0

### Bug Fixes

- **deps:** update dependency @stencil/core to v4.7.2 j:kit-282 ([#3418](https://github.com/coveo/ui-kit/issues/3418)) ([d142351](https://github.com/coveo/ui-kit/commits/d142351f38b1c8dd8cba935991e0fd70a80122d8))
- **genai:** dispatch like and dislike properly ([#3393](https://github.com/coveo/ui-kit/issues/3393)) ([43ca99a](https://github.com/coveo/ui-kit/commits/43ca99a3be81fd2948d6eb457419d978255cd72f))
- **genai:** feedback modal fixes ([#3414](https://github.com/coveo/ui-kit/issues/3414)) ([6c2ed62](https://github.com/coveo/ui-kit/commits/6c2ed629a75796b040dfa8ab5aba44deed91ae48))
- **RGA:** no longer showing citation popover on small screens ([#3398](https://github.com/coveo/ui-kit/issues/3398)) ([4b170f6](https://github.com/coveo/ui-kit/commits/4b170f6949812a8218fef0deae115597728bc421))

### Features

- **doc:** generate documentation for generated answer in headless, atomic and quantic ([#3397](https://github.com/coveo/ui-kit/issues/3397)) ([c5df083](https://github.com/coveo/ui-kit/commits/c5df0835dde13ea54376a04ba4945427ac7155e9))
- **IPX:** make button load recs on click ([#3406](https://github.com/coveo/ui-kit/issues/3406)) ([c7c72f5](https://github.com/coveo/ui-kit/commits/c7c72f546f252284d5efc53901bac0421ac4da37))

## 2.50.2

### Features

- **atomic:** added negative feedback modal for rga ([#3339](https://github.com/coveo/ui-kit/issues/3339)) ([194db3c](https://github.com/coveo/ui-kit/commits/194db3c0819aaa70e0e4089e5eb620c17fa21b88))
- **atomic:** improve generated answer accessibility ([#3373](https://github.com/coveo/ui-kit/issues/3373)) ([2e3cb57](https://github.com/coveo/ui-kit/commits/2e3cb57372c3ba43f0400ec6014caa7fed26e482))
- **atomic:** swapped summary answer icon ([#3379](https://github.com/coveo/ui-kit/issues/3379)) ([2c736c5](https://github.com/coveo/ui-kit/commits/2c736c5d10938e8f74c17f1ca1a9f0a7031f9dcf))

## 2.49.0

### Bug Fixes

- **deps:** update all dependencies j:kit-282 ([#3366](https://github.com/coveo/ui-kit/issues/3366)) ([da241a8](https://github.com/coveo/ui-kit/commits/da241a81d2747c57968caf6da55778fe8db9e6d5))

### Features

- **atomic:** dynamically display search input depending on the length of values displayed ([#3351](https://github.com/coveo/ui-kit/issues/3351)) ([9d77cfe](https://github.com/coveo/ui-kit/commits/9d77cfe1818aee1f92bb2884b3f6e3582e8d70a8))

## 2.48.3

### Bug Fixes

- **atomic:** Hide scroll bar from search component ([#3302](https://github.com/coveo/ui-kit/issues/3302)) ([fa58a98](https://github.com/coveo/ui-kit/commits/fa58a98feccb96f18258a2beaa39f125e66a6960))
- **deps:** update all dependencies j:kit-282 ([#3347](https://github.com/coveo/ui-kit/issues/3347)) ([047b2a8](https://github.com/coveo/ui-kit/commits/047b2a8e8d82445c1fb800c5ac19428223cf4e56))

### Features

- **atomic:** add `resultsMustMatch` option to facet components ([#3169](https://github.com/coveo/ui-kit/issues/3169)) ([6a4581a](https://github.com/coveo/ui-kit/commits/6a4581aba955923d3e10c07fece3b7f28bf0074b))
- **atomic:** add copy button for generated answer ([#3349](https://github.com/coveo/ui-kit/issues/3349)) ([87b5c6e](https://github.com/coveo/ui-kit/commits/87b5c6e9fc8c9c6de6757ea4433f5709db0c71fb))
- **atomic:** add parts to customize quickview icon and button ([#3342](https://github.com/coveo/ui-kit/issues/3342)) ([0f9d6b8](https://github.com/coveo/ui-kit/commits/0f9d6b81c6679dd9e54dac09807279d89a609f6d))
- **atomic:** generated answer citation details on hover ([#3340](https://github.com/coveo/ui-kit/issues/3340)) ([894129f](https://github.com/coveo/ui-kit/commits/894129fde1a9ef95655a44d5f46510265bf1dc11))
- **atomic:** mark searchbox as input for deprecation in favour of textarea ([#3326](https://github.com/coveo/ui-kit/issues/3326)) ([410c235](https://github.com/coveo/ui-kit/commits/410c235b8db09ad398d68257bc4774c184a4d3f2))
- double publish the NPM packages into GitHub packages for use by internal repositories also using the [@coveo](https://github.com/coveo) scope ([#3251](https://github.com/coveo/ui-kit/issues/3251)) ([4d413e6](https://github.com/coveo/ui-kit/commits/4d413e6bb27065b6667f4705db17b21d6112128b))

## 2.47.0

### Bug Fixes

- **atomic-react:** fix for Vite by enabling import injection ([#3312](https://github.com/coveo/ui-kit/issues/3312)) ([ae8ee81](https://github.com/coveo/ui-kit/commits/ae8ee81dcb40cd46c3a7820fc876939267e6761e))
- **atomic:** improve screen reader support ([#3306](https://github.com/coveo/ui-kit/issues/3306)) ([ed97883](https://github.com/coveo/ui-kit/commits/ed978837f643f690fedf03b5031a1db552ba337d))
- **deps:** update stencil j:kit-282 ([#3322](https://github.com/coveo/ui-kit/issues/3322)) ([5f02c7e](https://github.com/coveo/ui-kit/commits/5f02c7efaf6d1de34abc5bb21da9a45b2e5061b2))

### Features

- **atomic:** add toggle to disable atomic-generated-answer component ([#3281](https://github.com/coveo/ui-kit/issues/3281)) ([877a9ef](https://github.com/coveo/ui-kit/commits/877a9ef1eb313c54ddbf018293dc28227780475b))
- **atomic:** added buttons to rephrase a generated answer ([#3287](https://github.com/coveo/ui-kit/issues/3287)) ([60a841a](https://github.com/coveo/ui-kit/commits/60a841a229a77bfb14b825ab3e5d75a2203ea9d3))
- **atomic:** enabled newline insertion in text area search box ([#3291](https://github.com/coveo/ui-kit/issues/3291)) ([82e8036](https://github.com/coveo/ui-kit/commits/82e8036da73e30c855c0a48fe5e52b2843bf6cbb))

## 2.46.1

### Bug Fixes

- screw it, max-height transition ! (#3254) ([0d7e550](https://github.com/coveo/ui-kit/commits/0d7e550c3bb966a3c1ab69ef3e8268c71402245c))

## 2.46.0

### Bug Fixes

- **atomic:** make quickview modal responsive ([#3202](https://github.com/coveo/ui-kit/issues/3202)) ([1150797](https://github.com/coveo/ui-kit/commits/11507976594053c7458a956c11c4e4666d7c1156))

### Features

- **atomic:** add pathLimit prop to atomic-breadbox ([#3205](https://github.com/coveo/ui-kit/issues/3205)) ([62d83e6](https://github.com/coveo/ui-kit/commits/62d83e6ff7c4b83a3b86d88c1a52b1ddd8272ab0))

## 2.45.0

### Bug Fixes

- **atomic:** css part and css variable for facet-search-icon / facet-search-clear-icon ([#3200](https://github.com/coveo/ui-kit/issues/3200)) ([426f9e2](https://github.com/coveo/ui-kit/commits/426f9e268d0aa55e39a46987d0856f0c53b06b21))
- **atomic:** search text area scroll ([#3219](https://github.com/coveo/ui-kit/issues/3219)) ([f998f63](https://github.com/coveo/ui-kit/commits/f998f63ee5dacddad77c2fbdc7c5a6801d975862))
- **atomic:** support facet-manager collapse-facets-after for automatic facets ([#3213](https://github.com/coveo/ui-kit/issues/3213)) ([0f88e94](https://github.com/coveo/ui-kit/commits/0f88e94b7a1758dd13d9c1aeb3a9d175fb88b744))
- **genAI:** set loading dots to atomic-primary ([#3225](https://github.com/coveo/ui-kit/issues/3225)) ([f8e4993](https://github.com/coveo/ui-kit/commits/f8e4993d6a58b6b3431adaecf7936620d78bfa9c))
- **IPX:** remove max width of ipx body and footer ([#3235](https://github.com/coveo/ui-kit/issues/3235)) ([44cbb35](https://github.com/coveo/ui-kit/commits/44cbb3579f262c2797946843b04e0958d0f54123))

### Features

- **atomic,headless:** ga release for automatic-facets feature ([#3224](https://github.com/coveo/ui-kit/issues/3224)) ([4decff2](https://github.com/coveo/ui-kit/commits/4decff2d91f415d392177b94dfd10e4c3f8566e8))

## 2.44.0

### Features

- **atomic:** interactive RGA citations ([#3199](https://github.com/coveo/ui-kit/issues/3199)) ([fabdd35](https://github.com/coveo/ui-kit/commits/fabdd357c6d0625413617c66734c3b7ae81ddb62))
- **headless:** wrap preprocess function that throws to prevent stopping the execution requests ([#3172](https://github.com/coveo/ui-kit/issues/3172)) ([8e50eb9](https://github.com/coveo/ui-kit/commits/8e50eb9cefca01034a499230696cfac04cdfca20))

## 2.43.1

## 2.43.0

### Bug Fixes

- **atomic:** added part to access ::after ([#3151](https://github.com/coveo/ui-kit/issues/3151)) ([9b960e5](https://github.com/coveo/ui-kit/commits/9b960e585a2d52832d866d31a6e6150e8a18b03f))

### Features

- **commerce:** create PLP v2 interactive result controller ([#3129](https://github.com/coveo/ui-kit/issues/3129)) ([4d3c39d](https://github.com/coveo/ui-kit/commits/4d3c39d8a1b9910f528be0ed9c372c92e242ff9e))
- **headless-react:** add headless react util defineSearchEngine ([#3107](https://github.com/coveo/ui-kit/issues/3107)) ([1d63e43](https://github.com/coveo/ui-kit/commits/1d63e431c427de9022238216cc5128b237b836b4))

## 2.42.3

### Bug Fixes

- **atomic:** translation issue for zh-tw ([5ac74a9](https://github.com/coveo/ui-kit/commits/5ac74a9e344c157057d2f99c6ab31db0c618554f))

## 2.42.1

### Bug Fixes

- **headless:** bump coveo.analytics to fix click tracking issue on ios safari ([#3141](https://github.com/coveo/ui-kit/issues/3141)) ([402473f](https://github.com/coveo/ui-kit/commits/402473fe67709e70f27c1edfd92fa8e7227e07e7))
- refactor focus target to prevent race condition ([#3124](https://github.com/coveo/ui-kit/issues/3124)) ([daddf5b](https://github.com/coveo/ui-kit/commits/daddf5b65532c735ff8e4673e4c7c45e2f0a404f))

## 2.42.0

### Features

- **atomic:** added textarea search box ([#3118](https://github.com/coveo/ui-kit/issues/3118)) ([a436d52](https://github.com/coveo/ui-kit/commits/a436d52174d03fd27d1716607492d783b39debb9))

## 2.41.1

### Bug Fixes

- **atomic:** change language code for region specific languages ([#3121](https://github.com/coveo/ui-kit/issues/3121)) ([c75c586](https://github.com/coveo/ui-kit/commits/c75c58661a4b6b497fd815aa09d697ba0b0fb6de))

## 2.41.0

### Features

- **atomic, headless:** add numberOfValues property in automatic facet generator ([#3101](https://github.com/coveo/ui-kit/issues/3101)) ([8fcd1ed](https://github.com/coveo/ui-kit/commits/8fcd1edba96c2226ddc9fca6c3774e9842f3bca2))

## 2.40.2

### Bug Fixes

- **atomic:** address search box suggestion accessibility problem ([#3086](https://github.com/coveo/ui-kit/issues/3086)) ([0e03273](https://github.com/coveo/ui-kit/commits/0e032731f99db688a3a49406e3e90360973d45c6))
- **atomic:** automatic facets not showing in refine modal when no static facets ([#3104](https://github.com/coveo/ui-kit/issues/3104)) ([69f2db5](https://github.com/coveo/ui-kit/commits/69f2db5f4ec9ddee61b1b0a411940f7359b79c2e))

## 2.40.0

### Bug Fixes

- **atomic,headless:** add maximum value of 10 for 'desiredCount' ([#3089](https://github.com/coveo/ui-kit/issues/3089)) ([35bb410](https://github.com/coveo/ui-kit/commits/35bb4104eb9e31ec3e398f3b3fedc7ff714e4f9b))
- **atomic:** fix grid result breadcrumbs ([#3100](https://github.com/coveo/ui-kit/issues/3100)) ([6fc30f4](https://github.com/coveo/ui-kit/commits/6fc30f43a97cb1742e8810f4149b3acf0edc024c))
- **atomic:** make automatic facet placholders disappear when empty response ([#3091](https://github.com/coveo/ui-kit/issues/3091)) ([397e8ba](https://github.com/coveo/ui-kit/commits/397e8bae361a713d41867a2e3c59abe0da2920d4))
- **atomic:** Make gridCellLinkTarget optional ([#3097](https://github.com/coveo/ui-kit/issues/3097)) ([7b1eed3](https://github.com/coveo/ui-kit/commits/7b1eed38ddc0dbf760920a7b35263775acd15b7b))

### Features

- **atomic:** change default label to the field for automatic facets ([#3090](https://github.com/coveo/ui-kit/issues/3090)) ([a3060ca](https://github.com/coveo/ui-kit/commits/a3060ca818712830d3f6def708da2e3449dd4041))

## 2.39.0

### Bug Fixes

- **atomic:** add automatic facets to atomic refine modal ([#3069](https://github.com/coveo/ui-kit/issues/3069)) ([9b422ce](https://github.com/coveo/ui-kit/commits/9b422ce8865e4923e4df2fbe16c28f8639bc2170))
- **atomic:** css parts not working for automatic facets in refine modal ([#3071](https://github.com/coveo/ui-kit/issues/3071)) ([3f899fd](https://github.com/coveo/ui-kit/commits/3f899fdf6fa670360b5e126a0125abba3a1ca140))
- **atomic:** fix DOM exception when using refine modal with no facets ([#3072](https://github.com/coveo/ui-kit/issues/3072)) ([0a29cf3](https://github.com/coveo/ui-kit/commits/0a29cf39f1c82c40de56da86ea9fc40cd75148f6))
- **atomic:** fixed styling of insight folded results when children ar… ([#3075](https://github.com/coveo/ui-kit/issues/3075)) ([b12d67d](https://github.com/coveo/ui-kit/commits/b12d67d90aaf77070e41c84e021d1a4a440f8c85))
- remove `{{variable}}` from GPT translated locales ([#3073](https://github.com/coveo/ui-kit/issues/3073)) ([3410d93](https://github.com/coveo/ui-kit/commits/3410d9353233965a22efbbc0ddc9bffda895cc09))

### Features

- **atomic:** add skip link to grid results ([#3045](https://github.com/coveo/ui-kit/issues/3045)) ([049b420](https://github.com/coveo/ui-kit/commits/049b4201e72b91a49b2ec63ea2577fe3bed6a9e9))

## 2.38.0

### Bug Fixes

- **atomic:** center magnifying glass icon in search box submit button ([#3066](https://github.com/coveo/ui-kit/issues/3066)) ([f445ba7](https://github.com/coveo/ui-kit/commits/f445ba76c1a8f6c6acabead4947d760a6cb44937))
- **test:** fix false positives from remove component assertion ([#3053](https://github.com/coveo/ui-kit/issues/3053)) ([23e5f0b](https://github.com/coveo/ui-kit/commits/23e5f0bf9a39cd6e7f704dcb66050ad1ac06fc50))

### Features

- **atomic, headless:** add breadbox support for automatic facets ([#3048](https://github.com/coveo/ui-kit/issues/3048)) ([1958cc6](https://github.com/coveo/ui-kit/commits/1958cc6e9ff8626f80b9f38ecd4514e15be6a4f9))

## 2.37.0

### Features

- **atomic:** add placeholders for automatic facet ([#3055](https://github.com/coveo/ui-kit/issues/3055)) ([c928679](https://github.com/coveo/ui-kit/commits/c9286792285406088033005e77efc10e47560673))
- **atomic:** empty no-result-text prop hides component when no child results found ([#3042](https://github.com/coveo/ui-kit/issues/3042)) ([24df05b](https://github.com/coveo/ui-kit/commits/24df05b76453a2d8ad1d66843f6f9605e7498cad))
- **headless:** breadcrumb manager facet exclusion ([#3043](https://github.com/coveo/ui-kit/issues/3043)) ([21d8259](https://github.com/coveo/ui-kit/commits/21d8259f37b9431c1c758a0bb68956d23cde1e5f))
- **smart-snippet:** allow link \_target modifs ([#3026](https://github.com/coveo/ui-kit/issues/3026)) ([8a9342a](https://github.com/coveo/ui-kit/commits/8a9342ada0bc52c7511f67ab7244e032241bfa4d))

## 2.36.0

### Bug Fixes

- **atomic:** fix internationalization in atomic automatic facet ([#3036](https://github.com/coveo/ui-kit/issues/3036)) ([822fca0](https://github.com/coveo/ui-kit/commits/822fca0f2093ebff44b7b0d12cd963d7d67b90b3))
- unsubscribe component on disconnected callback ([#3027](https://github.com/coveo/ui-kit/issues/3027)) ([92644cf](https://github.com/coveo/ui-kit/commits/92644cf615a38b58927121ced266e2af8b73c761))

### Features

- **atomic:** add the singular automatic facet component ([#3021](https://github.com/coveo/ui-kit/issues/3021)) ([ed45748](https://github.com/coveo/ui-kit/commits/ed4574841f8a130d6e78cfa80365f2129514f31c))
- **atomic:** added cursor effect and streamEnd event ([#3034](https://github.com/coveo/ui-kit/issues/3034)) ([9c5165d](https://github.com/coveo/ui-kit/commits/9c5165da35fe31ab685d64075fe95fe5339d5fab))
- **atomic:** change padding in result list ([#3031](https://github.com/coveo/ui-kit/issues/3031)) ([4f62a62](https://github.com/coveo/ui-kit/commits/4f62a629a18b135e8809d29f8378083bb9ad8d8e))

## 2.35.0

### Bug Fixes

- **headless:** fix read-only error with facet descending order ([#3023](https://github.com/coveo/ui-kit/issues/3023)) ([aa89bf3](https://github.com/coveo/ui-kit/commits/aa89bf3a711ad6532c7f7767b43dfd99506e3deb))

### Features

- **atomic,headless:** support facet alphanumeric descending order ([#3011](https://github.com/coveo/ui-kit/issues/3011)) ([b572a0e](https://github.com/coveo/ui-kit/commits/b572a0e5ad7b55b0d3d57a46d67766effd6e18c9))
- **atomic:** add result action bar on hover ([#3002](https://github.com/coveo/ui-kit/issues/3002)) ([d2ed389](https://github.com/coveo/ui-kit/commits/d2ed3893baa318133003577fa5c49f61c27e571d)), closes [#3019](https://github.com/coveo/ui-kit/issues/3019)
- **atomic:** removed border around loading state ([#3014](https://github.com/coveo/ui-kit/issues/3014)) ([cf4309a](https://github.com/coveo/ui-kit/commits/cf4309affc83d6ade3e27ddac49d85b52fe94247))

## 2.34.0

### Features

- **atomic:** mark atomic-insight-result-children as internal ([#3001](https://github.com/coveo/ui-kit/issues/3001)) ([48a95dc](https://github.com/coveo/ui-kit/commits/48a95dc823408b9a4f251510a8536b12539f38c2))

## 2.33.0

### Features

- **atomic:** added Generated Answer component ([#3003](https://github.com/coveo/ui-kit/issues/3003)) ([2f2096b](https://github.com/coveo/ui-kit/commits/2f2096bfd1f2c0993cb3041eb081bbe052cfcb94))

## 2.32.0

### Features

- **atomic,headless:** support custom sort for facets ([#2960](https://github.com/coveo/ui-kit/issues/2960)) ([21e00f2](https://github.com/coveo/ui-kit/commits/21e00f286f49b1a8f9af9a5d12e21dae36ae8e54))
- **atomic:** added folding-result-list for insight panel ([#2970](https://github.com/coveo/ui-kit/issues/2970)) ([4e5ed3b](https://github.com/coveo/ui-kit/commits/4e5ed3b479c6e71bed1add6145595cf902ab0887))
- **atomic:** mass translation of atomic with gpt model ([#2981](https://github.com/coveo/ui-kit/issues/2981)) ([6ea7626](https://github.com/coveo/ui-kit/commits/6ea7626dde688f8300043d4aae630af4e992d13c))

## 2.31.4

### Bug Fixes

- **atomic:** code defensively around triggers notifications state ([#2946](https://github.com/coveo/ui-kit/issues/2946)) ([032a7c2](https://github.com/coveo/ui-kit/commits/032a7c2d36e1fddec0599ed01708d691fa2eb94e))
- **atomic:** not good ([#2965](https://github.com/coveo/ui-kit/issues/2965)) ([9efbb49](https://github.com/coveo/ui-kit/commits/9efbb49918562207757a2a724cfb9e7d1f171ac2))
- undefined error when checking mismatch with new endpoint url ([#2944](https://github.com/coveo/ui-kit/issues/2944)) ([70ff673](https://github.com/coveo/ui-kit/commits/70ff673733417c036ecfb58bd70435613e256103))

## 2.31.3

### Bug Fixes

- prevent atomic-focus-detector css glitch on searchbox render ([#2869](https://github.com/coveo/ui-kit/issues/2869)) ([de39114](https://github.com/coveo/ui-kit/commits/de3911439ffe087bd6a2aba39bced80a694b3444))

### Features

- **atomic:** changed translation key in `atomic-did-you-mean` ([#2939](https://github.com/coveo/ui-kit/issues/2939)) ([0b0627a](https://github.com/coveo/ui-kit/commits/0b0627a793f356cc9adf9fec457fd15f19b01582))
- **atomic:** support fallback for `atomic-result-image` ([#2915](https://github.com/coveo/ui-kit/issues/2915)) ([2620f18](https://github.com/coveo/ui-kit/commits/2620f18cde02c7eb9ba5b31e2fb4042fa63ed0ad))
- **insight:** added button for the full search page ([#2870](https://github.com/coveo/ui-kit/issues/2870)) ([5755287](https://github.com/coveo/ui-kit/commits/5755287752a7c974c96f2a382aaa650991fa92a8))

## 2.30.1

### Bug Fixes

- hide ipx if parent is hidden SVCINT-2357 (#2910) ([30c72dc](https://github.com/coveo/ui-kit/commits/30c72dc7dc4caccddbb19d8cc55981c7d04226e2))

### Features

- **atomic:** added smart snippet components for insight panels ([#2908](https://github.com/coveo/ui-kit/issues/2908)) ([b63c79d](https://github.com/coveo/ui-kit/commits/b63c79d33e27d20428f10aaa6f6d93b95f1d8fe1))
- **atomic:** remove white stroke on checkbox tick svg when using part ([#2899](https://github.com/coveo/ui-kit/issues/2899)) ([d0eb2be](https://github.com/coveo/ui-kit/commits/d0eb2bea19986a4531866ffb4dde601dcbf5711b))

# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [2.29.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.28.7...@coveo/atomic@2.29.0) (2023-05-17)

### Bug Fixes

- **atomic:** use admin endpoints to redirect with relevance inspector ([#2885](https://github.com/coveo/ui-kit/issues/2885)) ([cb4a081](https://github.com/coveo/ui-kit/commit/cb4a08156be46f543abed7cee3049065ce4f608b))
- **headless:** serialize and deserialize endInclusive parameters for range facets (numeric, dates) ([#2883](https://github.com/coveo/ui-kit/issues/2883)) ([ff411f0](https://github.com/coveo/ui-kit/commit/ff411f01157f32e68e62fa1a6a38e6f686cb900c))
- prevent unnecessary query suggestions ([#2758](https://github.com/coveo/ui-kit/issues/2758)) ([117c2e7](https://github.com/coveo/ui-kit/commit/117c2e78f3ab9b196dfeb46e066eef5d154ed742))

### Features

- **atomic:** add a part on `facet-value-checkbox > atomic-icon` ([#2895](https://github.com/coveo/ui-kit/issues/2895)) ([0f83ca9](https://github.com/coveo/ui-kit/commit/0f83ca95676072c4d72b2126fc9be2b42fab2bb9))
- **atomic:** refactored smart snippets components for reusability ([#2878](https://github.com/coveo/ui-kit/issues/2878)) ([fc5097d](https://github.com/coveo/ui-kit/commit/fc5097da971f803c72e6b8a7a19d7eb9331d4ea2))

## [2.28.7](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.28.6...@coveo/atomic@2.28.7) (2023-05-11)

**Note:** Version bump only for package @coveo/atomic

## [2.28.6](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.28.5...@coveo/atomic@2.28.6) (2023-05-11)

**Note:** Version bump only for package @coveo/atomic

## [2.28.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.28.4...@coveo/atomic@2.28.5) (2023-05-09)

### Bug Fixes

- **atomic,headless:** fix support for exact phrase stemming in quickview ([#2860](https://github.com/coveo/ui-kit/issues/2860)) ([a8be9fd](https://github.com/coveo/ui-kit/commit/a8be9fd222bdf187729c55b7b2574f2d0eeb961b))

## [2.28.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.28.3...@coveo/atomic@2.28.4) (2023-05-08)

**Note:** Version bump only for package @coveo/atomic

## [2.28.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.28.2...@coveo/atomic@2.28.3) (2023-05-05)

**Note:** Version bump only for package @coveo/atomic

## [2.28.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.28.1...@coveo/atomic@2.28.2) (2023-05-04)

### Bug Fixes

- **atomic:** support limited version of quickview when sandbox allow-same-origin not present ([#2866](https://github.com/coveo/ui-kit/issues/2866)) ([83dd211](https://github.com/coveo/ui-kit/commit/83dd211932b325442086360524d5089067bcece5))

## [2.28.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.28.0...@coveo/atomic@2.28.1) (2023-05-04)

**Note:** Version bump only for package @coveo/atomic

# [2.28.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.27.6...@coveo/atomic@2.28.0) (2023-05-02)

### Bug Fixes

- **atomic:** fixed leaky styling from tab components ([#2856](https://github.com/coveo/ui-kit/issues/2856)) ([ab3229e](https://github.com/coveo/ui-kit/commit/ab3229e322af5e4965b55b2160e0c8daaa63300d))

### Features

- **atomic:** add styling to the ipx scroll bar ([#2830](https://github.com/coveo/ui-kit/issues/2830)) ([58f4456](https://github.com/coveo/ui-kit/commit/58f4456aa69beea0d2e0a3fce6a9debeb03bdfba))

## [2.27.6](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.27.5...@coveo/atomic@2.27.6) (2023-05-01)

### Bug Fixes

- **atomic:** do not overwrite analyticsClientMiddleware ([#2854](https://github.com/coveo/ui-kit/issues/2854)) ([f3f9ce0](https://github.com/coveo/ui-kit/commit/f3f9ce06266c5fdf66c493d2ae2df26a44f04dc3))

## [2.27.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.27.4...@coveo/atomic@2.27.5) (2023-04-28)

**Note:** Version bump only for package @coveo/atomic

## [2.27.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.27.3...@coveo/atomic@2.27.4) (2023-04-27)

**Note:** Version bump only for package @coveo/atomic

## [2.27.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.27.2...@coveo/atomic@2.27.3) (2023-04-27)

### Bug Fixes

- pre-process svg inside of atomic-ipx-button (#2845) ([f60afa5](https://github.com/coveo/ui-kit/commit/f60afa541d4c1159f3d270a7b8ca3ebaac30626b))

## [2.27.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.27.1...@coveo/atomic@2.27.2) (2023-04-27)

**Note:** Version bump only for package @coveo/atomic

## [2.27.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.27.0...@coveo/atomic@2.27.1) (2023-04-27)

**Note:** Version bump only for package @coveo/atomic

# [2.27.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.26.0...@coveo/atomic@2.27.0) (2023-04-26)

### Features

- **atomic:** add option to disable search button when there is no query input ([#2834](https://github.com/coveo/ui-kit/issues/2834)) ([0abdb64](https://github.com/coveo/ui-kit/commit/0abdb64aba08e36590265d63e942a26650b63048))

# [2.26.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.25.2...@coveo/atomic@2.26.0) (2023-04-25)

### Features

- **organizationendpoints:** support organization endpoints for hosted-pages components ([#2838](https://github.com/coveo/ui-kit/issues/2838)) ([e0b73f1](https://github.com/coveo/ui-kit/commit/e0b73f16af1a4e794a49621a9e856cad95169cae))

## [2.25.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.25.1...@coveo/atomic@2.25.2) (2023-04-24)

**Note:** Version bump only for package @coveo/atomic

## [2.25.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.25.0...@coveo/atomic@2.25.1) (2023-04-18)

**Note:** Version bump only for package @coveo/atomic

# [2.25.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.24.0...@coveo/atomic@2.25.0) (2023-04-18)

### Features

- **atomic:** added a responsive tab container ([#2819](https://github.com/coveo/ui-kit/issues/2819)) ([f48953e](https://github.com/coveo/ui-kit/commit/f48953e8517ff33f008875ed5e4c7b0b050af773))

# [2.24.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.23.4...@coveo/atomic@2.24.0) (2023-04-14)

### Bug Fixes

- use tab label as id (#2828) ([a03b6c2](https://github.com/coveo/ui-kit/commit/a03b6c2bae750d377c74ec146ef64b456081351b))

### Features

- **atomic:** add parts and options to customize pager icons ([#2813](https://github.com/coveo/ui-kit/issues/2813)) ([3ec0391](https://github.com/coveo/ui-kit/commit/3ec039197a526853042889148b1600363b6c12d5))

## [2.23.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.23.3...@coveo/atomic@2.23.4) (2023-04-13)

**Note:** Version bump only for package @coveo/atomic

## [2.23.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.23.2...@coveo/atomic@2.23.3) (2023-04-12)

**Note:** Version bump only for package @coveo/atomic

## [2.23.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.23.1...@coveo/atomic@2.23.2) (2023-04-12)

### Bug Fixes

- **atomic:** remove focus trap props in IPX modal ([#2822](https://github.com/coveo/ui-kit/issues/2822)) ([4271032](https://github.com/coveo/ui-kit/commit/4271032d22b366505dc4e38ce35af4faaae2c77c))

## [2.23.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.23.0...@coveo/atomic@2.23.1) (2023-04-12)

**Note:** Version bump only for package @coveo/atomic

# [2.23.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.22.1...@coveo/atomic@2.23.0) (2023-04-11)

### Features

- **atomic:** enable atomic modal in shadow dom ([#2806](https://github.com/coveo/ui-kit/issues/2806)) ([d0b5ba5](https://github.com/coveo/ui-kit/commit/d0b5ba59d5169fb6c6448328831eee30bfea405d))

## [2.22.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.22.0...@coveo/atomic@2.22.1) (2023-04-06)

**Note:** Version bump only for package @coveo/atomic

# [2.22.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.21.3...@coveo/atomic@2.22.0) (2023-04-03)

### Features

- **headless,atomic:** add organizationEndpoints configuration option for headless ([#2799](https://github.com/coveo/ui-kit/issues/2799)) ([c868d6d](https://github.com/coveo/ui-kit/commit/c868d6d529b51713318ae6839285610c6136f793))

## [2.21.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.21.2...@coveo/atomic@2.21.3) (2023-04-03)

### Bug Fixes

- hide footer when empty (#2791) ([e7718e0](https://github.com/coveo/ui-kit/commit/e7718e0fd81f094afdc652cbf14955773ded8869))

## [2.21.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.21.1...@coveo/atomic@2.21.2) (2023-03-23)

### Bug Fixes

- **atomic:** made smart snippet source title re-render when changed ([#2795](https://github.com/coveo/ui-kit/issues/2795) ([c98c490](https://github.com/coveo/ui-kit/commit/c98c490fbc129e80866d615cabd6c9c6bd445c0e))

## [2.21.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.21.0...@coveo/atomic@2.21.1) (2023-03-22)

**Note:** Version bump only for package @coveo/atomic

# [2.21.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.20.2...@coveo/atomic@2.21.0) (2023-03-20)

### Bug Fixes

- **atomic:** multiple accessibility fixes ([#2782](https://github.com/coveo/ui-kit/issues/2782)) ([d90d353](https://github.com/coveo/ui-kit/commit/d90d3530a63e46f6e7f2cbf829c1cfa400398de8))

### Features

- recommendations error component (#2787) ([2d88e87](https://github.com/coveo/ui-kit/commit/2d88e8743970a4585fac807986420bc2c90b89ea))

## [2.20.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.20.1...@coveo/atomic@2.20.2) (2023-03-15)

### Bug Fixes

- update css to not hide error in ipx (#2781) ([b41dc85](https://github.com/coveo/ui-kit/commit/b41dc8591894b338031b3177ed7e082d4e31847f))

## [2.20.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.20.0...@coveo/atomic@2.20.1) (2023-03-15)

**Note:** Version bump only for package @coveo/atomic

# [2.20.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.19.18...@coveo/atomic@2.20.0) (2023-03-14)

### Features

- use querySelector with interface element ([#2767](https://github.com/coveo/ui-kit/issues/2767)) ([be94ca4](https://github.com/coveo/ui-kit/commit/be94ca4f054d4085350f995be86e7c4da5005695))

## [2.19.18](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.19.17...@coveo/atomic@2.19.18) (2023-03-13)

**Note:** Version bump only for package @coveo/atomic

## [2.19.17](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.19.16...@coveo/atomic@2.19.17) (2023-03-10)

**Note:** Version bump only for package @coveo/atomic

## [2.19.16](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.19.15...@coveo/atomic@2.19.16) (2023-03-02)

### Bug Fixes

- prevent focus trapping when outside of the focus scope ([#2750](https://github.com/coveo/ui-kit/issues/2750)) ([6e276b5](https://github.com/coveo/ui-kit/commit/6e276b5958c5e2389e31b073f87712918d23ddfe))

## [2.19.15](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.19.14...@coveo/atomic@2.19.15) (2023-03-02)

### Bug Fixes

- **atomic:** do not modify host dom in ctor ([#2756](https://github.com/coveo/ui-kit/issues/2756)) ([f4566fd](https://github.com/coveo/ui-kit/commit/f4566fdc3d987ba3f67e9364928bf1951ce4e6a6))
- **atomic:** use closest for internal initialization utils ([#2748](https://github.com/coveo/ui-kit/issues/2748)) ([5c2b8e0](https://github.com/coveo/ui-kit/commit/5c2b8e01a2b55355d560525101b37ff8703102fa))

## [2.19.14](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.19.13...@coveo/atomic@2.19.14) (2023-02-28)

**Note:** Version bump only for package @coveo/atomic

## [2.19.13](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.19.12...@coveo/atomic@2.19.13) (2023-02-22)

**Note:** Version bump only for package @coveo/atomic

## [2.19.12](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.19.11...@coveo/atomic@2.19.12) (2023-02-22)

### Bug Fixes

- **atomic,headless:** fix analytics for number of results and results array ([#2738](https://github.com/coveo/ui-kit/issues/2738)) ([b870c41](https://github.com/coveo/ui-kit/commit/b870c4119a2a3b6c89ff5a4c046f9c7b66e1a08e))

## [2.19.11](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.19.10...@coveo/atomic@2.19.11) (2023-02-21)

**Note:** Version bump only for package @coveo/atomic

## [2.19.10](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.19.9...@coveo/atomic@2.19.10) (2023-02-20)

**Note:** Version bump only for package @coveo/atomic

## [2.19.9](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.19.8...@coveo/atomic@2.19.9) (2023-02-15)

### Bug Fixes

- **atomic:** ignore empty query when detecting duplicates in search box suggestions ([#2723](https://github.com/coveo/ui-kit/issues/2723)) ([75b6ee9](https://github.com/coveo/ui-kit/commit/75b6ee97642bcd616aa4932d850705099e9dac0b))

## [2.19.8](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.19.7...@coveo/atomic@2.19.8) (2023-02-15)

### Bug Fixes

- **atomic:** handle invalid HTML highlights ([#2726](https://github.com/coveo/ui-kit/issues/2726)) ([35d5969](https://github.com/coveo/ui-kit/commit/35d596913e556d03297cef8800ed780809758129))

## [2.19.7](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.19.6...@coveo/atomic@2.19.7) (2023-02-10)

**Note:** Version bump only for package @coveo/atomic

## [2.19.6](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.19.5...@coveo/atomic@2.19.6) (2023-02-09)

### Bug Fixes

- **atomic:** more improvements for quickview accessibility ([#2718](https://github.com/coveo/ui-kit/issues/2718)) ([3b9d73a](https://github.com/coveo/ui-kit/commit/3b9d73a613129d6056d4f96c7d325ef79d8c02ac))
- **headless:** remove facetSearch analytics ([#2720](https://github.com/coveo/ui-kit/issues/2720)) ([22a1b8b](https://github.com/coveo/ui-kit/commit/22a1b8bdeecf4214247c65cdab3d7f9a5d3dca58))

## [2.19.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.19.4...@coveo/atomic@2.19.5) (2023-02-08)

**Note:** Version bump only for package @coveo/atomic

## [2.19.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.19.3...@coveo/atomic@2.19.4) (2023-02-07)

### Bug Fixes

- **atomic:** moved insight facets outside of the refine-toggle ([#2715](https://github.com/coveo/ui-kit/issues/2715)) ([8770438](https://github.com/coveo/ui-kit/commit/8770438eaf2920433948df786c969410ee9bf305))

## [2.19.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.19.2...@coveo/atomic@2.19.3) (2023-02-06)

### Bug Fixes

- **atomic,headless:** update history with replaceState (before search) or pushState (after search) & validate tab values ([#2704](https://github.com/coveo/ui-kit/issues/2704)) ([5ae1115](https://github.com/coveo/ui-kit/commit/5ae1115abfc60fe198f55c8474786373d5e13f92))

## [2.19.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.19.1...@coveo/atomic@2.19.2) (2023-02-06)

**Note:** Version bump only for package @coveo/atomic

## [2.19.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.19.0...@coveo/atomic@2.19.1) (2023-02-06)

### Bug Fixes

- **atomic:** make suggestion (button) text left align by default ([#2712](https://github.com/coveo/ui-kit/issues/2712)) ([e27dd3f](https://github.com/coveo/ui-kit/commit/e27dd3f927f4855b0029a8d3c60f87925d73b7bb))

# [2.19.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.18.0...@coveo/atomic@2.19.0) (2023-02-02)

### Features

- **atomic:** add prop to remove ipx focus trap ([#2710](https://github.com/coveo/ui-kit/issues/2710)) ([077f8f9](https://github.com/coveo/ui-kit/commit/077f8f91364f3d1bc3f4467cb04a2cedb499c861))

# [2.18.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.17.1...@coveo/atomic@2.18.0) (2023-02-02)

### Features

- **atomic:** quickview better accessibility support ([#2700](https://github.com/coveo/ui-kit/issues/2700)) ([8f1034b](https://github.com/coveo/ui-kit/commit/8f1034b9d70f5adf5b38ceeef7be9307b9f12ddf))

## [2.17.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.17.0...@coveo/atomic@2.17.1) (2023-02-02)

### Bug Fixes

- **atomic,headless:** log proper search ID with instant results ([#2709](https://github.com/coveo/ui-kit/issues/2709)) ([3fb2015](https://github.com/coveo/ui-kit/commit/3fb20151d9f2c77f8aac7dee8f4a5e3aefc54d73))

# [2.17.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.16.0...@coveo/atomic@2.17.0) (2023-02-01)

### Features

- **atomic:** add container part to breadbox ([#2702](https://github.com/coveo/ui-kit/issues/2702)) ([1c23dbb](https://github.com/coveo/ui-kit/commit/1c23dbb2da894284ee7f9c52873c3976d16127e9))
- **headless:** add instant results analytics ([#2703](https://github.com/coveo/ui-kit/issues/2703)) ([b90648f](https://github.com/coveo/ui-kit/commit/b90648fae90c24af71459afd8622f05587012474))

# [2.16.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.15.0...@coveo/atomic@2.16.0) (2023-01-31)

### Features

- **atomic:** allow sip protocol on links (e.g. for Microsoft Teams) ([#2701](https://github.com/coveo/ui-kit/issues/2701)) ([e346d1a](https://github.com/coveo/ui-kit/commit/e346d1aa9a5b69996509c0574f371cc77e7773cc))

# [2.15.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.14.1...@coveo/atomic@2.15.0) (2023-01-26)

### Features

- **atomic:** added prop to omit the modal focus trap ([#2697](https://github.com/coveo/ui-kit/issues/2697)) ([aa85344](https://github.com/coveo/ui-kit/commit/aa85344fc31fb0a0b853c501045bed4e9f16d87b))

## [2.14.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.14.0...@coveo/atomic@2.14.1) (2023-01-26)

**Note:** Version bump only for package @coveo/atomic

# [2.14.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.13.2...@coveo/atomic@2.14.0) (2023-01-26)

### Features

- **atomic:** add result link for quickview header ([#2691](https://github.com/coveo/ui-kit/issues/2691)) ([7a25db0](https://github.com/coveo/ui-kit/commit/7a25db0b7c5e426d5fcf295a1266f600c51b667c))

## [2.13.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.13.1...@coveo/atomic@2.13.2) (2023-01-26)

### Bug Fixes

- **atomic:** scroll top on new quickview ([#2694](https://github.com/coveo/ui-kit/issues/2694)) ([b628d58](https://github.com/coveo/ui-kit/commit/b628d58e68ec258be5a21af61b77dd9b68746af5))

## [2.13.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.13.0...@coveo/atomic@2.13.1) (2023-01-25)

### Bug Fixes

- **atomic:** fixed insight numeric facet not showing up ([#2693](https://github.com/coveo/ui-kit/issues/2693)) ([42e8d35](https://github.com/coveo/ui-kit/commit/42e8d35ac2c89bdf16ee9210b1d6529749b1dc8f))
- **atomic:** insight query suggestions being hidden ([#2690](https://github.com/coveo/ui-kit/issues/2690)) ([ccc2f8a](https://github.com/coveo/ui-kit/commit/ccc2f8aab6d494b6f2351b18b19b52f235b34b50))

# [2.13.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.12.0...@coveo/atomic@2.13.0) (2023-01-24)

### Features

- **atomic:** add recommendations in ipx ([#2686](https://github.com/coveo/ui-kit/issues/2686)) ([2c6d082](https://github.com/coveo/ui-kit/commit/2c6d0827a39ffbe89260e15cb3ea5502b088a31e))

# [2.12.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.11.0...@coveo/atomic@2.12.0) (2023-01-23)

### Features

- **headless:** add quickview pagination mechanism to headless ([#2660](https://github.com/coveo/ui-kit/issues/2660)) ([51bb2ed](https://github.com/coveo/ui-kit/commit/51bb2ed87a5b0d2d269c3193d896f9fe2e2a0386))

# [2.11.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.10.2...@coveo/atomic@2.11.0) (2023-01-17)

### Bug Fixes

- **atomic:** empty highlight keywords column should not be visible ([#2661](https://github.com/coveo/ui-kit/issues/2661)) ([93c9dbd](https://github.com/coveo/ui-kit/commit/93c9dbdf25da2dc504844155dcd657a3a65f3f6e))
- **atomic:** fix quickview column keywords scroll ([#2665](https://github.com/coveo/ui-kit/issues/2665)) ([8dc0fae](https://github.com/coveo/ui-kit/commit/8dc0fae469e9d03c6ce3c982114e8d6960f6443e))
- **atomic:** format keyword occurence number in quickview ([#2662](https://github.com/coveo/ui-kit/issues/2662)) ([88d268f](https://github.com/coveo/ui-kit/commit/88d268f003a3a47e2ff29e19c060f0ee0c3f3466))

### Features

- **atomic:** add support to close modal on escape ([#2664](https://github.com/coveo/ui-kit/issues/2664)) ([7541df0](https://github.com/coveo/ui-kit/commit/7541df04dac410e8b785db4f82da89e2648ffe6b))

## [2.10.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.10.1...@coveo/atomic@2.10.2) (2023-01-16)

### Bug Fixes

- **atomic:** improved atomic-icon error handling ([#2658](https://github.com/coveo/ui-kit/issues/2658)) ([908e529](https://github.com/coveo/ui-kit/commit/908e529cddb7c34ff20e8e6d7039bdae748a400d))

## [2.10.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.10.0...@coveo/atomic@2.10.1) (2023-01-16)

**Note:** Version bump only for package @coveo/atomic

# [2.10.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.9.0...@coveo/atomic@2.10.0) (2023-01-13)

### Features

- **atomic:** add feature to disable specific keywords highlights ([#2648](https://github.com/coveo/ui-kit/issues/2648)) ([86b6743](https://github.com/coveo/ui-kit/commit/86b67436c9866a58e651e0e08ce1506a968567d3))

# [2.9.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.8.0...@coveo/atomic@2.9.0) (2023-01-12)

### Features

- **atomic:** add ipx footer items + small changes ([#2651](https://github.com/coveo/ui-kit/issues/2651)) ([c7f37a8](https://github.com/coveo/ui-kit/commit/c7f37a808d60a0044572d58b952c21b51065825b))

# [2.8.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.7.0...@coveo/atomic@2.8.0) (2023-01-12)

### Features

- **atomic:** add new prop to allow to control the iframe sandbox attribute ([#2652](https://github.com/coveo/ui-kit/issues/2652)) ([1af9fcc](https://github.com/coveo/ui-kit/commit/1af9fcc9c51fc33bf3ba5a1969c9f9cc776a3a9f))

# [2.7.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.6.0...@coveo/atomic@2.7.0) (2023-01-12)

### Bug Fixes

- **atomic:** removed console warning when pipeline or search hub aren't configured ([#2654](https://github.com/coveo/ui-kit/issues/2654)) ([1e97521](https://github.com/coveo/ui-kit/commit/1e9752175b7ab74162ff42d31c975f54615022a5))

### Features

- **atomic:** added query syntax support to search box ([#2647](https://github.com/coveo/ui-kit/issues/2647)) ([c4c96b8](https://github.com/coveo/ui-kit/commit/c4c96b83136dd4b9a4cd34d613ec2b0737673e1b))

# [2.6.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.5.0...@coveo/atomic@2.6.0) (2023-01-11)

### Features

- **atomic,atomic-react:** added warning when initializing with engine and pipeline ([#2644](https://github.com/coveo/ui-kit/issues/2644)) ([d816158](https://github.com/coveo/ui-kit/commit/d816158f72fa0cde7250221cb10855351c6461eb))

# [2.5.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.4.4...@coveo/atomic@2.5.0) (2023-01-11)

### Features

- **atomic:** add quickview hit highlight preview bar ([#2643](https://github.com/coveo/ui-kit/issues/2643)) ([cb3e212](https://github.com/coveo/ui-kit/commit/cb3e2127d4cdb7d3a40d1da45826e9dc9f0d7a9c))
- **atomic:** implement quickview pagination/navigation/keyword hit ([#2623](https://github.com/coveo/ui-kit/issues/2623)) ([c5ec5e1](https://github.com/coveo/ui-kit/commit/c5ec5e10e37ce3a9b4a0c6ac3220a57d6242c7a8))

## [2.4.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.4.3...@coveo/atomic@2.4.4) (2023-01-09)

**Note:** Version bump only for package @coveo/atomic

## [2.4.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.4.2...@coveo/atomic@2.4.3) (2023-01-06)

**Note:** Version bump only for package @coveo/atomic

## [2.4.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.4.1...@coveo/atomic@2.4.2) (2023-01-06)

### Bug Fixes

- **atomic:** prevented left suggestions from expanding beyond layout variable ([#2639](https://github.com/coveo/ui-kit/issues/2639)) ([edb8083](https://github.com/coveo/ui-kit/commit/edb80835b502897a9ffe891ed748dd62a60f7b62))

## [2.4.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.4.0...@coveo/atomic@2.4.1) (2023-01-05)

**Note:** Version bump only for package @coveo/atomic

# [2.4.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.3.1...@coveo/atomic@2.4.0) (2023-01-05)

### Bug Fixes

- **atomic:** fix modal refine not respecting DOM order ([#2632](https://github.com/coveo/ui-kit/issues/2632)) ([330305f](https://github.com/coveo/ui-kit/commit/330305f08b5aa81ce061ab8d8cd8c032596295f7))
- **atomic:** insight tab section full width ([#2633](https://github.com/coveo/ui-kit/issues/2633)) ([a7a89e1](https://github.com/coveo/ui-kit/commit/a7a89e15867f2b34f31759158558eee12f66e964))

### Features

- **atomic:** add relevance inspector modal ([#2564](https://github.com/coveo/ui-kit/issues/2564)) ([a30f32d](https://github.com/coveo/ui-kit/commit/a30f32d0b41d569bba11dd561f1d42f5287633d4))

## [2.3.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.3.0...@coveo/atomic@2.3.1) (2022-12-21)

### Bug Fixes

- **atomic:** fixed if-defined and if-not-defined template conditions ([#2625](https://github.com/coveo/ui-kit/issues/2625)) ([fcca2c2](https://github.com/coveo/ui-kit/commit/fcca2c22752b3fca68cc29b0e8527a0039ee6a01))

# [2.3.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.2.0...@coveo/atomic@2.3.0) (2022-12-21)

### Features

- **atomic:** create component for IPX button ([#2602](https://github.com/coveo/ui-kit/issues/2602)) ([c25ac83](https://github.com/coveo/ui-kit/commit/c25ac83b431b348dd19f7f5f38f731b15ba49c73))

# [2.2.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.1.1...@coveo/atomic@2.2.0) (2022-12-19)

### Bug Fixes

- **atomic:** add density and image size to key prop for atomic-result ([#2600](https://github.com/coveo/ui-kit/issues/2600)) ([ba78680](https://github.com/coveo/ui-kit/commit/ba7868050d10f9821366251ff9ecad0b146231fe))

### Features

- **atomic:** quickview base components ([#2620](https://github.com/coveo/ui-kit/issues/2620)) ([3a38f14](https://github.com/coveo/ui-kit/commit/3a38f14109407cb6c60361b2ce1348e1b35f1aef))

## [2.1.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.1.0...@coveo/atomic@2.1.1) (2022-12-16)

**Note:** Version bump only for package @coveo/atomic

# [2.1.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.0.1...@coveo/atomic@2.1.0) (2022-12-15)

### Features

- **atomic:** added collapseFacetsAfter option to refine toggle ([#2610](https://github.com/coveo/ui-kit/issues/2610)) ([be26233](https://github.com/coveo/ui-kit/commit/be2623379e96f7298eb21d2162acf0f56652f6e4))

## [2.0.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@2.0.0...@coveo/atomic@2.0.1) (2022-12-15)

### Bug Fixes

- fixed v2 dependency linking ([#2614](https://github.com/coveo/ui-kit/issues/2614)) ([e9d8762](https://github.com/coveo/ui-kit/commit/e9d87627d21cf91dc258414f69e4cb5c13de39c3))

# [2.0.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.126.1...@coveo/atomic@2.0.0) (2022-12-14)

### Bug Fixes

- **headless:** made result template manager throw errors instead of logging errors ([#2518](https://github.com/coveo/ui-kit/issues/2518)) ([5d54709](https://github.com/coveo/ui-kit/commit/5d547095c68615120a4b087b3c993c111b3d6169))
- **headless:** made trigger notify and execute events plural ([#2533](https://github.com/coveo/ui-kit/issues/2533)) ([dee24ad](https://github.com/coveo/ui-kit/commit/dee24ad9fc911e34111eb994c6b364d72a20b68f))
- **headless:** modify delimiting character for facet in url manager ([#2545](https://github.com/coveo/ui-kit/issues/2545)) ([9f43709](https://github.com/coveo/ui-kit/commit/9f437099b31c055c5181463eb1954b923a74f023))
- **atomic,atomic-angular,atomic-react:** add headless to dev dependencies ([#2592](https://github.com/coveo/ui-kit/issues/2592)) ([e4e97ba](https://github.com/coveo/ui-kit/commit/e4e97baadf616dc12bb6e9db89d82e6ac90d951b))
- **atomic:** adapt ArrayProp for v2 changes (& other small deprecations) ([#2585](https://github.com/coveo/ui-kit/issues/2585)) ([df44cdb](https://github.com/coveo/ui-kit/commit/df44cdb222d2230d1ebdc45b0862ac0f5146cffb))
- **atomic:** close search layout tag properly ([#2595](https://github.com/coveo/ui-kit/issues/2595)) ([90186b7](https://github.com/coveo/ui-kit/commit/90186b74ec34b626ca5f8c6a4ae82e30c57557a6))
- **atomic:** made category facet values hierarchical ([#2542](https://github.com/coveo/ui-kit/issues/2542)) ([5204777](https://github.com/coveo/ui-kit/commit/520477706feb7100286e1b801140bedd26d90084))
- **headless:** add actionCause and customData to missing /v2 calls ([#2572](https://github.com/coveo/ui-kit/issues/2572)) ([130e94c](https://github.com/coveo/ui-kit/commit/130e94cede829f4417f86364de188e418480b083))
- **atomic:** added warning when declaring a template with section and non-section elements ([#2598](https://github.com/coveo/ui-kit/issues/2598)) ([165ef8e](https://github.com/coveo/ui-kit/commit/165ef8ec48ffda3d1f0c9d2a6370070d392dea3e))
- **headless:** use new preparable analytics ([#2604](https://github.com/coveo/ui-kit/pull/2604)) ([4349fb9](https://github.com/coveo/ui-kit/commit/4349fb9169768b243a5753488a25d34216de1591))

### Features

- **headless:** added platform-specific origins to requests ([#2472](https://github.com/coveo/ui-kit/issues/2472)) ([88d2f11](https://github.com/coveo/ui-kit/commit/88d2f111f0bfd846b93b051b176dfc59a19d1a76))
- **headless:** added actionCause and customData to /v2 analytics object ([#2490](https://github.com/coveo/ui-kit/issues/2490)) ([2e2963d](https://github.com/coveo/ui-kit/commit/2e2963d287b6524f8f62ec79927d10e0c0190f71))
- **atomic:** replaced printable uri target attribute with attributes slot ([#2525](https://github.com/coveo/ui-kit/issues/2525)) ([d9a5c2f](https://github.com/coveo/ui-kit/commit/d9a5c2f0608dd006384e5c1de0c17c9bc7498f42))
- **atomic:** adapt search box + suggestion width in search layout ([#2589](https://github.com/coveo/ui-kit/issues/2589)) ([56ca263](https://github.com/coveo/ui-kit/commit/56ca263f8d52a99157bb3dfa3fdeb3a12ef8d869))
- **headless:** refactored field suggestion options ([#2581](https://github.com/coveo/ui-kit/issues/2581)) ([4a5577e](https://github.com/coveo/ui-kit/commit/4a5577ec78461a1456c81a43385be34f6546b0fc))

## [1.126.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.126.0...@coveo/atomic@1.126.1) (2022-12-13)

### Bug Fixes

- **atomic:** replace i18n default escape function with dom purify ([#2606](https://github.com/coveo/ui-kit/issues/2606)) ([be66501](https://github.com/coveo/ui-kit/commit/be6650136a65b32ff86d4e8f67c55b8c2325d912))

# [1.126.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.125.1...@coveo/atomic@1.126.0) (2022-12-09)

### Features

- **atomic:** add support for min and max for atomic-timeframe-facet ([#2596](https://github.com/coveo/ui-kit/issues/2596)) ([0f34acc](https://github.com/coveo/ui-kit/commit/0f34acc1b15c1bcbf27202f4586ae77cb2a76ed5))

## [1.125.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.125.0...@coveo/atomic@1.125.1) (2022-12-06)

### Bug Fixes

- **atomic:** fixed insight search section grid behaviour ([#2583](https://github.com/coveo/ui-kit/issues/2583)) ([91013ce](https://github.com/coveo/ui-kit/commit/91013ce12f0472a4127f3392012368961c88e59f))

# [1.125.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.124.3...@coveo/atomic@1.125.0) (2022-12-02)

### Features

- **atomic:** add tabs for IPX ([#2567](https://github.com/coveo/ui-kit/issues/2567)) ([1989310](https://github.com/coveo/ui-kit/commit/19893104b9731fc6d738bab732617f17e6d2310a))

## [1.124.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.124.2...@coveo/atomic@1.124.3) (2022-12-01)

**Note:** Version bump only for package @coveo/atomic

## [1.124.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.124.1...@coveo/atomic@1.124.2) (2022-11-30)

### Bug Fixes

- **headless:** disabled analytics when doNotTrack is on ([#2574](https://github.com/coveo/ui-kit/issues/2574)) ([8f6ebea](https://github.com/coveo/ui-kit/commit/8f6ebea6f55d89b66d7bd1a06c16118877b0993a))

## [1.124.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.124.0...@coveo/atomic@1.124.1) (2022-11-28)

**Note:** Version bump only for package @coveo/atomic

# [1.124.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.123.2...@coveo/atomic@1.124.0) (2022-11-25)

### Features

- **atomic:** add ipx facets ([#2565](https://github.com/coveo/ui-kit/issues/2565)) ([d58e5df](https://github.com/coveo/ui-kit/commit/d58e5df7dc53b7c9c24795436e1c87bc42936912))

## [1.123.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.123.1...@coveo/atomic@1.123.2) (2022-11-24)

**Note:** Version bump only for package @coveo/atomic

## [1.123.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.123.0...@coveo/atomic@1.123.1) (2022-11-22)

**Note:** Version bump only for package @coveo/atomic

# [1.123.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.122.0...@coveo/atomic@1.123.0) (2022-11-15)

### Features

- **atomic:** added query suggestions to the insight search box ([#2549](https://github.com/coveo/ui-kit/issues/2549)) ([36ef42b](https://github.com/coveo/ui-kit/commit/36ef42b9a706d137999d3f9337bb78fea748e12e))

# [1.122.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.121.2...@coveo/atomic@1.122.0) (2022-11-10)

### Features

- **atomic:** add ipx layout ([#2535](https://github.com/coveo/ui-kit/issues/2535)) ([3c032bf](https://github.com/coveo/ui-kit/commit/3c032bf666572f8f3e9e5a6ec29123220f6444ab))

## [1.121.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.121.1...@coveo/atomic@1.121.2) (2022-11-10)

**Note:** Version bump only for package @coveo/atomic

## [1.121.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.121.0...@coveo/atomic@1.121.1) (2022-11-10)

**Note:** Version bump only for package @coveo/atomic

# [1.121.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.120.0...@coveo/atomic@1.121.0) (2022-11-08)

### Bug Fixes

- **headless:** folding cq should support spaces ([#2527](https://github.com/coveo/ui-kit/issues/2527)) ([28d0392](https://github.com/coveo/ui-kit/commit/28d0392a8fae5a97dd53aa70215e061605f61dfc))

### Features

- **atomic:** decouple label for facet search and search box input ([#2540](https://github.com/coveo/ui-kit/issues/2540)) ([1a4b1ab](https://github.com/coveo/ui-kit/commit/1a4b1ab08884a58825d350acb4354bd70477be9c))

# [1.120.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.119.3...@coveo/atomic@1.120.0) (2022-11-04)

### Features

- **atomic:** add slack custom result templates ([#2531](https://github.com/coveo/ui-kit/issues/2531)) ([db37aba](https://github.com/coveo/ui-kit/commit/db37abab0cd1eb329ea34d3d18d53e76a63591b4))

## [1.119.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.119.2...@coveo/atomic@1.119.3) (2022-11-02)

**Note:** Version bump only for package @coveo/atomic

## [1.119.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.119.1...@coveo/atomic@1.119.2) (2022-11-01)

**Note:** Version bump only for package @coveo/atomic

## [1.119.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.119.0...@coveo/atomic@1.119.1) (2022-10-31)

### Bug Fixes

- **atomic-insight:** Fix tab styling ([#2496](https://github.com/coveo/ui-kit/issues/2496)) ([e6c3f1a](https://github.com/coveo/ui-kit/commit/e6c3f1a90236c62207950e82cecbc10b24192277))

# [1.119.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.118.1...@coveo/atomic@1.119.0) (2022-10-28)

### Features

- **atomic:** always show facet search when enabled ([#2513](https://github.com/coveo/ui-kit/issues/2513)) ([0d3b55a](https://github.com/coveo/ui-kit/commit/0d3b55a8438bbe95ea58669200418355b8a01dfd))

## [1.118.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.118.0...@coveo/atomic@1.118.1) (2022-10-21)

**Note:** Version bump only for package @coveo/atomic

# [1.118.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.117.0...@coveo/atomic@1.118.0) (2022-10-18)

### Features

- **atomic:** add pagination to recommendations ([#2499](https://github.com/coveo/ui-kit/issues/2499)) ([4569412](https://github.com/coveo/ui-kit/commit/45694121bf252e7aa59dab7d0acb5d27a8423b55))
- **atomic:** release recommendations & add to atomic-react ([#2503](https://github.com/coveo/ui-kit/issues/2503)) ([70a5f00](https://github.com/coveo/ui-kit/commit/70a5f00225923d94bf41e133dbbe3bee6b7e0eb2))

# [1.117.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.116.0...@coveo/atomic@1.117.0) (2022-10-11)

### Bug Fixes

- **atomic:** change facet store label to function that returns i18n translated value ([#2492](https://github.com/coveo/ui-kit/issues/2492)) ([d5c8940](https://github.com/coveo/ui-kit/commit/d5c8940c6e27bb4aea1e2842faf984ef3dfa623c))
- **atomic:** modify result-localized-text key property ([#2493](https://github.com/coveo/ui-kit/issues/2493)) ([a6eb820](https://github.com/coveo/ui-kit/commit/a6eb82036547527507e8a90c1e69b89797daf18e))

### Features

- **atomic,headless:** use different InteractiveResult per engine/interface ([#2494](https://github.com/coveo/ui-kit/issues/2494)) ([ce4ab2b](https://github.com/coveo/ui-kit/commit/ce4ab2ba182ecaecda8a0f4e98d208827859fed4))
- **atomic:** improve recs interface initialization to be on par with search ([#2491](https://github.com/coveo/ui-kit/issues/2491)) ([d4386f5](https://github.com/coveo/ui-kit/commit/d4386f5dc40a8d1e89c8dae2d1481026978eb1e0))

# [1.116.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.115.0...@coveo/atomic@1.116.0) (2022-10-07)

### Features

- **atomic:** add calendar time support + result-timespan component ([#2475](https://github.com/coveo/ui-kit/issues/2475)) ([59ff2a8](https://github.com/coveo/ui-kit/commit/59ff2a8ba0b52fd1afd9af0ba50521c42cdd1c76))

# [1.115.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.114.0...@coveo/atomic@1.115.0) (2022-10-06)

### Features

- **atomic,headless:** add rec result & template components, add missing rec state, add recommendations list styling & layout ([#2484](https://github.com/coveo/ui-kit/issues/2484)) ([c3fb9eb](https://github.com/coveo/ui-kit/commit/c3fb9ebab3181da7b55a3c8152822455399fbfa1))
- **atomic:** add atomic-result-localized-text component ([#2483](https://github.com/coveo/ui-kit/issues/2483)) ([662dc14](https://github.com/coveo/ui-kit/commit/662dc14e1164e62ed2ae3c8356c610f90d0b8969))

# [1.114.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.113.9...@coveo/atomic@1.114.0) (2022-10-05)

### Features

- **atomic:** fields to include refactor ([#2480](https://github.com/coveo/ui-kit/issues/2480)) ([c86cd92](https://github.com/coveo/ui-kit/commit/c86cd92d6b93feb3ab6f10e10d3ecb9fbe3c64e9))

## [1.113.9](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.113.8...@coveo/atomic@1.113.9) (2022-10-03)

### Bug Fixes

- **atomic:** improve styling for the insight panel ([#2467](https://github.com/coveo/ui-kit/issues/2467)) ([19b2bcb](https://github.com/coveo/ui-kit/commit/19b2bcb08a204f846af79cef5c0f2d0588d41a66))

## [1.113.8](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.113.7...@coveo/atomic@1.113.8) (2022-09-30)

### Bug Fixes

- **atomic:** flaky category focus tests ([#2478](https://github.com/coveo/ui-kit/issues/2478)) ([c0f24a4](https://github.com/coveo/ui-kit/commit/c0f24a42cb72a8145de31ef3b4cd06db46b0318c))

## [1.113.7](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.113.6...@coveo/atomic@1.113.7) (2022-09-30)

**Note:** Version bump only for package @coveo/atomic

## [1.113.6](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.113.5...@coveo/atomic@1.113.6) (2022-09-29)

**Note:** Version bump only for package @coveo/atomic

## [1.113.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.113.4...@coveo/atomic@1.113.5) (2022-09-22)

**Note:** Version bump only for package @coveo/atomic

## [1.113.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.113.3...@coveo/atomic@1.113.4) (2022-09-22)

**Note:** Version bump only for package @coveo/atomic

## [1.113.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.113.2...@coveo/atomic@1.113.3) (2022-09-21)

### Bug Fixes

- **atomic:** allowed escaping commas in map props ([#2462](https://github.com/coveo/ui-kit/issues/2462)) ([04a032d](https://github.com/coveo/ui-kit/commit/04a032d47b2f2a5631ed8875116549cbd3289391))

## [1.113.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.113.1...@coveo/atomic@1.113.2) (2022-09-21)

### Bug Fixes

- **atomic:** use ArrayProp for facet allowed values option ([#2456](https://github.com/coveo/ui-kit/issues/2456)) ([6e17c1e](https://github.com/coveo/ui-kit/commit/6e17c1e3361ffadb432de0bf94da0931672c6e39))
- **headless:** fixed didYoumean auto correction originalQuery ([#2461](https://github.com/coveo/ui-kit/issues/2461)) ([9e847ad](https://github.com/coveo/ui-kit/commit/9e847ad85f5caa5917e21b3774b0211c96ee0252))

## [1.113.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.113.0...@coveo/atomic@1.113.1) (2022-09-20)

**Note:** Version bump only for package @coveo/atomic

# [1.113.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.112.4...@coveo/atomic@1.113.0) (2022-09-20)

### Features

- **atomic:** initial work for recommendations list and interface ([#2454](https://github.com/coveo/ui-kit/issues/2454)) ([7ba8de1](https://github.com/coveo/ui-kit/commit/7ba8de143b9bc281449c1820480695ebe5375764))

## [1.112.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.112.3...@coveo/atomic@1.112.4) (2022-09-19)

### Bug Fixes

- **atomic:** allow facets to be re-added to the interface ([#2450](https://github.com/coveo/ui-kit/issues/2450)) ([145cec4](https://github.com/coveo/ui-kit/commit/145cec4df503abc417076af5d4d55070ef105324))
- **atomic:** prevent scrolling behind refine modal on iOS ([#2451](https://github.com/coveo/ui-kit/issues/2451)) ([f270912](https://github.com/coveo/ui-kit/commit/f270912d65ad28fc8788a0cbba5ac8f7632e62a1))
- **atomic:** removed wrong section class from results ([#2452](https://github.com/coveo/ui-kit/issues/2452)) ([9011f57](https://github.com/coveo/ui-kit/commit/9011f57a5b0556f0438f00f818c66f3b2bdd5445))
- **atomic:** use correct delimiting character for category facet headless controller ([#2439](https://github.com/coveo/ui-kit/issues/2439)) ([246e140](https://github.com/coveo/ui-kit/commit/246e140c97e84c7943e8d92ef89429fea4c5e817))

## [1.112.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.112.2...@coveo/atomic@1.112.3) (2022-09-19)

**Note:** Version bump only for package @coveo/atomic

## [1.112.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.112.1...@coveo/atomic@1.112.2) (2022-09-19)

### Bug Fixes

- **atomic:** fix default template for atomic-result-text on language ([#2447](https://github.com/coveo/ui-kit/issues/2447)) ([6b24146](https://github.com/coveo/ui-kit/commit/6b2414644a871e0e39bf0791b3a7f51908241344))

## [1.112.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.112.0...@coveo/atomic@1.112.1) (2022-09-16)

**Note:** Version bump only for package @coveo/atomic

# [1.112.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.111.0...@coveo/atomic@1.112.0) (2022-09-16)

### Bug Fixes

- **atomic:** render result list content when it's ready ([#2438](https://github.com/coveo/ui-kit/issues/2438)) ([0f62dcd](https://github.com/coveo/ui-kit/commit/0f62dcd4ea66b35033fc1199b59f216cbe718b02))

### Features

- **atomic:** added support for multiple notifications ([#2437](https://github.com/coveo/ui-kit/issues/2437)) ([a40dce2](https://github.com/coveo/ui-kit/commit/a40dce2cfa68e101e0e03d901673f192468c1993))

# [1.111.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.110.1...@coveo/atomic@1.111.0) (2022-09-16)

### Features

- **atomic:** add error message when result-value-text is used with multi value field ([#2430](https://github.com/coveo/ui-kit/issues/2430)) ([4b9ea3e](https://github.com/coveo/ui-kit/commit/4b9ea3e26455767e836026b9bb87f73543fe561d))
- **stencil:** make SPA with a single interface, switching search box type ([#2431](https://github.com/coveo/ui-kit/issues/2431)) ([cf5d01c](https://github.com/coveo/ui-kit/commit/cf5d01c7add8ed68858af0494251885ae971eb1a))

## [1.110.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.110.0...@coveo/atomic@1.110.1) (2022-09-15)

### Bug Fixes

- **atomic:** added smart snippet inline link analytics ([#2417](https://github.com/coveo/ui-kit/issues/2417)) ([bb8cf73](https://github.com/coveo/ui-kit/commit/bb8cf73a35f02663a6abecad0dbeb598bfba1426))
- **atomic:** fixed combobox ARIA attributes ([#2433](https://github.com/coveo/ui-kit/issues/2433)) ([76c0ed7](https://github.com/coveo/ui-kit/commit/76c0ed73e9bcff7634f8e276b592b89f0b777cac))

# [1.110.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.109.0...@coveo/atomic@1.110.0) (2022-09-15)

### Bug Fixes

- **atomic:** add insight interface to initializeBindings ([#2432](https://github.com/coveo/ui-kit/issues/2432)) ([5bda1c3](https://github.com/coveo/ui-kit/commit/5bda1c392c48af39e7b2a5ec1af4fe6456b099be))

### Features

- **atomic:** add onRedirect event to search box, make Stencil sample a SPA ([#2427](https://github.com/coveo/ui-kit/issues/2427)) ([f2f5cde](https://github.com/coveo/ui-kit/commit/f2f5cdeb6f0bab94f1cbf563292938d50590d52d))

# [1.109.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.108.3...@coveo/atomic@1.109.0) (2022-09-14)

### Bug Fixes

- **atomic:** add rendering condition to insight result list ([#2429](https://github.com/coveo/ui-kit/issues/2429)) ([62c6d82](https://github.com/coveo/ui-kit/commit/62c6d82e453f340e50000b4b93fccd6ada7ede36))
- **atomic:** removed timespan offset input timezone offset ([#2420](https://github.com/coveo/ui-kit/issues/2420)) ([b30153c](https://github.com/coveo/ui-kit/commit/b30153c622e3a52dda87e93ccf9e7587d39cb135))

### Features

- **atomic:** add warning for possible rendering issues with atomic-icon ([#2418](https://github.com/coveo/ui-kit/issues/2418)) ([4044e97](https://github.com/coveo/ui-kit/commit/4044e97e5e8e6adea19297f3c9f96be5f5477add))

## [1.108.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.108.2...@coveo/atomic@1.108.3) (2022-09-12)

### Bug Fixes

- **atomic:** add popover tests & make color facet compatible ([#2405](https://github.com/coveo/ui-kit/issues/2405)) ([2a1779a](https://github.com/coveo/ui-kit/commit/2a1779a164b1fdb7304e62481a7bae7857afe422))
- **atomic:** display no results full query ([#2414](https://github.com/coveo/ui-kit/issues/2414)) ([43512ae](https://github.com/coveo/ui-kit/commit/43512ae0ce23e54ba2425ebc4e922f6e44f51845))
- **atomic:** handle active breadcrumb corner case for insight-refine-toggle disable ([#2406](https://github.com/coveo/ui-kit/issues/2406)) ([fd68e21](https://github.com/coveo/ui-kit/commit/fd68e212dc8d85ca2a0b85a2a362ce4c9127cc7c))
- **atomic:** timefrace facet test ([#2415](https://github.com/coveo/ui-kit/issues/2415)) ([8e2b98f](https://github.com/coveo/ui-kit/commit/8e2b98fea75072b68daf11d24f14dc1172dac98a))

## [1.108.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.108.1...@coveo/atomic@1.108.2) (2022-09-09)

**Note:** Version bump only for package @coveo/atomic

## [1.108.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.108.0...@coveo/atomic@1.108.1) (2022-09-08)

### Bug Fixes

- **atomic:** disable atomic-insight-refine-toggle button on no results ([#2401](https://github.com/coveo/ui-kit/issues/2401)) ([c39a368](https://github.com/coveo/ui-kit/commit/c39a368ed81c8e316bb14f184983f65780147b37))
- **atomic:** fixed atomic-insight-refine-modal open animation ([#2392](https://github.com/coveo/ui-kit/issues/2392)) ([ac0ea66](https://github.com/coveo/ui-kit/commit/ac0ea66bc2c5a23573aa2f49e9a7da6736b91048))

# [1.108.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.107.1...@coveo/atomic@1.108.0) (2022-09-07)

### Bug Fixes

- **atomic:** added missing parts to refine modal ([#2394](https://github.com/coveo/ui-kit/issues/2394)) ([9ba24f4](https://github.com/coveo/ui-kit/commit/9ba24f46dbc205746ce9a64e4602029d06f093f7))

### Features

- **atomic:** added "filters" header with clear button to insight refine modal ([#2393](https://github.com/coveo/ui-kit/issues/2393)) ([8d7cafe](https://github.com/coveo/ui-kit/commit/8d7cafe9f85e6181657380fee5311229fe25ca08))

## [1.107.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.107.0...@coveo/atomic@1.107.1) (2022-09-07)

**Note:** Version bump only for package @coveo/atomic

# [1.107.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.106.1...@coveo/atomic@1.107.0) (2022-09-06)

### Features

- **insight:** added field defined condition props to insight result template ([#2391](https://github.com/coveo/ui-kit/issues/2391)) ([f26fc49](https://github.com/coveo/ui-kit/commit/f26fc492d8cef5261f155022507af3d34649cc0f))

## [1.106.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.106.0...@coveo/atomic@1.106.1) (2022-09-02)

### Bug Fixes

- **atomic:** cleanup unused prop for segmented facet and add support for depends on ([#2390](https://github.com/coveo/ui-kit/issues/2390)) ([9d07f4f](https://github.com/coveo/ui-kit/commit/9d07f4f529c2009d758bcde952189543309c379c))

# [1.106.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.105.1...@coveo/atomic@1.106.0) (2022-09-02)

### Features

- **atomic:** set default insight panel results per page ([#2385](https://github.com/coveo/ui-kit/issues/2385)) ([41c84e0](https://github.com/coveo/ui-kit/commit/41c84e09fd6b7a93fa9da86b0140c198ff8b7d87))

## [1.105.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.105.0...@coveo/atomic@1.105.1) (2022-08-29)

### Bug Fixes

- **atomic:** fix no results message when it contains special characters ([#2381](https://github.com/coveo/ui-kit/issues/2381)) ([19bf75f](https://github.com/coveo/ui-kit/commit/19bf75f6dca1cd0dfdb03287785ee61fc1150d90))
- **atomic:** text-align left for recent queries content ([#2382](https://github.com/coveo/ui-kit/issues/2382)) ([465278c](https://github.com/coveo/ui-kit/commit/465278c4704ad6ca18bcf46168f6b9900cceb2eb))

# [1.105.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.104.1...@coveo/atomic@1.105.0) (2022-08-26)

### Bug Fixes

- **atomic:** fix insight panel widget mode + refactor pager ([#2377](https://github.com/coveo/ui-kit/issues/2377)) ([c0c1255](https://github.com/coveo/ui-kit/commit/c0c1255f022281321416d998fbc4eda4a2040514))

### Features

- **atomic:** add insight panel query summary component ([#2371](https://github.com/coveo/ui-kit/issues/2371)) ([6ad7467](https://github.com/coveo/ui-kit/commit/6ad74676f13877afb688cac5d53069632799d768))

## [1.104.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.104.0...@coveo/atomic@1.104.1) (2022-08-25)

### Bug Fixes

- **atomic:** fix insight-refine-toggle title and tooltip ([#2373](https://github.com/coveo/ui-kit/issues/2373)) ([c737b51](https://github.com/coveo/ui-kit/commit/c737b51e22302e3b33abcde5ab712f41931a38ad))

# [1.104.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.103.0...@coveo/atomic@1.104.0) (2022-08-24)

### Features

- **atomic,headless:** add query error support for insight panel ([#2368](https://github.com/coveo/ui-kit/issues/2368)) ([cb808cb](https://github.com/coveo/ui-kit/commit/cb808cb6464b5f07a544192c49bde7a2f13f5abf))

# [1.103.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.102.0...@coveo/atomic@1.103.0) (2022-08-24)

### Bug Fixes

- **atomic,headless:** fixed setRange on Firefox and Safari ([#2360](https://github.com/coveo/ui-kit/issues/2360)) ([d1c69db](https://github.com/coveo/ui-kit/commit/d1c69db216b392cb8874a49b463ea928eea58e27))

### Features

- **atomic:** release horizontal facets publicly ([#2365](https://github.com/coveo/ui-kit/issues/2365)) ([aa19cfa](https://github.com/coveo/ui-kit/commit/aa19cfad76f057750434ddced087fbe0e8d8e3a4))

# [1.102.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.101.0...@coveo/atomic@1.102.0) (2022-08-23)

### Features

- **atomic:** added atomic-notifications ([#2306](https://github.com/coveo/ui-kit/issues/2306)) ([98542cf](https://github.com/coveo/ui-kit/commit/98542cf8fee22a47a6d1a75d723e724ffe1bd49c))
- **atomic:** added query trigger to `atomic-did-you-mean` component ([#2336](https://github.com/coveo/ui-kit/issues/2336)) ([32f353c](https://github.com/coveo/ui-kit/commit/32f353cdec221ec7ad42a1bd5ddc234da796fc00))

# [1.101.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.100.2...@coveo/atomic@1.101.0) (2022-08-23)

### Features

- **atomic:** add insight panel no results component ([#2362](https://github.com/coveo/ui-kit/issues/2362)) ([f6209d7](https://github.com/coveo/ui-kit/commit/f6209d7f4fb4e6ecb1c08161b44730aadc1f9072))

## [1.100.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.100.1...@coveo/atomic@1.100.2) (2022-08-23)

**Note:** Version bump only for package @coveo/atomic

## [1.100.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.100.0...@coveo/atomic@1.100.1) (2022-08-22)

### Bug Fixes

- **atomic:** add loading placeholder for insight panel result list ([#2358](https://github.com/coveo/ui-kit/issues/2358)) ([401e580](https://github.com/coveo/ui-kit/commit/401e5806272f3e72817d866782ea7385ade1981a))
- **atomic:** pass insight-timeframe-facet id ([#2359](https://github.com/coveo/ui-kit/issues/2359)) ([908fbde](https://github.com/coveo/ui-kit/commit/908fbde24e8e8c47b23057f4fd264e564d830bb6))

# [1.100.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.99.2...@coveo/atomic@1.100.0) (2022-08-22)

### Bug Fixes

- **atomic:** make range inputs (numeric/timeframe) appear on mobile ([#2356](https://github.com/coveo/ui-kit/issues/2356)) ([fe9da42](https://github.com/coveo/ui-kit/commit/fe9da42b155151cec2bef152d2da06ba9fd5a85f))

### Features

- **atomic:** make atomic-popover backdrop transparent & make it clickable ([#2353](https://github.com/coveo/ui-kit/issues/2353)) ([c9b931b](https://github.com/coveo/ui-kit/commit/c9b931b2f33a64fc504780586b8dc5b9a3d92b96))

## [1.99.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.99.1...@coveo/atomic@1.99.2) (2022-08-19)

**Note:** Version bump only for package @coveo/atomic

## [1.99.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.99.0...@coveo/atomic@1.99.1) (2022-08-19)

**Note:** Version bump only for package @coveo/atomic

# [1.99.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.98.2...@coveo/atomic@1.99.0) (2022-08-17)

### Features

- **atomic:** improve atomic-popover interaction ([#2347](https://github.com/coveo/ui-kit/issues/2347)) ([fe9d82f](https://github.com/coveo/ui-kit/commit/fe9d82ff08bbe648e94e43c08f56dda224b04922))

## [1.98.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.98.1...@coveo/atomic@1.98.2) (2022-08-17)

**Note:** Version bump only for package @coveo/atomic

## [1.98.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.98.0...@coveo/atomic@1.98.1) (2022-08-16)

**Note:** Version bump only for package @coveo/atomic

# [1.98.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.97.1...@coveo/atomic@1.98.0) (2022-08-16)

### Bug Fixes

- **atomic:** update common types not to use headless ([#2325](https://github.com/coveo/ui-kit/issues/2325)) ([31b51d0](https://github.com/coveo/ui-kit/commit/31b51d009e0da138f089ddabda2ca337da3425de))

### Features

- **atomic:** allowed customization of instant results aria-label ([#2340](https://github.com/coveo/ui-kit/issues/2340)) ([b0742fa](https://github.com/coveo/ui-kit/commit/b0742fafbe63ed88ba403a2ca8a77b8d7ffd683b))

## [1.97.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.97.0...@coveo/atomic@1.97.1) (2022-08-15)

### Bug Fixes

- **atomic:** made search box suggestions usable on iOS VoiceOver ([#2338](https://github.com/coveo/ui-kit/issues/2338)) ([d191a7a](https://github.com/coveo/ui-kit/commit/d191a7ad0e3204e00c1825d10672798339c6a17b))

# [1.97.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.96.1...@coveo/atomic@1.97.0) (2022-08-15)

### Features

- **atomic:** add insight layout ([#2318](https://github.com/coveo/ui-kit/issues/2318)) ([cc2f579](https://github.com/coveo/ui-kit/commit/cc2f5797d66b54253524908ec10c3456b2bd5948))

## [1.96.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.96.0...@coveo/atomic@1.96.1) (2022-08-15)

**Note:** Version bump only for package @coveo/atomic

# [1.96.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.95.0...@coveo/atomic@1.96.0) (2022-08-15)

### Bug Fixes

- **atomic:** a few segmented scrollable glitches ([#2323](https://github.com/coveo/ui-kit/issues/2323)) ([242f460](https://github.com/coveo/ui-kit/commit/242f46068784116abe5700f601ac3f875fdd96db))
- **atomic:** add force update to atomic-icon ([#2307](https://github.com/coveo/ui-kit/issues/2307)) ([6ea9ff5](https://github.com/coveo/ui-kit/commit/6ea9ff5e581b3b27bd94f7bed488b240ceee5eba))
- **atomic:** align search button in insight search box ([#2329](https://github.com/coveo/ui-kit/issues/2329)) ([d52bb5e](https://github.com/coveo/ui-kit/commit/d52bb5e6ecdffcc85daf26fbe559ac44b1aca995))
- **atomic:** fix components definition file ([#2309](https://github.com/coveo/ui-kit/issues/2309)) ([a5b96aa](https://github.com/coveo/ui-kit/commit/a5b96aa58716d5b0c55ffb4cf93dd3cb031ed095))
- **atomic:** improved atomic-aria-live for simultaneous messages ([#2326](https://github.com/coveo/ui-kit/issues/2326)) ([0ab6ea5](https://github.com/coveo/ui-kit/commit/0ab6ea562dec6a7e8a64523696de4ae9b541c8bb))
- **atomic:** initializeBindings fix + small segmented facet improvements ([#2315](https://github.com/coveo/ui-kit/issues/2315)) ([c5037d9](https://github.com/coveo/ui-kit/commit/c5037d9e5d90b72f7700a6a4f779f0ec632d9c87))
- **atomic:** insight panel - remove unnecessary scrollbars ([#2311](https://github.com/coveo/ui-kit/issues/2311)) ([95f5dec](https://github.com/coveo/ui-kit/commit/95f5dec756caf15d15206897ac927bfa287b64bd))
- **atomic:** introduce forceUpdate to InitializeBindings decorator ([#2298](https://github.com/coveo/ui-kit/issues/2298)) ([05de74f](https://github.com/coveo/ui-kit/commit/05de74f8a9eb3ca4398041e8b2fe646ea699f26f))
- **atomic:** re-render folded results properly by adding context to key ([#2304](https://github.com/coveo/ui-kit/issues/2304)) ([0603209](https://github.com/coveo/ui-kit/commit/0603209592497d0dd72befb05345896fb8b2d8b9))
- **atomic:** remove duplicate query suggestions in recent queries component ([#2305](https://github.com/coveo/ui-kit/issues/2305)) ([229acff](https://github.com/coveo/ui-kit/commit/229acffff30d8a7952250c993cff982c39ee2f3e))
- **atomic:** sort order for numeric facets in commerce page ([#2303](https://github.com/coveo/ui-kit/issues/2303)) ([e4e9522](https://github.com/coveo/ui-kit/commit/e4e95224d1a7d25e071f6f6a01b70d2f46c2d4e2))
- **atomic:** use valuesToRender for hasValues (range facets) ([#2328](https://github.com/coveo/ui-kit/issues/2328)) ([94ea815](https://github.com/coveo/ui-kit/commit/94ea8158dcb72ded9ad8a4c0485985420e12fa8b))

### Features

- **atomic,headless:** add atomic-insight-timeframe-facet ([#2292](https://github.com/coveo/ui-kit/issues/2292)) ([e3710f5](https://github.com/coveo/ui-kit/commit/e3710f541e51533687b6de7809ba9b6e187bba75)), closes [#2278](https://github.com/coveo/ui-kit/issues/2278)
- **atomic:** add number badge and view results button to insight ref… ([#2301](https://github.com/coveo/ui-kit/issues/2301)) ([f219477](https://github.com/coveo/ui-kit/commit/f219477788a614bbcbba810362f00e87098694be))
- **atomic:** add pager to insight panel ([#2314](https://github.com/coveo/ui-kit/issues/2314)) ([dd4b90c](https://github.com/coveo/ui-kit/commit/dd4b90c7de62fdba09d6a90e42943cb6e704c370))
- **atomic:** add popperjs for atomic-popover positioning ([#2334](https://github.com/coveo/ui-kit/issues/2334)) ([83ba6a0](https://github.com/coveo/ui-kit/commit/83ba6a0639f8483b547fb827258b494b09679e23))
- **atomic:** implement insight tabs ([#2299](https://github.com/coveo/ui-kit/issues/2299)) ([9aad65a](https://github.com/coveo/ui-kit/commit/9aad65af75ef2f42a45062e61fc3d55dcd70c379))
- **atomic:** make all facet types work with atomic-popover ([#2320](https://github.com/coveo/ui-kit/issues/2320)) ([7d6b845](https://github.com/coveo/ui-kit/commit/7d6b8457a1ee12d19d92a8020a1c6f9c2b769f86))
- **atomic:** new popover facet component ([#2310](https://github.com/coveo/ui-kit/issues/2310)) ([21a211b](https://github.com/coveo/ui-kit/commit/21a211bbb2542ed4855f69cf97ff248e7ec6c5ea))
- **atomic:** remove atomic-insight-breadbox from docs, warn when implementing... ([#2295](https://github.com/coveo/ui-kit/issues/2295)) ([96070d3](https://github.com/coveo/ui-kit/commit/96070d3d1adb98253b2c1de891209c3de2eb7723))

# [1.95.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.94.0...@coveo/atomic@1.95.0) (2022-08-08)

### Bug Fixes

- **atomic,headless:** fix atomic pager size overflow + headless page fraction ([#2289](https://github.com/coveo/ui-kit/issues/2289)) ([a0b01d3](https://github.com/coveo/ui-kit/commit/a0b01d313dd40e1c388ddc5ca711d6a588c007a4))
- **atomic:** added missing parts for search box suggestions ([#2293](https://github.com/coveo/ui-kit/issues/2293)) ([c7669f9](https://github.com/coveo/ui-kit/commit/c7669f9dbe0125931b80144c7c54319dd83dce5f))
- **atomic:** improved accessibility for search box suggestions ([#2286](https://github.com/coveo/ui-kit/issues/2286)) ([ba3fd33](https://github.com/coveo/ui-kit/commit/ba3fd336b398eefdcf35c41be1187eff76b9712c))
- **atomic:** improved search box accessibility for macOS VoiceOver ([#2288](https://github.com/coveo/ui-kit/issues/2288)) ([2837801](https://github.com/coveo/ui-kit/commit/28378017b4e22d9f670bbf03e4c333bc353b6e99))
- **atomic:** updated search box instructions when there's no keyboard ([#2300](https://github.com/coveo/ui-kit/issues/2300)) ([2d5a7d7](https://github.com/coveo/ui-kit/commit/2d5a7d7d7e3b4fe9b9864d3e2d3ccadc1714dc3c))

### Features

- **atomic,headless:** add atomic insight facet component ([#2272](https://github.com/coveo/ui-kit/issues/2272)) ([e1a275e](https://github.com/coveo/ui-kit/commit/e1a275efecc425e27a2922654d71b461ac5ca723)), closes [#2278](https://github.com/coveo/ui-kit/issues/2278)
- **atomic,headless:** add clearFilters option on search box ([#2285](https://github.com/coveo/ui-kit/issues/2285)) ([3300e97](https://github.com/coveo/ui-kit/commit/3300e97f89b7e29c7f01f85514f60c2bb176e4d4))
- **atomic,headless:** add insight numeric facet ([#2290](https://github.com/coveo/ui-kit/issues/2290)) ([195ff75](https://github.com/coveo/ui-kit/commit/195ff75e0e2e2223cc28ffa31fe9a07f930871eb)), closes [#2278](https://github.com/coveo/ui-kit/issues/2278)
- **atomic:** add leaf and node value part for category facet ([#2282](https://github.com/coveo/ui-kit/issues/2282)) ([1301a4a](https://github.com/coveo/ui-kit/commit/1301a4aab7a5a4c9b04fae87dedb52f764b23162))
- **atomic:** keep suggestion active background when navigating in instant result ([#2275](https://github.com/coveo/ui-kit/issues/2275)) ([15032ee](https://github.com/coveo/ui-kit/commit/15032ee287cf17b8bdff130ecc637cacb3c58772))

# [1.94.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.93.2...@coveo/atomic@1.94.0) (2022-08-02)

### Bug Fixes

- **atomic:** change timeout message from error to warning ([#2276](https://github.com/coveo/ui-kit/issues/2276)) ([4a8eecc](https://github.com/coveo/ui-kit/commit/4a8eeccd01dcf76d085277a7d74169c3d99dbdea))

### Features

- **atomic:** add insight refine toggle and insight refine modal ([#2268](https://github.com/coveo/ui-kit/issues/2268)) ([d742a51](https://github.com/coveo/ui-kit/commit/d742a517dcb29d42a9d898a22a448b912f628811))
- **atomic:** scrollable tests ([#2225](https://github.com/coveo/ui-kit/issues/2225)) ([fca12a7](https://github.com/coveo/ui-kit/commit/fca12a7a81582011136546667235b8ad5fc7f1a3))

## [1.93.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.93.1...@coveo/atomic@1.93.2) (2022-08-01)

### Bug Fixes

- **atomic:** ensured aria labels contain innerText ([#2255](https://github.com/coveo/ui-kit/issues/2255)) ([2f641c7](https://github.com/coveo/ui-kit/commit/2f641c70ad780d696c0fcfff90c4266ebdef8a9a))

## [1.93.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.93.0...@coveo/atomic@1.93.1) (2022-08-01)

**Note:** Version bump only for package @coveo/atomic

# [1.93.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.92.0...@coveo/atomic@1.93.0) (2022-07-29)

### Features

- **atomic:** fix scrollable mobile view overscrolling ([#2264](https://github.com/coveo/ui-kit/issues/2264)) ([d5632a4](https://github.com/coveo/ui-kit/commit/d5632a4bcea73fde715971a82c739eca5612ece6))

# [1.92.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.91.0...@coveo/atomic@1.92.0) (2022-07-29)

### Features

- **atomic:** add edit and history buttons to insight ([#2258](https://github.com/coveo/ui-kit/issues/2258)) ([bc0b928](https://github.com/coveo/ui-kit/commit/bc0b92865b3c25598de50cfc22eccb52a75568a3))

# [1.91.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.90.2...@coveo/atomic@1.91.0) (2022-07-28)

### Features

- **atomic,headless:** add result list and result template to insight ([#2197](https://github.com/coveo/ui-kit/issues/2197)) ([767b242](https://github.com/coveo/ui-kit/commit/767b24200e8fc43b64fb85075a97b574de5bc9ba))

## [1.90.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.90.1...@coveo/atomic@1.90.2) (2022-07-28)

### Bug Fixes

- **atomic:** pass rendering function down to instant result atomic-re… ([#2257](https://github.com/coveo/ui-kit/issues/2257)) ([03336d6](https://github.com/coveo/ui-kit/commit/03336d6d2fc07561aa8dc88e2e2b6c99228d9315))
- **atomic:** result link default slot should not create a warning ([#2246](https://github.com/coveo/ui-kit/issues/2246)) ([3a7c133](https://github.com/coveo/ui-kit/commit/3a7c133f856e11651f58dc82eb1301a3681d425a))

## [1.90.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.90.0...@coveo/atomic@1.90.1) (2022-07-27)

**Note:** Version bump only for package @coveo/atomic

# [1.90.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.89.2...@coveo/atomic@1.90.0) (2022-07-27)

### Features

- **headless:** Refactor core and insight controllers ([#2215](https://github.com/coveo/ui-kit/issues/2215)) ([25fb657](https://github.com/coveo/ui-kit/commit/25fb657e43c725beb83a48a9e5fc8393a649c051))

## [1.89.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.89.1...@coveo/atomic@1.89.2) (2022-07-26)

### Bug Fixes

- **atomic:** added accessible group for results per page options ([#2245](https://github.com/coveo/ui-kit/issues/2245)) ([a08b855](https://github.com/coveo/ui-kit/commit/a08b85545fcdb30a98575bb1e381d6ad057a0f4b))
- **atomic:** focus first new value in facets when pressing show more ([#2250](https://github.com/coveo/ui-kit/issues/2250)) ([90f68d1](https://github.com/coveo/ui-kit/commit/90f68d1634014630545168b7a03f10b826f7dd90))

## [1.89.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.89.0...@coveo/atomic@1.89.1) (2022-07-26)

### Bug Fixes

- **atomic:** use custom "closest" method for initializeBindings, resultContext ([#2242](https://github.com/coveo/ui-kit/issues/2242)) ([d5194a0](https://github.com/coveo/ui-kit/commit/d5194a0e622cc15e7a63ef74c5fe2656054bd76e))

# [1.89.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.88.2...@coveo/atomic@1.89.0) (2022-07-25)

### Bug Fixes

- **atomic:** improved aria label for breadcrumbs ([#2243](https://github.com/coveo/ui-kit/issues/2243)) ([3073425](https://github.com/coveo/ui-kit/commit/3073425a06d0e74bf4a0a9ce413141018cd097a5))

### Features

- **atomic:** added "-selected" parts for link and box facet values ([#2236](https://github.com/coveo/ui-kit/issues/2236)) ([79f51b4](https://github.com/coveo/ui-kit/commit/79f51b49a6897d6f9cc22da196747c9b83f70cec))

## [1.88.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.88.1...@coveo/atomic@1.88.2) (2022-07-25)

**Note:** Version bump only for package @coveo/atomic

## [1.88.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.88.0...@coveo/atomic@1.88.1) (2022-07-25)

**Note:** Version bump only for package @coveo/atomic

# [1.88.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.87.2...@coveo/atomic@1.88.0) (2022-07-25)

### Features

- **atomic:** added -checked part to checkbox facets ([#2232](https://github.com/coveo/ui-kit/issues/2232)) ([95689d2](https://github.com/coveo/ui-kit/commit/95689d22e83c1c4dfc6816bad3028245ba63910a))

## [1.87.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.87.1...@coveo/atomic@1.87.2) (2022-07-22)

**Note:** Version bump only for package @coveo/atomic

## [1.87.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.87.0...@coveo/atomic@1.87.1) (2022-07-21)

**Note:** Version bump only for package @coveo/atomic

# [1.87.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.86.2...@coveo/atomic@1.87.0) (2022-07-21)

### Bug Fixes

- **atomic:** prevent search box "enter" from submitting twice ([#2228](https://github.com/coveo/ui-kit/issues/2228)) ([161a9c3](https://github.com/coveo/ui-kit/commit/161a9c3636048fcaefede877a584e80b757cd04d))

### Features

- **atomic:** add parts to breadbox & sort dropdown elements ([#2229](https://github.com/coveo/ui-kit/issues/2229)) ([f253a73](https://github.com/coveo/ui-kit/commit/f253a73c6fc4d546b178174604e3e711246134a5))
- **atomic:** loading animation for segmented facets ([#2216](https://github.com/coveo/ui-kit/issues/2216)) ([07b612d](https://github.com/coveo/ui-kit/commit/07b612dfe386aef97924eae3677e24b86174e6f8))
- **atomic:** segmented facet tests ([#2223](https://github.com/coveo/ui-kit/issues/2223)) ([042793e](https://github.com/coveo/ui-kit/commit/042793e9320a8e45a997e73cf2efc21d22063a46))

## [1.86.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.86.1...@coveo/atomic@1.86.2) (2022-07-15)

### Bug Fixes

- **headless:** clear analytics cookie as soon as analytics are disabled ([#2218](https://github.com/coveo/ui-kit/issues/2218)) ([637f832](https://github.com/coveo/ui-kit/commit/637f8323276ea40ce53d4b433e39271025562dad))

## [1.86.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.86.0...@coveo/atomic@1.86.1) (2022-07-15)

**Note:** Version bump only for package @coveo/atomic

# [1.86.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.85.0...@coveo/atomic@1.86.0) (2022-07-14)

### Features

- **atomic:** fix bug where arrows appear when field is invalid ([#2211](https://github.com/coveo/ui-kit/issues/2211)) ([34edac9](https://github.com/coveo/ui-kit/commit/34edac9b48c9015a59ef30a3a02db59cc1130fa7))

# [1.85.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.84.1...@coveo/atomic@1.85.0) (2022-07-14)

### Features

- **atomic:** first atomic segmented filter test ([#2208](https://github.com/coveo/ui-kit/issues/2208)) ([a9bcb19](https://github.com/coveo/ui-kit/commit/a9bcb19372646fd1d6fb608c72aa0faf46a158da))

## [1.84.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.84.0...@coveo/atomic@1.84.1) (2022-07-14)

**Note:** Version bump only for package @coveo/atomic

# [1.84.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.83.0...@coveo/atomic@1.84.0) (2022-07-14)

### Features

- **atomic-react:** add support for result list table ([#2207](https://github.com/coveo/ui-kit/issues/2207)) ([73f9376](https://github.com/coveo/ui-kit/commit/73f93766c1972727218516a61b18dbb37e37f86c))

# [1.83.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.82.6...@coveo/atomic@1.83.0) (2022-07-13)

### Features

- **headless:** clearAllBreadcrumbs only affects regular facets ([#2203](https://github.com/coveo/ui-kit/issues/2203)) ([7fdb44a](https://github.com/coveo/ui-kit/commit/7fdb44a0189cd60068442bf3ebf7cb5f512ccd6f))

## [1.82.6](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.82.5...@coveo/atomic@1.82.6) (2022-07-12)

**Note:** Version bump only for package @coveo/atomic

## [1.82.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.82.4...@coveo/atomic@1.82.5) (2022-07-11)

**Note:** Version bump only for package @coveo/atomic

## [1.82.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.82.3...@coveo/atomic@1.82.4) (2022-07-11)

### Bug Fixes

- **atomic,headless:** clear standalone search box state when redirecting ([#2195](https://github.com/coveo/ui-kit/issues/2195)) ([2a19960](https://github.com/coveo/ui-kit/commit/2a199600e9d177f4e9eaa63a41a73205ede25e6e))

## [1.82.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.82.2...@coveo/atomic@1.82.3) (2022-07-08)

**Note:** Version bump only for package @coveo/atomic

## [1.82.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.82.1...@coveo/atomic@1.82.2) (2022-07-08)

**Note:** Version bump only for package @coveo/atomic

## [1.82.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.82.0...@coveo/atomic@1.82.1) (2022-07-08)

**Note:** Version bump only for package @coveo/atomic

# [1.82.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.81.0...@coveo/atomic@1.82.0) (2022-07-07)

### Features

- **atomic,headless:** add search box to insights ([#2188](https://github.com/coveo/ui-kit/issues/2188)) ([d0465f6](https://github.com/coveo/ui-kit/commit/d0465f6a8fff4028f70485d4e0349840a34b6ed7))
- **atomic:** hide arrow buttons ([#2175](https://github.com/coveo/ui-kit/issues/2175)) ([742e8dc](https://github.com/coveo/ui-kit/commit/742e8dcc1eceebffa590ca5ca30b1d1fe0f21ec4)), closes [#2179](https://github.com/coveo/ui-kit/issues/2179) [#2189](https://github.com/coveo/ui-kit/issues/2189)

# [1.81.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.80.1...@coveo/atomic@1.81.0) (2022-07-07)

### Bug Fixes

- **atomic:** improve style of instant components in commerce example … ([#2193](https://github.com/coveo/ui-kit/issues/2193)) ([0f0945d](https://github.com/coveo/ui-kit/commit/0f0945d2c45300cb411b8a0d20c42729ae1046e2))

### Features

- npm workspace migration ([#2180](https://github.com/coveo/ui-kit/issues/2180)) ([f3b6997](https://github.com/coveo/ui-kit/commit/f3b69977675837dbed5ebe1eb3cb7fb2c98305ea))

## [1.80.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.80.0...@coveo/atomic@1.80.1) (2022-07-06)

**Note:** Version bump only for package @coveo/atomic

# [1.80.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.79.1...@coveo/atomic@1.80.0) (2022-07-06)

### Features

- **headless:** Add analytics actions to insight-search ([#2147](https://github.com/coveo/ui-kit/issues/2147)) ([e5c72ad](https://github.com/coveo/ui-kit/commit/e5c72ad5c2073dd7ebeb3afc087246735c99a4e2))

## [1.79.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.79.0...@coveo/atomic@1.79.1) (2022-07-05)

### Bug Fixes

- **atomic:** add explicit types for different types of store ([#2190](https://github.com/coveo/ui-kit/issues/2190)) ([16afb1e](https://github.com/coveo/ui-kit/commit/16afb1ea91a4b97ca5a34585b342dc6208dc9ed0))

# [1.79.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.78.7...@coveo/atomic@1.79.0) (2022-07-05)

### Features

- **atomic:** initial work on atomic-insight-interface ([#2183](https://github.com/coveo/ui-kit/issues/2183)) ([6b45ae9](https://github.com/coveo/ui-kit/commit/6b45ae9aaa06aca7abc66d90082ed0f533be5454))

## [1.78.7](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.78.6...@coveo/atomic@1.78.7) (2022-07-05)

### Bug Fixes

- **atomic:** revert aliases ([#2187](https://github.com/coveo/ui-kit/issues/2187)) ([702946a](https://github.com/coveo/ui-kit/commit/702946ae3de6f52370ab15bcee50d18e3f5b8fc2))

## [1.78.6](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.78.5...@coveo/atomic@1.78.6) (2022-07-04)

### Bug Fixes

- **atomic:** add insight and case assist to headless files ([#2185](https://github.com/coveo/ui-kit/issues/2185)) ([6d85aca](https://github.com/coveo/ui-kit/commit/6d85acab276cbf845ab947d555cbe162bbb6c5c1))
- **atomic:** amoreau was being selected & searched in tests ([#2184](https://github.com/coveo/ui-kit/issues/2184)) ([c9be5be](https://github.com/coveo/ui-kit/commit/c9be5be28ca3753e8b4c662a3977fb721a3fb636))

## [1.78.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.78.4...@coveo/atomic@1.78.5) (2022-06-30)

**Note:** Version bump only for package @coveo/atomic

## [1.78.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.78.3...@coveo/atomic@1.78.4) (2022-06-30)

### Bug Fixes

- **atomic:** dedup recent queries keys ([#2158](https://github.com/coveo/ui-kit/issues/2158)) ([b354204](https://github.com/coveo/ui-kit/commit/b354204c27679684e9267192ec01feb4350c5e7e))

## [1.78.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.78.2...@coveo/atomic@1.78.3) (2022-06-30)

**Note:** Version bump only for package @coveo/atomic

## [1.78.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.78.1...@coveo/atomic@1.78.2) (2022-06-29)

**Note:** Version bump only for package @coveo/atomic

## [1.78.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.78.0...@coveo/atomic@1.78.1) (2022-06-29)

**Note:** Version bump only for package @coveo/atomic

# [1.78.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.77.2...@coveo/atomic@1.78.0) (2022-06-28)

### Features

- **atomic:** add functionality arrow button scroll ([#2130](https://github.com/coveo/ui-kit/issues/2130)) ([9b1b77b](https://github.com/coveo/ui-kit/commit/9b1b77be3bc17a8788acf272b3876f329ab4ecd7))

## [1.77.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.77.1...@coveo/atomic@1.77.2) (2022-06-28)

### Bug Fixes

- **atomic:** encode colon for i18n namespace feature ([#2125](https://github.com/coveo/ui-kit/issues/2125)) ([2ac53be](https://github.com/coveo/ui-kit/commit/2ac53bedffc329c045ebb4d714050f7136a0e22e))
- make lockfiles part of the PR generated files ([#2167](https://github.com/coveo/ui-kit/issues/2167)) ([0b1d12a](https://github.com/coveo/ui-kit/commit/0b1d12a5f47879583ace719f0ebf03f0490499a5))

## [1.77.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.77.0...@coveo/atomic@1.77.1) (2022-06-27)

### Bug Fixes

- **atomic:** improved aria label for rating facet values ([#2166](https://github.com/coveo/ui-kit/issues/2166)) ([6b2c386](https://github.com/coveo/ui-kit/commit/6b2c386183c597a95150775e231daae8f5595550))

# [1.77.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.76.2...@coveo/atomic@1.77.0) (2022-06-27)

### Bug Fixes

- **atomic:** improved focus style of outline buttons ([#2153](https://github.com/coveo/ui-kit/issues/2153)) ([21d249c](https://github.com/coveo/ui-kit/commit/21d249c2d0866b8604eb4381e0766b44275d4489))
- **atomic:** improved search box aria label ([#2164](https://github.com/coveo/ui-kit/issues/2164)) ([64a3d0f](https://github.com/coveo/ui-kit/commit/64a3d0fc6573aaf63516c27aa47b44ced156fe89))
- **atomic:** missing zh key ([#2154](https://github.com/coveo/ui-kit/issues/2154)) ([81438b9](https://github.com/coveo/ui-kit/commit/81438b9c723252d1960e7695c4b3d4d41e8010ca))
- **atomic:** moved numeric facet input placeholders above their inputs ([#2155](https://github.com/coveo/ui-kit/issues/2155)) ([017fd23](https://github.com/coveo/ui-kit/commit/017fd23d4d155b5e88a98d17db5e58571b953a6d))

### Features

- **atomic:** additional control over outgoing i18n locales requests ([#2145](https://github.com/coveo/ui-kit/issues/2145)) ([b180cca](https://github.com/coveo/ui-kit/commit/b180cca801262d7589b41e32d814a9a4431f2da5))

## [1.76.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.76.1...@coveo/atomic@1.76.2) (2022-06-24)

### Bug Fixes

- **atomic:** fix arrow navigation on input ([#2152](https://github.com/coveo/ui-kit/issues/2152)) ([54efce7](https://github.com/coveo/ui-kit/commit/54efce7ff2a6f672fcfb437908087ace3489b3d1))
- **atomic:** improve click interaction in instant result ([#2129](https://github.com/coveo/ui-kit/issues/2129)) ([f7df573](https://github.com/coveo/ui-kit/commit/f7df57332f90941aee2be85224c6d1dd79c01a70))

## [1.76.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.76.0...@coveo/atomic@1.76.1) (2022-06-23)

### Bug Fixes

- **atomic:** actually include fieldsToInclude in search from interface ([#2149](https://github.com/coveo/ui-kit/issues/2149)) ([1675f33](https://github.com/coveo/ui-kit/commit/1675f33bb35b8ba56f433a23ccb6784446ab1eec))
- **atomic:** changed focus style of primary buttons ([#2143](https://github.com/coveo/ui-kit/issues/2143)) ([60bdf73](https://github.com/coveo/ui-kit/commit/60bdf73ceb2682102fb9e39f192b9fade838523e))
- **atomic:** improved aria labels in facets ([#2144](https://github.com/coveo/ui-kit/issues/2144)) ([9f2a51b](https://github.com/coveo/ui-kit/commit/9f2a51baf725ccaf288e8b912af2d4aa480878ea))

# [1.76.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.75.6...@coveo/atomic@1.76.0) (2022-06-22)

### Bug Fixes

- **atomic:** add region defaults ([#2139](https://github.com/coveo/ui-kit/issues/2139)) ([723e834](https://github.com/coveo/ui-kit/commit/723e834ed65732e09e8c26315fd9c9edacf1db0c))
- **atomic:** hid modals when they were never opened ([#2132](https://github.com/coveo/ui-kit/issues/2132)) ([1801620](https://github.com/coveo/ui-kit/commit/18016201cdcf5d8fdefbff9ac0aec0e6c9e7e41e))
- **atomic:** improved contrast between the stars and their background ([#2123](https://github.com/coveo/ui-kit/issues/2123)) ([4b8dfa0](https://github.com/coveo/ui-kit/commit/4b8dfa049934e229efeb7418f5e3919d8fe2db25))
- **atomic:** make isCollapsed prop's value consistent ([#2138](https://github.com/coveo/ui-kit/issues/2138)) ([1dd0970](https://github.com/coveo/ui-kit/commit/1dd0970b3d43690ab5759e612397a2c6b655824f))
- **atomic:** prevented additional refine modals being created when one already exists ([#2135](https://github.com/coveo/ui-kit/issues/2135)) ([c51fe4a](https://github.com/coveo/ui-kit/commit/c51fe4a29cb83d33780632dafa59c84fd31b5c79))

### Features

- **atomic:** add segmented scrollable component basic structure ([#2100](https://github.com/coveo/ui-kit/issues/2100)) ([7bb2d1c](https://github.com/coveo/ui-kit/commit/7bb2d1c17e60d4fd924f04b4b319fca3b62e3d8a))
- **atomic:** allowed the page to be resized down to 320px ([#2136](https://github.com/coveo/ui-kit/issues/2136)) ([7461c43](https://github.com/coveo/ui-kit/commit/7461c43053ea24a5ee8ec2aec734c8fe435c4f69))
- **atomic:** disableSearch prop for search box ([#2126](https://github.com/coveo/ui-kit/issues/2126)) ([a3d2c64](https://github.com/coveo/ui-kit/commit/a3d2c645ea904bf27254ce4eac4f63f4e8318de9))

## [1.75.6](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.75.5...@coveo/atomic@1.75.6) (2022-06-21)

**Note:** Version bump only for package @coveo/atomic

## [1.75.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.75.4...@coveo/atomic@1.75.5) (2022-06-21)

**Note:** Version bump only for package @coveo/atomic

## [1.75.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.75.3...@coveo/atomic@1.75.4) (2022-06-20)

**Note:** Version bump only for package @coveo/atomic

## [1.75.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.75.2...@coveo/atomic@1.75.3) (2022-06-20)

**Note:** Version bump only for package @coveo/atomic

## [1.75.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.75.1...@coveo/atomic@1.75.2) (2022-06-20)

### Bug Fixes

- **atomic:** fixed modal focus with VoiceOver on iOS ([#2112](https://github.com/coveo/ui-kit/issues/2112)) ([13aecc8](https://github.com/coveo/ui-kit/commit/13aecc85653ad3664a2c63c488acd1095ef89919))

## [1.75.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.75.0...@coveo/atomic@1.75.1) (2022-06-20)

**Note:** Version bump only for package @coveo/atomic

# [1.75.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.74.3...@coveo/atomic@1.75.0) (2022-06-20)

### Features

- **atomic:** warn user when instant results component is implemented… ([#2104](https://github.com/coveo/ui-kit/issues/2104)) ([81e94f4](https://github.com/coveo/ui-kit/commit/81e94f4def885b80846c6544d7df23f2ad3e962b))

## [1.74.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.74.2...@coveo/atomic@1.74.3) (2022-06-17)

**Note:** Version bump only for package @coveo/atomic

## [1.74.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.74.1...@coveo/atomic@1.74.2) (2022-06-17)

**Note:** Version bump only for package @coveo/atomic

## [1.74.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.74.0...@coveo/atomic@1.74.1) (2022-06-17)

### Bug Fixes

- **atomic-react:** allow atomic-react to use synthetic events in result templates ([#2091](https://github.com/coveo/ui-kit/issues/2091)) ([8cb7fdb](https://github.com/coveo/ui-kit/commit/8cb7fdbb1970a94d5b61a2697f8eb0d7a11bcc50))
- **atomic:** only loads focus-visible polyfill on unsupported browsers ([#2107](https://github.com/coveo/ui-kit/issues/2107)) ([b5f4400](https://github.com/coveo/ui-kit/commit/b5f44000899d15637d8127da2e517f535efd2b6c))
- **atomic:** various locale fixes ([#2093](https://github.com/coveo/ui-kit/issues/2093)) ([388d809](https://github.com/coveo/ui-kit/commit/388d80955fbff71f21b4631e02329cde9ffa719b))

# [1.74.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.73.0...@coveo/atomic@1.74.0) (2022-06-16)

### Bug Fixes

- **atomic:** hide instant results on mobile on page resize ([#2105](https://github.com/coveo/ui-kit/issues/2105)) ([94c4719](https://github.com/coveo/ui-kit/commit/94c471971f3ecbf1719cc2f31f1c5530b2ecdca5))

### Features

- **atomic:** release instant results and add react and angular support ([#2079](https://github.com/coveo/ui-kit/issues/2079)) ([06f715f](https://github.com/coveo/ui-kit/commit/06f715fc56c7063043ead5a40baa9278709f62ae))

# [1.73.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.72.0...@coveo/atomic@1.73.0) (2022-06-16)

### Features

- **atomic:** allow user to configure number of results in instant re… ([#2095](https://github.com/coveo/ui-kit/issues/2095)) ([e709c91](https://github.com/coveo/ui-kit/commit/e709c91745dc3d85d95d579f4624415a329d9cd3))
- **atomic:** Hide label when not defined and when the page is in error state ([#2077](https://github.com/coveo/ui-kit/issues/2077)) ([aafc226](https://github.com/coveo/ui-kit/commit/aafc226716950820d936045a6e95d68656c42293))

# [1.72.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.70.1...@coveo/atomic@1.72.0) (2022-06-15)

### Bug Fixes

- **atomic:** focused on correct printable uri part when expanded ([#2081](https://github.com/coveo/ui-kit/issues/2081)) ([6e81388](https://github.com/coveo/ui-kit/commit/6e813884973abad76e1f07ed480767d46cfaee80))
- **atomic:** focused on first new result when pressing "load more results" ([#2073](https://github.com/coveo/ui-kit/issues/2073)) ([dfdcff8](https://github.com/coveo/ui-kit/commit/dfdcff88e6865889945803da683fbc361b386bfe))
- **atomic:** managed focus for breadbox show more/less ([#2078](https://github.com/coveo/ui-kit/issues/2078)) ([9cd47cb](https://github.com/coveo/ui-kit/commit/9cd47cb4283ca6fc58eb0ce9157c065b2c18a6b3))
- commit package-lock files right when bumping, undo last bump & fix region ([#2074](https://github.com/coveo/ui-kit/issues/2074)) ([28ad872](https://github.com/coveo/ui-kit/commit/28ad872363d2b84711865cda0c6d61bba7354927))

### Features

- **atomic,headless:** add support for allowed values for specific facets ([#2075](https://github.com/coveo/ui-kit/issues/2075)) ([5ad9bf1](https://github.com/coveo/ui-kit/commit/5ad9bf165813d3cc9d882ef8178da74f90260203))
- **atomic:** add default styling to instant results component ([#2063](https://github.com/coveo/ui-kit/issues/2063)) ([58ccb05](https://github.com/coveo/ui-kit/commit/58ccb057aee1d65483a0f50a81e5bbdba6ecba91)), closes [#2059](https://github.com/coveo/ui-kit/issues/2059) [#2056](https://github.com/coveo/ui-kit/issues/2056) [#2062](https://github.com/coveo/ui-kit/issues/2062) [#2044](https://github.com/coveo/ui-kit/issues/2044) [#2053](https://github.com/coveo/ui-kit/issues/2053) [#2051](https://github.com/coveo/ui-kit/issues/2051)
- **atomic:** add show all button to instant results ([#2072](https://github.com/coveo/ui-kit/issues/2072)) ([1fd2570](https://github.com/coveo/ui-kit/commit/1fd25709fdb9c7ff46179b16b6160e44b6d2b6ba))
- **atomic:** analytics fix: allow to click on item inside suggestion popover ([#2066](https://github.com/coveo/ui-kit/issues/2066)) ([dac80bd](https://github.com/coveo/ui-kit/commit/dac80bd61b217ce09908d62a2e8a33e200968e85))
- **atomic:** handle fields to include in instant results ([#2083](https://github.com/coveo/ui-kit/issues/2083)) ([243619a](https://github.com/coveo/ui-kit/commit/243619aa5fa2fe89a2b11d4d0230508af2aa70ab))
- **atomic:** single select and hide breadcrumbs for segmented facets ([#2068](https://github.com/coveo/ui-kit/issues/2068)) ([01a104d](https://github.com/coveo/ui-kit/commit/01a104de8ab2523d212901017c428cca40e85161))

# [1.71.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.70.1...@coveo/atomic@1.71.0) (2022-06-13)

### Bug Fixes

- commit package-lock files right when bumping, undo last bump & fix region ([#2074](https://github.com/coveo/ui-kit/issues/2074)) ([28ad872](https://github.com/coveo/ui-kit/commit/28ad872363d2b84711865cda0c6d61bba7354927))

### Features

- **atomic,headless:** add support for allowed values for specific facets ([#2075](https://github.com/coveo/ui-kit/issues/2075)) ([5ad9bf1](https://github.com/coveo/ui-kit/commit/5ad9bf165813d3cc9d882ef8178da74f90260203))
- **atomic:** add default styling to instant results component ([#2063](https://github.com/coveo/ui-kit/issues/2063)) ([58ccb05](https://github.com/coveo/ui-kit/commit/58ccb057aee1d65483a0f50a81e5bbdba6ecba91)), closes [#2059](https://github.com/coveo/ui-kit/issues/2059) [#2056](https://github.com/coveo/ui-kit/issues/2056) [#2062](https://github.com/coveo/ui-kit/issues/2062) [#2044](https://github.com/coveo/ui-kit/issues/2044) [#2053](https://github.com/coveo/ui-kit/issues/2053) [#2051](https://github.com/coveo/ui-kit/issues/2051)
- **atomic:** add show all button to instant results ([#2072](https://github.com/coveo/ui-kit/issues/2072)) ([1fd2570](https://github.com/coveo/ui-kit/commit/1fd25709fdb9c7ff46179b16b6160e44b6d2b6ba))
- **atomic:** single select and hide breadcrumbs for segmented facets ([#2068](https://github.com/coveo/ui-kit/issues/2068)) ([01a104d](https://github.com/coveo/ui-kit/commit/01a104de8ab2523d212901017c428cca40e85161))

## [1.70.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.70.0...@coveo/atomic@1.70.1) (2022-06-09)

**Note:** Version bump only for package @coveo/atomic

# [1.70.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.69.0...@coveo/atomic@1.70.0) (2022-06-09)

### Bug Fixes

- **atomic:** add max width to status icons (no results & query error) ([#2070](https://github.com/coveo/ui-kit/issues/2070)) ([620d127](https://github.com/coveo/ui-kit/commit/620d12733ff61b3484d5e835c890e6934d66e487))

### Features

- **atomic:** add result templates to instant results ([#2061](https://github.com/coveo/ui-kit/issues/2061)) ([968acd2](https://github.com/coveo/ui-kit/commit/968acd27dd5e25435a41208d88294166e4117aed))
- **atomic:** extract result list interface ([#2064](https://github.com/coveo/ui-kit/issues/2064)) ([4e0054d](https://github.com/coveo/ui-kit/commit/4e0054d4229fe594b8ab44954cf6941cf3745336))

# [1.69.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.68.1...@coveo/atomic@1.69.0) (2022-06-08)

### Bug Fixes

- **atomic:** fix issue with changing panels while results load ([#2060](https://github.com/coveo/ui-kit/issues/2060)) ([d10a8e9](https://github.com/coveo/ui-kit/commit/d10a8e90d170bc23dda19b3dd59aa9bf70f61a70))

### Features

- **atomic,headless:** added custom default value for search parameters' numberOfResults ([#2058](https://github.com/coveo/ui-kit/issues/2058)) ([fd419a1](https://github.com/coveo/ui-kit/commit/fd419a1ae7d4606bd6772b231097f8ff85da18d7))

## [1.68.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.68.0...@coveo/atomic@1.68.1) (2022-06-08)

### Bug Fixes

- **headless:** triggered notify-trigger subscriber when notifications are removed ([#2055](https://github.com/coveo/ui-kit/issues/2055)) ([8061479](https://github.com/coveo/ui-kit/commit/80614791c447451707bef8f52d78e9fb5de7c37e))

# [1.68.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.67.1...@coveo/atomic@1.68.0) (2022-06-07)

### Bug Fixes

- **headless:** fix invalid number of results for recommendations ([#2052](https://github.com/coveo/ui-kit/issues/2052)) ([b46e50e](https://github.com/coveo/ui-kit/commit/b46e50e2e12d2e2db2cd4e4bec10efdcae7d3111))
- **locales:** change keys of locales ([#2059](https://github.com/coveo/ui-kit/issues/2059)) ([92e3f01](https://github.com/coveo/ui-kit/commit/92e3f01010e29885cb38649a27f3ed8912a0a62e))

### Features

- **atomic:** hide facets on "no results" & "error" status (search layout) ([#2053](https://github.com/coveo/ui-kit/issues/2053)) ([5d75cd2](https://github.com/coveo/ui-kit/commit/5d75cd2e6f73777b44dda0e20a5c01b001315e8b))
- **atomic:** Implement keyboard navigation between panels in search box suggestions ([#2048](https://github.com/coveo/ui-kit/issues/2048)) ([82f6bc7](https://github.com/coveo/ui-kit/commit/82f6bc7400d2d3f0bb0b9e3709fcae832911d768))
- **atomic:** truncate segmented facets values ([#2044](https://github.com/coveo/ui-kit/issues/2044)) ([9165d6c](https://github.com/coveo/ui-kit/commit/9165d6c23b9293ae4d05d839390efd51a7312614))

## [1.67.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.67.0...@coveo/atomic@1.67.1) (2022-06-06)

### Bug Fixes

- **atomic:** made facet values focus when pressing show more/show less ([#2043](https://github.com/coveo/ui-kit/issues/2043)) ([1e77f3e](https://github.com/coveo/ui-kit/commit/1e77f3e8bbd23c97f240e11685fcabb5029bb50d))

# [1.67.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.66.1...@coveo/atomic@1.67.0) (2022-06-06)

### Features

- **headless:** add insight "get interface" action ([#2036](https://github.com/coveo/ui-kit/issues/2036)) ([942dfe8](https://github.com/coveo/ui-kit/commit/942dfe8d72de29ad4b2ac619dc2f9704148325d3))

## [1.66.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.66.0...@coveo/atomic@1.66.1) (2022-06-03)

### Bug Fixes

- **atomic:** add getAnimations() check ([#2040](https://github.com/coveo/ui-kit/issues/2040)) ([47161a3](https://github.com/coveo/ui-kit/commit/47161a3ec2ef14b9c454a04bad6abbdd21f0ef0d))

# [1.66.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.65.0...@coveo/atomic@1.66.0) (2022-06-02)

### Features

- **atomic:** change dayjs language when i18n language changes ([#2033](https://github.com/coveo/ui-kit/issues/2033)) ([f6093cd](https://github.com/coveo/ui-kit/commit/f6093cd9f575a26c821b7bf2698bdcf429871c12))

# [1.65.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.64.0...@coveo/atomic@1.65.0) (2022-06-01)

### Bug Fixes

- **atomic,headless:** fix schema definition for foldedResultList controller ([#2038](https://github.com/coveo/ui-kit/issues/2038)) ([a058e11](https://github.com/coveo/ui-kit/commit/a058e1166fb2c5f0e4c219a61937d243053b8ad5))
- **atomic:** better logic for display of input on facet-range ([#2030](https://github.com/coveo/ui-kit/issues/2030)) ([333db70](https://github.com/coveo/ui-kit/commit/333db7086e6bdfc98a567e62ea122f0752e3006c))

### Features

- **atomic:** initial implementation of atomic-search-box-internal-results ([#1999](https://github.com/coveo/ui-kit/issues/1999)) ([00de603](https://github.com/coveo/ui-kit/commit/00de603ca3feab0ab9b49eba9f657cbac0e55127))
- **atomic:** Segmented facets styled partially ([#2031](https://github.com/coveo/ui-kit/issues/2031)) ([92252eb](https://github.com/coveo/ui-kit/commit/92252eb34594b28880d65e88f8983eed11eea1dd))

# [1.64.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.63.2...@coveo/atomic@1.64.0) (2022-05-30)

### Features

- **atomic:** add atomic-result-html component ([#2014](https://github.com/coveo/ui-kit/issues/2014)) ([ce1d9c2](https://github.com/coveo/ui-kit/commit/ce1d9c299b16d736730d9e7731f4bfa9c782a369))

## [1.63.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.63.1...@coveo/atomic@1.63.2) (2022-05-27)

### Bug Fixes

- **atomic:** handle timeframe-facet with no date picker and no timeframe configured ([#2032](https://github.com/coveo/ui-kit/issues/2032)) ([87f3d3f](https://github.com/coveo/ui-kit/commit/87f3d3f76c9b6fdc739bb71584dcbbb5acfa621b))

## [1.63.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.63.0...@coveo/atomic@1.63.1) (2022-05-27)

### Bug Fixes

- **atomic:** added fieldset and legend around facet values ([#2020](https://github.com/coveo/ui-kit/issues/2020)) ([ca25656](https://github.com/coveo/ui-kit/commit/ca25656909205b5fd0e26596d0dfc8ef51114e58))

# [1.63.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.62.2...@coveo/atomic@1.63.0) (2022-05-26)

### Features

- **atomic:** added heading-level prop to facets ([#2025](https://github.com/coveo/ui-kit/issues/2025)) ([660ac63](https://github.com/coveo/ui-kit/commit/660ac637e58db47b0349aa8e36ba797c6e4d017d))

## [1.62.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.62.1...@coveo/atomic@1.62.2) (2022-05-26)

### Bug Fixes

- **atomic:** added aria-label to refine modal close button ([#2019](https://github.com/coveo/ui-kit/issues/2019)) ([d8a90af](https://github.com/coveo/ui-kit/commit/d8a90afea0e3328ce3f7178c799f8e6d1a81bc40))

## [1.62.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.62.0...@coveo/atomic@1.62.1) (2022-05-26)

### Bug Fixes

- **atomic:** sanitize facet value to use them as parts ([#2024](https://github.com/coveo/ui-kit/issues/2024)) ([87259f0](https://github.com/coveo/ui-kit/commit/87259f097c39d26510024750f9714f88ff043066))

# [1.62.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.61.0...@coveo/atomic@1.62.0) (2022-05-25)

### Bug Fixes

- **atomic:** change breakpoints for grid display + nowrap for table ([#2011](https://github.com/coveo/ui-kit/issues/2011)) ([7bfb901](https://github.com/coveo/ui-kit/commit/7bfb901d4f29b9aa4f1084556e69229463db4b04))
- **atomic:** fix bad merge ([#2017](https://github.com/coveo/ui-kit/issues/2017)) ([6916079](https://github.com/coveo/ui-kit/commit/691607912da71d93c5050dfec8f7cb9ecba13881))
- **atomic:** hid breadcrumb icon from screen readers ([#2012](https://github.com/coveo/ui-kit/issues/2012)) ([12486eb](https://github.com/coveo/ui-kit/commit/12486ebe2973b5a6e087b468d183fb4b05dba629))
- **atomic:** improved focus trap detection ([#2015](https://github.com/coveo/ui-kit/issues/2015)) ([5f127a4](https://github.com/coveo/ui-kit/commit/5f127a4759993f0979b11556fddd8b54f0ee2506))
- **atomic:** make atomic-result-link default/unnamed slot render properly ([#1994](https://github.com/coveo/ui-kit/issues/1994)) ([518f673](https://github.com/coveo/ui-kit/commit/518f6730bc217f7bc4fde4c35d2d0c01e85a495c))
- **atomic:** vertical align feedback modal reasons ([#2008](https://github.com/coveo/ui-kit/issues/2008)) ([8f41383](https://github.com/coveo/ui-kit/commit/8f413834fd8d48a27c04e22367bc198b451f53d4))

### Features

- **atomic:** add missing parts for atomic-search-box/atomic-no-results ([#2005](https://github.com/coveo/ui-kit/issues/2005)) ([595b8be](https://github.com/coveo/ui-kit/commit/595b8be51e72811eaf6ecfeb1302b33841da194f))
- **atomic:** Segmented Filter Facet basic structure ([#2007](https://github.com/coveo/ui-kit/issues/2007)) ([5f53de1](https://github.com/coveo/ui-kit/commit/5f53de1da2b1272865881bda2199b2ab33d8d157))

# [1.61.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.60.1...@coveo/atomic@1.61.0) (2022-05-19)

### Bug Fixes

- **atomic:** fix grid columns when image is not large ([#2000](https://github.com/coveo/ui-kit/issues/2000)) ([a73fa8a](https://github.com/coveo/ui-kit/commit/a73fa8a0276a82223792d5a4c13485adfaecff32))
- **atomic:** fix regression on deprecated image prop for result list ([#2001](https://github.com/coveo/ui-kit/issues/2001)) ([c632c69](https://github.com/coveo/ui-kit/commit/c632c69480468b3cef144cd099a95819f69e0336))

### Features

- **atomic:** made result list outline and divider easily customizable ([#1998](https://github.com/coveo/ui-kit/issues/1998)) ([f2c1d1f](https://github.com/coveo/ui-kit/commit/f2c1d1fbfe0ad83b324fbe5567909b419df84ab8))

## [1.60.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.60.0...@coveo/atomic@1.60.1) (2022-05-18)

**Note:** Version bump only for package @coveo/atomic

# [1.60.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.59.1...@coveo/atomic@1.60.0) (2022-05-18)

### Features

- **atomic:** added analytics & highlighting to smart snippet suggestions ([#1990](https://github.com/coveo/ui-kit/issues/1990)) ([7da3924](https://github.com/coveo/ui-kit/commit/7da3924b8effa71dc858f5968f8c161aeda16dd2))

## [1.59.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.59.0...@coveo/atomic@1.59.1) (2022-05-18)

### Bug Fixes

- **atomic:** clone child nodes for inherited templates in children ([#1995](https://github.com/coveo/ui-kit/issues/1995)) ([25097eb](https://github.com/coveo/ui-kit/commit/25097eb7c0181a7da3bbcc9e53da4d1603012610))

# [1.59.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.58.0...@coveo/atomic@1.59.0) (2022-05-17)

### Features

- **atomic:** allow to customise suggestions icons ([#1980](https://github.com/coveo/ui-kit/issues/1980)) ([b5f7a6d](https://github.com/coveo/ui-kit/commit/b5f7a6de0315136551178b7a8fa69c92920a49dc))

# [1.58.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.57.0...@coveo/atomic@1.58.0) (2022-05-16)

### Features

- **atomic:** initial load performance + UX improvements ([#1984](https://github.com/coveo/ui-kit/issues/1984)) ([8f95c38](https://github.com/coveo/ui-kit/commit/8f95c385ef1b834f2befa63d7be2e34b977dac85))

# [1.57.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.56.1...@coveo/atomic@1.57.0) (2022-05-16)

### Bug Fixes

- **atomic:** small issues related to folding ([#1986](https://github.com/coveo/ui-kit/issues/1986)) ([5f8567b](https://github.com/coveo/ui-kit/commit/5f8567bdc99c9ce8336b5f03b8c95aef1ce2adb3))

### Features

- **atomic:** add parts to suggestions ([#1982](https://github.com/coveo/ui-kit/issues/1982)) ([f4d4463](https://github.com/coveo/ui-kit/commit/f4d446344dbf167b61737cda98c6ebc6ea262ee0))

## [1.56.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.56.0...@coveo/atomic@1.56.1) (2022-05-13)

### Bug Fixes

- **atomic:** highlight encoding issue w/ result-text & no-results ([#1987](https://github.com/coveo/ui-kit/issues/1987)) ([4b511be](https://github.com/coveo/ui-kit/commit/4b511be6b1e24ec950c6e112bc005d82a7bec223))

# [1.56.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.55.1...@coveo/atomic@1.56.0) (2022-05-12)

### Features

- **atomic:** Highlights smart snippet and smart snippet suggestion titles ([#1962](https://github.com/coveo/ui-kit/issues/1962)) ([41306f9](https://github.com/coveo/ui-kit/commit/41306f9e3663033c8c3d0be94e4b68555465aa1c))

## [1.55.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.55.0...@coveo/atomic@1.55.1) (2022-05-11)

**Note:** Version bump only for package @coveo/atomic

# [1.55.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.54.0...@coveo/atomic@1.55.0) (2022-05-11)

### Features

- **atomic:** network improvements ([#1981](https://github.com/coveo/ui-kit/issues/1981)) ([6490e0d](https://github.com/coveo/ui-kit/commit/6490e0dd0ca16e28e3aa715b87ed2cdeb66047f1))

# [1.54.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.53.1...@coveo/atomic@1.54.0) (2022-05-11)

### Bug Fixes

- **atomic:** added map props to atomic-react and atomic-angular ([#1976](https://github.com/coveo/ui-kit/issues/1976)) ([661faf1](https://github.com/coveo/ui-kit/commit/661faf1ec476d99feec95944a75dacfdcf38038a))

### Features

- **atomic,headless:** add more out of the box analytics configuration for atomic ([#1977](https://github.com/coveo/ui-kit/issues/1977)) ([7dff239](https://github.com/coveo/ui-kit/commit/7dff239d942140ef2f085e7aecbf21f1db039c8c))

## [1.53.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.53.0...@coveo/atomic@1.53.1) (2022-05-10)

**Note:** Version bump only for package @coveo/atomic

# [1.53.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.52.0...@coveo/atomic@1.53.0) (2022-05-10)

### Bug Fixes

- **atomic:** made smart snippet wait for answer to be rendered ([#1971](https://github.com/coveo/ui-kit/issues/1971)) ([02fdf35](https://github.com/coveo/ui-kit/commit/02fdf35692f43d85e58544457e7074c8b66f3d11))
- **atomic:** send correct result to rendering func and assign it at right time ([#1972](https://github.com/coveo/ui-kit/issues/1972)) ([857d62d](https://github.com/coveo/ui-kit/commit/857d62d8ce59ee5a4a0806aa4832f8682fb9157e))

### Features

- **atomic:** improved ripple animation speed ([#1974](https://github.com/coveo/ui-kit/issues/1974)) ([4623e96](https://github.com/coveo/ui-kit/commit/4623e961c73a706894a534606a7a366a30c46bec))

# [1.52.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.51.0...@coveo/atomic@1.52.0) (2022-05-09)

### Bug Fixes

- **atomic:** fixed smart snippet show more/show less issue when rotating screen ([#1963](https://github.com/coveo/ui-kit/issues/1963)) ([30c5fb3](https://github.com/coveo/ui-kit/commit/30c5fb3680150c943e83af621633d2fd1be68b22))
- **atomic:** improved alignment of the "show more"/"show less" smart snippet caret ([#1964](https://github.com/coveo/ui-kit/issues/1964)) ([7ba5fcc](https://github.com/coveo/ui-kit/commit/7ba5fcc79bff5f37b7ff88275ecb9b46e37fb59a))
- **headless,atomic:** added unique id to related question answers ([#1961](https://github.com/coveo/ui-kit/issues/1961)) ([fd1194e](https://github.com/coveo/ui-kit/commit/fd1194ea5346112198d8928e4e3578a498ce4dd2))

### Features

- **atomic:** removed [@internal](https://github.com/internal) flag from atomic-smart-snippet-suggestions ([#1968](https://github.com/coveo/ui-kit/issues/1968)) ([43713ca](https://github.com/coveo/ui-kit/commit/43713ca0534bba3dc252d22e040f41a6c77e7389))

# [1.51.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.50.1...@coveo/atomic@1.51.0) (2022-05-05)

### Features

- **atomic:** refactored atomic-modal mobile/desktop look to fullscreen true/false prop ([#1955](https://github.com/coveo/ui-kit/issues/1955)) ([737b1fc](https://github.com/coveo/ui-kit/commit/737b1fc5b5aa90ba78005fb054e9cf8cc757e8b9))

## [1.50.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.50.0...@coveo/atomic@1.50.1) (2022-05-04)

### Bug Fixes

- **atomic:** graciously handle prop changes before initialization and log warning ([#1957](https://github.com/coveo/ui-kit/issues/1957)) ([008d22e](https://github.com/coveo/ui-kit/commit/008d22e082c9ce9e0dff6f95cf15a24126a7743b))
- **atomic:** hid atomic-did-you-mean when there's no correction ([#1958](https://github.com/coveo/ui-kit/issues/1958)) ([02f018a](https://github.com/coveo/ui-kit/commit/02f018a8c8cfc591ac30d6b37f1cc310b7b2aaf4))

# [1.50.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.49.0...@coveo/atomic@1.50.0) (2022-05-03)

### Features

- **atomic,headless:** added atomic-smart-snippet-suggestions ([#1954](https://github.com/coveo/ui-kit/issues/1954)) ([8d502ff](https://github.com/coveo/ui-kit/commit/8d502ff3ce7f89d6178c39f7dec42815162f4e87))
- **atomic:** added smart snippet feedback modal ([#1950](https://github.com/coveo/ui-kit/issues/1950)) ([3fd232f](https://github.com/coveo/ui-kit/commit/3fd232f9a72865df528813b49e4808e780d5c3c5))

# [1.49.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.48.1...@coveo/atomic@1.49.0) (2022-04-28)

### Features

- **atomic,headless:** add analytics to the show more/show less button ([#1945](https://github.com/coveo/ui-kit/issues/1945)) ([be9c694](https://github.com/coveo/ui-kit/commit/be9c6940c279014cdffeeebd50723d6de01e979b))
- **atomic:** allow for custom query suggestions + example ([#1949](https://github.com/coveo/ui-kit/issues/1949)) ([cd5c605](https://github.com/coveo/ui-kit/commit/cd5c60539a86ab16a3d0d592526b2af22f9ba20a))
- **atomic:** release folding-related components ([#1952](https://github.com/coveo/ui-kit/issues/1952)) ([7140887](https://github.com/coveo/ui-kit/commit/7140887004c83d810d2e02478b9693dd71c06e6b))

## [1.48.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.48.0...@coveo/atomic@1.48.1) (2022-04-26)

### Bug Fixes

- **atomic:** change default icon for atomic-result-icon & make it full-width ([#1951](https://github.com/coveo/ui-kit/issues/1951)) ([9060461](https://github.com/coveo/ui-kit/commit/9060461857a5d5a2beecdb8364f301c506f03430))

# [1.48.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.47.0...@coveo/atomic@1.48.0) (2022-04-26)

### Features

- **atomic:** make grid result <a> a sibling instead of parent ([#1947](https://github.com/coveo/ui-kit/issues/1947)) ([85df6af](https://github.com/coveo/ui-kit/commit/85df6afff82efb86fee2400af67e42018c6fb092))

# [1.47.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.46.2...@coveo/atomic@1.47.0) (2022-04-25)

### Features

- **atomic:** add "attributes" slot for the atomic-result-link to allow copying attributes ([#1922](https://github.com/coveo/ui-kit/issues/1922)) ([e61c6c6](https://github.com/coveo/ui-kit/commit/e61c6c65bcea2d4eb0eb135fb5c00f76b45b1937))
- **atomic:** add styling and states for children results and loading ([#1939](https://github.com/coveo/ui-kit/issues/1939)) ([687595c](https://github.com/coveo/ui-kit/commit/687595c0d10dcaf368540c60238e17b0725eba1c))

## [1.46.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.46.1...@coveo/atomic@1.46.2) (2022-04-22)

**Note:** Version bump only for package @coveo/atomic

## [1.46.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.46.0...@coveo/atomic@1.46.1) (2022-04-21)

**Note:** Version bump only for package @coveo/atomic

# [1.46.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.45.1...@coveo/atomic@1.46.0) (2022-04-19)

### Features

- **atomic:** add load collection component ([#1921](https://github.com/coveo/ui-kit/issues/1921)) ([1702778](https://github.com/coveo/ui-kit/commit/170277893b829ab03187ee793798273aa2fa5a51))
- **headless,atomic:** added smart snippet source analytics ([#1876](https://github.com/coveo/ui-kit/issues/1876)) ([8e7ec24](https://github.com/coveo/ui-kit/commit/8e7ec2490615b346aac692aa1c970a6d6b536a27))

## [1.45.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.45.0...@coveo/atomic@1.45.1) (2022-04-18)

**Note:** Version bump only for package @coveo/atomic

# [1.45.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.44.2...@coveo/atomic@1.45.0) (2022-04-14)

### Features

- **atomic:** add hrefTemplate prop to atomic-result-link ([#1918](https://github.com/coveo/ui-kit/issues/1918)) ([04f7c0c](https://github.com/coveo/ui-kit/commit/04f7c0cc808c525beaf61367a6dfcd7bf3d0c991))

## [1.44.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.44.1...@coveo/atomic@1.44.2) (2022-04-14)

**Note:** Version bump only for package @coveo/atomic

## [1.44.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.44.0...@coveo/atomic@1.44.1) (2022-04-13)

**Note:** Version bump only for package @coveo/atomic

# [1.44.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.43.1...@coveo/atomic@1.44.0) (2022-04-12)

### Bug Fixes

- **atomic:** make resultContext function generic ([#1905](https://github.com/coveo/ui-kit/issues/1905)) ([f150717](https://github.com/coveo/ui-kit/commit/f150717a63c70373bee0e2326fd230390021cfb8))

### Features

- **atomic:** allow grandchild children to inherit templates from chi… ([#1902](https://github.com/coveo/ui-kit/issues/1902)) ([7a61b5f](https://github.com/coveo/ui-kit/commit/7a61b5f03ffaa3a336682cd7e7cda2b6a85a1e96))

## [1.43.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.43.0...@coveo/atomic@1.43.1) (2022-04-11)

### Bug Fixes

- **atomic:** fix set renderingFunction for atomic-react ([#1910](https://github.com/coveo/ui-kit/issues/1910)) ([c2a6630](https://github.com/coveo/ui-kit/commit/c2a66300f0b37ca9a486a5ae8b9c029420873bcc))

# [1.43.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.42.4...@coveo/atomic@1.43.0) (2022-04-11)

### Bug Fixes

- **atomic:** fix atomic react rendering function ([#1909](https://github.com/coveo/ui-kit/issues/1909)) ([28217bf](https://github.com/coveo/ui-kit/commit/28217bfc4b1dc130592cbc7749ee76c4ce437bce))

### Features

- **atomic:** add default part for color facet values ([#1901](https://github.com/coveo/ui-kit/issues/1901)) ([7335114](https://github.com/coveo/ui-kit/commit/733511487d9271396438e2955c4bdcb43480b354))
- **atomic:** added custom styling to smart snippet answer ([#1887](https://github.com/coveo/ui-kit/issues/1887)) ([3932de3](https://github.com/coveo/ui-kit/commit/3932de3d10b67f539b9aa2d5f7d8a4e1cc08c2b4))

## [1.42.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.42.3...@coveo/atomic@1.42.4) (2022-04-07)

**Note:** Version bump only for package @coveo/atomic

## [1.42.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.42.2...@coveo/atomic@1.42.3) (2022-04-06)

**Note:** Version bump only for package @coveo/atomic

## [1.42.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.42.1...@coveo/atomic@1.42.2) (2022-04-05)

**Note:** Version bump only for package @coveo/atomic

## [1.42.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.42.0...@coveo/atomic@1.42.1) (2022-04-05)

### Bug Fixes

- **atomic:** add refine toggle part & make full width ([#1897](https://github.com/coveo/ui-kit/issues/1897)) ([8c7a799](https://github.com/coveo/ui-kit/commit/8c7a799a654be03d7f6dcf109a752f3022d57b06))

# [1.42.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.41.2...@coveo/atomic@1.42.0) (2022-04-04)

### Bug Fixes

- **atomic:** atomic-result-icon styling typo ([#1893](https://github.com/coveo/ui-kit/issues/1893)) ([f1f4707](https://github.com/coveo/ui-kit/commit/f1f4707685e6072f5e77565eca2e571f25f0f1ed))

### Features

- **atomic:** allow to add children inside atomic-result-children ([#1894](https://github.com/coveo/ui-kit/issues/1894)) ([28d4909](https://github.com/coveo/ui-kit/commit/28d490975231b5d4a6f59375942a9a00092d6675))

## [1.41.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.41.1...@coveo/atomic@1.41.2) (2022-04-01)

**Note:** Version bump only for package @coveo/atomic

## [1.41.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.41.0...@coveo/atomic@1.41.1) (2022-04-01)

**Note:** Version bump only for package @coveo/atomic

# [1.41.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.40.2...@coveo/atomic@1.41.0) (2022-03-31)

### Features

- **atomic:** add breadcrumb-clear part ([#1882](https://github.com/coveo/ui-kit/issues/1882)) ([5106dd6](https://github.com/coveo/ui-kit/commit/5106dd612bfa5d6006ad28261d35a70ee822a4b1))

## [1.40.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.40.1...@coveo/atomic@1.40.2) (2022-03-31)

**Note:** Version bump only for package @coveo/atomic

## [1.40.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.40.0...@coveo/atomic@1.40.1) (2022-03-31)

### Bug Fixes

- **atomic:** query suggestion & recent queries, wrap long query up to 2 lines ([#1881](https://github.com/coveo/ui-kit/issues/1881)) ([aa18a44](https://github.com/coveo/ui-kit/commit/aa18a443d14da6c92fc654f984b83ae3dc8de92d))

# [1.40.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.39.1...@coveo/atomic@1.40.0) (2022-03-31)

### Features

- **atomic:** added table odd and even row parts ([#1877](https://github.com/coveo/ui-kit/issues/1877)) ([c4d6fd4](https://github.com/coveo/ui-kit/commit/c4d6fd48bb80bb801921793e7b97c801832b5ede))
- **atomic:** display count as compact number for facet values box ([#1879](https://github.com/coveo/ui-kit/issues/1879)) ([3f568b0](https://github.com/coveo/ui-kit/commit/3f568b0e26a72c112609b254325bc72a2bc46ec8))

## [1.39.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.39.0...@coveo/atomic@1.39.1) (2022-03-29)

**Note:** Version bump only for package @coveo/atomic

# [1.39.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.38.2...@coveo/atomic@1.39.0) (2022-03-29)

### Features

- **atomic:** add folded results component ([#1853](https://github.com/coveo/ui-kit/issues/1853)) ([4197705](https://github.com/coveo/ui-kit/commit/419770513bc5a773b5a48c8e056431b45dae7c23))

## [1.38.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.38.1...@coveo/atomic@1.38.2) (2022-03-28)

**Note:** Version bump only for package @coveo/atomic

## [1.38.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.38.0...@coveo/atomic@1.38.1) (2022-03-28)

**Note:** Version bump only for package @coveo/atomic

# [1.38.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.37.0...@coveo/atomic@1.38.0) (2022-03-25)

### Features

- **atomic:** added smart snippet expandable answer ([#1841](https://github.com/coveo/ui-kit/issues/1841)) ([d7169d9](https://github.com/coveo/ui-kit/commit/d7169d96abacecbccdcc9accc9199688f44cdd31))

# [1.37.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.36.3...@coveo/atomic@1.37.0) (2022-03-24)

### Features

- **atomic:** added SmartSnippetFeedbackBanner ([#1848](https://github.com/coveo/ui-kit/issues/1848)) ([3d8a44d](https://github.com/coveo/ui-kit/commit/3d8a44d5d9f95306770990529397ac90bc6a0118))

## [1.36.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.36.2...@coveo/atomic@1.36.3) (2022-03-24)

**Note:** Version bump only for package @coveo/atomic

## [1.36.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.36.1...@coveo/atomic@1.36.2) (2022-03-22)

**Note:** Version bump only for package @coveo/atomic

## [1.36.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.36.0...@coveo/atomic@1.36.1) (2022-03-18)

**Note:** Version bump only for package @coveo/atomic

# [1.36.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.35.0...@coveo/atomic@1.36.0) (2022-03-17)

### Features

- **atomic:** added basic smart snippet ([#1825](https://github.com/coveo/ui-kit/issues/1825)) ([b298cb4](https://github.com/coveo/ui-kit/commit/b298cb45559d728d1a40e162b3c39f1199f78c07))

# [1.35.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.34.3...@coveo/atomic@1.35.0) (2022-03-16)

### Bug Fixes

- **atomic:** make layout & refine modal compatible with Stencil's JSX ([#1817](https://github.com/coveo/ui-kit/issues/1817)) ([7c35fd6](https://github.com/coveo/ui-kit/commit/7c35fd6b23e3d37ab0cd9f4579dc1a82fe3ba55d))

### Features

- **atomic:** added dependsOn ([#1786](https://github.com/coveo/ui-kit/issues/1786)) ([3444b96](https://github.com/coveo/ui-kit/commit/3444b961d430a4157eb13a9b42a0738cef4fee06))

## [1.34.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.34.2...@coveo/atomic@1.34.3) (2022-03-16)

### Bug Fixes

- **atomic:** temp fix for outline rings ([#1826](https://github.com/coveo/ui-kit/issues/1826)) ([917a007](https://github.com/coveo/ui-kit/commit/917a007908a0913fe8fe3f087dcacc56272191f2))

## [1.34.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.34.1...@coveo/atomic@1.34.2) (2022-03-16)

### Bug Fixes

- **atomic:** moved "view results" button on Android above the navigation bar ([#1818](https://github.com/coveo/ui-kit/issues/1818)) ([7cd0b71](https://github.com/coveo/ui-kit/commit/7cd0b7118223a6501238520b54a5b65dfc4bd329))
- **atomic:** reflect all relevant props ([#1816](https://github.com/coveo/ui-kit/issues/1816)) ([4100e43](https://github.com/coveo/ui-kit/commit/4100e436d7a31da3a7502c2933d8ccbf6fc4a351))

## [1.34.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.34.0...@coveo/atomic@1.34.1) (2022-03-11)

**Note:** Version bump only for package @coveo/atomic

# [1.34.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.33.3...@coveo/atomic@1.34.0) (2022-03-11)

### Features

- **atomic:** add initWithSearchEngine method to be leveraged by atomic-react ([#1809](https://github.com/coveo/ui-kit/issues/1809)) ([eb62182](https://github.com/coveo/ui-kit/commit/eb621827d2beea2a7bda7d24cc84c6f30fe56a55))
- **atomic-react:** improve localization configuration for atomic-react ([#1807](https://github.com/coveo/ui-kit/issues/1807)) ([4fc2a04](https://github.com/coveo/ui-kit/commit/4fc2a0460b541099c55b00be1ccad69b655b30f7))

## [1.33.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.33.2...@coveo/atomic@1.33.3) (2022-03-09)

### Bug Fixes

- **atomic-react:** fix result list table layout ([#1801](https://github.com/coveo/ui-kit/issues/1801)) ([e02d3f8](https://github.com/coveo/ui-kit/commit/e02d3f817420162b35b3f20925fd1feb2ef46f1e))

## [1.33.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.33.1...@coveo/atomic@1.33.2) (2022-03-08)

**Note:** Version bump only for package @coveo/atomic

## [1.33.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.33.0...@coveo/atomic@1.33.1) (2022-03-08)

### Bug Fixes

- invert collapsible facet icon ([#1796](https://github.com/coveo/ui-kit/issues/1796)) ([d5c03af](https://github.com/coveo/ui-kit/commit/d5c03af01d3b4465570fefbbd42353e444be1681))
- **atomic:** remove unnecessary border from search box ([#1795](https://github.com/coveo/ui-kit/issues/1795)) ([b345c26](https://github.com/coveo/ui-kit/commit/b345c2609cb88b6fffc3bd89ed741556d1992029))

# [1.33.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.32.2...@coveo/atomic@1.33.0) (2022-03-04)

### Features

- **headless:** updates the possible values for the Section property ([#1788](https://github.com/coveo/ui-kit/issues/1788)) ([56b9286](https://github.com/coveo/ui-kit/commit/56b9286c524db7134d6f659b703daf4c9f9b0bed))

## [1.32.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.32.1...@coveo/atomic@1.32.2) (2022-03-03)

**Note:** Version bump only for package @coveo/atomic

## [1.32.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.32.0...@coveo/atomic@1.32.1) (2022-03-02)

**Note:** Version bump only for package @coveo/atomic

# [1.32.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.31.3...@coveo/atomic@1.32.0) (2022-02-28)

### Features

- **atomic:** allow to specify assets path on search interface ([#1768](https://github.com/coveo/ui-kit/issues/1768)) ([734ca66](https://github.com/coveo/ui-kit/commit/734ca668f9fbb86bb92bce03bf3da528f9b08f6a))

## [1.31.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.31.2...@coveo/atomic@1.31.3) (2022-02-28)

**Note:** Version bump only for package @coveo/atomic

## [1.31.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.31.1...@coveo/atomic@1.31.2) (2022-02-25)

**Note:** Version bump only for package @coveo/atomic

## [1.31.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.31.0...@coveo/atomic@1.31.1) (2022-02-24)

**Note:** Version bump only for package @coveo/atomic

# [1.31.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.30.3...@coveo/atomic@1.31.0) (2022-02-24)

### Bug Fixes

- **atomic:** search layout optimization for table results & more ([#1755](https://github.com/coveo/ui-kit/issues/1755)) ([e9dfd38](https://github.com/coveo/ui-kit/commit/e9dfd38ef1578bdcf7268e29f97cf9fa90d2e1fe))
- **atomic:** update index.html example layout y gap ([#1757](https://github.com/coveo/ui-kit/issues/1757)) ([60405c0](https://github.com/coveo/ui-kit/commit/60405c033311084e01305c74d11261f7cacc38b9))

### Features

- **atomic:** add configurable breakpoint for layouts ([#1742](https://github.com/coveo/ui-kit/issues/1742)) ([9096363](https://github.com/coveo/ui-kit/commit/9096363c13d0d44e73a8ae2923bd28b20667b2b4))

## [1.30.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.30.2...@coveo/atomic@1.30.3) (2022-02-21)

**Note:** Version bump only for package @coveo/atomic

## [1.30.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.30.1...@coveo/atomic@1.30.2) (2022-02-18)

**Note:** Version bump only for package @coveo/atomic

## [1.30.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.30.0...@coveo/atomic@1.30.1) (2022-02-16)

**Note:** Version bump only for package @coveo/atomic

# [1.30.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.29.5...@coveo/atomic@1.30.0) (2022-02-15)

### Features

- **atomic:** add search layout ([#1730](https://github.com/coveo/ui-kit/issues/1730)) ([aed0cae](https://github.com/coveo/ui-kit/commit/aed0caea993016ed90b941c377ccd52895146246))

## [1.29.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.29.4...@coveo/atomic@1.29.5) (2022-02-11)

### Bug Fixes

- **atomic:** improved aria-live accessibility ([#1715](https://github.com/coveo/ui-kit/issues/1715)) ([124531f](https://github.com/coveo/ui-kit/commit/124531f9325e81b1e0856001f4ec4b1bc2ce8664))

## [1.29.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.29.3...@coveo/atomic@1.29.4) (2022-02-09)

### Bug Fixes

- **atomic-angular:** fix custom result templates for atomic angular ([#1719](https://github.com/coveo/ui-kit/issues/1719)) ([abf0ec0](https://github.com/coveo/ui-kit/commit/abf0ec0793142a596a6660f5128d1c82a0b8063d))

## [1.29.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.29.2...@coveo/atomic@1.29.3) (2022-02-07)

**Note:** Version bump only for package @coveo/atomic

## [1.29.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.29.1...@coveo/atomic@1.29.2) (2022-02-04)

### Bug Fixes

- **atomic:** remove facet placeholder mobile specific styling ([#1710](https://github.com/coveo/ui-kit/issues/1710)) ([85074c3](https://github.com/coveo/ui-kit/commit/85074c32438693f7e47f7fc78c36a6d69e349098))

## [1.29.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.29.0...@coveo/atomic@1.29.1) (2022-02-04)

**Note:** Version bump only for package @coveo/atomic

# [1.29.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.28.0...@coveo/atomic@1.29.0) (2022-02-03)

### Bug Fixes

- **atomic:** allow query-summary to display long queries ([#1706](https://github.com/coveo/ui-kit/issues/1706)) ([58f3a1a](https://github.com/coveo/ui-kit/commit/58f3a1a9b5b694dd4e19029e44b5a1cbbbbcdcc4))

### Features

- **atomic-react:** add stencil plugin to generate angular module ([#1705](https://github.com/coveo/ui-kit/issues/1705)) ([ef1de31](https://github.com/coveo/ui-kit/commit/ef1de314e46172432c31e19cf760da33bb6606c9))

# [1.28.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.27.0...@coveo/atomic@1.28.0) (2022-02-02)

### Features

- **headless:** allow toggleSelectFacetValue to add new values ([#1704](https://github.com/coveo/ui-kit/issues/1704)) ([403507e](https://github.com/coveo/ui-kit/commit/403507e38755c1164522e13f27fef17dd1fbc3f1))

# [1.27.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.26.1...@coveo/atomic@1.27.0) (2022-01-26)

### Features

- **atomic-angular:** initial project setup for atomic angular ([#1697](https://github.com/coveo/ui-kit/issues/1697)) ([e66cf48](https://github.com/coveo/ui-kit/commit/e66cf488161217bca1fadcfbf08d6be112e9aa8c))

## [1.26.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.26.0...@coveo/atomic@1.26.1) (2022-01-24)

### Bug Fixes

- **atomic:** gave main role to refine modal's content ([#1693](https://github.com/coveo/ui-kit/issues/1693)) ([d6a6b8d](https://github.com/coveo/ui-kit/commit/d6a6b8db0c81de6f515988a82104d8a8b3786bcc))

# [1.26.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.25.4...@coveo/atomic@1.26.0) (2022-01-24)

### Bug Fixes

- **atomic:** improved contrast ratio on search suggestion icons ([#1691](https://github.com/coveo/ui-kit/issues/1691)) ([a655a8f](https://github.com/coveo/ui-kit/commit/a655a8f49d985a1338a5d0903624541bec6129e3))
- **atomic:** made screen readers skip colon in "filters" and "sort by" ([#1690](https://github.com/coveo/ui-kit/issues/1690)) ([0b671dd](https://github.com/coveo/ui-kit/commit/0b671ddc44b90b117fcd0df5240b08310ef184a8))

### Features

- **atomic:** allow atomic-search-box to be standalone ([#1689](https://github.com/coveo/ui-kit/issues/1689)) ([d756277](https://github.com/coveo/ui-kit/commit/d7562779ec5b960dee75b2745fa2fd5a7777abb1))

## [1.25.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.25.3...@coveo/atomic@1.25.4) (2022-01-21)

### Bug Fixes

- **atomic:** improved accessibility for pager ([#1686](https://github.com/coveo/ui-kit/issues/1686)) ([1131701](https://github.com/coveo/ui-kit/commit/1131701144cec6e1582685388e69d79a2fc82ed6))

## [1.25.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.25.2...@coveo/atomic@1.25.3) (2022-01-20)

**Note:** Version bump only for package @coveo/atomic

## [1.25.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.25.1...@coveo/atomic@1.25.2) (2022-01-20)

### Bug Fixes

- **atomic:** made search-box maintain focus effect after selecting suggestions ([#1682](https://github.com/coveo/ui-kit/issues/1682)) ([65f348b](https://github.com/coveo/ui-kit/commit/65f348b4e8de8d53bb7e18f9e3053ec3d20f3341))

## [1.25.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.25.0...@coveo/atomic@1.25.1) (2022-01-19)

**Note:** Version bump only for package @coveo/atomic

# [1.25.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.24.0...@coveo/atomic@1.25.0) (2022-01-19)

### Bug Fixes

- Typos for occurrences ([a1d0d16](https://github.com/coveo/ui-kit/commit/a1d0d16b0440affeb00118b0b1cfabc5cf9d9cb1))

### Features

- **atomic:** expose idiomatic react templating functionality ([#1677](https://github.com/coveo/ui-kit/issues/1677)) ([0876408](https://github.com/coveo/ui-kit/commit/0876408ef1ae5aeda7d731b0bede8f69ccdeaa35))

# [1.24.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.23.7...@coveo/atomic@1.24.0) (2022-01-18)

### Features

- **headless:** facet show more/less improvements ([#1670](https://github.com/coveo/ui-kit/issues/1670)) ([1bc70ae](https://github.com/coveo/ui-kit/commit/1bc70aed9fbd2ef15e4d03955ab980a2d40627f0))

## [1.23.7](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.23.6...@coveo/atomic@1.23.7) (2022-01-18)

### Bug Fixes

- **atomic:** improved accessibility for printable uri ([#1662](https://github.com/coveo/ui-kit/issues/1662)) ([8964919](https://github.com/coveo/ui-kit/commit/8964919d357cf4d8d7f807625dab85520ada4067))

## [1.23.6](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.23.5...@coveo/atomic@1.23.6) (2022-01-18)

**Note:** Version bump only for package @coveo/atomic

## [1.23.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.23.4...@coveo/atomic@1.23.5) (2022-01-14)

### Bug Fixes

- **atomic:** removed search box focus when pressing search button ([#1665](https://github.com/coveo/ui-kit/issues/1665)) ([0681ff6](https://github.com/coveo/ui-kit/commit/0681ff6c4af688e27602aa6a747cab53c5b7d0b9))

## [1.23.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.23.3...@coveo/atomic@1.23.4) (2022-01-14)

### Bug Fixes

- **atomic:** improved accessibility for results ([#1651](https://github.com/coveo/ui-kit/issues/1651)) ([ced4654](https://github.com/coveo/ui-kit/commit/ced46540a4aeeeda37f4741fdbb377a5515c0e9b))

## [1.23.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.23.2...@coveo/atomic@1.23.3) (2022-01-13)

**Note:** Version bump only for package @coveo/atomic

## [1.23.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.23.1...@coveo/atomic@1.23.2) (2022-01-13)

### Bug Fixes

- **atomic:** replaced atomic-results-per-page button with radio ([#1647](https://github.com/coveo/ui-kit/issues/1647)) ([5e02c60](https://github.com/coveo/ui-kit/commit/5e02c60104573ec2d417d35a12b356f8661975bb))

## [1.23.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.23.0...@coveo/atomic@1.23.1) (2022-01-12)

**Note:** Version bump only for package @coveo/atomic

# [1.23.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.22.11...@coveo/atomic@1.23.0) (2022-01-12)

### Bug Fixes

- **atomic:** update Atomic output target for Stencil, remove exported decorators ([#1646](https://github.com/coveo/ui-kit/issues/1646)) ([8f82e13](https://github.com/coveo/ui-kit/commit/8f82e13b3c420f3bc937262c49ac208aa75704e9))

### Features

- atomic-react package initial commit ([#1645](https://github.com/coveo/ui-kit/issues/1645)) ([ce2b570](https://github.com/coveo/ui-kit/commit/ce2b570107a8ed68efedb9aff97573ab0f7ddc75))

## [1.22.11](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.22.10...@coveo/atomic@1.22.11) (2022-01-10)

### Bug Fixes

- **atomic:** fixed focus when pressing a pager page button ([#1632](https://github.com/coveo/ui-kit/issues/1632)) ([6f199e8](https://github.com/coveo/ui-kit/commit/6f199e8c4c42a18f7966c627e1d6f77d93a100d6))
- **atomic:** improved keyboard focus on search box ([#1639](https://github.com/coveo/ui-kit/issues/1639)) ([c18f938](https://github.com/coveo/ui-kit/commit/c18f9389fe5ba418081e8fb0a3f3426d8aef3819))

## [1.22.10](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.22.9...@coveo/atomic@1.22.10) (2022-01-07)

### Bug Fixes

- **atomic:** fixed focus when clearing a breadcrumb ([#1640](https://github.com/coveo/ui-kit/issues/1640)) ([62fcf9a](https://github.com/coveo/ui-kit/commit/62fcf9ad0c543cf3f5a2cbd2d9afd10aef614da0))

## [1.22.9](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.22.8...@coveo/atomic@1.22.9) (2022-01-07)

### Bug Fixes

- **atomic:** bring safari date regexp into the new millenium ([#1638](https://github.com/coveo/ui-kit/issues/1638)) ([0d4cebc](https://github.com/coveo/ui-kit/commit/0d4cebc8b42512a88e37c4a7e0f2adf0e78f0793))
- **atomic:** fix color facet values in Safari 13 ([#1634](https://github.com/coveo/ui-kit/issues/1634)) ([5d0f91f](https://github.com/coveo/ui-kit/commit/5d0f91ff423c58918e1e1b53c0975e10f4f6a935))
- **atomic:** prevent ResizeObserver from crashing Safari 12 ([#1635](https://github.com/coveo/ui-kit/issues/1635)) ([98b4796](https://github.com/coveo/ui-kit/commit/98b47965a5b63782eae4f984de99386501b26140))

## [1.22.8](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.22.7...@coveo/atomic@1.22.8) (2022-01-06)

### Bug Fixes

- **atomic:** specify use of connectedCallback for resultContext method ([#1637](https://github.com/coveo/ui-kit/issues/1637)) ([b117756](https://github.com/coveo/ui-kit/commit/b1177569cb3d81d5724beb4ea661767380019df1))

## [1.22.7](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.22.6...@coveo/atomic@1.22.7) (2022-01-05)

**Note:** Version bump only for package @coveo/atomic

## [1.22.6](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.22.5...@coveo/atomic@1.22.6) (2022-01-05)

### Bug Fixes

- **atomic:** improved labels for rating facet values ([#1625](https://github.com/coveo/ui-kit/issues/1625)) ([2d7227c](https://github.com/coveo/ui-kit/commit/2d7227c6780f47893056630938c38d5480077f4b))
- updated cypress version ([#1633](https://github.com/coveo/ui-kit/issues/1633)) ([c7545a3](https://github.com/coveo/ui-kit/commit/c7545a3d7f8e2135ae20e62e93180210fc001044))

## [1.22.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.22.4...@coveo/atomic@1.22.5) (2022-01-05)

### Bug Fixes

- **atomic:** allow date input for Safari versions under 14 ([#1630](https://github.com/coveo/ui-kit/issues/1630)) ([aa60e72](https://github.com/coveo/ui-kit/commit/aa60e72f2b4677102d1a1766ce70bd0355f040fb))

## [1.22.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.22.3...@coveo/atomic@1.22.4) (2022-01-05)

**Note:** Version bump only for package @coveo/atomic

## [1.22.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.22.2...@coveo/atomic@1.22.3) (2022-01-04)

**Note:** Version bump only for package @coveo/atomic

## [1.22.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.22.1...@coveo/atomic@1.22.2) (2022-01-04)

**Note:** Version bump only for package @coveo/atomic

## [1.22.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.22.0...@coveo/atomic@1.22.1) (2022-01-03)

### Bug Fixes

- **atomic:** maintained keyboard focus on facets for accessibility ([#1618](https://github.com/coveo/ui-kit/issues/1618)) ([3f29420](https://github.com/coveo/ui-kit/commit/3f294208a5b84bf8c5ee241b46c2f2dfcb6e0de0))

# [1.22.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.21.0...@coveo/atomic@1.22.0) (2022-01-03)

### Features

- **atomic:** added aria-live for query suggestions ([#1613](https://github.com/coveo/ui-kit/issues/1613)) ([8415f74](https://github.com/coveo/ui-kit/commit/8415f74017edf788247691fa27e81a80a43e350d))

# [1.21.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.20.6...@coveo/atomic@1.21.0) (2021-12-20)

### Features

- **atomic:** added slot inside of atomic-result-badge ([#1601](https://github.com/coveo/ui-kit/issues/1601)) ([211b38f](https://github.com/coveo/ui-kit/commit/211b38f1591abd35e1de1992c591f32b503adf05))

## [1.20.6](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.20.5...@coveo/atomic@1.20.6) (2021-12-17)

**Note:** Version bump only for package @coveo/atomic

## [1.20.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.20.4...@coveo/atomic@1.20.5) (2021-12-16)

**Note:** Version bump only for package @coveo/atomic

## [1.20.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.20.3...@coveo/atomic@1.20.4) (2021-12-16)

**Note:** Version bump only for package @coveo/atomic

## [1.20.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.20.2...@coveo/atomic@1.20.3) (2021-12-13)

**Note:** Version bump only for package @coveo/atomic

## [1.20.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.20.1...@coveo/atomic@1.20.2) (2021-12-09)

**Note:** Version bump only for package @coveo/atomic

## [1.20.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.20.0...@coveo/atomic@1.20.1) (2021-12-09)

**Note:** Version bump only for package @coveo/atomic

# [1.20.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.19.0...@coveo/atomic@1.20.0) (2021-12-09)

### Features

- **atomic:** add & export resultContext method ([#1565](https://github.com/coveo/ui-kit/issues/1565)) ([5ca64ae](https://github.com/coveo/ui-kit/commit/5ca64ae577bcc520458e8b62465ba9113b64b87d))

# [1.19.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.18.5...@coveo/atomic@1.19.0) (2021-12-02)

### Features

- **atomic,headless:** add analytics metadata about headless and atomic version number ([#1558](https://github.com/coveo/ui-kit/issues/1558)) ([6bdf967](https://github.com/coveo/ui-kit/commit/6bdf967113ed50ce3a0cd639aecfb1f3efa12225))

## [1.18.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.18.4...@coveo/atomic@1.18.5) (2021-12-02)

### Bug Fixes

- **atomic:** change refine toggle closing animation to a simple slide down ([#1552](https://github.com/coveo/ui-kit/issues/1552)) ([8129b74](https://github.com/coveo/ui-kit/commit/8129b742ae7f314b3274bc5338d8a29be22a61d6))

## [1.18.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.18.3...@coveo/atomic@1.18.4) (2021-12-01)

**Note:** Version bump only for package @coveo/atomic

## [1.18.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.18.2...@coveo/atomic@1.18.3) (2021-12-01)

### Bug Fixes

- **atomic:** explicitly define exports ([#1554](https://github.com/coveo/ui-kit/issues/1554)) ([8ba2413](https://github.com/coveo/ui-kit/commit/8ba24130cafa2b928ceefe9b225e90858c8f18f0))

## [1.18.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.18.1...@coveo/atomic@1.18.2) (2021-12-01)

**Note:** Version bump only for package @coveo/atomic

## [1.18.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.18.0...@coveo/atomic@1.18.1) (2021-12-01)

**Note:** Version bump only for package @coveo/atomic

# [1.18.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.17.2...@coveo/atomic@1.18.0) (2021-11-30)

### Bug Fixes

- **atomic:** fixed list root image classes ([#1534](https://github.com/coveo/ui-kit/issues/1534)) ([c92949b](https://github.com/coveo/ui-kit/commit/c92949bcd8d1b0784febf56ca6493e8b4461a8a8))

### Features

- **atomic:** expose & document Stencil decorators ([#1544](https://github.com/coveo/ui-kit/issues/1544)) ([1caded2](https://github.com/coveo/ui-kit/commit/1caded253146a16c4399a2beea0bd4f1071bd405))

## [1.17.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.17.1...@coveo/atomic@1.17.2) (2021-11-30)

### Bug Fixes

- **atomic:** init SafeStorage before calling it ([#1541](https://github.com/coveo/ui-kit/issues/1541)) ([deb8655](https://github.com/coveo/ui-kit/commit/deb86550ce7b98056d5674705a57a3c7ed59f31e))

## [1.17.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.17.0...@coveo/atomic@1.17.1) (2021-11-30)

**Note:** Version bump only for package @coveo/atomic

# [1.17.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.16.7...@coveo/atomic@1.17.0) (2021-11-29)

### Bug Fixes

- **atomic:** line break for badge and printable uri ([#1537](https://github.com/coveo/ui-kit/issues/1537)) ([ad9a7d8](https://github.com/coveo/ui-kit/commit/ad9a7d8015813a864a6579e3f82d373355127e5a))

### Features

- **case-assist:** connect Case Assist analytics client in Headless ([#1518](https://github.com/coveo/ui-kit/issues/1518)) ([6e4a399](https://github.com/coveo/ui-kit/commit/6e4a399dd5187642631e0cca4a3daa3bc99aa26b))

## [1.16.7](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.16.6...@coveo/atomic@1.16.7) (2021-11-29)

### Bug Fixes

- **atomic:** fix line clamp max height & break word in title section ([#1530](https://github.com/coveo/ui-kit/issues/1530)) ([a6ef188](https://github.com/coveo/ui-kit/commit/a6ef18870890a9a2c6cb8f6a3a06dca553c5be69))

## [1.16.6](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.16.5...@coveo/atomic@1.16.6) (2021-11-29)

**Note:** Version bump only for package @coveo/atomic

## [1.16.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.16.4...@coveo/atomic@1.16.5) (2021-11-29)

### Bug Fixes

- **atomic:** add group class to link facet values ([#1531](https://github.com/coveo/ui-kit/issues/1531)) ([63365e3](https://github.com/coveo/ui-kit/commit/63365e30441d4e30ff7d6150fd12ce4d1e193b38))

## [1.16.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.16.3...@coveo/atomic@1.16.4) (2021-11-29)

**Note:** Version bump only for package @coveo/atomic

## [1.16.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.16.2...@coveo/atomic@1.16.3) (2021-11-26)

### Bug Fixes

- **atomic:** fix numeric input on no facet results ([#1523](https://github.com/coveo/ui-kit/issues/1523)) ([74555b9](https://github.com/coveo/ui-kit/commit/74555b928a1a51861f594616b3aced2ba0868078))

## [1.16.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.16.1...@coveo/atomic@1.16.2) (2021-11-26)

**Note:** Version bump only for package @coveo/atomic

## [1.16.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.16.0...@coveo/atomic@1.16.1) (2021-11-26)

**Note:** Version bump only for package @coveo/atomic

# [1.16.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.15.8...@coveo/atomic@1.16.0) (2021-11-25)

### Features

- **atomic:** export initialize bindings & add atomic-external component ([#1511](https://github.com/coveo/ui-kit/issues/1511)) ([6f648bd](https://github.com/coveo/ui-kit/commit/6f648bd8659d3d95c70a85527a2eb426f0f315ca))

## [1.15.8](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.15.7...@coveo/atomic@1.15.8) (2021-11-25)

**Note:** Version bump only for package @coveo/atomic

## [1.15.7](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.15.6...@coveo/atomic@1.15.7) (2021-11-25)

**Note:** Version bump only for package @coveo/atomic

## [1.15.6](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.15.5...@coveo/atomic@1.15.6) (2021-11-23)

**Note:** Version bump only for package @coveo/atomic

## [1.15.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.15.4...@coveo/atomic@1.15.5) (2021-11-23)

**Note:** Version bump only for package @coveo/atomic

## [1.15.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.15.3...@coveo/atomic@1.15.4) (2021-11-23)

**Note:** Version bump only for package @coveo/atomic

## [1.15.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.15.2...@coveo/atomic@1.15.3) (2021-11-23)

### Bug Fixes

- **atomic:** fix focus trap event target ([#1509](https://github.com/coveo/ui-kit/issues/1509)) ([67b5ee9](https://github.com/coveo/ui-kit/commit/67b5ee9a29c5d39eee1133d4710a0dc0cd85cacc))

## [1.15.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.15.1...@coveo/atomic@1.15.2) (2021-11-22)

### Bug Fixes

- **atomic:** validate collapse-facets-after property for facet manager component ([#1508](https://github.com/coveo/ui-kit/issues/1508)) ([2d126ac](https://github.com/coveo/ui-kit/commit/2d126ac3f9ab7dd5e4fc0795f355b3f7b259e429))

## [1.15.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.15.0...@coveo/atomic@1.15.1) (2021-11-22)

**Note:** Version bump only for package @coveo/atomic

# [1.15.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.14.9...@coveo/atomic@1.15.0) (2021-11-22)

### Features

- **atomic:** expose headless as a subpackage ([#1500](https://github.com/coveo/ui-kit/issues/1500)) ([4ac4b05](https://github.com/coveo/ui-kit/commit/4ac4b05f62ecd78fa08739cecb185fc611e2a2d6))

## [1.14.9](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.14.8...@coveo/atomic@1.14.9) (2021-11-22)

**Note:** Version bump only for package @coveo/atomic

## [1.14.8](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.14.7...@coveo/atomic@1.14.8) (2021-11-19)

**Note:** Version bump only for package @coveo/atomic

## [1.14.7](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.14.6...@coveo/atomic@1.14.7) (2021-11-19)

**Note:** Version bump only for package @coveo/atomic

## [1.14.6](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.14.5...@coveo/atomic@1.14.6) (2021-11-19)

### Bug Fixes

- **atomic:** reuse result links :hover styling for :focus-visible, remove outline ([#1498](https://github.com/coveo/ui-kit/issues/1498)) ([89aa6fc](https://github.com/coveo/ui-kit/commit/89aa6fcca131e768f416adfaae57cd269da6e6d3))

## [1.14.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.14.4...@coveo/atomic@1.14.5) (2021-11-18)

### Bug Fixes

- **atomic:** improved result components & added accessibility testing pages ([#1492](https://github.com/coveo/ui-kit/issues/1492)) ([57a4ef8](https://github.com/coveo/ui-kit/commit/57a4ef8a61013d7c83677baa8c4e0d5eaf864074))

## [1.14.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.14.3...@coveo/atomic@1.14.4) (2021-11-16)

**Note:** Version bump only for package @coveo/atomic

## [1.14.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.14.2...@coveo/atomic@1.14.3) (2021-11-16)

**Note:** Version bump only for package @coveo/atomic

## [1.14.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.14.1...@coveo/atomic@1.14.2) (2021-11-15)

**Note:** Version bump only for package @coveo/atomic

## [1.14.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.14.0...@coveo/atomic@1.14.1) (2021-11-15)

**Note:** Version bump only for package @coveo/atomic

# [1.14.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.13.2...@coveo/atomic@1.14.0) (2021-11-15)

### Bug Fixes

- **atomic:** added focus trap to refine modal ([#1468](https://github.com/coveo/ui-kit/issues/1468)) ([cb9dc15](https://github.com/coveo/ui-kit/commit/cb9dc159f3cd340a521cd05ce8d18f623c863643))
- **atomic:** fixed atomic-result-image size on chrome and safari 15 ([#1471](https://github.com/coveo/ui-kit/issues/1471)) ([38e1c68](https://github.com/coveo/ui-kit/commit/38e1c68be973a11455cf2693f533510a4d9b5409))

### Features

- **atomic:** added live region for screen readers ([#1476](https://github.com/coveo/ui-kit/issues/1476)) ([0aeda1d](https://github.com/coveo/ui-kit/commit/0aeda1d38c74fd949e56bbc792d611765b910c94))

## [1.13.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.13.1...@coveo/atomic@1.13.2) (2021-11-15)

**Note:** Version bump only for package @coveo/atomic

## [1.13.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.13.0...@coveo/atomic@1.13.1) (2021-11-12)

**Note:** Version bump only for package @coveo/atomic

# [1.13.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.12.0...@coveo/atomic@1.13.0) (2021-11-12)

### Features

- **atomic:** added table parts to result list ([#1473](https://github.com/coveo/ui-kit/issues/1473)) ([40c97c9](https://github.com/coveo/ui-kit/commit/40c97c94d413b7b2068f48ad9af34dcd8dcdd28c))

# [1.12.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.11.6...@coveo/atomic@1.12.0) (2021-11-11)

### Features

- **atomic:** add support for focus-visible ([#1463](https://github.com/coveo/ui-kit/issues/1463)) ([7601409](https://github.com/coveo/ui-kit/commit/7601409bdde34269bc34fd037be4d61f798d8e5f))

## [1.11.6](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.11.5...@coveo/atomic@1.11.6) (2021-11-11)

**Note:** Version bump only for package @coveo/atomic

## [1.11.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.11.4...@coveo/atomic@1.11.5) (2021-11-10)

### Bug Fixes

- **atomic:** fix storybook build for windows user ([#1460](https://github.com/coveo/ui-kit/issues/1460)) ([48d11f0](https://github.com/coveo/ui-kit/commit/48d11f0f1454c6c747548628f1fa6b2e17cb673e))

## [1.11.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.11.3...@coveo/atomic@1.11.4) (2021-11-10)

**Note:** Version bump only for package @coveo/atomic

## [1.11.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.11.2...@coveo/atomic@1.11.3) (2021-11-10)

**Note:** Version bump only for package @coveo/atomic

## [1.11.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.11.1...@coveo/atomic@1.11.2) (2021-11-09)

**Note:** Version bump only for package @coveo/atomic

## [1.11.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.11.0...@coveo/atomic@1.11.1) (2021-11-09)

**Note:** Version bump only for package @coveo/atomic

# [1.11.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.9.10...@coveo/atomic@1.11.0) (2021-11-08)

### Bug Fixes

- **atomic:** made badges wrap on small screens ([#1434](https://github.com/coveo/ui-kit/issues/1434)) ([b73650f](https://github.com/coveo/ui-kit/commit/b73650f709e6d2b4714b729b0e406acd3d42c9b6))
- **atomic:** made table results more responsive ([#1433](https://github.com/coveo/ui-kit/issues/1433)) ([ac6db47](https://github.com/coveo/ui-kit/commit/ac6db47a56a8315f7742691abbdf640c199c7aa6))
- **atomic:** removed tailwindcss/base from result-multi-value-text component ([#1432](https://github.com/coveo/ui-kit/issues/1432)) ([21798bf](https://github.com/coveo/ui-kit/commit/21798bf9bffaebe13cb3e713dedc3394f340ce88))
- **atomic:** stop escaping platform URL for query error ([#1426](https://github.com/coveo/ui-kit/issues/1426)) ([b7986d4](https://github.com/coveo/ui-kit/commit/b7986d4f7612782bb9011d24306caa2a23e21c81))

### Features

- **atomic:** added preprocessing for field values in atomic-result-multi-value-text ([#1436](https://github.com/coveo/ui-kit/issues/1436)) ([197ece1](https://github.com/coveo/ui-kit/commit/197ece1e8a6d3b62631eb4f0c55ef324e3c583fc))
- **atomic:** dynamically collapse facets in facet manager ([#1440](https://github.com/coveo/ui-kit/issues/1440)) ([3b1bb4f](https://github.com/coveo/ui-kit/commit/3b1bb4f0061b194e013cd536704895681ee68786))

## [1.10.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.10.1...@coveo/atomic@1.10.2) (2021-11-05)

**Note:** Version bump only for package @coveo/atomic

## [1.10.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.10.0...@coveo/atomic@1.10.1) (2021-11-05)

**Note:** Version bump only for package @coveo/atomic

# [1.10.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.9.10...@coveo/atomic@1.10.0) (2021-11-05)

### Bug Fixes

- **atomic:** made badges wrap on small screens ([#1434](https://github.com/coveo/ui-kit/issues/1434)) ([b73650f](https://github.com/coveo/ui-kit/commit/b73650f709e6d2b4714b729b0e406acd3d42c9b6))
- **atomic:** made table results more responsive ([#1433](https://github.com/coveo/ui-kit/issues/1433)) ([ac6db47](https://github.com/coveo/ui-kit/commit/ac6db47a56a8315f7742691abbdf640c199c7aa6))
- **atomic:** removed tailwindcss/base from result-multi-value-text component ([#1432](https://github.com/coveo/ui-kit/issues/1432)) ([21798bf](https://github.com/coveo/ui-kit/commit/21798bf9bffaebe13cb3e713dedc3394f340ce88))
- **atomic:** stop escaping platform URL for query error ([#1426](https://github.com/coveo/ui-kit/issues/1426)) ([b7986d4](https://github.com/coveo/ui-kit/commit/b7986d4f7612782bb9011d24306caa2a23e21c81))

### Features

- **atomic:** added preprocessing for field values in atomic-result-multi-value-text ([#1436](https://github.com/coveo/ui-kit/issues/1436)) ([197ece1](https://github.com/coveo/ui-kit/commit/197ece1e8a6d3b62631eb4f0c55ef324e3c583fc))

## [1.9.10](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.9.9...@coveo/atomic@1.9.10) (2021-11-04)

**Note:** Version bump only for package @coveo/atomic

## [1.9.9](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.9.8...@coveo/atomic@1.9.9) (2021-11-02)

### Bug Fixes

- **atomic:** removed atomic-result-image error when field is missing & added cypress tests ([#1425](https://github.com/coveo/ui-kit/issues/1425)) ([12d494d](https://github.com/coveo/ui-kit/commit/12d494d4b1bf8df5796f5bfc2161de5ebe10e4bf))

## [1.9.8](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.9.7...@coveo/atomic@1.9.8) (2021-11-02)

**Note:** Version bump only for package @coveo/atomic

## [1.9.7](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.9.6...@coveo/atomic@1.9.7) (2021-11-02)

### Bug Fixes

- **ci:** update production and qa docker containers ([#1423](https://github.com/coveo/ui-kit/issues/1423)) ([946a057](https://github.com/coveo/ui-kit/commit/946a057933dff770d1806a907de3fe30bdce1049))

## [1.9.6](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.9.5...@coveo/atomic@1.9.6) (2021-11-02)

### Bug Fixes

- **atomic:** add util to hide sections using inline styling ([#1418](https://github.com/coveo/ui-kit/issues/1418)) ([c79e025](https://github.com/coveo/ui-kit/commit/c79e025ad2e7c18b62034a7603453b659cda2bee))
- **atomic:** assign color to printable uri links ([#1420](https://github.com/coveo/ui-kit/issues/1420)) ([75003a3](https://github.com/coveo/ui-kit/commit/75003a3273af4497f35c5082542dd7dd4fbfd2d8))

## [1.9.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.9.4...@coveo/atomic@1.9.5) (2021-11-02)

**Note:** Version bump only for package @coveo/atomic

## [1.9.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.9.3...@coveo/atomic@1.9.4) (2021-11-01)

### Bug Fixes

- **atomic:** make result template line-height relative to font-size ([#1413](https://github.com/coveo/ui-kit/issues/1413)) ([38ef536](https://github.com/coveo/ui-kit/commit/38ef53666e6f1550d26171a7ad7ad96b56cf2384))

## [1.9.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.9.2...@coveo/atomic@1.9.3) (2021-11-01)

**Note:** Version bump only for package @coveo/atomic

## [1.9.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.9.1...@coveo/atomic@1.9.2) (2021-11-01)

### Bug Fixes

- **atomic:** allowed printable uri to be expanded on grid results ([#1405](https://github.com/coveo/ui-kit/issues/1405)) ([0e27070](https://github.com/coveo/ui-kit/commit/0e270707a21777a0a451b766078231040a8c56ee))
- **atomic:** hide show less when on first row ([#1411](https://github.com/coveo/ui-kit/issues/1411)) ([d6d072b](https://github.com/coveo/ui-kit/commit/d6d072b3039728a70c90e8bce21d881ca8fa01b2))
- **atomic:** re-added divider in large grid on mobile ([#1406](https://github.com/coveo/ui-kit/issues/1406)) ([f03d2dd](https://github.com/coveo/ui-kit/commit/f03d2ddae28d0698389246c96d498dcdd2e3d905))
- **atomic:** reduced margin above title metadata section ([#1404](https://github.com/coveo/ui-kit/issues/1404)) ([561d1d8](https://github.com/coveo/ui-kit/commit/561d1d85d89c2a575df0ac76786ea15c74dce674))

## [1.9.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.9.0...@coveo/atomic@1.9.1) (2021-11-01)

### Bug Fixes

- **atomic:** register filters to store when ranges are not defined (numeric & timeframe facets) ([#1399](https://github.com/coveo/ui-kit/issues/1399)) ([268ad66](https://github.com/coveo/ui-kit/commit/268ad66359ea2b8c46cebedbcbec59dfe4106fb3))

# [1.9.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.8.4...@coveo/atomic@1.9.0) (2021-10-29)

### Features

- **atomic:** made result image take full size ([#1389](https://github.com/coveo/ui-kit/issues/1389)) ([48d1e0e](https://github.com/coveo/ui-kit/commit/48d1e0e6abd1a5f0ec0a8461da0c1c0ba5149ec7))

## [1.8.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.8.3...@coveo/atomic@1.8.4) (2021-10-29)

### Bug Fixes

- **atomic:** support both icon assets with or without .svg ([#1398](https://github.com/coveo/ui-kit/issues/1398)) ([644d6ee](https://github.com/coveo/ui-kit/commit/644d6eedd002ec3ad2f09eb8f1d9fc0bacb94185))

## [1.8.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.8.2...@coveo/atomic@1.8.3) (2021-10-28)

### Bug Fixes

- **atomic,headless:** handle 404s and other fetch errors ([#1391](https://github.com/coveo/ui-kit/issues/1391)) ([a3b5f65](https://github.com/coveo/ui-kit/commit/a3b5f650e95cbcfee9f1c08b33c742d4c15a15af))

## [1.8.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.8.1...@coveo/atomic@1.8.2) (2021-10-28)

**Note:** Version bump only for package @coveo/atomic

## [1.8.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.8.0...@coveo/atomic@1.8.1) (2021-10-27)

**Note:** Version bump only for package @coveo/atomic

# [1.8.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.7.1...@coveo/atomic@1.8.0) (2021-10-27)

### Bug Fixes

- **atomic:** add spacing for did you mean ([#1387](https://github.com/coveo/ui-kit/issues/1387)) ([974ac37](https://github.com/coveo/ui-kit/commit/974ac372cb2ccfdbfbf8fb115da0ec8ef6cd99ee))
- **atomic:** allow to configure headless engine entirely at initialization ([#1385](https://github.com/coveo/ui-kit/issues/1385)) ([1f6a897](https://github.com/coveo/ui-kit/commit/1f6a897392e525d0a7ee0d9a6197ee8e24976c69))

### Features

- **atomic:** added image size to result template ([#1349](https://github.com/coveo/ui-kit/issues/1349)) ([ce8c61c](https://github.com/coveo/ui-kit/commit/ce8c61c1f3919ef759040dee790303b89471bd29))

## [1.7.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.7.0...@coveo/atomic@1.7.1) (2021-10-25)

**Note:** Version bump only for package @coveo/atomic

# [1.7.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.6.13...@coveo/atomic@1.7.0) (2021-10-25)

### Bug Fixes

- **atomic:** silently remove atomic-result-image when field not available ([#1376](https://github.com/coveo/ui-kit/issues/1376)) ([112c8d5](https://github.com/coveo/ui-kit/commit/112c8d540474d6aee8061bfff58d311d981e30e2))
- **headless:** limit relative dates minimum ([#1366](https://github.com/coveo/ui-kit/issues/1366)) ([df47a10](https://github.com/coveo/ui-kit/commit/df47a102b0d959af4f50a3473d4b1b260c2d73d7))

### Features

- **atomic:** improve MapProp to support multiple word properties ([#1375](https://github.com/coveo/ui-kit/issues/1375)) ([9d80699](https://github.com/coveo/ui-kit/commit/9d80699e97a2453007a11bc0ed93aa8323713904))

## [1.6.13](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.6.12...@coveo/atomic@1.6.13) (2021-10-20)

**Note:** Version bump only for package @coveo/atomic

## [1.6.12](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.6.11...@coveo/atomic@1.6.12) (2021-10-20)

### Bug Fixes

- **atomic:** add Clear Filter button to CategoryFacet when its collapsed ([#1361](https://github.com/coveo/ui-kit/issues/1361)) ([f610891](https://github.com/coveo/ui-kit/commit/f6108914447200edc4037013a9687df4185b0ae0))
- **atomic:** ensure font weight & size is consistent with all elements ([#1364](https://github.com/coveo/ui-kit/issues/1364)) ([b37fe92](https://github.com/coveo/ui-kit/commit/b37fe9210f96813a927ce80dd9c5bf530a8e7485))

## [1.6.11](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.6.10...@coveo/atomic@1.6.11) (2021-10-19)

**Note:** Version bump only for package @coveo/atomic

## [1.6.10](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.6.9...@coveo/atomic@1.6.10) (2021-10-19)

### Bug Fixes

- **atomic:** made compact visual sections smaller ([#1355](https://github.com/coveo/ui-kit/issues/1355)) ([9ea5d06](https://github.com/coveo/ui-kit/commit/9ea5d0633d21b40826f21377775bee07f27c7218))

## [1.6.9](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.6.8...@coveo/atomic@1.6.9) (2021-10-19)

### Bug Fixes

- **atomic:** moved badges section above title ([#1357](https://github.com/coveo/ui-kit/issues/1357)) ([ab30814](https://github.com/coveo/ui-kit/commit/ab30814e84add95141df12dd1f6ac99b8446f0d2))

## [1.6.8](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.6.7...@coveo/atomic@1.6.8) (2021-10-19)

### Bug Fixes

- **atomic:** added cypress tests for result table and added error to table ([#1343](https://github.com/coveo/ui-kit/issues/1343)) ([c3177f4](https://github.com/coveo/ui-kit/commit/c3177f423d88797b509d0fa3ab13435c40c8e7ad))
- **atomic:** remove Gaussian Blur for SVG backgrounds ([#1363](https://github.com/coveo/ui-kit/issues/1363)) ([bd62b55](https://github.com/coveo/ui-kit/commit/bd62b55902907abdbb1398e4822d2d9d3e1ce962))
- **atomic:** removed minimum height on result title section ([#1356](https://github.com/coveo/ui-kit/issues/1356)) ([89be45f](https://github.com/coveo/ui-kit/commit/89be45fd327c8d08c5afc15c2271f65d6243498a))

## [1.6.7](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.6.6...@coveo/atomic@1.6.7) (2021-10-18)

### Bug Fixes

- **atomic:** adjusted all result components to behave similarly ([#1298](https://github.com/coveo/ui-kit/issues/1298)) ([8f9041a](https://github.com/coveo/ui-kit/commit/8f9041ab091d31350243670812a6fdd2afb55667))
- **atomic:** made printable uri not overflow horizontally ([#1333](https://github.com/coveo/ui-kit/issues/1333)) ([d087908](https://github.com/coveo/ui-kit/commit/d08790849fb37d0d812965ed908ecb5dd834aa96))

## [1.6.6](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.6.5...@coveo/atomic@1.6.6) (2021-10-18)

### Bug Fixes

- **atomic:** fix margin right badge element to 8px ([#1327](https://github.com/coveo/ui-kit/issues/1327)) ([9489011](https://github.com/coveo/ui-kit/commit/94890119571320ce78669f34a6f114ffd60ccf4d))

## [1.6.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.6.4...@coveo/atomic@1.6.5) (2021-10-15)

### Bug Fixes

- **atomic:** add hover effect on grid + handle grid click ([#1339](https://github.com/coveo/ui-kit/issues/1339)) ([129dfa2](https://github.com/coveo/ui-kit/commit/129dfa2f77c96a23fc285febd0d8558c4d547eaf))

## [1.6.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.6.3...@coveo/atomic@1.6.4) (2021-10-15)

### Bug Fixes

- **atomic:** left aligned result table headers ([#1335](https://github.com/coveo/ui-kit/issues/1335)) ([4f34769](https://github.com/coveo/ui-kit/commit/4f347696612c171e19eefd0137d17ca6d15b4108))

## [1.6.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.6.2...@coveo/atomic@1.6.3) (2021-10-15)

### Bug Fixes

- **atomic:** adjusted number of columns for grid results ([#1334](https://github.com/coveo/ui-kit/issues/1334)) ([e4fba70](https://github.com/coveo/ui-kit/commit/e4fba70a9966c0ec394646fc63f592e5613062e1))

## [1.6.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.6.1...@coveo/atomic@1.6.2) (2021-10-14)

**Note:** Version bump only for package @coveo/atomic

## [1.6.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.6.0...@coveo/atomic@1.6.1) (2021-10-14)

### Bug Fixes

- **atomic:** add hover state to breadcrumb label ([#1311](https://github.com/coveo/ui-kit/issues/1311)) ([c23a20c](https://github.com/coveo/ui-kit/commit/c23a20c1764f2fe4ccc146fb08b31596db212fa1))
- **atomic:** evened out margin above and besides visual section ([#1328](https://github.com/coveo/ui-kit/issues/1328)) ([ab249cf](https://github.com/coveo/ui-kit/commit/ab249cfcdf54c226910312e97d1b2881af65a9b2))
- **atomic:** fixed density and image size for table results ([#1326](https://github.com/coveo/ui-kit/issues/1326)) ([aa7df57](https://github.com/coveo/ui-kit/commit/aa7df572b11a374aa7b962271be251c27bfd8b4f))
- **atomic:** removed margins outside results ([#1315](https://github.com/coveo/ui-kit/issues/1315)) ([ce22c27](https://github.com/coveo/ui-kit/commit/ce22c27cd497726ad68d683b77e7d62818fef04d))

# [1.6.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.5.6...@coveo/atomic@1.6.0) (2021-10-13)

### Bug Fixes

- **atomic:** add margin-top to atomic-result-section-title-metadata ([#1321](https://github.com/coveo/ui-kit/issues/1321)) ([ce936e4](https://github.com/coveo/ui-kit/commit/ce936e46a521384d726a45765dde0c937b00c9c9))
- **atomic:** changed color of arrow in printable uri ([#1316](https://github.com/coveo/ui-kit/issues/1316)) ([b101339](https://github.com/coveo/ui-kit/commit/b101339cf3495fe78b8900838268200062df9ae9))
- **atomic:** evened out vertical margin on mobile list badge ([#1318](https://github.com/coveo/ui-kit/issues/1318)) ([e3743ca](https://github.com/coveo/ui-kit/commit/e3743ca9233ca2fccfd7c6c7a693c997a586b5ca))
- **atomic:** fix atomic-result-section-badges height in comfortable mode ([#1320](https://github.com/coveo/ui-kit/issues/1320)) ([bd733a6](https://github.com/coveo/ui-kit/commit/bd733a6b1bdf6fb35eaf0df0b7bdd3c855add3c3))
- **atomic:** fix double UA events on click ([#1304](https://github.com/coveo/ui-kit/issues/1304)) ([1ec7fe3](https://github.com/coveo/ui-kit/commit/1ec7fe3cdad4d501103f155fd8caad3d62f24166))

### Features

- **atomic:** added sections support to result tables ([#1309](https://github.com/coveo/ui-kit/issues/1309)) ([04cc83b](https://github.com/coveo/ui-kit/commit/04cc83b12f2d14179f712ef22de3227d3f84ec13))
- **atomic:** allow rating icons in the breadcrumb ([#1314](https://github.com/coveo/ui-kit/issues/1314)) ([7478470](https://github.com/coveo/ui-kit/commit/747847077019e609e3bd1e53c210061d67d7b965))

## [1.5.6](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.5.5...@coveo/atomic@1.5.6) (2021-10-12)

### Bug Fixes

- **atomic:** make visited printable uri links the --atomic-visited color ([#1312](https://github.com/coveo/ui-kit/issues/1312)) ([0d72162](https://github.com/coveo/ui-kit/commit/0d721620748378fcc50ab2e1856ebe0683a7e1b7))

## [1.5.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.5.4...@coveo/atomic@1.5.5) (2021-10-12)

**Note:** Version bump only for package @coveo/atomic

## [1.5.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.5.3...@coveo/atomic@1.5.4) (2021-10-08)

**Note:** Version bump only for package @coveo/atomic

## [1.5.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.5.2...@coveo/atomic@1.5.3) (2021-10-07)

**Note:** Version bump only for package @coveo/atomic

## [1.5.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.5.1...@coveo/atomic@1.5.2) (2021-10-07)

### Bug Fixes

- **atomic:** fix printable uri to behave as links + cypress tests ([#1295](https://github.com/coveo/ui-kit/issues/1295)) ([8d22803](https://github.com/coveo/ui-kit/commit/8d2280380645a15d6eada796790af52601b6c39a))

## [1.5.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.5.0...@coveo/atomic@1.5.1) (2021-10-06)

**Note:** Version bump only for package @coveo/atomic

# [1.5.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.4.2...@coveo/atomic@1.5.0) (2021-10-06)

### Features

- **atomic:** add configurable query suggestions & recent queries to search box ([#1261](https://github.com/coveo/ui-kit/issues/1261)) ([bb38b27](https://github.com/coveo/ui-kit/commit/bb38b273fd6f98062b516b6a00fd2f3b2767cefd))

## [1.4.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.4.1...@coveo/atomic@1.4.2) (2021-10-05)

**Note:** Version bump only for package @coveo/atomic

## [1.4.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.4.0...@coveo/atomic@1.4.1) (2021-10-05)

**Note:** Version bump only for package @coveo/atomic

# [1.4.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.3.0...@coveo/atomic@1.4.0) (2021-10-04)

### Features

- **atomic:** add prop on search interface for disabling analytics ([#1272](https://github.com/coveo/ui-kit/issues/1272)) ([9842e90](https://github.com/coveo/ui-kit/commit/9842e90a54cf4ddcfa559f6b829e053fcc80caf4))

# [1.3.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.2.8...@coveo/atomic@1.3.0) (2021-10-04)

### Features

- **atomic:** improve Query Error Component with new illustrations ([#1278](https://github.com/coveo/ui-kit/issues/1278)) ([73c2c7b](https://github.com/coveo/ui-kit/commit/73c2c7bb651687e163c0181a6352be26f71de3de))

## [1.2.8](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.2.7...@coveo/atomic@1.2.8) (2021-10-01)

### Bug Fixes

- **atomic:** result template components should be removed from DOM on error ([#1276](https://github.com/coveo/ui-kit/issues/1276)) ([915e8a6](https://github.com/coveo/ui-kit/commit/915e8a6d19ed77f539d46ddc091ec7ee45114534))

## [1.2.7](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.2.6...@coveo/atomic@1.2.7) (2021-09-30)

### Bug Fixes

- **atomic:** add search box input default vertical padding ([#1273](https://github.com/coveo/ui-kit/issues/1273)) ([739cd96](https://github.com/coveo/ui-kit/commit/739cd967424e7eed622717dadd9ce6b476e7e552))

## [1.2.6](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.2.5...@coveo/atomic@1.2.6) (2021-09-29)

**Note:** Version bump only for package @coveo/atomic

## [1.2.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.2.4...@coveo/atomic@1.2.5) (2021-09-28)

**Note:** Version bump only for package @coveo/atomic

## [1.2.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.2.3...@coveo/atomic@1.2.4) (2021-09-28)

**Note:** Version bump only for package @coveo/atomic

## [1.2.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.2.2...@coveo/atomic@1.2.3) (2021-09-28)

**Note:** Version bump only for package @coveo/atomic

## [1.2.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.2.1...@coveo/atomic@1.2.2) (2021-09-27)

### Bug Fixes

- **atomic:** add timeframe future locales & allow timeframes in refine modal ([#1251](https://github.com/coveo/ui-kit/issues/1251)) ([aa2c1c8](https://github.com/coveo/ui-kit/commit/aa2c1c8f7918c4620308a4d976f8cd970a071c62))

## [1.2.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.2.0...@coveo/atomic@1.2.1) (2021-09-27)

### Bug Fixes

- **headless:** rework default pipeline parameter ([#1247](https://github.com/coveo/ui-kit/issues/1247)) ([0be2ef3](https://github.com/coveo/ui-kit/commit/0be2ef37caffec40bcf9deec977019a9c0b43972))

# [1.2.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.1.2...@coveo/atomic@1.2.0) (2021-09-27)

### Features

- **atomic:** automatically adapt the number of element of the breadbox ([#1241](https://github.com/coveo/ui-kit/issues/1241)) ([b46c290](https://github.com/coveo/ui-kit/commit/b46c290df4615d495c8860eac1b0015b2cc36e03))

## [1.1.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.1.1...@coveo/atomic@1.1.2) (2021-09-23)

### Bug Fixes

- **atomic:** add .snyk file to ignore unknown @salesforce-ux/design-system license ([#1240](https://github.com/coveo/ui-kit/issues/1240)) ([93effb8](https://github.com/coveo/ui-kit/commit/93effb8e8e496800868b5bbe549e21f6c60b93ca))
- **atomic:** display result placeholders by adding with-sections ([#1237](https://github.com/coveo/ui-kit/issues/1237)) ([f6b37f8](https://github.com/coveo/ui-kit/commit/f6b37f8924022eafc1e13d0317f19c371ea939ec))

## [1.1.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.1.0...@coveo/atomic@1.1.1) (2021-09-22)

**Note:** Version bump only for package @coveo/atomic

# [1.1.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.0.11...@coveo/atomic@1.1.0) (2021-09-21)

### Features

- **atomic:** add delimitingCharacter, filterFacetCount & injectionDepth options to facets ([#1231](https://github.com/coveo/ui-kit/issues/1231)) ([93ac1d2](https://github.com/coveo/ui-kit/commit/93ac1d2085423e96bbf7cef1607b5df7a73498dd))

## [1.0.11](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.0.10...@coveo/atomic@1.0.11) (2021-09-21)

**Note:** Version bump only for package @coveo/atomic

## [1.0.10](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.0.9...@coveo/atomic@1.0.10) (2021-09-20)

### Bug Fixes

- **atomic:** breadbox has wrong rounded class ([#1223](https://github.com/coveo/ui-kit/issues/1223)) ([e75a777](https://github.com/coveo/ui-kit/commit/e75a777c45ee0c8f1bd61ac7f87a6a49d4df4ba4))
- **atomic:** facet header should not be rounded ([#1222](https://github.com/coveo/ui-kit/issues/1222)) ([bc342ab](https://github.com/coveo/ui-kit/commit/bc342ab703785680471f26748028fce558a869bb))
- **atomic:** reduce result template visual section potential height ([#1224](https://github.com/coveo/ui-kit/issues/1224)) ([b1710bd](https://github.com/coveo/ui-kit/commit/b1710bdbd51aeb02d5915b457789c934f46efb0e))

## [1.0.9](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.0.8...@coveo/atomic@1.0.9) (2021-09-20)

### Bug Fixes

- **atomic:** allow timeframes in the future ([#1219](https://github.com/coveo/ui-kit/issues/1219)) ([a429973](https://github.com/coveo/ui-kit/commit/a429973f85893128688e37e44852562fd7f0405b))
- **atomic:** set width on refine modal sort icon ([#1220](https://github.com/coveo/ui-kit/issues/1220)) ([2729400](https://github.com/coveo/ui-kit/commit/2729400ed3af3d13eb9f4b6ca37b9b4e5e1a08bb))

## [1.0.8](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.0.7...@coveo/atomic@1.0.8) (2021-09-20)

### Bug Fixes

- **atomic:** add animation on refine modal ([#1215](https://github.com/coveo/ui-kit/issues/1215)) ([5bfcdaf](https://github.com/coveo/ui-kit/commit/5bfcdaf9ef7dfa2a21dfd105c27d09967db6f03c))
- **atomic:** change hover and visited state for links ([#1212](https://github.com/coveo/ui-kit/issues/1212)) ([8783954](https://github.com/coveo/ui-kit/commit/87839543e715c1710e124281960f1e1c0338b7dc))
- **atomic:** change numeric and timeframe facet to put input at the bottom ([#1213](https://github.com/coveo/ui-kit/issues/1213)) ([d997c0b](https://github.com/coveo/ui-kit/commit/d997c0b4408e138acc562c7521fe4295676d2b46))

## [1.0.7](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.0.6...@coveo/atomic@1.0.7) (2021-09-16)

### Bug Fixes

- **atomic:** change facet value checkbox to svg ([#1210](https://github.com/coveo/ui-kit/issues/1210)) ([664771b](https://github.com/coveo/ui-kit/commit/664771b5e3bfb7142b78dbc836554aba5d117b1a))
- **atomic:** make magnifying glass fluid width on no results ([#1206](https://github.com/coveo/ui-kit/issues/1206)) ([c3ed24d](https://github.com/coveo/ui-kit/commit/c3ed24da04aa6956453b4b8ee9c42bc4b6fc8b51))

## [1.0.6](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.0.5...@coveo/atomic@1.0.6) (2021-09-16)

### Bug Fixes

- **atomic:** change selected facet box from border to box-shadow ([#1208](https://github.com/coveo/ui-kit/issues/1208)) ([cb32eaa](https://github.com/coveo/ui-kit/commit/cb32eaa208f96db6f131a87ca55109a55167492b))

## [1.0.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.0.4...@coveo/atomic@1.0.5) (2021-09-16)

**Note:** Version bump only for package @coveo/atomic

## [1.0.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.0.3...@coveo/atomic@1.0.4) (2021-09-15)

**Note:** Version bump only for package @coveo/atomic

## [1.0.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.0.2...@coveo/atomic@1.0.3) (2021-09-15)

### Bug Fixes

- **headless:** fix no results back analytics event ([#1202](https://github.com/coveo/ui-kit/issues/1202)) ([635c40a](https://github.com/coveo/ui-kit/commit/635c40ad3cc0af69506c0eaa646c1f7a4768c361))

## [1.0.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.0.1...@coveo/atomic@1.0.2) (2021-09-14)

**Note:** Version bump only for package @coveo/atomic

## [1.0.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@1.0.0...@coveo/atomic@1.0.1) (2021-09-14)

### Bug Fixes

- **headless:** fix folding load collection ([#1199](https://github.com/coveo/ui-kit/issues/1199)) ([983e56e](https://github.com/coveo/ui-kit/commit/983e56e3a0e6598ac8d7cb109906b3833a72946f))

# [1.0.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.75.1...@coveo/atomic@1.0.0) (2021-09-13)

**Note:** Version bump only for package @coveo/atomic

## [0.75.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.75.0...@coveo/atomic@0.75.1) (2021-09-10)

**Note:** Version bump only for package @coveo/atomic

# [0.75.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.74.10...@coveo/atomic@0.75.0) (2021-09-10)

### Features

- **atomic:** add search-box v1 ([#1184](https://github.com/coveo/ui-kit/issues/1184)) ([41702f9](https://github.com/coveo/ui-kit/commit/41702f987a5d943f08b752736603b1446680f1be))

## [0.74.10](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.74.9...@coveo/atomic@0.74.10) (2021-09-09)

**Note:** Version bump only for package @coveo/atomic

## [0.74.9](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.74.8...@coveo/atomic@0.74.9) (2021-09-03)

**Note:** Version bump only for package @coveo/atomic

## [0.74.8](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.74.7...@coveo/atomic@0.74.8) (2021-09-03)

### Bug Fixes

- **uikit:** regenerate package lock files ([#1170](https://github.com/coveo/ui-kit/issues/1170)) ([e67165a](https://github.com/coveo/ui-kit/commit/e67165a83a3b37e4f9b89f956113dd8ded28a15a))

## [0.74.7](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.74.6...@coveo/atomic@0.74.7) (2021-09-02)

### Bug Fixes

- **atomic:** add toggle on search interface host element on no results ([#1157](https://github.com/coveo/ui-kit/issues/1157)) ([3529d9a](https://github.com/coveo/ui-kit/commit/3529d9aadfa28821d3125593837d78a60489cb8b))
- **atomic:** import only base styles to prevent font-size override ([#1172](https://github.com/coveo/ui-kit/issues/1172)) ([3d744fb](https://github.com/coveo/ui-kit/commit/3d744fb6b132ccf479b826daa891fbad6f75031b))

## [0.74.6](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.74.5...@coveo/atomic@0.74.6) (2021-09-01)

### Bug Fixes

- **atomic:** center refine modal contents ([#1162](https://github.com/coveo/ui-kit/issues/1162)) ([52681ab](https://github.com/coveo/ui-kit/commit/52681ab7375b95d61605ab557a518692dc61491c))

## [0.74.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.74.4...@coveo/atomic@0.74.5) (2021-09-01)

### Bug Fixes

- **atomic:** fix breadcrumb alignment to baseline ([#1156](https://github.com/coveo/ui-kit/issues/1156)) ([13fde08](https://github.com/coveo/ui-kit/commit/13fde08dd339944cde4489488350da2f7a9e413f))
- **atomic:** made result list not dynamically remove placeholders ([#1169](https://github.com/coveo/ui-kit/issues/1169)) ([9b80d05](https://github.com/coveo/ui-kit/commit/9b80d053187bf6ca6585cbf26b26b4c7f8e1c775))

## [0.74.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.74.3...@coveo/atomic@0.74.4) (2021-09-01)

**Note:** Version bump only for package @coveo/atomic

## [0.74.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.74.2...@coveo/atomic@0.74.3) (2021-08-31)

### Bug Fixes

- **atomic:** add check before removing result list placeholder ([#1154](https://github.com/coveo/ui-kit/issues/1154)) ([3a161a0](https://github.com/coveo/ui-kit/commit/3a161a0cca53136fcac6fe6a8349be7f3fdf636d))
- **atomic:** fix missing max-width on breadcrrumb ([#1155](https://github.com/coveo/ui-kit/issues/1155)) ([63682e7](https://github.com/coveo/ui-kit/commit/63682e7e8c8381b91d19f809ecc746b7da1fb2ca))
- **atomic:** fixed condition to show loading animation ([#1161](https://github.com/coveo/ui-kit/issues/1161)) ([47daaee](https://github.com/coveo/ui-kit/commit/47daaee99c7b3184fb22001bcf47dfb0d2f39037))

## [0.74.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.74.1...@coveo/atomic@0.74.2) (2021-08-31)

**Note:** Version bump only for package @coveo/atomic

## [0.74.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.74.0...@coveo/atomic@0.74.1) (2021-08-31)

### Bug Fixes

- **atomic:** cleanup ripple when animation finish ([#1153](https://github.com/coveo/ui-kit/issues/1153)) ([4373044](https://github.com/coveo/ui-kit/commit/437304438ffc6c9824e73cf4fab86944a3a55d5f))

# [0.74.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.73.2...@coveo/atomic@0.74.0) (2021-08-31)

### Features

- **atomic:** made grid results fill remaining screen width ([#1140](https://github.com/coveo/ui-kit/issues/1140)) ([784f232](https://github.com/coveo/ui-kit/commit/784f23236cd7f59c4137f7b922f60120717aba65))

### Performance Improvements

- **atomic:** slightly improved performance while rendering results ([#1132](https://github.com/coveo/ui-kit/issues/1132)) ([9418f8c](https://github.com/coveo/ui-kit/commit/9418f8ccf1968e6264bf54db0e9ef706e617521d))

## [0.73.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.73.1...@coveo/atomic@0.73.2) (2021-08-30)

**Note:** Version bump only for package @coveo/atomic

## [0.73.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.73.0...@coveo/atomic@0.73.1) (2021-08-30)

**Note:** Version bump only for package @coveo/atomic

# [0.73.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.72.0...@coveo/atomic@0.73.0) (2021-08-30)

### Features

- **atomic:** added maximum width for mobile list & grid results with large images ([#1141](https://github.com/coveo/ui-kit/issues/1141)) ([c7e7fba](https://github.com/coveo/ui-kit/commit/c7e7fba17a162d06ebb645ef0c798072a7de5eb4))
- **atomic:** keep placeholders while results are rendering ([#1137](https://github.com/coveo/ui-kit/issues/1137)) ([72b189a](https://github.com/coveo/ui-kit/commit/72b189a755540c3c3741aca0fcd9c64cfd90ac6a))

# [0.72.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.71.1...@coveo/atomic@0.72.0) (2021-08-27)

### Features

- **atomic:** used InteractiveResult controller with atomic-result-link ([#1139](https://github.com/coveo/ui-kit/issues/1139)) ([51af1e3](https://github.com/coveo/ui-kit/commit/51af1e3ab01fbb77c3ef7d2d7485e794de9c4e92))

## [0.71.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.71.0...@coveo/atomic@0.71.1) (2021-08-27)

**Note:** Version bump only for package @coveo/atomic

# [0.71.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.70.2...@coveo/atomic@0.71.0) (2021-08-26)

### Features

- **atomic:** create v1 Pager & Result per Page Components ([#1123](https://github.com/coveo/ui-kit/issues/1123)) ([6a88bb3](https://github.com/coveo/ui-kit/commit/6a88bb3085fab588f8709f5d5dc487a843509ba8))

## [0.70.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.70.1...@coveo/atomic@0.70.2) (2021-08-26)

**Note:** Version bump only for package @coveo/atomic

## [0.70.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.70.0...@coveo/atomic@0.70.1) (2021-08-25)

**Note:** Version bump only for package @coveo/atomic

# [0.70.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.69.1...@coveo/atomic@0.70.0) (2021-08-25)

### Features

- **atomic:** new V1 atomic-breadbox component ([#1117](https://github.com/coveo/ui-kit/issues/1117)) ([a775987](https://github.com/coveo/ui-kit/commit/a7759878c21d4b534ab326671ce8bed8e7ce326c))

## [0.69.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.69.0...@coveo/atomic@0.69.1) (2021-08-23)

### Bug Fixes

- **atomic,headless:** fix result rendering by adding searchResponseId ([#1118](https://github.com/coveo/ui-kit/issues/1118)) ([b16dd65](https://github.com/coveo/ui-kit/commit/b16dd65c38f568572c02a6a8e08ea1bfe4b8e74e))

# [0.69.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.68.1...@coveo/atomic@0.69.0) (2021-08-23)

### Features

- **atomic:** added placeholder for table result list ([#1115](https://github.com/coveo/ui-kit/issues/1115)) ([80dd249](https://github.com/coveo/ui-kit/commit/80dd249d9d2faf11591c91f850cf09f320bdab46))
- **atomic:** added pulse animation while results are being replaced ([#1116](https://github.com/coveo/ui-kit/issues/1116)) ([a878662](https://github.com/coveo/ui-kit/commit/a8786622b622ddb79690cb762073778b649dfec6))

## [0.68.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.68.0...@coveo/atomic@0.68.1) (2021-08-20)

**Note:** Version bump only for package @coveo/atomic

# [0.68.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.67.2...@coveo/atomic@0.68.0) (2021-08-20)

### Features

- **atomic:** added atomic-result-multi-text ([#1095](https://github.com/coveo/ui-kit/issues/1095)) ([54f9b39](https://github.com/coveo/ui-kit/commit/54f9b397de15f184d8271a3de14fd0d71652a9a3))
- **atomic:** made result font sizes personalize-able with CSS variables ([#1110](https://github.com/coveo/ui-kit/issues/1110)) ([5810b0f](https://github.com/coveo/ui-kit/commit/5810b0fcfee3809d6327b95762079cabec0b1210))

## [0.67.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.67.1...@coveo/atomic@0.67.2) (2021-08-19)

**Note:** Version bump only for package @coveo/atomic

## [0.67.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.67.0...@coveo/atomic@0.67.1) (2021-08-19)

### Bug Fixes

- **atomic:** fixed atomic-icon for Safari ([#1112](https://github.com/coveo/ui-kit/issues/1112)) ([74a6ab4](https://github.com/coveo/ui-kit/commit/74a6ab40c7c68ef1b14941adf583f476a5c93e6e))

# [0.67.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.66.2...@coveo/atomic@0.67.0) (2021-08-18)

### Bug Fixes

- **atomic:** fix v1.html ([#1111](https://github.com/coveo/ui-kit/issues/1111)) ([de12ece](https://github.com/coveo/ui-kit/commit/de12eceb6ac4408fb4f9f6fe0782c2ac2d640008))

### Features

- **atomic:** added placeholder for v1 list and grid results ([#1109](https://github.com/coveo/ui-kit/issues/1109)) ([5ff84da](https://github.com/coveo/ui-kit/commit/5ff84dadc59c2d3dfcf05a93eed290894124c587))
- **atomic:** create & reuse functional Button component ([#1108](https://github.com/coveo/ui-kit/issues/1108)) ([7ff0340](https://github.com/coveo/ui-kit/commit/7ff0340abf939b69a04b2e3be4aced11dd6f85ba))

## [0.66.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.66.1...@coveo/atomic@0.66.2) (2021-08-18)

**Note:** Version bump only for package @coveo/atomic

## [0.66.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.66.0...@coveo/atomic@0.66.1) (2021-08-18)

### Bug Fixes

- **atomic:** made desktop and mobile [@screen](https://github.com/screen) directives mutually exclusive ([#1105](https://github.com/coveo/ui-kit/issues/1105)) ([b026e9b](https://github.com/coveo/ui-kit/commit/b026e9bc5bee0f53b3f215574f34149e3755b72d))

# [0.66.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.65.0...@coveo/atomic@0.66.0) (2021-08-17)

### Features

- **atomic:** style atomic-sort-dropdown for v1 & add a sort dropdown to the atomic-refine-modal ([#1102](https://github.com/coveo/ui-kit/issues/1102)) ([de7b1d4](https://github.com/coveo/ui-kit/commit/de7b1d4d57e92f92318b5f27e7ad09ead58f0e1a))

# [0.65.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.64.0...@coveo/atomic@0.65.0) (2021-08-17)

### Features

- **atomic:** added atomic-format-\* support to atomic-result-number ([#1096](https://github.com/coveo/ui-kit/issues/1096)) ([b222565](https://github.com/coveo/ui-kit/commit/b22256574fa716b927f5fe29573c1e70c143c659))

# [0.64.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.63.1...@coveo/atomic@0.64.0) (2021-08-17)

### Features

- **atomic:** add refine toggle button and modal components, rework v1.html layout ([#1079](https://github.com/coveo/ui-kit/issues/1079)) ([23a0ebd](https://github.com/coveo/ui-kit/commit/23a0ebdc280cfaaaf932f83a4846df91e81ce5f9))

## [0.63.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.63.0...@coveo/atomic@0.63.1) (2021-08-16)

### Bug Fixes

- **atomic:** fix no results page query encoding characters ([#1088](https://github.com/coveo/ui-kit/issues/1088)) ([709605a](https://github.com/coveo/ui-kit/commit/709605a9a1a0edc2345b196df3ba7a56d222261d))

# [0.63.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.62.0...@coveo/atomic@0.63.0) (2021-08-16)

### Features

- **atomic:** atomic load more results ([#1077](https://github.com/coveo/ui-kit/issues/1077)) ([67b6bbc](https://github.com/coveo/ui-kit/commit/67b6bbcd58a0c9bbf1b42722e5793e2022837dd8))

# [0.62.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.61.0...@coveo/atomic@0.62.0) (2021-08-13)

### Features

- **atomic:** added atomic-result-rating component ([#1080](https://github.com/coveo/ui-kit/issues/1080)) ([5d3332f](https://github.com/coveo/ui-kit/commit/5d3332fde519b223ad7b9fcfb20cfcb8b1edbf7b))
- **atomic:** changed appearance of quickview button ([#1087](https://github.com/coveo/ui-kit/issues/1087)) ([94cde86](https://github.com/coveo/ui-kit/commit/94cde86194d6d159ef2fc9bbdb9dc0ef59c4b187))
- **atomic:** gave opinionated style to visual section ([2b77bf6](https://github.com/coveo/ui-kit/commit/2b77bf6cc4cfca6cdad2186398a55e18cad895d2))

# [0.61.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.60.2...@coveo/atomic@0.61.0) (2021-08-13)

### Bug Fixes

- **atomic:** made table refresh when sort or filters are changed ([#1082](https://github.com/coveo/ui-kit/issues/1082)) ([469a4b0](https://github.com/coveo/ui-kit/commit/469a4b0f138a313d3fd091dc2ad271502f074ad0))

### Features

- **atomic:** limited height of excerpt section ([#1089](https://github.com/coveo/ui-kit/issues/1089)) ([9280dc7](https://github.com/coveo/ui-kit/commit/9280dc7ed92479c179e0080312e4fb9d57bab831))

## [0.60.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.60.1...@coveo/atomic@0.60.2) (2021-08-13)

**Note:** Version bump only for package @coveo/atomic

## [0.60.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.60.0...@coveo/atomic@0.60.1) (2021-08-13)

**Note:** Version bump only for package @coveo/atomic

# [0.60.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.59.2...@coveo/atomic@0.60.0) (2021-08-12)

### Features

- **atomic:** added padding to table result list ([#1083](https://github.com/coveo/ui-kit/issues/1083)) ([7e64b14](https://github.com/coveo/ui-kit/commit/7e64b14ddc3459ad1b0e0030416312e12a7771ca))

## [0.59.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.59.1...@coveo/atomic@0.59.2) (2021-08-12)

**Note:** Version bump only for package @coveo/atomic

## [0.59.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.59.0...@coveo/atomic@0.59.1) (2021-08-11)

### Bug Fixes

- **atomic:** fix text overflow on Category Facet ([5f24fd9](https://github.com/coveo/ui-kit/commit/5f24fd968eb0349b92a2d5b7404460435f2fcbbd))

# [0.59.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.58.0...@coveo/atomic@0.59.0) (2021-08-11)

### Features

- **atomic:** added atomic-result-fields-list component ([#1073](https://github.com/coveo/ui-kit/issues/1073)) ([af4759a](https://github.com/coveo/ui-kit/commit/af4759a565100706150a79324696a39ed1d3a4ed))

# [0.58.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.57.0...@coveo/atomic@0.58.0) (2021-08-10)

### Features

- **atomic:** added atomic-icon component ([#1059](https://github.com/coveo/ui-kit/issues/1059)) ([81fae2c](https://github.com/coveo/ui-kit/commit/81fae2c73c71ef736f513cdd4d4090b4af2d368d))

# [0.57.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.56.1...@coveo/atomic@0.57.0) (2021-08-10)

### Features

- **atomic:** query-summary-v1 ([#1060](https://github.com/coveo/ui-kit/issues/1060)) ([95e87ab](https://github.com/coveo/ui-kit/commit/95e87ab18e524c3c1ce2036be12c23290a412986))

## [0.56.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.56.0...@coveo/atomic@0.56.1) (2021-08-10)

### Bug Fixes

- **atomic:** increase memory for building atomic ([#1064](https://github.com/coveo/ui-kit/issues/1064)) ([f820660](https://github.com/coveo/ui-kit/commit/f8206605097a1099b2d451041b5507c19657ba48))

# [0.56.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.55.0...@coveo/atomic@0.56.0) (2021-08-10)

### Features

- **atomic:** add ripple effect to clickable facet elements ([#1058](https://github.com/coveo/ui-kit/issues/1058)) ([1a2c0ee](https://github.com/coveo/ui-kit/commit/1a2c0ee071c131f17535551e77e3a8df349d65dc))

# [0.55.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.54.1...@coveo/atomic@0.55.0) (2021-08-10)

### Features

- **headless:** allow relative redirection urls, communicate state using localstorage ([#1042](https://github.com/coveo/ui-kit/issues/1042)) ([9d8d0cb](https://github.com/coveo/ui-kit/commit/9d8d0cb922f0abf57b44bbe70e36202c168bffd3))

## [0.54.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.54.0...@coveo/atomic@0.54.1) (2021-08-09)

### Bug Fixes

- **atomic:** fixed new assets directory being created on each build ([#1061](https://github.com/coveo/ui-kit/issues/1061)) ([ee9ce36](https://github.com/coveo/ui-kit/commit/ee9ce36c2c8e5f9315c5c7d8903e191823f93366))

# [0.54.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.53.0...@coveo/atomic@0.54.0) (2021-08-05)

### Features

- **atomic:** no results page ([#1048](https://github.com/coveo/ui-kit/issues/1048)) ([63801a2](https://github.com/coveo/ui-kit/commit/63801a2b76d5af659007089d412789d8e1023e38))

# [0.53.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.52.0...@coveo/atomic@0.53.0) (2021-08-05)

### Features

- **atomic:** add outline color & ring color ([#1057](https://github.com/coveo/ui-kit/issues/1057)) ([738c3ba](https://github.com/coveo/ui-kit/commit/738c3ba81b2b38cee253dc8cbbf491aceb2bcb97))
- **atomic:** atomic v1 templates ([#907](https://github.com/coveo/ui-kit/issues/907)) ([46ae282](https://github.com/coveo/ui-kit/commit/46ae28246d965f3dad42a3ef20fbb4347ae8b8cd))

# [0.52.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.51.1...@coveo/atomic@0.52.0) (2021-08-04)

### Features

- **atomic:** rework hover & focus effects on facet elements ([#1052](https://github.com/coveo/ui-kit/issues/1052)) ([cd4a549](https://github.com/coveo/ui-kit/commit/cd4a549eb694d4f994501dfd7c773bda0d07108e))

## [0.51.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.51.0...@coveo/atomic@0.51.1) (2021-08-04)

**Note:** Version bump only for package @coveo/atomic

# [0.51.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.50.2...@coveo/atomic@0.51.0) (2021-08-02)

### Features

- **atomic:** add Category Facet Search Results ([#1034](https://github.com/coveo/ui-kit/issues/1034)) ([ba684dd](https://github.com/coveo/ui-kit/commit/ba684dde67209c3bc4a91a4453659b81fed8ae2a))
- **atomic:** atomic color facet new components ([#1003](https://github.com/coveo/ui-kit/issues/1003)) ([d080516](https://github.com/coveo/ui-kit/commit/d080516c14dd36e82b4f60c26e597ce66ea7529c))

## [0.50.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.50.1...@coveo/atomic@0.50.2) (2021-08-02)

**Note:** Version bump only for package @coveo/atomic

## [0.50.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.50.0...@coveo/atomic@0.50.1) (2021-07-30)

**Note:** Version bump only for package @coveo/atomic

# [0.50.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.49.1...@coveo/atomic@0.50.0) (2021-07-30)

### Features

- **atomic:** add Category Facet values ([#1028](https://github.com/coveo/ui-kit/issues/1028)) ([e58b644](https://github.com/coveo/ui-kit/commit/e58b64416a85d66bf5256bc4e7577acb1dd74218))

## [0.49.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.49.0...@coveo/atomic@0.49.1) (2021-07-30)

**Note:** Version bump only for package @coveo/atomic

# [0.49.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.48.1...@coveo/atomic@0.49.0) (2021-07-30)

### Features

- **atomic:** add category facet v1 skeleton ([#1023](https://github.com/coveo/ui-kit/issues/1023)) ([34b3d31](https://github.com/coveo/ui-kit/commit/34b3d3156b5194161498480e3e9f936e980db29b))

## [0.48.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.48.0...@coveo/atomic@0.48.1) (2021-07-29)

**Note:** Version bump only for package @coveo/atomic

# [0.48.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.47.3...@coveo/atomic@0.48.0) (2021-07-29)

### Bug Fixes

- **atomic:** rating and rating range facet ranges end not inclusive ([#1010](https://github.com/coveo/ui-kit/issues/1010)) ([477251b](https://github.com/coveo/ui-kit/commit/477251b2dee716c55e2188a2116cc10603c3125d))

### Features

- **atomic:** added localization to atomic-result-text ([#1025](https://github.com/coveo/ui-kit/issues/1025)) ([1622dff](https://github.com/coveo/ui-kit/commit/1622dffbd3ef5939f58861c7a0512193c8c4efb6))

## [0.47.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.47.2...@coveo/atomic@0.47.3) (2021-07-29)

**Note:** Version bump only for package @coveo/atomic

## [0.47.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.47.1...@coveo/atomic@0.47.2) (2021-07-28)

**Note:** Version bump only for package @coveo/atomic

## [0.47.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.47.0...@coveo/atomic@0.47.1) (2021-07-28)

**Note:** Version bump only for package @coveo/atomic

# [0.47.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.46.0...@coveo/atomic@0.47.0) (2021-07-28)

### Features

- **headless:** add timezone to engines config, deprecate useLocalTime for buildDateRange ([#1006](https://github.com/coveo/ui-kit/issues/1006)) ([abe64be](https://github.com/coveo/ui-kit/commit/abe64be498600e0d722aef6d1a2c34a8fc171f98))

# [0.46.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.45.1...@coveo/atomic@0.46.0) (2021-07-28)

### Features

- **atomic:** support Facet Value Captions ([#997](https://github.com/coveo/ui-kit/issues/997)) ([aa9bc6e](https://github.com/coveo/ui-kit/commit/aa9bc6eb71b71367c934b14f11e80cdc5777a754))

## [0.45.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.45.0...@coveo/atomic@0.45.1) (2021-07-27)

### Bug Fixes

- **atomic:** add prop validation for Facets string literals ([#999](https://github.com/coveo/ui-kit/issues/999)) ([dd0fa63](https://github.com/coveo/ui-kit/commit/dd0fa63ed67812df90fd3e07578faa4c1e632054))

# [0.45.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.44.0...@coveo/atomic@0.45.0) (2021-07-26)

### Features

- **atomic:** rating Range Facet Component ([#988](https://github.com/coveo/ui-kit/issues/988)) ([7661c77](https://github.com/coveo/ui-kit/commit/7661c77071a59c2391ef0845d3c4720b5737036c))

# [0.44.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.43.2...@coveo/atomic@0.44.0) (2021-07-26)

### Features

- **atomic:** add relative ranges & date picker to Timeframe Facet ([#989](https://github.com/coveo/ui-kit/issues/989)) ([57ba7c2](https://github.com/coveo/ui-kit/commit/57ba7c26700863cad0220080a22bc69121c63a26))

## [0.43.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.43.1...@coveo/atomic@0.43.2) (2021-07-23)

**Note:** Version bump only for package @coveo/atomic

## [0.43.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.43.0...@coveo/atomic@0.43.1) (2021-07-23)

**Note:** Version bump only for package @coveo/atomic

# [0.43.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.42.4...@coveo/atomic@0.43.0) (2021-07-23)

### Features

- **atomic:** atomic rating facet star display ([#972](https://github.com/coveo/ui-kit/issues/972)) ([719034a](https://github.com/coveo/ui-kit/commit/719034a9225713916a7318012be8d5703ad8e7c8))

## [0.42.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.42.3...@coveo/atomic@0.42.4) (2021-07-21)

**Note:** Version bump only for package @coveo/atomic

## [0.42.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.42.2...@coveo/atomic@0.42.3) (2021-07-20)

**Note:** Version bump only for package @coveo/atomic

## [0.42.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.42.1...@coveo/atomic@0.42.2) (2021-07-15)

**Note:** Version bump only for package @coveo/atomic

## [0.42.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.42.0...@coveo/atomic@0.42.1) (2021-07-15)

**Note:** Version bump only for package @coveo/atomic

# [0.42.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.41.0...@coveo/atomic@0.42.0) (2021-07-14)

### Features

- **headless:** improve standalone search box experience ([#962](https://github.com/coveo/ui-kit/issues/962)) ([e7c6d22](https://github.com/coveo/ui-kit/commit/e7c6d22d779cdde02d122f05e497de4d6c4ccfea))

# [0.41.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.40.2...@coveo/atomic@0.41.0) (2021-07-14)

### Features

- **atomic:** atomic rating facet max value prop ([#963](https://github.com/coveo/ui-kit/issues/963)) ([62ddf43](https://github.com/coveo/ui-kit/commit/62ddf436654a7f2cc65e62f7fdc84b17c6a52b2d))

## [0.40.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.40.1...@coveo/atomic@0.40.2) (2021-07-13)

### Bug Fixes

- **atomic:** various numeric facet v1 fixes & improvements ([#958](https://github.com/coveo/ui-kit/issues/958)) ([8fb78a2](https://github.com/coveo/ui-kit/commit/8fb78a21f6d9197aa694981c67295ba7f942b8e2))

## [0.40.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.40.0...@coveo/atomic@0.40.1) (2021-07-13)

**Note:** Version bump only for package @coveo/atomic

# [0.40.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.39.3...@coveo/atomic@0.40.0) (2021-07-09)

### Features

- **atomic:** skeleton for Atomic-Rating-Facet ([#957](https://github.com/coveo/ui-kit/issues/957)) ([0639e63](https://github.com/coveo/ui-kit/commit/0639e632c9d2169ad1a6b88761bd2b5c47fde8d2))

## [0.39.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.39.2...@coveo/atomic@0.39.3) (2021-07-09)

**Note:** Version bump only for package @coveo/atomic

## [0.39.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.39.1...@coveo/atomic@0.39.2) (2021-07-08)

**Note:** Version bump only for package @coveo/atomic

## [0.39.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.39.0...@coveo/atomic@0.39.1) (2021-07-08)

**Note:** Version bump only for package @coveo/atomic

# [0.39.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.38.1...@coveo/atomic@0.39.0) (2021-07-08)

### Features

- **atomic:** add facet format method to Atomic store ([#952](https://github.com/coveo/ui-kit/issues/952)) ([6a295ac](https://github.com/coveo/ui-kit/commit/6a295acf57007c0cfc90e6b63fb96bdda9b1357c))

## [0.38.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.38.0...@coveo/atomic@0.38.1) (2021-07-08)

**Note:** Version bump only for package @coveo/atomic

# [0.38.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.37.0...@coveo/atomic@0.38.0) (2021-07-07)

### Features

- **atomic:** add facet search highlights ([#945](https://github.com/coveo/ui-kit/issues/945)) ([009b16e](https://github.com/coveo/ui-kit/commit/009b16e7126c4c02977a30e49020fcf66caff974))

# [0.37.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.36.1...@coveo/atomic@0.37.0) (2021-07-07)

### Bug Fixes

- **atomic:** fix atomic-numeric-facet-v1 render condition ([#949](https://github.com/coveo/ui-kit/issues/949)) ([251ca40](https://github.com/coveo/ui-kit/commit/251ca40ced276af98f8987e6ed949c4730ca0384))

### Features

- **atomic:** rework placeholders style ([#948](https://github.com/coveo/ui-kit/issues/948)) ([e60182a](https://github.com/coveo/ui-kit/commit/e60182abb08bf71fe0f96c8850e9d39ac419d361))

## [0.36.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.36.0...@coveo/atomic@0.36.1) (2021-07-06)

**Note:** Version bump only for package @coveo/atomic

# [0.36.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.35.6...@coveo/atomic@0.36.0) (2021-07-06)

### Features

- **atomic:** add numeric facet custom input ([#941](https://github.com/coveo/ui-kit/issues/941)) ([b1f2ecd](https://github.com/coveo/ui-kit/commit/b1f2ecd0b2d660d888bc2688ba6ca6760f773e74))

## [0.35.6](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.35.5...@coveo/atomic@0.35.6) (2021-07-06)

**Note:** Version bump only for package @coveo/atomic

## [0.35.5](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.35.4...@coveo/atomic@0.35.5) (2021-07-05)

**Note:** Version bump only for package @coveo/atomic

## [0.35.4](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.35.3...@coveo/atomic@0.35.4) (2021-07-02)

**Note:** Version bump only for package @coveo/atomic

## [0.35.3](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.35.2...@coveo/atomic@0.35.3) (2021-07-02)

**Note:** Version bump only for package @coveo/atomic

## [0.35.2](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.35.1...@coveo/atomic@0.35.2) (2021-07-02)

**Note:** Version bump only for package @coveo/atomic

## [0.35.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.35.0...@coveo/atomic@0.35.1) (2021-06-30)

**Note:** Version bump only for package @coveo/atomic

# [0.35.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.34.1...@coveo/atomic@0.35.0) (2021-06-30)

### Features

- **atomic:** theme changes ([#929](https://github.com/coveo/ui-kit/issues/929)) ([705e7d0](https://github.com/coveo/ui-kit/commit/705e7d0d78e67dc60c78867b59e712f1fa1ef06f))

## [0.34.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.34.0...@coveo/atomic@0.34.1) (2021-06-29)

### Bug Fixes

- **atomic:** various css improvements for facets v1 ([#923](https://github.com/coveo/ui-kit/issues/923)) ([a4c15d9](https://github.com/coveo/ui-kit/commit/a4c15d9a292d9bbf21b81839c19ec31f223f7f7b))

# [0.34.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.33.1...@coveo/atomic@0.34.0) (2021-06-29)

### Features

- **atomic:** add "state" classes on facet for display management ([#921](https://github.com/coveo/ui-kit/issues/921)) ([4ba51fa](https://github.com/coveo/ui-kit/commit/4ba51fa08bce80994badaa26ec4d1c454172a1c2))
- **atomic:** add specific error message for organization paused ([#925](https://github.com/coveo/ui-kit/issues/925)) ([883a36d](https://github.com/coveo/ui-kit/commit/883a36d755ddc8fb22cfe87a28fc2909cd0bd0af))

## [0.33.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.33.0...@coveo/atomic@0.33.1) (2021-06-25)

**Note:** Version bump only for package @coveo/atomic

# [0.33.0](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.32.1...@coveo/atomic@0.33.0) (2021-06-23)

### Features

- **atomic:** scroll to top of the "scrollContainer" when interacting with Pager ([#922](https://github.com/coveo/ui-kit/issues/922)) ([342080a](https://github.com/coveo/ui-kit/commit/342080ad8de2741e0da728c7faca1b824a463119))

## [0.32.1](https://github.com/coveo/ui-kit/compare/@coveo/atomic@0.32.0...@coveo/atomic@0.32.1) (2021-06-23)

**Note:** Version bump only for package @coveo/atomic

## 0.32.0

### Features

- **headless:** v1 breaking changes ([#876](https://github.com/coveo/ui-kit/issues/876)) ([25a83d0](https://github.com/coveo/ui-kit/commit/25a83d0d08b758478b8941c0636d1948bb11cb59))

## 0.31.1

## 0.31.0

### Features

- **atomic:** add formats for new numeric facet ([#911](https://github.com/coveo/ui-kit/issues/911)) ([aca6a25](https://github.com/coveo/ui-kit/commit/aca6a25538874a748ae9690af3a7bee7e7208817))

## 0.30.0

## 0.29.1

## 0.29.0

## 0.28.1

## 0.28.0

### Features

- **atomic:** add manual ranges for new numeric facet ([#903](https://github.com/coveo/ui-kit/issues/903)) ([8477e33](https://github.com/coveo/ui-kit/commit/8477e33f577d646fd967d00de3297e5553a3e7b0))

## 0.27.0

## 0.26.0

### Features

- **atomic:** create new numeric facet with basic functionality ([#900](https://github.com/coveo/ui-kit/issues/900)) ([50b1578](https://github.com/coveo/ui-kit/commit/50b1578e0653809edcb0f743088172d4f424054e))

## 0.25.0

### Features

- **headless:** add single selection feature for facets ([#899](https://github.com/coveo/ui-kit/issues/899)) ([e250d58](https://github.com/coveo/ui-kit/commit/e250d58da7d52795119af885877e1580ddb36e75))

## 0.24.0

## 0.23.6

## 0.23.5

### Bug Fixes

- **atomic:** unsubscribe controllers after delay, if element is still removed from the DOM ([#885](https://github.com/coveo/ui-kit/issues/885)) ([d827428](https://github.com/coveo/ui-kit/commit/d8274288f8a02c99c5473d270183c732bd5323c2))

## 0.23.4

## 0.23.3

### Bug Fixes

- **headless:** fix analytics payload for query suggestion selection ([#881](https://github.com/coveo/ui-kit/issues/881)) ([2b74297](https://github.com/coveo/ui-kit/commit/2b7429777c7c8d2e860fdbb579a4471fe7401c02))

## 0.23.1

## 0.23.0

### Features

- **atomic:** add new facet link & box values ([#874](https://github.com/coveo/ui-kit/issues/874)) ([1aeb7ce](https://github.com/coveo/ui-kit/commit/1aeb7ceb14c6ba8d0910cf94d3fcea1ca9d0d99d))

## 0.22.1

### Bug Fixes

- **atomic,headless:** add new packages to dev files being copied ([#880](https://github.com/coveo/ui-kit/issues/880)) ([36ab657](https://github.com/coveo/ui-kit/commit/36ab6579cf0e301275bfde1f4d668e505842b323))

## 0.22.0

### Features

- **headless:** expose and migrate to new engines ([#872](https://github.com/coveo/ui-kit/issues/872)) ([23e61b3](https://github.com/coveo/ui-kit/commit/23e61b3f344b9e3f20995a21a6958711f64481d5))

## 0.21.0

### Features

- **atomic:** add new facet show more/less buttons ([#871](https://github.com/coveo/ui-kit/issues/871)) ([44c27bd](https://github.com/coveo/ui-kit/commit/44c27bdd2e32c2eae772d720278d0b0c2a78c6bd))

## 0.20.0

### Features

- **atomic:** add new facet checkbox values ([#869](https://github.com/coveo/ui-kit/issues/869)) ([f1b8e6a](https://github.com/coveo/ui-kit/commit/f1b8e6a080cea86dc36ecda749c8afecb5346191))

## 0.19.0

### Features

- **headless,atomic:** added error when losing connection ([#865](https://github.com/coveo/ui-kit/issues/865)) ([37e0dc6](https://github.com/coveo/ui-kit/commit/37e0dc6cbfbfca4b6d9c60c8bd2b2958ea00092f))

## 0.18.0

### Features

- **atomic:** add facet search input + matches ([#864](https://github.com/coveo/ui-kit/issues/864)) ([16ddd5d](https://github.com/coveo/ui-kit/commit/16ddd5d1014c1d79369fd85335742e6f2f8ed563))

## 0.17.0

### Bug Fixes

- **atomic:** re-render FacetManager's content when language changes ([#861](https://github.com/coveo/ui-kit/issues/861)) ([aae598d](https://github.com/coveo/ui-kit/commit/aae598d1a5092811c5b6a67bf91688308a58f91e))

### Features

- **headless:** allow algorithm choice for Range Facets (equiprobable vs even distribution) ([#843](https://github.com/coveo/ui-kit/issues/843)) ([b1c5051](https://github.com/coveo/ui-kit/commit/b1c50513e0e24745ac90692a0ef32a62be6d8a75))

## 0.16.2

## 0.16.1

## 0.16.0

### Features

- **atomic:** add new facet header + wrapper ([#858](https://github.com/coveo/ui-kit/issues/858)) ([c6301ec](https://github.com/coveo/ui-kit/commit/c6301ecd5926638a99fd295f4add6fdf6d80be26))

## 0.15.6

## 0.15.5

## 0.15.4

## 0.15.3

## 0.15.2

## 0.15.0

### Bug Fixes

- **atomic,headless:** change update hash strategy of the url manager ([#825](https://github.com/coveo/ui-kit/issues/825)) ([83b91ab](https://github.com/coveo/ui-kit/commit/83b91ab6ba954bcfbca8d79f292a03c09ab90ed9))
- **atomic,headless:** url manager only updates when the paramaters values change and not their order ([#834](https://github.com/coveo/ui-kit/issues/834)) ([5afb188](https://github.com/coveo/ui-kit/commit/5afb18815d7705fe287418cefec0721b8a781cd7))

### Features

- **atomic:** prepare the terrain for v1 ([#840](https://github.com/coveo/ui-kit/issues/840)) ([173a109](https://github.com/coveo/ui-kit/commit/173a109938963756a6a873e2103f451bf38aadf1))

## 0.14.2

### Bug Fixes

- **atomic:** on date ranges, if no start date is set, current date is used, fix error message ([#819](https://github.com/coveo/ui-kit/issues/819)) ([fc6a7fd](https://github.com/coveo/ui-kit/commit/fc6a7fdf433cd4aaadc198a142acaf44503b6982))

## 0.14.1

## 0.14.0

## 0.14.0-alpha.8

## 0.14.0-alpha.7

### Features

- **atomic,headless:** quickview maximumDocumentSize parameter ([#800](https://github.com/coveo/ui-kit/issues/800)) ([7e8061f](https://github.com/coveo/ui-kit/commit/7e8061fccac9051fd4c4895b38afb03edabedf88))

## 0.14.0-alpha.6

### Bug Fixes

- **headless:** register missing reducers when needed ([#818](https://github.com/coveo/ui-kit/issues/818)) ([ee9cc89](https://github.com/coveo/ui-kit/commit/ee9cc8965a7bcaeab69693a432eb29a580a2f8de))

## 0.14.0-alpha.5

## 0.14.0-alpha.4

## 0.14.0-alpha.3

## 0.14.0-alpha.2

## 0.14.0-alpha.1

## 0.14.0-alpha.0

## 0.13.1

## 0.13.1-alpha.0

### Bug Fixes

- **atomic:** category facet x overflow & breadcrumb x position ([#790](https://github.com/coveo/ui-kit/issues/790)) ([b373b5c](https://github.com/coveo/ui-kit/commit/b373b5c904c435b47403cac554cff249d567c3f0))

## 0.13.0

### Features

- **atomic,headless:** expose facetSearch query in controllers state ([#778](https://github.com/coveo/ui-kit/issues/778)) ([aaf253b](https://github.com/coveo/ui-kit/commit/aaf253bad592e0888efa9f4291c26d5865caa53d))

## 0.13.0-alpha.10

### Bug Fixes

- **atomic:** allow to scroll down mobile facets ([#784](https://github.com/coveo/ui-kit/issues/784)) ([5dc15b5](https://github.com/coveo/ui-kit/commit/5dc15b50c19fc523bcc9ce079589ac04adf61fd3))

## 0.13.0-alpha.9

### Bug Fixes

- **atomic:** various styling issues ([#782](https://github.com/coveo/ui-kit/issues/782)) ([1f74679](https://github.com/coveo/ui-kit/commit/1f74679d644d6b46d82f57c1616a63f7ed00d46d))

## 0.13.0-alpha.8

### Bug Fixes

- **atomic:** use event to resolve parent result ([#771](https://github.com/coveo/ui-kit/issues/771)) ([0635c40](https://github.com/coveo/ui-kit/commit/0635c402160a7cdae2d42d921d855f4b53704311))

## 0.13.0-alpha.7

### Bug Fixes

- **atomic:** fix facet placeholder in mobile mode ([#774](https://github.com/coveo/ui-kit/issues/774)) ([3772ffe](https://github.com/coveo/ui-kit/commit/3772ffe75c853aecc61bffa080d98a68f0be4111))
- **atomic:** prevent result template text elements from overflowing ([#775](https://github.com/coveo/ui-kit/issues/775)) ([5a38a87](https://github.com/coveo/ui-kit/commit/5a38a878e26897542a52c372ede5bc1d35683835))

## 0.13.0-alpha.6

## 0.13.0-alpha.5

## 0.13.0-alpha.4

## 0.13.0-alpha.3

### Bug Fixes

- **atomic:** prevent e2e tests, which rebuilds files ([#767](https://github.com/coveo/ui-kit/issues/767)) ([67ce054](https://github.com/coveo/ui-kit/commit/67ce054466dda5456da32d245d4f36efc8970fe4))

## 0.13.0-alpha.2

### Features

- **atomic:** update general facet style for V0 ([#752](https://github.com/coveo/ui-kit/issues/752)) ([6c21035](https://github.com/coveo/ui-kit/commit/6c210354dd6eb29d3bce73975959132f9066f664))

## 0.13.0-alpha.1

## 0.13.0-alpha.0

## 0.12.0

## 0.12.0-alpha.0

### Features

- **atomic:** set headless language config on atomic language change ([#746](https://github.com/coveo/ui-kit/issues/746)) ([e895404](https://github.com/coveo/ui-kit/commit/e895404d311b5eac19245b46ff7f842979b968d6))

## 0.11.1-alpha.0

### Bug Fixes

- **atomic:** fix wrap for facet mobile ([#748](https://github.com/coveo/ui-kit/issues/748)) ([e9d8fcf](https://github.com/coveo/ui-kit/commit/e9d8fcf958c31ad84017c330c3177c280ed0c299))

## 0.11.0

## 0.11.0-alpha.13

## 0.11.0-alpha.12

## 0.11.0-alpha.11

### Features

- **atomic:** v0 reponsive style ([#741](https://github.com/coveo/ui-kit/issues/741)) ([498169d](https://github.com/coveo/ui-kit/commit/498169da1422c84f3d0671b0ae73b07de06bee46))

## 0.11.0-alpha.10

### Bug Fixes

- **atomic:** fix facet search scrolling & focus issues ([#730](https://github.com/coveo/ui-kit/issues/730)) ([dd94ea6](https://github.com/coveo/ui-kit/commit/dd94ea6441fa4368516b659ff4d1765e0ca8f275))

### Features

- **headless:** add clear method to facet search ([#738](https://github.com/coveo/ui-kit/issues/738)) ([795804e](https://github.com/coveo/ui-kit/commit/795804ebe555ee9842d3ec2eca2cb3fadcbd74b6))

## 0.11.0-alpha.9

### Bug Fixes

- **atomic:** add support for bold font weight variable ([#735](https://github.com/coveo/ui-kit/issues/735)) ([725d956](https://github.com/coveo/ui-kit/commit/725d95649423f2dfade7ae6a69c69aa5fabb0ec3))

## 0.11.0-alpha.8

### Bug Fixes

- **atomic:** reverse facet search highlighting and only match once ([#728](https://github.com/coveo/ui-kit/issues/728)) ([af3ad70](https://github.com/coveo/ui-kit/commit/af3ad70b7511d78f98ca345301cd684dcdcfeb3b))

## 1.1.0-alpha.4

### Features

- **atomic:** add facet search "No values found." result ([#727](https://github.com/coveo/ui-kit/issues/727)) ([8bc2f6d](https://github.com/coveo/ui-kit/commit/8bc2f6d5a9d7f03bfd24be7a16eed72ac6300944))

## 1.1.0-alpha.3

## 1.1.0-alpha.2

## 1.1.0-alpha.1

## 1.1.0-alpha.0

## 1.0.1-alpha.1

### Bug Fixes

- **atomic:** organize facet parts & css ([#723](https://github.com/coveo/ui-kit/issues/723)) ([130621d](https://github.com/coveo/ui-kit/commit/130621d5d75cb721ca69a3a5bf82fc2c0e7b33f4))

## 0.11.0-alpha.7

### Features

- **atomic:** manage display & localize show more breadcrumb ([#722](https://github.com/coveo/ui-kit/issues/722)) ([6938080](https://github.com/coveo/ui-kit/commit/6938080c581db189405c2e8614f25b1e441c2550))

## 0.11.0-alpha.6

## 0.11.0-alpha.5

### Bug Fixes

- **atomic:** add original query to did you mean controller ([#675](https://github.com/coveo/ui-kit/issues/675)) ([abe9f22](https://github.com/coveo/ui-kit/commit/abe9f22b25aaf6769247e978864beb7c95a5e000))

### Features

- **atomic:** increase result title font size ([#718](https://github.com/coveo/ui-kit/issues/718)) ([1b9ca8c](https://github.com/coveo/ui-kit/commit/1b9ca8cadcfdc663d3391fc2f33127f259bcc01f))

## 0.11.0-alpha.4

### Bug Fixes

- **atomic:** remove max-with for breadcrumbs and ellipse the content ([#719](https://github.com/coveo/ui-kit/issues/719)) ([afcb583](https://github.com/coveo/ui-kit/commit/afcb5831fb340eff6e129ded811de175a13112b4))

## 0.11.0-alpha.3

### Bug Fixes

- **atomic:** fix default template wrap issue for field values ([#716](https://github.com/coveo/ui-kit/issues/716)) ([d6d0f31](https://github.com/coveo/ui-kit/commit/d6d0f3126872d794f5d18ede31d5cd77a23fcca0))
- **atomic:** make facet count visually consistent ([#715](https://github.com/coveo/ui-kit/issues/715)) ([1ea20cf](https://github.com/coveo/ui-kit/commit/1ea20cf87fa771ac7181d6c4b778846574d137be))

## 0.11.0-alpha.2

## 0.11.0-alpha.1

### Features

- **atomic:** styling changes for printable uri ([#708](https://github.com/coveo/ui-kit/issues/708)) ([cf2b75b](https://github.com/coveo/ui-kit/commit/cf2b75b6c231a40938421038c2d10b47cfdd8c31))
- **atomic:** styling default page search box alignment with results ([#713](https://github.com/coveo/ui-kit/issues/713)) ([613035c](https://github.com/coveo/ui-kit/commit/613035cf79e0f06d9ca5f8d45db83f881513ebd5))

## 0.11.0-alpha.0

### Features

- **atomic:** add atomic-facet-placeholder for loading state ([#710](https://github.com/coveo/ui-kit/issues/710)) ([981fa6f](https://github.com/coveo/ui-kit/commit/981fa6fafe537386e82fe21f22cc21ef03114fff))

## 0.10.1-alpha.0

## 0.10.0

## 0.10.0-alpha.20

### Bug Fixes

- **atomic:** make pager & result-per-page responsive with many elements ([#707](https://github.com/coveo/ui-kit/issues/707)) ([bac3e86](https://github.com/coveo/ui-kit/commit/bac3e86e1c6f9c3475741746a310a3d0dec590fb))

## 0.10.0-alpha.19

### Features

- **atomic:** styling changes for sort dropdown ([#703](https://github.com/coveo/ui-kit/issues/703)) ([c1f0722](https://github.com/coveo/ui-kit/commit/c1f072224eec76b5d718ccb2a9992aac4ed58033))

## 0.10.0-alpha.18

### Features

- **atomic:** change style of field value in default template ([#702](https://github.com/coveo/ui-kit/issues/702)) ([61b9ebc](https://github.com/coveo/ui-kit/commit/61b9ebc1c7d1e3238986995717229aa2df4b0cd7))
- **atomic:** remove enableNavigationButtons prop for Pager ([#704](https://github.com/coveo/ui-kit/issues/704)) ([1ac1c61](https://github.com/coveo/ui-kit/commit/1ac1c613cb65648df4cb52daef2d348b844ab02f))

## 0.10.0-alpha.17

## 0.10.0-alpha.16

## 0.10.0-alpha.15

### Bug Fixes

- **atomic:** facet button always on single line & align text left ([#693](https://github.com/coveo/ui-kit/issues/693)) ([09439fe](https://github.com/coveo/ui-kit/commit/09439fe8a97a5a14a16e128f7b0ae45b90ee3147))

### Features

- **atomic:** add path to CategoryFacet search ([#690](https://github.com/coveo/ui-kit/issues/690)) ([9b7b002](https://github.com/coveo/ui-kit/commit/9b7b0028c510bf61950206e6d81421ed6e9282d3))

## 0.10.0-alpha.14

### Bug Fixes

- **atomic:** facet value label should not wrap ([#678](https://github.com/coveo/ui-kit/issues/678)) ([c525d33](https://github.com/coveo/ui-kit/commit/c525d33d17c725565bc6cb8c288c4f9e7783f6f3))
- **atomic:** sort dropdown should hide on no results ([#684](https://github.com/coveo/ui-kit/issues/684)) ([0624788](https://github.com/coveo/ui-kit/commit/062478856301d6db76bd7d00971883eb015fcd3b))

## 0.10.0-alpha.13

## 0.10.0-alpha.12

### Bug Fixes

- **atomic:** cleanup end-inclusive for facet range in index.html ([#681](https://github.com/coveo/ui-kit/issues/681)) ([72bdd4b](https://github.com/coveo/ui-kit/commit/72bdd4b16c90bb6caec21250bbbf72eab87f222e))
- **atomic:** cleanup index.html capitalize CSS rule ([#680](https://github.com/coveo/ui-kit/issues/680)) ([bbaef92](https://github.com/coveo/ui-kit/commit/bbaef927497999d1c55821ef07648cfb9b4d171d))
- **atomic:** cleanup index.html templates ([#688](https://github.com/coveo/ui-kit/issues/688)) ([cb8b0d6](https://github.com/coveo/ui-kit/commit/cb8b0d6a2fd7160a8b52cf0d385cb94dd4809f17))
- **atomic:** fix .side-by-side container alignment ([#679](https://github.com/coveo/ui-kit/issues/679)) ([e56847f](https://github.com/coveo/ui-kit/commit/e56847fe03036348367047e2e2d6f43c21fab88f))
- **atomic:** fix query suggestions whitespace ([#685](https://github.com/coveo/ui-kit/issues/685)) ([001a6ac](https://github.com/coveo/ui-kit/commit/001a6acc16749f18038ccde981d604ef7a1b9d33))
- **atomic:** remove id prop from search box ([#687](https://github.com/coveo/ui-kit/issues/687)) ([349f12b](https://github.com/coveo/ui-kit/commit/349f12be9b8a6110a8cc6acca7e7e927dba3c90d))
- **atomic:** remove tab ([#691](https://github.com/coveo/ui-kit/issues/691)) ([d190106](https://github.com/coveo/ui-kit/commit/d190106eb9263b57a36734f26c82cc65d5581e80))

### Features

- **headless:** add isLoading to Quickview controller ([#686](https://github.com/coveo/ui-kit/issues/686)) ([8596c33](https://github.com/coveo/ui-kit/commit/8596c337545ad96e25d13c77e7057f22ca300af9))

## 0.10.0-alpha.11

### Bug Fixes

- **atomic:** merge i18n resource bundle on language change ([#689](https://github.com/coveo/ui-kit/issues/689)) ([93323a9](https://github.com/coveo/ui-kit/commit/93323a995100237627c0e1e53789d0d1ce8a9a9b))

### Features

- **atomic:** Add quickview and modal components ([#672](https://github.com/coveo/ui-kit/issues/672)) ([4c7d99b](https://github.com/coveo/ui-kit/commit/4c7d99bd9e7e29f01d1b4c33f1262543101322c7))

## 0.10.0-alpha.10

### Features

- **atomic:** add basePath options to the category facet ([#683](https://github.com/coveo/ui-kit/issues/683)) ([f999b99](https://github.com/coveo/ui-kit/commit/f999b9955db053eb164433b63f17b5d59dc8db8c))

## 0.10.0-alpha.9

### Bug Fixes

- **atomic:** make category facet active value non clickable ([#674](https://github.com/coveo/ui-kit/issues/674)) ([b16a9e9](https://github.com/coveo/ui-kit/commit/b16a9e94ac6667e2d00dd41811fcc3d1310fe66a))

### Features

- **atomic:** add ellipsis & title to facet labels (button, breadcrumb, header) ([#673](https://github.com/coveo/ui-kit/issues/673)) ([3192b29](https://github.com/coveo/ui-kit/commit/3192b2921f9489486d0f6fc57b82da9baf61caa6))

## 0.10.0-alpha.8

### Bug Fixes

- **atomic:** fix breadcrumb label overflow ([#671](https://github.com/coveo/ui-kit/issues/671)) ([6239d0f](https://github.com/coveo/ui-kit/commit/6239d0f9da52bd681ef85e069acb026660a90a57))

## 0.10.0-alpha.7

## 0.10.0-alpha.6

## 0.10.0-alpha.5

### Bug Fixes

- **atomic:** unskip facet tests & fix test initialization ([#668](https://github.com/coveo/ui-kit/issues/668)) ([42c3d89](https://github.com/coveo/ui-kit/commit/42c3d8929b9980505c61d53f5bcd1ae493cf0094))

## 0.10.0-alpha.4

## 0.10.0-alpha.3

### Bug Fixes

- **atomic:** replace cypress server ([#661](https://github.com/coveo/ui-kit/issues/661)) ([ba4953a](https://github.com/coveo/ui-kit/commit/ba4953a68c6cf2a1d434cf463eab8b41c5f858d4))
- **headless:** throw error when start of range is greater than the end of the range ([#639](https://github.com/coveo/ui-kit/issues/639)) ([0753563](https://github.com/coveo/ui-kit/commit/075356395387b701d01e8f52d17675655f3fbfdb))

## 0.10.0-alpha.2

## 0.10.0-alpha.1

### Bug Fixes

- **atomic:** improve breadcrumb display when many are selected ([#656](https://github.com/coveo/ui-kit/issues/656)) ([4fdb529](https://github.com/coveo/ui-kit/commit/4fdb5296725d08c9a76c1b592bab36cd90032d75))

## 0.10.0-alpha.0

### Features

- **headless,atomic:** exposed build version ([#633](https://github.com/coveo/ui-kit/issues/633)) ([9878a98](https://github.com/coveo/ui-kit/commit/9878a98a66d2b31dac453f90d501beff4a003d82))

## 0.9.0

## 0.9.0-alpha.9

## 0.9.0-alpha.8

### Bug Fixes

- **atomic:** show facet search results on consecutive searches ([#640](https://github.com/coveo/ui-kit/issues/640)) ([293db04](https://github.com/coveo/ui-kit/commit/293db04161b12d2b10f0a5ab1c08f06095ff7da5))

## 0.9.0-alpha.7

### Features

- **atomic,headless:** add UrlHashManager controller & handle hash change in atomic ([#645](https://github.com/coveo/ui-kit/issues/645)) ([a3af1a3](https://github.com/coveo/ui-kit/commit/a3af1a33ebb544e5e4da55e373c6af89a148a15f))

## 0.9.0-alpha.6

### Features

- **atomic:** add number of values to last parent in category facet ([#641](https://github.com/coveo/ui-kit/issues/641)) ([9697c15](https://github.com/coveo/ui-kit/commit/9697c15734dbe5bb593f629de37b41bbf18bb31d))

## 0.9.0-alpha.4

### Bug Fixes

- **atomic:** remove end-inclusive option on date range ([#642](https://github.com/coveo/ui-kit/issues/642)) ([22f6c34](https://github.com/coveo/ui-kit/commit/22f6c34761b83207c7d54df6c27b12f460e53c9c))

## 0.9.0-alpha.3

### Bug Fixes

- **atomic:** allow default value on atomic-result-text & add noTitle to atomic-result-link ([#636](https://github.com/coveo/ui-kit/issues/636)) ([73fc748](https://github.com/coveo/ui-kit/commit/73fc748f9f9f10231eaa5ecf66dfb8f4522c6b79))
- **atomic:** fixed overflow on breadcrumbs ([#638](https://github.com/coveo/ui-kit/issues/638)) ([0bf9598](https://github.com/coveo/ui-kit/commit/0bf9598294d0ce8fbfba12838bd02e01c8afea80))

### Features

- **atomic:** facet-search highlighting ([#620](https://github.com/coveo/ui-kit/issues/620)) ([b235adb](https://github.com/coveo/ui-kit/commit/b235adb666737714988aae5499c62a3efec5dde9))

## 0.9.0-alpha.2

### Features

- **atomic:** add atomic-result-image component ([#635](https://github.com/coveo/ui-kit/issues/635)) ([c2b0f30](https://github.com/coveo/ui-kit/commit/c2b0f307a4054f34d72cdcb06b8e1d2eeb8882e3))

## 0.9.0-alpha.1

### Features

- **atomic:** add atomic-result-icon component ([#626](https://github.com/coveo/ui-kit/issues/626)) ([99638a0](https://github.com/coveo/ui-kit/commit/99638a0c0ac6c1cd218a249f2b163fb5abd192ca))

## 0.9.0-alpha.0

### Features

- **productrecommendations:** allow adding additional fields ([#630](https://github.com/coveo/ui-kit/issues/630)) ([a403931](https://github.com/coveo/ui-kit/commit/a40393150f48a60042833c67b7b79a358086423f))

## 0.8.1-alpha.0

## 0.8.0

## 0.8.0-alpha.26

### Bug Fixes

- **atomic:** remove double space in atomic-query-summary ([#637](https://github.com/coveo/ui-kit/issues/637)) ([a9e8031](https://github.com/coveo/ui-kit/commit/a9e803177ec7db94be631bc81f2af1a63c5b20a3))

## 0.8.0-alpha.25

## 0.8.0-alpha.24

### Bug Fixes

- **atomic:** do not generate automatic ranges when manual values are provided ([#631](https://github.com/coveo/ui-kit/issues/631)) ([17b6931](https://github.com/coveo/ui-kit/commit/17b6931600956315832fdab2a92e8f7ff8cb7fef))

## 0.8.0-alpha.23

### Features

- **atomic:** do not generate automatic ranges when manual ranges are provided ([50063a6](https://github.com/coveo/ui-kit/commit/50063a603eb2f4b2f44be946d2f9cb990b96b196))

## 0.8.0-alpha.22

### Features

- **atomic:** complete atomic-did-you-mean component ([#621](https://github.com/coveo/ui-kit/issues/621)) ([3adff56](https://github.com/coveo/ui-kit/commit/3adff56bd038fb3186fb7d94a243e6af8fde0364))

## 0.8.0-alpha.21

## 0.8.0-alpha.20

## 0.8.0-alpha.19

## 0.8.0-alpha.18

### Bug Fixes

- **atomic:** fix UI Issues and show more results button in Facet Search ([#602](https://github.com/coveo/ui-kit/issues/602)) ([9a03c78](https://github.com/coveo/ui-kit/commit/9a03c7812e80abbd2989dfd67082c61882d7c11e))

### Features

- **atomic:** date and numeric facet formatting ([#609](https://github.com/coveo/ui-kit/issues/609)) ([d577058](https://github.com/coveo/ui-kit/commit/d57705833def2dbc18105b99cb249a3390b7afbf))

## 0.8.0-alpha.17

## 0.8.0-alpha.16

## 0.8.0-alpha.15

### Features

- **atomic,headless:** complete atomic-query-error & return generic platform errors ([#605](https://github.com/coveo/ui-kit/issues/605)) ([dee98b8](https://github.com/coveo/ui-kit/commit/dee98b831c09e993f7c0e68787d3da1c8a8edbd4))

## 0.8.0-alpha.14

## 0.8.0-alpha.13

### Bug Fixes

- **atomic:** display error when atomic-sort-criteria has no parent atomic-sort-dropdown ([#600](https://github.com/coveo/ui-kit/issues/600)) ([41892ba](https://github.com/coveo/ui-kit/commit/41892bade014857637c6020d19d8b8bcc528d3fb))

## 0.8.0-alpha.12

## 0.8.0-alpha.11

## 0.8.0-alpha.10

### Features

- **quantic:** add salesforce server tokens generation. ([#573](https://github.com/coveo/ui-kit/issues/573)) ([c3506ab](https://github.com/coveo/ui-kit/commit/c3506abe18a5f7a1a3c6153521bb18b11b2afd7a))

## 0.8.0-alpha.9

### Features

- **atomic:** breadcrumb manager ([#574](https://github.com/coveo/ui-kit/issues/574)) ([5c8b9af](https://github.com/coveo/ui-kit/commit/5c8b9afde01fb5a014defa776932ce7c38b57514))

## 0.8.0-alpha.8

## 0.8.0-alpha.7

## 0.8.0-alpha.6

### Bug Fixes

- **atomic:** handle invalid sort criteria options ([#595](https://github.com/coveo/ui-kit/issues/595)) ([4ce70d6](https://github.com/coveo/ui-kit/commit/4ce70d635745741ceddfcd99fc6893f01b4c2865))

## 0.8.0-alpha.5

## 0.8.0-alpha.4

## 0.8.0-alpha.3

## 0.8.0-alpha.2

### Bug Fixes

- **atomic:** prevent XSS injections in templates field values ([#585](https://github.com/coveo/ui-kit/issues/585)) ([aa4bee6](https://github.com/coveo/ui-kit/commit/aa4bee69b4df1418a7678cc2b598fb4f7b52e5a2))

## 0.8.0-alpha.1

### Bug Fixes

- **atomic:** prepend timestamp to the results key ([#589](https://github.com/coveo/ui-kit/issues/589)) ([d9d6701](https://github.com/coveo/ui-kit/commit/d9d670125f526ab24074f7ad354bd11a47d09508))

## 0.8.0-alpha.0

### Features

- **atomic:** add formats to result value ([#570](https://github.com/coveo/ui-kit/issues/570)) ([7038c28](https://github.com/coveo/ui-kit/commit/7038c28196e5efc279ee73f512a311cc1d057723))

## 0.7.0

## 0.7.0-alpha.39

## 0.7.0-alpha.38

## 0.7.0-alpha.37

### Bug Fixes

- **atomic:** hide facet and facet search contextually ([#571](https://github.com/coveo/ui-kit/issues/571)) ([8f2614f](https://github.com/coveo/ui-kit/commit/8f2614f6f15bcfd3b5ca3d40fcb0d679b3fb289f))

## 0.7.0-alpha.36

## 0.7.0-alpha.35

## 0.7.0-alpha.34

## 0.7.0-alpha.33

## 0.7.0-alpha.32

## 0.7.0-alpha.31

## 0.7.0-alpha.30

## 0.7.0-alpha.29

## 0.7.0-alpha.28

### Features

- **atomic:** facet localization ([#559](https://github.com/coveo/ui-kit/issues/559)) ([27d7320](https://github.com/coveo/ui-kit/commit/27d7320012b1878698c143f8d5229cf777bd2fbd))

## 0.7.0-alpha.27

### Features

- **atomic:** complete atomic-result-printable-uri component ([#566](https://github.com/coveo/ui-kit/issues/566)) ([f6ea7d2](https://github.com/coveo/ui-kit/commit/f6ea7d2275717e8b743cfe01a1f6d6528061f6ee))

## 0.7.0-alpha.26

## 0.7.0-alpha.25

### Features

- **atomic:** make default CSS variables available at the root ([#551](https://github.com/coveo/ui-kit/issues/551)) ([950c1fc](https://github.com/coveo/ui-kit/commit/950c1fc58cbbcebc06265fc66d6c79c39158271e))
- **atomic:** remove atomic-result-excerpt component from DOM when empty ([#550](https://github.com/coveo/ui-kit/issues/550)) ([28baaae](https://github.com/coveo/ui-kit/commit/28baaae439c9dbf5d7df139013615b57c2d99733))

## 0.7.0-alpha.24

## 0.7.0-alpha.23

### Features

- **atomic:** facet Sort Criterion and Enable Facet Search Prop ([#543](https://github.com/coveo/ui-kit/issues/543)) ([a2c50c3](https://github.com/coveo/ui-kit/commit/a2c50c357144a024a7dca551ada59f4e72c6f9ff))

## 0.7.0-alpha.22

### Features

- **atomic:** category Facet ([#542](https://github.com/coveo/ui-kit/issues/542)) ([cdd2c01](https://github.com/coveo/ui-kit/commit/cdd2c01c0eb34585c703f03fd6b764723c77b3e0))

## 0.7.0-alpha.21

### Bug Fixes

- **atomic:** fix search box styles ([#546](https://github.com/coveo/ui-kit/issues/546)) ([13a85aa](https://github.com/coveo/ui-kit/commit/13a85aaad37d737f0a7d9b8e3fc9e0533742436b))

### Features

- **atomic:** improve styling solution for page layout & templates ([#538](https://github.com/coveo/ui-kit/issues/538)) ([afb53b4](https://github.com/coveo/ui-kit/commit/afb53b426d217e8a10a44b20ab5d090a7c350b9c))

## 0.7.0-alpha.20

## 0.7.0-alpha.19

### Features

- **atomic:** date facet component ([#534](https://github.com/coveo/ui-kit/issues/534)) ([f6a8cdd](https://github.com/coveo/ui-kit/commit/f6a8cddf5d4820b3ccdea393f93f4317df1a0e7c))
- **atomic:** facet component ([#535](https://github.com/coveo/ui-kit/issues/535)) ([a186c5a](https://github.com/coveo/ui-kit/commit/a186c5a251c8915533cb0d6374be4ac7cf04b42c))

## 0.7.0-alpha.17

### Features

- **atomic:** numeric facet ([#521](https://github.com/coveo/ui-kit/issues/521)) ([2259add](https://github.com/coveo/ui-kit/commit/2259add97432eb6ce6c57c53078aa6658a228389))

## 0.7.0-alpha.16

## 0.7.0-alpha.15

## 0.7.0-alpha.14

## 0.7.0-alpha.13

## 0.7.0-alpha.12

## 0.7.0-alpha.11

### Features

- **atomic,headless:** add highlights, atomic-result-excerpt & atomic-result-uri components ([#524](https://github.com/coveo/ui-kit/issues/524)) ([2b73da1](https://github.com/coveo/ui-kit/commit/2b73da10bbfdf52d9ada6533b532b9ae7463cd98))

## 0.7.0-alpha.10

## 0.7.0-alpha.8

### Features

- **atomic:** improve atomic-result-list component ([#518](https://github.com/coveo/ui-kit/issues/518)) ([28fe250](https://github.com/coveo/ui-kit/commit/28fe250f357c63193e3a1cf24e5b8647c8ebc572))

## 0.7.0-alpha.6

## 0.7.0-alpha.5

## 0.7.0-alpha.3

## 0.7.0-alpha.2

### Features

- **headless:** added `ResultLinkAnalytics` ([#492](https://github.com/coveo/ui-kit/issues/492)) ([de45056](https://github.com/coveo/ui-kit/commit/de45056386fd0b487c835090bb68f37aab8652aa))

## 0.7.0-alpha.1

## 0.7.0-alpha.0

### Features

- **atomic,headless:** add search status controller and handle state ([#511](https://github.com/coveo/ui-kit/issues/511)) ([39a375b](https://github.com/coveo/ui-kit/commit/39a375b2290a0cfe299cfa82b119cb2c6148f5c8))

## 0.6.1-alpha.0

## 0.6.0

### Features

- **atomic:** atomic-query-summary & atomic-no-results components completion ([#491](https://github.com/coveo/ui-kit/issues/491)) ([83f8b05](https://github.com/coveo/ui-kit/commit/83f8b05676dc5d6290d615afc8b6c0d212618f54))

## 0.6.0-alpha.8

### Bug Fixes

- **atomic,bueno:** validate isNaN for NumberValue (bueno) and remove some reflected props (atomic) ([#505](https://github.com/coveo/ui-kit/issues/505)) ([ea0c153](https://github.com/coveo/ui-kit/commit/ea0c153995afac1915ec2f75299348092201e7f9))
- **headless:** refactored undoable to remove initial state and update only on snapshots ([#498](https://github.com/coveo/ui-kit/issues/498)) ([bb01bef](https://github.com/coveo/ui-kit/commit/bb01befc5bd828477bf342be7bce022c75b77c69))

## 0.6.0-alpha.7

### Bug Fixes

- **atomic:** atomic-pager - add width/height to svgs ([#502](https://github.com/coveo/ui-kit/issues/502)) ([d50e128](https://github.com/coveo/ui-kit/commit/d50e128adae25152ef0f74aad4051d4bad6b5901))

## 0.6.0-alpha.6

## 0.6.0-alpha.5

### Features

- **atomic:** base facet component ([#486](https://github.com/coveo/ui-kit/issues/486)) ([7ef25da](https://github.com/coveo/ui-kit/commit/7ef25dafccfc84b9ff20f7bb0b8aabf4d980e9f6))

## 0.6.0-alpha.4

## 0.6.0-alpha.3

### Features

- **atomic:** make search box suggestions absolute and more ([#490](https://github.com/coveo/ui-kit/issues/490)) ([7c42b66](https://github.com/coveo/ui-kit/commit/7c42b66370000bddcd5beda9c58876d6694dcd31))

## 0.6.0-alpha.2

### Features

- **headless:** add preprocessRequest for both Analytics/SearchAPI ([#488](https://github.com/coveo/ui-kit/issues/488)) ([c026310](https://github.com/coveo/ui-kit/commit/c0263106cf6328556893874b37d7521e42f73d5a))

## 0.6.0-alpha.1

## 0.6.0-alpha.0

### Features

- **atomic:** atomic-sort-dropdown completion ([#475](https://github.com/coveo/ui-kit/issues/475)) ([64ff6d8](https://github.com/coveo/ui-kit/commit/64ff6d8394b05bc03a50fe813a174ed40a8b7ff1))

## 0.5.1-alpha.1

## 0.5.0

## 0.5.0-alpha.6

### Features

- **atomic:** update search box styles ([#468](https://github.com/coveo/ui-kit/issues/468)) ([4ee87e5](https://github.com/coveo/ui-kit/commit/4ee87e58c7d48db983dbace7fb42d6e7e5bf824d))

## 0.5.0-alpha.2

## 0.5.0-alpha.1

## 0.5.0-alpha.0

### Features

- **atomic:** atomic-pager & atomic-result-per-page components completion ([#456](https://github.com/coveo/ui-kit/issues/456)) ([af75a9b](https://github.com/coveo/ui-kit/commit/af75a9bc918d98ef8fe65d8b2899190e432de227))

## 0.4.0

## 0.4.0-alpha.11

### Features

- **atomic:** Add documentation to search box ([#452](https://github.com/coveo/ui-kit/issues/452)) ([6dde213](https://github.com/coveo/ui-kit/commit/6dde213f4681b14a415570074185972eb2e97cc8))

## 0.4.0-alpha.9

## 0.4.0-alpha.8

### Bug Fixes

- **atomic:** add error internal state property to all components ([#446](https://github.com/coveo/ui-kit/issues/446)) ([6fbfc59](https://github.com/coveo/ui-kit/commit/6fbfc59a8fcf1f5363f0c87c2368b948c4ce6e6a))

## 0.4.0-alpha.7

## 0.4.0-alpha.5

### Features

- **atomic:** cypress tests for searchbox ([#441](https://github.com/coveo/ui-kit/issues/441)) ([d36259c](https://github.com/coveo/ui-kit/commit/d36259c7c087004759cd90af679405ae90555f60))

## 0.4.0-alpha.4

## 0.4.0-alpha.3

### Bug Fixes

- **atomic:** fix purge css in prod ([#442](https://github.com/coveo/ui-kit/issues/442)) ([e8d4fbe](https://github.com/coveo/ui-kit/commit/e8d4fbef4e8d7f5e22b6b308fcb42fcf81848a1b))

## 0.4.0-alpha.2

## 0.4.0-alpha.1

### Features

- **atomic:** add option to disable search parameter serialization ([#438](https://github.com/coveo/ui-kit/issues/438)) ([8108e43](https://github.com/coveo/ui-kit/commit/8108e4353f662dbb97dbcdf6f21ee6e424ea85e3))
- **atomic:** Search Box Component ([#432](https://github.com/coveo/ui-kit/issues/432)) ([d369edd](https://github.com/coveo/ui-kit/commit/d369edd7510968e5c110f514f4e25146b39ef127))

## 0.4.0-alpha.0

### Features

- **atomic:** improve initialization decorators in order to offer a complete component boilerplate ([#427](https://github.com/coveo/ui-kit/issues/427)) ([be8541d](https://github.com/coveo/ui-kit/commit/be8541d1a36c2cfdcc3cf4245c15c7b170b6aa03))

## 0.3.0

## 0.3.0-alpha.5

## 0.3.0-alpha.4

## 0.3.0-alpha.3

### Features

- **atomic:** add build step which splits a main locales JSON file into 1 JSON file per locale ([#431](https://github.com/coveo/ui-kit/issues/431)) ([0804e21](https://github.com/coveo/ui-kit/commit/0804e21c3dfd2312e2fee86ef44312170dd564e5))

## 0.3.0-alpha.2

## 0.3.0-alpha.1

### Features

- **atomic:** Added Tailwind CSS to Atomic ([#410](https://github.com/coveo/ui-kit/issues/410)) ([7f3f5aa](https://github.com/coveo/ui-kit/commit/7f3f5aa72edce74108249e82c09737b059590bf3))

## 0.3.0-alpha.0

## 0.2.2-alpha.0

## 0.2.1

## 0.2.1-alpha.0

## 0.2.0

## 0.2.0-alpha.11

### Features

- **atomic:** add initial localization with i18next ([#416](https://github.com/coveo/ui-kit/issues/416)) ([176f9da](https://github.com/coveo/ui-kit/commit/176f9da1b889491fb3998ef24cdfc0fc101a0a54))

## 0.2.0-alpha.10

## 0.2.0-alpha.9

### Features

- **headless:** add support for deselecting breadcrumb directly from the manager ([#406](https://github.com/coveo/ui-kit/issues/406)) ([ae7ecaf](https://github.com/coveo/ui-kit/commit/ae7ecaf859ec02374ee06d3599fd546d6312995a))

## 0.2.0-alpha.7

## 0.2.0-alpha.6

## 0.2.0-alpha.5

## 0.2.0-alpha.4

## 0.2.0-alpha.3

### Features

- **headless:** send context info inside analytics event payload ([#389](https://github.com/coveo/ui-kit/issues/389)) ([f97f9e4](https://github.com/coveo/ui-kit/commit/f97f9e4a416ad3b7f58451035ded5b28f31eda5a))

## 0.1.0

## 0.1.0-alpha.113

### Bug Fixes

- **headless:** make validateResultPayload less strict ([#388](https://github.com/coveo/ui-kit/issues/388)) ([197da05](https://github.com/coveo/ui-kit/commit/197da05c0051b2fdeeb992b7ca5ff9f22d1d0832))

## 0.1.0-alpha.112

## 0.1.0-alpha.111

## 0.1.0-alpha.110

### Bug Fixes

- **headless:** get queryCorrections from fetched response instead of retried response ([#377](https://github.com/coveo/ui-kit/issues/377)) ([3a00391](https://github.com/coveo/ui-kit/commit/3a00391d0a43a16b4ef7f1cfe1e0d1f232f0d42f))

## 0.1.0-alpha.109

## 0.1.0-alpha.108

## 0.1.0-alpha.107

## 0.1.0-alpha.106

## 0.1.0-alpha.105

## 0.1.0-alpha.104

## 0.1.0-alpha.103

## 0.1.0-alpha.102

## 0.1.0-alpha.101

## 0.1.0-alpha.100

## 0.1.0-alpha.99

## 0.1.0-alpha.98

### Features

- **atomic,headless:** add infinite scroll with preventative measures for consecutive queries ([#347](https://github.com/coveo/ui-kit/issues/347)) ([bc49c12](https://github.com/coveo/ui-kit/commit/bc49c120e49e654b2f82d07a3f0fd7c60ef4e2cd))

## 0.1.0-alpha.97

## 0.1.0-alpha.96

### Bug Fixes

- **headless:** logActionErrorMiddleware should only stop on SchemaValidationError ([#353](https://github.com/coveo/ui-kit/issues/353)) ([ddd72ec](https://github.com/coveo/ui-kit/commit/ddd72ec9728ac548a1203e6325ed86cefb1bf37f))

## 0.1.0-alpha.95

## 0.1.0-alpha.94

### Features

- **headless:** change ResultTemplateManager to a method and log error on validation ([#349](https://github.com/coveo/ui-kit/issues/349)) ([8f6b2d8](https://github.com/coveo/ui-kit/commit/8f6b2d87ae76ffbad011ba5bdce64fb7c5ab0758))

## 0.1.0-alpha.93

## 0.1.0-alpha.92

### Features

- **headless:** prevent calling fetchMoreResults multiple times ([#342](https://github.com/coveo/ui-kit/issues/342)) ([d34e9c1](https://github.com/coveo/ui-kit/commit/d34e9c177d1d7a0c89c716f864778e1c743cf912))

## 0.1.0-alpha.91

## 0.1.0-alpha.90

## 0.1.0-alpha.89

### Features

- **atomic,headless:** improve engine error handling ([#331](https://github.com/coveo/ui-kit/issues/331)) ([bc8082f](https://github.com/coveo/ui-kit/commit/bc8082f151bf81d606efc6b398bb757de08f3fc1))

## 0.1.0-alpha.88

### Features

- **atomic,headless:** set atomic facet's facetId to deterministic value from controller. ([#330](https://github.com/coveo/ui-kit/issues/330)) ([f39855c](https://github.com/coveo/ui-kit/commit/f39855cb195f69e743a0c60175ce27ddefe2a860))

## 0.1.0-alpha.87

### Features

- **atomic:** breadcrumbs styling ([#264](https://github.com/coveo/ui-kit/issues/264)) ([d9dbcc4](https://github.com/coveo/ui-kit/commit/d9dbcc422c7e244209c94135b6e2e56775d995c8))

## 0.1.0-alpha.86

### Bug Fixes

- **headless:** fix facet search for headless controllers facet controllers ([#325](https://github.com/coveo/ui-kit/issues/325)) ([d104f1e](https://github.com/coveo/ui-kit/commit/d104f1e9a7cfe8bd6d98deb181ca46cac69cf4eb))
- **headless:** fix log custom event with new ua version ([#327](https://github.com/coveo/ui-kit/issues/327)) ([c41bbb6](https://github.com/coveo/ui-kit/commit/c41bbb6ffe82e96f6362bd3a357e30020eb31de2))

## 0.1.0-alpha.85

## 0.1.0-alpha.84

## 0.1.0-alpha.83

### Features

- **headless:** added middleware to preprocess responses ([#304](https://github.com/coveo/ui-kit/issues/304)) ([20a834d](https://github.com/coveo/ui-kit/commit/20a834d214b6690740c00df3f9c448370bf1e136))

## 0.1.0-alpha.82

## 0.1.0-alpha.81

## 0.1.0-alpha.80

### Features

- **headless,atomic:** add basic debug mode ([#296](https://github.com/coveo/ui-kit/issues/296)) ([c1af0a5](https://github.com/coveo/ui-kit/commit/c1af0a55fcc8130f54999a4fbc382edb8695f270))

## 0.1.0-alpha.79

### Features

- **headless:** support more search parameters in url ([#308](https://github.com/coveo/ui-kit/issues/308)) ([d78b31f](https://github.com/coveo/ui-kit/commit/d78b31f383d15a2aca4c67ac9e2f7430fc985c8b))

## 0.1.0-alpha.78

### Features

- **atomic:** tab styling ([#307](https://github.com/coveo/ui-kit/issues/307)) ([19a46ef](https://github.com/coveo/ui-kit/commit/19a46ef40f11280dddcb91fc4fe0c6f235578b3f))

## 0.1.0-alpha.77

### Bug Fixes

- **headless:** generate facet ids deterministically ([#303](https://github.com/coveo/ui-kit/issues/303)) ([892ddcb](https://github.com/coveo/ui-kit/commit/892ddcb4847a8bb254d9e479c5ff5a9a23197626))

## 0.1.0-alpha.76

## 0.1.0-alpha.75

### Features

- **headless,atomic:** add infinite scrolling ([#305](https://github.com/coveo/ui-kit/issues/305)) ([ea1f55b](https://github.com/coveo/ui-kit/commit/ea1f55b347d0f70454e84bb54961b3c1d3d939a8))

## 0.1.0-alpha.74

### Features

- **headless:** export analytics actions for all features ([#298](https://github.com/coveo/ui-kit/issues/298)) ([fe5ffc0](https://github.com/coveo/ui-kit/commit/fe5ffc0e0033d1795afac7eee6829486febfac2e))

## 0.1.0-alpha.73

## 0.1.0-alpha.72

## 0.1.0-alpha.71

## 0.1.0-alpha.70

### Bug Fixes

- **atomic:** dependabot stencil/sass upgrade ([0ca590e](https://github.com/coveo/ui-kit/commit/0ca590ebd0354c798396b54af303e13096ad9d2d))

## 0.1.0-alpha.69

### Features

- **headless:** add search-parameter-manager controller ([#283](https://github.com/coveo/ui-kit/issues/283)) ([4b3b7ed](https://github.com/coveo/ui-kit/commit/4b3b7ed58e68355eaeaa595689748ba3b28963e1))

## 0.1.0-alpha.68

## 0.1.0-alpha.67

### Bug Fixes

- **atomic:** fix empty string for results to include ([#290](https://github.com/coveo/ui-kit/issues/290)) ([91b3f1d](https://github.com/coveo/ui-kit/commit/91b3f1dbe0bb324ac8f4adab505bc2c6386091c7))

## 0.1.0-alpha.66

### Features

- **headless:** add fieldsToInclude on headless result list controller ([#272](https://github.com/coveo/ui-kit/issues/272)) ([697034e](https://github.com/coveo/ui-kit/commit/697034e1aa55af533c488fa2b72503507beac4d6))

## 0.1.0-alpha.65

## 0.1.0-alpha.64

## 0.1.0-alpha.63

## 0.1.0-alpha.62

### Features

- **headless:** expose hook to preprocess analytics events ([2012fe7](https://github.com/coveo/ui-kit/commit/2012fe795d74a6e21ed2c1d1c91e32ce7d19d3d0))

## 0.1.0-alpha.61

## 0.1.0-alpha.60

## 0.1.0-alpha.59

### Bug Fixes

- **atomic:** fix query suggest click, add key attr to results, add small styling fixes ([4180053](https://github.com/coveo/ui-kit/commit/4180053761e11a3a5e6e30119081ee5d8199ee7c))

## 0.1.0-alpha.58

## 0.1.0-alpha.57

### Features

- **atomic:** various improvements for the feedback demo (mostly customization) ([e928bf2](https://github.com/coveo/ui-kit/commit/e928bf26c78e29fb713d1d514b53f7b399097442))

## 0.1.0-alpha.56

## 0.1.0-alpha.55

## 0.1.0-alpha.54

### Bug Fixes

- **atomic:** register fields before the first query is executed ([0cb8857](https://github.com/coveo/ui-kit/commit/0cb88575f3889a2e50bbce05057df593210a13df))

## 0.1.0-alpha.53

## 0.1.0-alpha.52

### Features

- **headless:** validate facet controller options ([b93463e](https://github.com/coveo/ui-kit/commit/b93463e4b70acde18922aa424ca19498b18e5805))

## 0.1.0-alpha.51

### Features

- **atomic:** add styling for results ([3c31eee](https://github.com/coveo/ui-kit/commit/3c31eeee6cc299ec20624b42733a0443bb7be43b))

## 0.1.0-alpha.50

## 0.1.0-alpha.49

## 0.1.0-alpha.48

## 0.1.0-alpha.47

## 0.1.0-alpha.46

## 0.1.0-alpha.45

## 0.1.0-alpha.44

### Features

- **atomic:** add styling for Sort & fix combobox issues ([dcd2f81](https://github.com/coveo/ui-kit/commit/dcd2f81ac91448e9875f315acf9ed05b3a17c9f0))

## 0.1.0-alpha.43

### Features

- **atomic:** add styling for query summary ([4256e5d](https://github.com/coveo/ui-kit/commit/4256e5d444ba9188fe01dacf1b82b5e1a5a2d6e6))

## 0.1.0-alpha.42

## 0.1.0-alpha.41

### Bug Fixes

- **atomic:** replace initialization-utils unit tests ([b2df117](https://github.com/coveo/ui-kit/commit/b2df1178dd3c42948231831f23a3c20ec2b63743))

### Features

- **atomic:** add styling for Pager and Results Per Page ([b1edf27](https://github.com/coveo/ui-kit/commit/b1edf27076c895b987a44c4f8972124c68d8c95a))

## 0.1.0-alpha.40

## 0.1.0-alpha.39

### Features

- **atomic:** Add Search Box interactivity and remove sub components ([34867ec](https://github.com/coveo/ui-kit/commit/34867ec9bc6bc8cfdf961de2b5c36b94aa005e70))

## 0.1.0-alpha.38

## 0.1.0-alpha.37

## 0.1.0-alpha.36

## 0.1.0-alpha.35

## 0.1.0-alpha.34

## 0.1.0-alpha.33

## 0.1.0-alpha.32

## 0.1.0-alpha.31

### Features

- **atomic:** Add Bootstrap and styling to the Search Box ([85850bc](https://github.com/coveo/ui-kit/commit/85850bcf2f3a9cc241251fc82eedc5d7c438d833))

## 0.1.0-alpha.30

## 0.1.0-alpha.29

## 0.1.0-alpha.28

### Features

- **headless:** add recommendation controller ([1e50a46](https://github.com/coveo/ui-kit/commit/1e50a461e38617a15cc64a3155f05bfb85100f70))

## 0.1.0-alpha.27

## 0.1.0-alpha.26

## 0.1.0-alpha.24

## 0.1.0-alpha.23

## 0.1.0-alpha.22

### Features

- **atomic:** document slots & add examples ([b8627a5](https://github.com/coveo/ui-kit/commit/b8627a5ea8e7d508331969a2e41533b3fa7d07c8))

## 0.1.0-alpha.21

## 0.1.0-alpha.20

## 0.1.0-alpha.19

## 0.1.0-alpha.18

## 0.1.0-alpha.17

## 0.1.0-alpha.16

## 0.1.0-alpha.15

## 0.1.0-alpha.14

## 0.1.0-alpha.13

## 0.1.0-alpha.12

## 0.1.0-alpha.11

## 0.1.0-alpha.10

## 0.1.0-alpha.9

## 0.1.0-alpha.8

## 0.1.0-alpha.7

## 0.1.0-alpha.6

## 0.1.0-alpha.5

### Features

- **atomic:** Initialize engine & components only after access token is available ([1e8317c](https://github.com/coveo/ui-kit/commit/1e8317ca2bafc83e37fed0d854e2ccd1bcc95a90))

## [0.31.1](https://github.com/coveo/ui-kit/compare/v0.31.0...v0.31.1) (2021-06-22)

**Note:** Version bump only for package @coveo/atomic

# [0.31.0](https://github.com/coveo/ui-kit/compare/v0.30.0...v0.31.0) (2021-06-21)

### Features

- **atomic:** add formats for new numeric facet ([#911](https://github.com/coveo/ui-kit/issues/911)) ([aca6a25](https://github.com/coveo/ui-kit/commit/aca6a25538874a748ae9690af3a7bee7e7208817))

# [0.30.0](https://github.com/coveo/ui-kit/compare/v0.29.1...v0.30.0) (2021-06-21)

**Note:** Version bump only for package @coveo/atomic

## [0.29.1](https://github.com/coveo/ui-kit/compare/v0.29.0...v0.29.1) (2021-06-21)

**Note:** Version bump only for package @coveo/atomic

# [0.29.0](https://github.com/coveo/ui-kit/compare/v0.28.1...v0.29.0) (2021-06-21)

**Note:** Version bump only for package @coveo/atomic

## [0.28.1](https://github.com/coveo/ui-kit/compare/v0.28.0...v0.28.1) (2021-06-18)

**Note:** Version bump only for package @coveo/atomic

# [0.28.0](https://github.com/coveo/ui-kit/compare/v0.27.0...v0.28.0) (2021-06-18)

### Features

- **atomic:** add manual ranges for new numeric facet ([#903](https://github.com/coveo/ui-kit/issues/903)) ([8477e33](https://github.com/coveo/ui-kit/commit/8477e33f577d646fd967d00de3297e5553a3e7b0))

# [0.27.0](https://github.com/coveo/ui-kit/compare/v0.26.0...v0.27.0) (2021-06-17)

**Note:** Version bump only for package @coveo/atomic

# [0.26.0](https://github.com/coveo/ui-kit/compare/v0.25.0...v0.26.0) (2021-06-17)

### Features

- **atomic:** create new numeric facet with basic functionality ([#900](https://github.com/coveo/ui-kit/issues/900)) ([50b1578](https://github.com/coveo/ui-kit/commit/50b1578e0653809edcb0f743088172d4f424054e))

# [0.25.0](https://github.com/coveo/ui-kit/compare/v0.24.0...v0.25.0) (2021-06-17)

### Features

- **headless:** add single selection feature for facets ([#899](https://github.com/coveo/ui-kit/issues/899)) ([e250d58](https://github.com/coveo/ui-kit/commit/e250d58da7d52795119af885877e1580ddb36e75))

# [0.24.0](https://github.com/coveo/ui-kit/compare/v0.23.6...v0.24.0) (2021-06-17)

**Note:** Version bump only for package @coveo/atomic

## [0.23.6](https://github.com/coveo/ui-kit/compare/v0.23.5...v0.23.6) (2021-06-16)

**Note:** Version bump only for package @coveo/atomic

## [0.23.5](https://github.com/coveo/ui-kit/compare/v0.23.4...v0.23.5) (2021-06-15)

### Bug Fixes

- **atomic:** unsubscribe controllers after delay, if element is still removed from the DOM ([#885](https://github.com/coveo/ui-kit/issues/885)) ([d827428](https://github.com/coveo/ui-kit/commit/d8274288f8a02c99c5473d270183c732bd5323c2))

## [0.23.4](https://github.com/coveo/ui-kit/compare/v0.23.3...v0.23.4) (2021-06-14)

**Note:** Version bump only for package @coveo/atomic

## [0.23.3](https://github.com/coveo/ui-kit/compare/v0.23.2...v0.23.3) (2021-06-11)

### Bug Fixes

- **headless:** fix analytics payload for query suggestion selection ([#881](https://github.com/coveo/ui-kit/issues/881)) ([2b74297](https://github.com/coveo/ui-kit/commit/2b7429777c7c8d2e860fdbb579a4471fe7401c02))

## [0.23.1](https://github.com/coveo/ui-kit/compare/v0.23.0...v0.23.1) (2021-06-10)

**Note:** Version bump only for package @coveo/atomic

# [0.23.0](https://github.com/coveo/ui-kit/compare/v0.22.1...v0.23.0) (2021-06-10)

### Features

- **atomic:** add new facet link & box values ([#874](https://github.com/coveo/ui-kit/issues/874)) ([1aeb7ce](https://github.com/coveo/ui-kit/commit/1aeb7ceb14c6ba8d0910cf94d3fcea1ca9d0d99d))

## [0.22.1](https://github.com/coveo/ui-kit/compare/v0.22.0...v0.22.1) (2021-06-10)

### Bug Fixes

- **atomic,headless:** add new packages to dev files being copied ([#880](https://github.com/coveo/ui-kit/issues/880)) ([36ab657](https://github.com/coveo/ui-kit/commit/36ab6579cf0e301275bfde1f4d668e505842b323))

# [0.22.0](https://github.com/coveo/ui-kit/compare/v0.21.0...v0.22.0) (2021-06-09)

### Features

- **headless:** expose and migrate to new engines ([#872](https://github.com/coveo/ui-kit/issues/872)) ([23e61b3](https://github.com/coveo/ui-kit/commit/23e61b3f344b9e3f20995a21a6958711f64481d5))

# [0.21.0](https://github.com/coveo/ui-kit/compare/v0.20.0...v0.21.0) (2021-06-09)

### Features

- **atomic:** add new facet show more/less buttons ([#871](https://github.com/coveo/ui-kit/issues/871)) ([44c27bd](https://github.com/coveo/ui-kit/commit/44c27bdd2e32c2eae772d720278d0b0c2a78c6bd))

# [0.20.0](https://github.com/coveo/ui-kit/compare/v0.19.0...v0.20.0) (2021-06-08)

### Features

- **atomic:** add new facet checkbox values ([#869](https://github.com/coveo/ui-kit/issues/869)) ([f1b8e6a](https://github.com/coveo/ui-kit/commit/f1b8e6a080cea86dc36ecda749c8afecb5346191))

# [0.19.0](https://github.com/coveo/ui-kit/compare/v0.18.0...v0.19.0) (2021-06-08)

### Features

- **headless,atomic:** added error when losing connection ([#865](https://github.com/coveo/ui-kit/issues/865)) ([37e0dc6](https://github.com/coveo/ui-kit/commit/37e0dc6cbfbfca4b6d9c60c8bd2b2958ea00092f))

# [0.18.0](https://github.com/coveo/ui-kit/compare/v0.17.0...v0.18.0) (2021-06-08)

### Features

- **atomic:** add facet search input + matches ([#864](https://github.com/coveo/ui-kit/issues/864)) ([16ddd5d](https://github.com/coveo/ui-kit/commit/16ddd5d1014c1d79369fd85335742e6f2f8ed563))

# [0.17.0](https://github.com/coveo/ui-kit/compare/v0.16.2...v0.17.0) (2021-06-07)

### Bug Fixes

- **atomic:** re-render FacetManager's content when language changes ([#861](https://github.com/coveo/ui-kit/issues/861)) ([aae598d](https://github.com/coveo/ui-kit/commit/aae598d1a5092811c5b6a67bf91688308a58f91e))

### Features

- **headless:** allow algorithm choice for Range Facets (equiprobable vs even distribution) ([#843](https://github.com/coveo/ui-kit/issues/843)) ([b1c5051](https://github.com/coveo/ui-kit/commit/b1c50513e0e24745ac90692a0ef32a62be6d8a75))

## [0.16.2](https://github.com/coveo/ui-kit/compare/v0.16.1...v0.16.2) (2021-06-02)

**Note:** Version bump only for package @coveo/atomic

## [0.16.1](https://github.com/coveo/ui-kit/compare/v0.16.0...v0.16.1) (2021-06-02)

**Note:** Version bump only for package @coveo/atomic

# [0.16.0](https://github.com/coveo/ui-kit/compare/v0.15.6...v0.16.0) (2021-06-02)

### Features

- **atomic:** add new facet header + wrapper ([#858](https://github.com/coveo/ui-kit/issues/858)) ([c6301ec](https://github.com/coveo/ui-kit/commit/c6301ecd5926638a99fd295f4add6fdf6d80be26))

## [0.15.6](https://github.com/coveo/ui-kit/compare/v0.15.5...v0.15.6) (2021-06-01)

**Note:** Version bump only for package @coveo/atomic

## [0.15.5](https://github.com/coveo/ui-kit/compare/v0.15.4...v0.15.5) (2021-06-01)

**Note:** Version bump only for package @coveo/atomic

## [0.15.4](https://github.com/coveo/ui-kit/compare/v0.15.3...v0.15.4) (2021-06-01)

**Note:** Version bump only for package @coveo/atomic

## [0.15.3](https://github.com/coveo/ui-kit/compare/v0.15.2...v0.15.3) (2021-06-01)

**Note:** Version bump only for package @coveo/atomic

## [0.15.2](https://github.com/coveo/ui-kit/compare/v0.15.1...v0.15.2) (2021-05-31)

**Note:** Version bump only for package @coveo/atomic

# [0.15.0](https://github.com/coveo/ui-kit/compare/v0.14.2...v0.15.0) (2021-05-31)

### Bug Fixes

- **atomic,headless:** change update hash strategy of the url manager ([#825](https://github.com/coveo/ui-kit/issues/825)) ([83b91ab](https://github.com/coveo/ui-kit/commit/83b91ab6ba954bcfbca8d79f292a03c09ab90ed9))
- **atomic,headless:** url manager only updates when the paramaters values change and not their order ([#834](https://github.com/coveo/ui-kit/issues/834)) ([5afb188](https://github.com/coveo/ui-kit/commit/5afb18815d7705fe287418cefec0721b8a781cd7))

### Features

- **atomic:** prepare the terrain for v1 ([#840](https://github.com/coveo/ui-kit/issues/840)) ([173a109](https://github.com/coveo/ui-kit/commit/173a109938963756a6a873e2103f451bf38aadf1))

## [0.14.2](https://github.com/coveo/ui-kit/compare/v0.14.1...v0.14.2) (2021-05-19)

### Bug Fixes

- **atomic:** on date ranges, if no start date is set, current date is used, fix error message ([#819](https://github.com/coveo/ui-kit/issues/819)) ([fc6a7fd](https://github.com/coveo/ui-kit/commit/fc6a7fdf433cd4aaadc198a142acaf44503b6982))

## [0.14.1](https://github.com/coveo/ui-kit/compare/v0.14.0...v0.14.1) (2021-05-19)

**Note:** Version bump only for package @coveo/atomic

# [0.14.0](https://github.com/coveo/ui-kit/compare/v0.14.0-alpha.8...v0.14.0) (2021-05-19)

**Note:** Version bump only for package @coveo/atomic

# [0.14.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.14.0-alpha.7...v0.14.0-alpha.8) (2021-05-18)

**Note:** Version bump only for package @coveo/atomic

# [0.14.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.14.0-alpha.6...v0.14.0-alpha.7) (2021-05-18)

### Features

- **atomic,headless:** quickview maximumDocumentSize parameter ([#800](https://github.com/coveo/ui-kit/issues/800)) ([7e8061f](https://github.com/coveo/ui-kit/commit/7e8061fccac9051fd4c4895b38afb03edabedf88))

# [0.14.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.14.0-alpha.5...v0.14.0-alpha.6) (2021-05-17)

### Bug Fixes

- **headless:** register missing reducers when needed ([#818](https://github.com/coveo/ui-kit/issues/818)) ([ee9cc89](https://github.com/coveo/ui-kit/commit/ee9cc8965a7bcaeab69693a432eb29a580a2f8de))

# [0.14.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.14.0-alpha.4...v0.14.0-alpha.5) (2021-05-17)

**Note:** Version bump only for package @coveo/atomic

# [0.14.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.14.0-alpha.3...v0.14.0-alpha.4) (2021-05-13)

**Note:** Version bump only for package @coveo/atomic

# [0.14.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.14.0-alpha.2...v0.14.0-alpha.3) (2021-05-13)

**Note:** Version bump only for package @coveo/atomic

# [0.14.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.14.0-alpha.1...v0.14.0-alpha.2) (2021-05-12)

**Note:** Version bump only for package @coveo/atomic

# [0.14.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.14.0-alpha.0...v0.14.0-alpha.1) (2021-05-12)

**Note:** Version bump only for package @coveo/atomic

# [0.14.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.13.2-alpha.1...v0.14.0-alpha.0) (2021-05-11)

**Note:** Version bump only for package @coveo/atomic

## [0.13.1](https://github.com/coveo/ui-kit/compare/v0.13.1-alpha.0...v0.13.1) (2021-05-07)

**Note:** Version bump only for package @coveo/atomic

## [0.13.1-alpha.0](https://github.com/coveo/ui-kit/compare/v0.13.0...v0.13.1-alpha.0) (2021-05-07)

### Bug Fixes

- **atomic:** category facet x overflow & breadcrumb x position ([#790](https://github.com/coveo/ui-kit/issues/790)) ([b373b5c](https://github.com/coveo/ui-kit/commit/b373b5c904c435b47403cac554cff249d567c3f0))

# [0.13.0](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.10...v0.13.0) (2021-05-07)

### Features

- **atomic,headless:** expose facetSearch query in controllers state ([#778](https://github.com/coveo/ui-kit/issues/778)) ([aaf253b](https://github.com/coveo/ui-kit/commit/aaf253bad592e0888efa9f4291c26d5865caa53d))

# [0.13.0-alpha.10](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.9...v0.13.0-alpha.10) (2021-05-07)

### Bug Fixes

- **atomic:** allow to scroll down mobile facets ([#784](https://github.com/coveo/ui-kit/issues/784)) ([5dc15b5](https://github.com/coveo/ui-kit/commit/5dc15b50c19fc523bcc9ce079589ac04adf61fd3))

# [0.13.0-alpha.9](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.8...v0.13.0-alpha.9) (2021-05-07)

### Bug Fixes

- **atomic:** various styling issues ([#782](https://github.com/coveo/ui-kit/issues/782)) ([1f74679](https://github.com/coveo/ui-kit/commit/1f74679d644d6b46d82f57c1616a63f7ed00d46d))

# [0.13.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.7...v0.13.0-alpha.8) (2021-05-06)

### Bug Fixes

- **atomic:** use event to resolve parent result ([#771](https://github.com/coveo/ui-kit/issues/771)) ([0635c40](https://github.com/coveo/ui-kit/commit/0635c402160a7cdae2d42d921d855f4b53704311))

# [0.13.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.6...v0.13.0-alpha.7) (2021-05-06)

### Bug Fixes

- **atomic:** fix facet placeholder in mobile mode ([#774](https://github.com/coveo/ui-kit/issues/774)) ([3772ffe](https://github.com/coveo/ui-kit/commit/3772ffe75c853aecc61bffa080d98a68f0be4111))
- **atomic:** prevent result template text elements from overflowing ([#775](https://github.com/coveo/ui-kit/issues/775)) ([5a38a87](https://github.com/coveo/ui-kit/commit/5a38a878e26897542a52c372ede5bc1d35683835))

# [0.13.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.5...v0.13.0-alpha.6) (2021-05-05)

**Note:** Version bump only for package @coveo/atomic

# [0.13.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.4...v0.13.0-alpha.5) (2021-05-05)

**Note:** Version bump only for package @coveo/atomic

# [0.13.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.3...v0.13.0-alpha.4) (2021-05-05)

**Note:** Version bump only for package @coveo/atomic

# [0.13.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.2...v0.13.0-alpha.3) (2021-05-05)

### Bug Fixes

- **atomic:** prevent e2e tests, which rebuilds files ([#767](https://github.com/coveo/ui-kit/issues/767)) ([67ce054](https://github.com/coveo/ui-kit/commit/67ce054466dda5456da32d245d4f36efc8970fe4))

# [0.13.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.1...v0.13.0-alpha.2) (2021-05-04)

### Features

- **atomic:** update general facet style for V0 ([#752](https://github.com/coveo/ui-kit/issues/752)) ([6c21035](https://github.com/coveo/ui-kit/commit/6c210354dd6eb29d3bce73975959132f9066f664))

# [0.13.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.0...v0.13.0-alpha.1) (2021-05-04)

**Note:** Version bump only for package @coveo/atomic

# [0.13.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.12.0...v0.13.0-alpha.0) (2021-04-30)

**Note:** Version bump only for package @coveo/atomic

# [0.12.0](https://github.com/coveo/ui-kit/compare/v0.12.0-alpha.0...v0.12.0) (2021-04-29)

**Note:** Version bump only for package @coveo/atomic

# [0.12.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.11.1-alpha.0...v0.12.0-alpha.0) (2021-04-29)

### Features

- **atomic:** set headless language config on atomic language change ([#746](https://github.com/coveo/ui-kit/issues/746)) ([e895404](https://github.com/coveo/ui-kit/commit/e895404d311b5eac19245b46ff7f842979b968d6))

## [0.11.1-alpha.0](https://github.com/coveo/ui-kit/compare/v0.11.0...v0.11.1-alpha.0) (2021-04-29)

### Bug Fixes

- **atomic:** fix wrap for facet mobile ([#748](https://github.com/coveo/ui-kit/issues/748)) ([e9d8fcf](https://github.com/coveo/ui-kit/commit/e9d8fcf958c31ad84017c330c3177c280ed0c299))

# [0.11.0](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.13...v0.11.0) (2021-04-29)

**Note:** Version bump only for package @coveo/atomic

# [0.11.0-alpha.13](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.12...v0.11.0-alpha.13) (2021-04-29)

**Note:** Version bump only for package @coveo/atomic

# [0.11.0-alpha.12](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.11...v0.11.0-alpha.12) (2021-04-29)

**Note:** Version bump only for package @coveo/atomic

# [0.11.0-alpha.11](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.10...v0.11.0-alpha.11) (2021-04-28)

### Features

- **atomic:** v0 reponsive style ([#741](https://github.com/coveo/ui-kit/issues/741)) ([498169d](https://github.com/coveo/ui-kit/commit/498169da1422c84f3d0671b0ae73b07de06bee46))

# [0.11.0-alpha.10](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.9...v0.11.0-alpha.10) (2021-04-27)

### Bug Fixes

- **atomic:** fix facet search scrolling & focus issues ([#730](https://github.com/coveo/ui-kit/issues/730)) ([dd94ea6](https://github.com/coveo/ui-kit/commit/dd94ea6441fa4368516b659ff4d1765e0ca8f275))

### Features

- **headless:** add clear method to facet search ([#738](https://github.com/coveo/ui-kit/issues/738)) ([795804e](https://github.com/coveo/ui-kit/commit/795804ebe555ee9842d3ec2eca2cb3fadcbd74b6))

# [0.11.0-alpha.9](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.8...v0.11.0-alpha.9) (2021-04-22)

### Bug Fixes

- **atomic:** add support for bold font weight variable ([#735](https://github.com/coveo/ui-kit/issues/735)) ([725d956](https://github.com/coveo/ui-kit/commit/725d95649423f2dfade7ae6a69c69aa5fabb0ec3))

# [0.11.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.7...v0.11.0-alpha.8) (2021-04-21)

### Bug Fixes

- **atomic:** organize facet parts & css ([#723](https://github.com/coveo/ui-kit/issues/723)) ([130621d](https://github.com/coveo/ui-kit/commit/130621d5d75cb721ca69a3a5bf82fc2c0e7b33f4))
- **atomic:** reverse facet search highlighting and only match once ([#728](https://github.com/coveo/ui-kit/issues/728)) ([af3ad70](https://github.com/coveo/ui-kit/commit/af3ad70b7511d78f98ca345301cd684dcdcfeb3b))

### Features

- **atomic:** add facet search "No values found." result ([#727](https://github.com/coveo/ui-kit/issues/727)) ([8bc2f6d](https://github.com/coveo/ui-kit/commit/8bc2f6d5a9d7f03bfd24be7a16eed72ac6300944))

# [0.11.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.6...v0.11.0-alpha.7) (2021-04-19)

### Features

- **atomic:** manage display & localize show more breadcrumb ([#722](https://github.com/coveo/ui-kit/issues/722)) ([6938080](https://github.com/coveo/ui-kit/commit/6938080c581db189405c2e8614f25b1e441c2550))

# [0.11.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.5...v0.11.0-alpha.6) (2021-04-19)

**Note:** Version bump only for package @coveo/atomic

# [0.11.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.4...v0.11.0-alpha.5) (2021-04-19)

### Bug Fixes

- **atomic:** add original query to did you mean controller ([#675](https://github.com/coveo/ui-kit/issues/675)) ([abe9f22](https://github.com/coveo/ui-kit/commit/abe9f22b25aaf6769247e978864beb7c95a5e000))

### Features

- **atomic:** increase result title font size ([#718](https://github.com/coveo/ui-kit/issues/718)) ([1b9ca8c](https://github.com/coveo/ui-kit/commit/1b9ca8cadcfdc663d3391fc2f33127f259bcc01f))

# [0.11.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.3...v0.11.0-alpha.4) (2021-04-18)

### Bug Fixes

- **atomic:** remove max-with for breadcrumbs and ellipse the content ([#719](https://github.com/coveo/ui-kit/issues/719)) ([afcb583](https://github.com/coveo/ui-kit/commit/afcb5831fb340eff6e129ded811de175a13112b4))

# [0.11.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.2...v0.11.0-alpha.3) (2021-04-16)

### Bug Fixes

- **atomic:** fix default template wrap issue for field values ([#716](https://github.com/coveo/ui-kit/issues/716)) ([d6d0f31](https://github.com/coveo/ui-kit/commit/d6d0f3126872d794f5d18ede31d5cd77a23fcca0))
- **atomic:** make facet count visually consistent ([#715](https://github.com/coveo/ui-kit/issues/715)) ([1ea20cf](https://github.com/coveo/ui-kit/commit/1ea20cf87fa771ac7181d6c4b778846574d137be))

# [0.11.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.1...v0.11.0-alpha.2) (2021-04-15)

**Note:** Version bump only for package @coveo/atomic

# [0.11.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.0...v0.11.0-alpha.1) (2021-04-15)

### Features

- **atomic:** styling changes for printable uri ([#708](https://github.com/coveo/ui-kit/issues/708)) ([cf2b75b](https://github.com/coveo/ui-kit/commit/cf2b75b6c231a40938421038c2d10b47cfdd8c31))
- **atomic:** styling default page search box alignment with results ([#713](https://github.com/coveo/ui-kit/issues/713)) ([613035c](https://github.com/coveo/ui-kit/commit/613035cf79e0f06d9ca5f8d45db83f881513ebd5))

# [0.11.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.10.1-alpha.0...v0.11.0-alpha.0) (2021-04-14)

### Features

- **atomic:** add atomic-facet-placeholder for loading state ([#710](https://github.com/coveo/ui-kit/issues/710)) ([981fa6f](https://github.com/coveo/ui-kit/commit/981fa6fafe537386e82fe21f22cc21ef03114fff))

## [0.10.1-alpha.0](https://github.com/coveo/ui-kit/compare/v0.10.0...v0.10.1-alpha.0) (2021-04-14)

**Note:** Version bump only for package @coveo/atomic

# [0.10.0](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.20...v0.10.0) (2021-04-14)

**Note:** Version bump only for package @coveo/atomic

# [0.10.0-alpha.20](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.19...v0.10.0-alpha.20) (2021-04-14)

### Bug Fixes

- **atomic:** make pager & result-per-page responsive with many elements ([#707](https://github.com/coveo/ui-kit/issues/707)) ([bac3e86](https://github.com/coveo/ui-kit/commit/bac3e86e1c6f9c3475741746a310a3d0dec590fb))

# [0.10.0-alpha.19](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.18...v0.10.0-alpha.19) (2021-04-13)

### Features

- **atomic:** styling changes for sort dropdown ([#703](https://github.com/coveo/ui-kit/issues/703)) ([c1f0722](https://github.com/coveo/ui-kit/commit/c1f072224eec76b5d718ccb2a9992aac4ed58033))

# [0.10.0-alpha.18](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.17...v0.10.0-alpha.18) (2021-04-13)

### Features

- **atomic:** change style of field value in default template ([#702](https://github.com/coveo/ui-kit/issues/702)) ([61b9ebc](https://github.com/coveo/ui-kit/commit/61b9ebc1c7d1e3238986995717229aa2df4b0cd7))
- **atomic:** remove enableNavigationButtons prop for Pager ([#704](https://github.com/coveo/ui-kit/issues/704)) ([1ac1c61](https://github.com/coveo/ui-kit/commit/1ac1c613cb65648df4cb52daef2d348b844ab02f))

# [0.10.0-alpha.17](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.16...v0.10.0-alpha.17) (2021-04-13)

**Note:** Version bump only for package @coveo/atomic

# [0.10.0-alpha.16](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.15...v0.10.0-alpha.16) (2021-04-13)

**Note:** Version bump only for package @coveo/atomic

# [0.10.0-alpha.15](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.14...v0.10.0-alpha.15) (2021-04-12)

### Bug Fixes

- **atomic:** facet button always on single line & align text left ([#693](https://github.com/coveo/ui-kit/issues/693)) ([09439fe](https://github.com/coveo/ui-kit/commit/09439fe8a97a5a14a16e128f7b0ae45b90ee3147))

### Features

- **atomic:** add path to CategoryFacet search ([#690](https://github.com/coveo/ui-kit/issues/690)) ([9b7b002](https://github.com/coveo/ui-kit/commit/9b7b0028c510bf61950206e6d81421ed6e9282d3))

# [0.10.0-alpha.14](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.13...v0.10.0-alpha.14) (2021-04-12)

### Bug Fixes

- **atomic:** facet value label should not wrap ([#678](https://github.com/coveo/ui-kit/issues/678)) ([c525d33](https://github.com/coveo/ui-kit/commit/c525d33d17c725565bc6cb8c288c4f9e7783f6f3))
- **atomic:** sort dropdown should hide on no results ([#684](https://github.com/coveo/ui-kit/issues/684)) ([0624788](https://github.com/coveo/ui-kit/commit/062478856301d6db76bd7d00971883eb015fcd3b))

# [0.10.0-alpha.13](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.12...v0.10.0-alpha.13) (2021-04-12)

**Note:** Version bump only for package @coveo/atomic

# [0.10.0-alpha.12](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.11...v0.10.0-alpha.12) (2021-04-09)

### Bug Fixes

- **atomic:** cleanup end-inclusive for facet range in index.html ([#681](https://github.com/coveo/ui-kit/issues/681)) ([72bdd4b](https://github.com/coveo/ui-kit/commit/72bdd4b16c90bb6caec21250bbbf72eab87f222e))
- **atomic:** cleanup index.html capitalize CSS rule ([#680](https://github.com/coveo/ui-kit/issues/680)) ([bbaef92](https://github.com/coveo/ui-kit/commit/bbaef927497999d1c55821ef07648cfb9b4d171d))
- **atomic:** cleanup index.html templates ([#688](https://github.com/coveo/ui-kit/issues/688)) ([cb8b0d6](https://github.com/coveo/ui-kit/commit/cb8b0d6a2fd7160a8b52cf0d385cb94dd4809f17))
- **atomic:** fix .side-by-side container alignment ([#679](https://github.com/coveo/ui-kit/issues/679)) ([e56847f](https://github.com/coveo/ui-kit/commit/e56847fe03036348367047e2e2d6f43c21fab88f))
- **atomic:** fix query suggestions whitespace ([#685](https://github.com/coveo/ui-kit/issues/685)) ([001a6ac](https://github.com/coveo/ui-kit/commit/001a6acc16749f18038ccde981d604ef7a1b9d33))
- **atomic:** remove id prop from search box ([#687](https://github.com/coveo/ui-kit/issues/687)) ([349f12b](https://github.com/coveo/ui-kit/commit/349f12be9b8a6110a8cc6acca7e7e927dba3c90d))
- **atomic:** remove tab ([#691](https://github.com/coveo/ui-kit/issues/691)) ([d190106](https://github.com/coveo/ui-kit/commit/d190106eb9263b57a36734f26c82cc65d5581e80))

### Features

- **headless:** add isLoading to Quickview controller ([#686](https://github.com/coveo/ui-kit/issues/686)) ([8596c33](https://github.com/coveo/ui-kit/commit/8596c337545ad96e25d13c77e7057f22ca300af9))

# [0.10.0-alpha.11](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.10...v0.10.0-alpha.11) (2021-04-09)

### Bug Fixes

- **atomic:** merge i18n resource bundle on language change ([#689](https://github.com/coveo/ui-kit/issues/689)) ([93323a9](https://github.com/coveo/ui-kit/commit/93323a995100237627c0e1e53789d0d1ce8a9a9b))

### Features

- **atomic:** Add quickview and modal components ([#672](https://github.com/coveo/ui-kit/issues/672)) ([4c7d99b](https://github.com/coveo/ui-kit/commit/4c7d99bd9e7e29f01d1b4c33f1262543101322c7))

# [0.10.0-alpha.10](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.9...v0.10.0-alpha.10) (2021-04-08)

### Features

- **atomic:** add basePath options to the category facet ([#683](https://github.com/coveo/ui-kit/issues/683)) ([f999b99](https://github.com/coveo/ui-kit/commit/f999b9955db053eb164433b63f17b5d59dc8db8c))

# [0.10.0-alpha.9](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.8...v0.10.0-alpha.9) (2021-04-07)

### Bug Fixes

- **atomic:** make category facet active value non clickable ([#674](https://github.com/coveo/ui-kit/issues/674)) ([b16a9e9](https://github.com/coveo/ui-kit/commit/b16a9e94ac6667e2d00dd41811fcc3d1310fe66a))

### Features

- **atomic:** add ellipsis & title to facet labels (button, breadcrumb, header) ([#673](https://github.com/coveo/ui-kit/issues/673)) ([3192b29](https://github.com/coveo/ui-kit/commit/3192b2921f9489486d0f6fc57b82da9baf61caa6))

# [0.10.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.7...v0.10.0-alpha.8) (2021-04-07)

### Bug Fixes

- **atomic:** fix breadcrumb label overflow ([#671](https://github.com/coveo/ui-kit/issues/671)) ([6239d0f](https://github.com/coveo/ui-kit/commit/6239d0f9da52bd681ef85e069acb026660a90a57))

# [0.10.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.6...v0.10.0-alpha.7) (2021-04-06)

**Note:** Version bump only for package @coveo/atomic

# [0.10.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.5...v0.10.0-alpha.6) (2021-04-06)

**Note:** Version bump only for package @coveo/atomic

# [0.10.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.4...v0.10.0-alpha.5) (2021-04-02)

### Bug Fixes

- **atomic:** unskip facet tests & fix test initialization ([#668](https://github.com/coveo/ui-kit/issues/668)) ([42c3d89](https://github.com/coveo/ui-kit/commit/42c3d8929b9980505c61d53f5bcd1ae493cf0094))

# [0.10.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.3...v0.10.0-alpha.4) (2021-03-31)

**Note:** Version bump only for package @coveo/atomic

# [0.10.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.2...v0.10.0-alpha.3) (2021-03-31)

### Bug Fixes

- **atomic:** replace cypress server ([#661](https://github.com/coveo/ui-kit/issues/661)) ([ba4953a](https://github.com/coveo/ui-kit/commit/ba4953a68c6cf2a1d434cf463eab8b41c5f858d4))
- **headless:** throw error when start of range is greater than the end of the range ([#639](https://github.com/coveo/ui-kit/issues/639)) ([0753563](https://github.com/coveo/ui-kit/commit/075356395387b701d01e8f52d17675655f3fbfdb))

# [0.10.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.1...v0.10.0-alpha.2) (2021-03-31)

**Note:** Version bump only for package @coveo/atomic

# [0.10.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.0...v0.10.0-alpha.1) (2021-03-30)

### Bug Fixes

- **atomic:** improve breadcrumb display when many are selected ([#656](https://github.com/coveo/ui-kit/issues/656)) ([4fdb529](https://github.com/coveo/ui-kit/commit/4fdb5296725d08c9a76c1b592bab36cd90032d75))

# [0.10.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.9.0...v0.10.0-alpha.0) (2021-03-30)

### Features

- **headless,atomic:** exposed build version ([#633](https://github.com/coveo/ui-kit/issues/633)) ([9878a98](https://github.com/coveo/ui-kit/commit/9878a98a66d2b31dac453f90d501beff4a003d82))

# [0.9.0](https://github.com/coveo/ui-kit/compare/v0.9.0-alpha.9...v0.9.0) (2021-03-26)

**Note:** Version bump only for package @coveo/atomic

# [0.9.0-alpha.9](https://github.com/coveo/ui-kit/compare/v0.9.0-alpha.8...v0.9.0-alpha.9) (2021-03-26)

**Note:** Version bump only for package @coveo/atomic

# [0.9.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.9.0-alpha.7...v0.9.0-alpha.8) (2021-03-26)

### Bug Fixes

- **atomic:** show facet search results on consecutive searches ([#640](https://github.com/coveo/ui-kit/issues/640)) ([293db04](https://github.com/coveo/ui-kit/commit/293db04161b12d2b10f0a5ab1c08f06095ff7da5))

# [0.9.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.9.0-alpha.6...v0.9.0-alpha.7) (2021-03-25)

### Features

- **atomic,headless:** add UrlHashManager controller & handle hash change in atomic ([#645](https://github.com/coveo/ui-kit/issues/645)) ([a3af1a3](https://github.com/coveo/ui-kit/commit/a3af1a33ebb544e5e4da55e373c6af89a148a15f))

# [0.9.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.9.0-alpha.5...v0.9.0-alpha.6) (2021-03-25)

### Features

- **atomic:** add number of values to last parent in category facet ([#641](https://github.com/coveo/ui-kit/issues/641)) ([9697c15](https://github.com/coveo/ui-kit/commit/9697c15734dbe5bb593f629de37b41bbf18bb31d))

# [0.9.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.9.0-alpha.3...v0.9.0-alpha.4) (2021-03-24)

### Bug Fixes

- **atomic:** remove end-inclusive option on date range ([#642](https://github.com/coveo/ui-kit/issues/642)) ([22f6c34](https://github.com/coveo/ui-kit/commit/22f6c34761b83207c7d54df6c27b12f460e53c9c))

# [0.9.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.9.0-alpha.2...v0.9.0-alpha.3) (2021-03-19)

### Bug Fixes

- **atomic:** allow default value on atomic-result-text & add noTitle to atomic-result-link ([#636](https://github.com/coveo/ui-kit/issues/636)) ([73fc748](https://github.com/coveo/ui-kit/commit/73fc748f9f9f10231eaa5ecf66dfb8f4522c6b79))
- **atomic:** fixed overflow on breadcrumbs ([#638](https://github.com/coveo/ui-kit/issues/638)) ([0bf9598](https://github.com/coveo/ui-kit/commit/0bf9598294d0ce8fbfba12838bd02e01c8afea80))

### Features

- **atomic:** facet-search highlighting ([#620](https://github.com/coveo/ui-kit/issues/620)) ([b235adb](https://github.com/coveo/ui-kit/commit/b235adb666737714988aae5499c62a3efec5dde9))

# [0.9.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.9.0-alpha.1...v0.9.0-alpha.2) (2021-03-18)

### Features

- **atomic:** add atomic-result-image component ([#635](https://github.com/coveo/ui-kit/issues/635)) ([c2b0f30](https://github.com/coveo/ui-kit/commit/c2b0f307a4054f34d72cdcb06b8e1d2eeb8882e3))

# [0.9.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.9.0-alpha.0...v0.9.0-alpha.1) (2021-03-18)

### Features

- **atomic:** add atomic-result-icon component ([#626](https://github.com/coveo/ui-kit/issues/626)) ([99638a0](https://github.com/coveo/ui-kit/commit/99638a0c0ac6c1cd218a249f2b163fb5abd192ca))

# [0.9.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.8.1-alpha.0...v0.9.0-alpha.0) (2021-03-18)

### Features

- **productrecommendations:** allow adding additional fields ([#630](https://github.com/coveo/ui-kit/issues/630)) ([a403931](https://github.com/coveo/ui-kit/commit/a40393150f48a60042833c67b7b79a358086423f))

## [0.8.1-alpha.0](https://github.com/coveo/ui-kit/compare/v0.8.0...v0.8.1-alpha.0) (2021-03-17)

**Note:** Version bump only for package @coveo/atomic

# [0.8.0](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.26...v0.8.0) (2021-03-17)

**Note:** Version bump only for package @coveo/atomic

# [0.8.0-alpha.26](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.25...v0.8.0-alpha.26) (2021-03-17)

### Bug Fixes

- **atomic:** remove double space in atomic-query-summary ([#637](https://github.com/coveo/ui-kit/issues/637)) ([a9e8031](https://github.com/coveo/ui-kit/commit/a9e803177ec7db94be631bc81f2af1a63c5b20a3))

# [0.8.0-alpha.25](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.24...v0.8.0-alpha.25) (2021-03-16)

**Note:** Version bump only for package @coveo/atomic

# [0.8.0-alpha.24](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.23...v0.8.0-alpha.24) (2021-03-16)

### Bug Fixes

- **atomic:** do not generate automatic ranges when manual values are provided ([#631](https://github.com/coveo/ui-kit/issues/631)) ([17b6931](https://github.com/coveo/ui-kit/commit/17b6931600956315832fdab2a92e8f7ff8cb7fef))

# [0.8.0-alpha.23](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.22...v0.8.0-alpha.23) (2021-03-16)

### Features

- **atomic:** do not generate automatic ranges when manual ranges are provided ([50063a6](https://github.com/coveo/ui-kit/commit/50063a603eb2f4b2f44be946d2f9cb990b96b196))

# [0.8.0-alpha.22](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.21...v0.8.0-alpha.22) (2021-03-15)

### Features

- **atomic:** complete atomic-did-you-mean component ([#621](https://github.com/coveo/ui-kit/issues/621)) ([3adff56](https://github.com/coveo/ui-kit/commit/3adff56bd038fb3186fb7d94a243e6af8fde0364))

# [0.8.0-alpha.21](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.20...v0.8.0-alpha.21) (2021-03-15)

**Note:** Version bump only for package @coveo/atomic

# [0.8.0-alpha.20](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.19...v0.8.0-alpha.20) (2021-03-15)

**Note:** Version bump only for package @coveo/atomic

# [0.8.0-alpha.19](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.18...v0.8.0-alpha.19) (2021-03-15)

**Note:** Version bump only for package @coveo/atomic

# [0.8.0-alpha.18](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.17...v0.8.0-alpha.18) (2021-03-15)

### Bug Fixes

- **atomic:** fix UI Issues and show more results button in Facet Search ([#602](https://github.com/coveo/ui-kit/issues/602)) ([9a03c78](https://github.com/coveo/ui-kit/commit/9a03c7812e80abbd2989dfd67082c61882d7c11e))

### Features

- **atomic:** date and numeric facet formatting ([#609](https://github.com/coveo/ui-kit/issues/609)) ([d577058](https://github.com/coveo/ui-kit/commit/d57705833def2dbc18105b99cb249a3390b7afbf))

# [0.8.0-alpha.17](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.16...v0.8.0-alpha.17) (2021-03-15)

**Note:** Version bump only for package @coveo/atomic

# [0.8.0-alpha.16](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.15...v0.8.0-alpha.16) (2021-03-12)

**Note:** Version bump only for package @coveo/atomic

# [0.8.0-alpha.15](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.14...v0.8.0-alpha.15) (2021-03-12)

### Features

- **atomic,headless:** complete atomic-query-error & return generic platform errors ([#605](https://github.com/coveo/ui-kit/issues/605)) ([dee98b8](https://github.com/coveo/ui-kit/commit/dee98b831c09e993f7c0e68787d3da1c8a8edbd4))

# [0.8.0-alpha.14](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.13...v0.8.0-alpha.14) (2021-03-12)

**Note:** Version bump only for package @coveo/atomic

# [0.8.0-alpha.13](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.12...v0.8.0-alpha.13) (2021-03-12)

### Bug Fixes

- **atomic:** display error when atomic-sort-criteria has no parent atomic-sort-dropdown ([#600](https://github.com/coveo/ui-kit/issues/600)) ([41892ba](https://github.com/coveo/ui-kit/commit/41892bade014857637c6020d19d8b8bcc528d3fb))

# [0.8.0-alpha.12](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.11...v0.8.0-alpha.12) (2021-03-11)

**Note:** Version bump only for package @coveo/atomic

# [0.8.0-alpha.11](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.10...v0.8.0-alpha.11) (2021-03-11)

**Note:** Version bump only for package @coveo/atomic

# [0.8.0-alpha.10](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.9...v0.8.0-alpha.10) (2021-03-11)

### Features

- **quantic:** add salesforce server tokens generation. ([#573](https://github.com/coveo/ui-kit/issues/573)) ([c3506ab](https://github.com/coveo/ui-kit/commit/c3506abe18a5f7a1a3c6153521bb18b11b2afd7a))

# [0.8.0-alpha.9](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.8...v0.8.0-alpha.9) (2021-03-11)

### Features

- **atomic:** breadcrumb manager ([#574](https://github.com/coveo/ui-kit/issues/574)) ([5c8b9af](https://github.com/coveo/ui-kit/commit/5c8b9afde01fb5a014defa776932ce7c38b57514))

# [0.8.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.7...v0.8.0-alpha.8) (2021-03-09)

**Note:** Version bump only for package @coveo/atomic

# [0.8.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.6...v0.8.0-alpha.7) (2021-03-09)

**Note:** Version bump only for package @coveo/atomic

# [0.8.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.5...v0.8.0-alpha.6) (2021-03-09)

### Bug Fixes

- **atomic:** handle invalid sort criteria options ([#595](https://github.com/coveo/ui-kit/issues/595)) ([4ce70d6](https://github.com/coveo/ui-kit/commit/4ce70d635745741ceddfcd99fc6893f01b4c2865))

# [0.8.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.4...v0.8.0-alpha.5) (2021-03-09)

**Note:** Version bump only for package @coveo/atomic

# [0.8.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.3...v0.8.0-alpha.4) (2021-03-09)

**Note:** Version bump only for package @coveo/atomic

# [0.8.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.2...v0.8.0-alpha.3) (2021-03-09)

**Note:** Version bump only for package @coveo/atomic

# [0.8.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.1...v0.8.0-alpha.2) (2021-03-09)

### Bug Fixes

- **atomic:** prevent XSS injections in templates field values ([#585](https://github.com/coveo/ui-kit/issues/585)) ([aa4bee6](https://github.com/coveo/ui-kit/commit/aa4bee69b4df1418a7678cc2b598fb4f7b52e5a2))

# [0.8.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.0...v0.8.0-alpha.1) (2021-03-08)

### Bug Fixes

- **atomic:** prepend timestamp to the results key ([#589](https://github.com/coveo/ui-kit/issues/589)) ([d9d6701](https://github.com/coveo/ui-kit/commit/d9d670125f526ab24074f7ad354bd11a47d09508))

# [0.8.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.7.0...v0.8.0-alpha.0) (2021-03-08)

### Features

- **atomic:** add formats to result value ([#570](https://github.com/coveo/ui-kit/issues/570)) ([7038c28](https://github.com/coveo/ui-kit/commit/7038c28196e5efc279ee73f512a311cc1d057723))

# [0.7.0](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.39...v0.7.0) (2021-03-08)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.39](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.38...v0.7.0-alpha.39) (2021-03-08)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.38](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.37...v0.7.0-alpha.38) (2021-03-08)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.37](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.36...v0.7.0-alpha.37) (2021-03-08)

### Bug Fixes

- **atomic:** hide facet and facet search contextually ([#571](https://github.com/coveo/ui-kit/issues/571)) ([8f2614f](https://github.com/coveo/ui-kit/commit/8f2614f6f15bcfd3b5ca3d40fcb0d679b3fb289f))

# [0.7.0-alpha.36](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.35...v0.7.0-alpha.36) (2021-03-08)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.35](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.34...v0.7.0-alpha.35) (2021-03-08)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.34](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.33...v0.7.0-alpha.34) (2021-03-05)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.33](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.32...v0.7.0-alpha.33) (2021-03-04)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.32](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.31...v0.7.0-alpha.32) (2021-03-04)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.31](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.30...v0.7.0-alpha.31) (2021-03-04)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.30](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.29...v0.7.0-alpha.30) (2021-03-04)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.29](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.28...v0.7.0-alpha.29) (2021-03-03)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.28](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.27...v0.7.0-alpha.28) (2021-03-03)

### Features

- **atomic:** facet localization ([#559](https://github.com/coveo/ui-kit/issues/559)) ([27d7320](https://github.com/coveo/ui-kit/commit/27d7320012b1878698c143f8d5229cf777bd2fbd))

# [0.7.0-alpha.27](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.26...v0.7.0-alpha.27) (2021-03-02)

### Features

- **atomic:** complete atomic-result-printable-uri component ([#566](https://github.com/coveo/ui-kit/issues/566)) ([f6ea7d2](https://github.com/coveo/ui-kit/commit/f6ea7d2275717e8b743cfe01a1f6d6528061f6ee))

# [0.7.0-alpha.26](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.25...v0.7.0-alpha.26) (2021-03-02)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.25](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.24...v0.7.0-alpha.25) (2021-03-01)

### Features

- **atomic:** make default CSS variables available at the root ([#551](https://github.com/coveo/ui-kit/issues/551)) ([950c1fc](https://github.com/coveo/ui-kit/commit/950c1fc58cbbcebc06265fc66d6c79c39158271e))
- **atomic:** remove atomic-result-excerpt component from DOM when empty ([#550](https://github.com/coveo/ui-kit/issues/550)) ([28baaae](https://github.com/coveo/ui-kit/commit/28baaae439c9dbf5d7df139013615b57c2d99733))

# [0.7.0-alpha.24](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.23...v0.7.0-alpha.24) (2021-02-26)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.23](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.22...v0.7.0-alpha.23) (2021-02-26)

### Features

- **atomic:** facet Sort Criterion and Enable Facet Search Prop ([#543](https://github.com/coveo/ui-kit/issues/543)) ([a2c50c3](https://github.com/coveo/ui-kit/commit/a2c50c357144a024a7dca551ada59f4e72c6f9ff))

# [0.7.0-alpha.22](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.21...v0.7.0-alpha.22) (2021-02-26)

### Features

- **atomic:** category Facet ([#542](https://github.com/coveo/ui-kit/issues/542)) ([cdd2c01](https://github.com/coveo/ui-kit/commit/cdd2c01c0eb34585c703f03fd6b764723c77b3e0))

# [0.7.0-alpha.21](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.20...v0.7.0-alpha.21) (2021-02-25)

### Bug Fixes

- **atomic:** fix search box styles ([#546](https://github.com/coveo/ui-kit/issues/546)) ([13a85aa](https://github.com/coveo/ui-kit/commit/13a85aaad37d737f0a7d9b8e3fc9e0533742436b))

### Features

- **atomic:** improve styling solution for page layout & templates ([#538](https://github.com/coveo/ui-kit/issues/538)) ([afb53b4](https://github.com/coveo/ui-kit/commit/afb53b426d217e8a10a44b20ab5d090a7c350b9c))

# [0.7.0-alpha.20](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.19...v0.7.0-alpha.20) (2021-02-24)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.19](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.18...v0.7.0-alpha.19) (2021-02-24)

### Features

- **atomic:** date facet component ([#534](https://github.com/coveo/ui-kit/issues/534)) ([f6a8cdd](https://github.com/coveo/ui-kit/commit/f6a8cddf5d4820b3ccdea393f93f4317df1a0e7c))
- **atomic:** facet component ([#535](https://github.com/coveo/ui-kit/issues/535)) ([a186c5a](https://github.com/coveo/ui-kit/commit/a186c5a251c8915533cb0d6374be4ac7cf04b42c))

# [0.7.0-alpha.17](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.16...v0.7.0-alpha.17) (2021-02-23)

### Features

- **atomic:** numeric facet ([#521](https://github.com/coveo/ui-kit/issues/521)) ([2259add](https://github.com/coveo/ui-kit/commit/2259add97432eb6ce6c57c53078aa6658a228389))

# [0.7.0-alpha.16](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.15...v0.7.0-alpha.16) (2021-02-23)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.15](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.14...v0.7.0-alpha.15) (2021-02-22)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.14](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.13...v0.7.0-alpha.14) (2021-02-22)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.13](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.12...v0.7.0-alpha.13) (2021-02-22)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.12](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.11...v0.7.0-alpha.12) (2021-02-22)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.11](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.10...v0.7.0-alpha.11) (2021-02-21)

### Features

- **atomic,headless:** add highlights, atomic-result-excerpt & atomic-result-uri components ([#524](https://github.com/coveo/ui-kit/issues/524)) ([2b73da1](https://github.com/coveo/ui-kit/commit/2b73da10bbfdf52d9ada6533b532b9ae7463cd98))

# [0.7.0-alpha.10](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.9...v0.7.0-alpha.10) (2021-02-19)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.7...v0.7.0-alpha.8) (2021-02-18)

### Features

- **atomic:** improve atomic-result-list component ([#518](https://github.com/coveo/ui-kit/issues/518)) ([28fe250](https://github.com/coveo/ui-kit/commit/28fe250f357c63193e3a1cf24e5b8647c8ebc572))

# [0.7.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.5...v0.7.0-alpha.6) (2021-02-18)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.4...v0.7.0-alpha.5) (2021-02-18)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.2...v0.7.0-alpha.3) (2021-02-17)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.1...v0.7.0-alpha.2) (2021-02-17)

### Features

- **headless:** added `ResultLinkAnalytics` ([#492](https://github.com/coveo/ui-kit/issues/492)) ([de45056](https://github.com/coveo/ui-kit/commit/de45056386fd0b487c835090bb68f37aab8652aa))

# [0.7.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.0...v0.7.0-alpha.1) (2021-02-17)

**Note:** Version bump only for package @coveo/atomic

# [0.7.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.6.1-alpha.0...v0.7.0-alpha.0) (2021-02-17)

### Features

- **atomic,headless:** add search status controller and handle state ([#511](https://github.com/coveo/ui-kit/issues/511)) ([39a375b](https://github.com/coveo/ui-kit/commit/39a375b2290a0cfe299cfa82b119cb2c6148f5c8))

## [0.6.1-alpha.0](https://github.com/coveo/ui-kit/compare/v0.6.0...v0.6.1-alpha.0) (2021-02-16)

**Note:** Version bump only for package @coveo/atomic

# [0.6.0](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.8...v0.6.0) (2021-02-16)

### Features

- **atomic:** atomic-query-summary & atomic-no-results components completion ([#491](https://github.com/coveo/ui-kit/issues/491)) ([83f8b05](https://github.com/coveo/ui-kit/commit/83f8b05676dc5d6290d615afc8b6c0d212618f54))

# [0.6.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.7...v0.6.0-alpha.8) (2021-02-16)

### Bug Fixes

- **atomic,bueno:** validate isNaN for NumberValue (bueno) and remove some reflected props (atomic) ([#505](https://github.com/coveo/ui-kit/issues/505)) ([ea0c153](https://github.com/coveo/ui-kit/commit/ea0c153995afac1915ec2f75299348092201e7f9))
- **headless:** refactored undoable to remove initial state and update only on snapshots ([#498](https://github.com/coveo/ui-kit/issues/498)) ([bb01bef](https://github.com/coveo/ui-kit/commit/bb01befc5bd828477bf342be7bce022c75b77c69))

# [0.6.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.6...v0.6.0-alpha.7) (2021-02-15)

### Bug Fixes

- **atomic:** atomic-pager - add width/height to svgs ([#502](https://github.com/coveo/ui-kit/issues/502)) ([d50e128](https://github.com/coveo/ui-kit/commit/d50e128adae25152ef0f74aad4051d4bad6b5901))

# [0.6.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.5...v0.6.0-alpha.6) (2021-02-11)

**Note:** Version bump only for package @coveo/atomic

# [0.6.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.4...v0.6.0-alpha.5) (2021-02-11)

### Features

- **atomic:** base facet component ([#486](https://github.com/coveo/ui-kit/issues/486)) ([7ef25da](https://github.com/coveo/ui-kit/commit/7ef25dafccfc84b9ff20f7bb0b8aabf4d980e9f6))

# [0.6.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.3...v0.6.0-alpha.4) (2021-02-11)

**Note:** Version bump only for package @coveo/atomic

# [0.6.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.2...v0.6.0-alpha.3) (2021-02-11)

### Features

- **atomic:** make search box suggestions absolute and more ([#490](https://github.com/coveo/ui-kit/issues/490)) ([7c42b66](https://github.com/coveo/ui-kit/commit/7c42b66370000bddcd5beda9c58876d6694dcd31))

# [0.6.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.1...v0.6.0-alpha.2) (2021-02-10)

### Features

- **headless:** add preprocessRequest for both Analytics/SearchAPI ([#488](https://github.com/coveo/ui-kit/issues/488)) ([c026310](https://github.com/coveo/ui-kit/commit/c0263106cf6328556893874b37d7521e42f73d5a))

# [0.6.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.0...v0.6.0-alpha.1) (2021-02-10)

**Note:** Version bump only for package @coveo/atomic

# [0.6.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.5.1-alpha.1...v0.6.0-alpha.0) (2021-02-08)

### Features

- **atomic:** atomic-sort-dropdown completion ([#475](https://github.com/coveo/ui-kit/issues/475)) ([64ff6d8](https://github.com/coveo/ui-kit/commit/64ff6d8394b05bc03a50fe813a174ed40a8b7ff1))

## [0.5.1-alpha.1](https://github.com/coveo/ui-kit/compare/v0.5.1-alpha.0...v0.5.1-alpha.1) (2021-02-05)

**Note:** Version bump only for package @coveo/atomic

# [0.5.0](https://github.com/coveo/ui-kit/compare/v0.5.0-alpha.7...v0.5.0) (2021-02-04)

**Note:** Version bump only for package @coveo/atomic

# [0.5.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.5.0-alpha.5...v0.5.0-alpha.6) (2021-02-03)

### Features

- **atomic:** update search box styles ([#468](https://github.com/coveo/ui-kit/issues/468)) ([4ee87e5](https://github.com/coveo/ui-kit/commit/4ee87e58c7d48db983dbace7fb42d6e7e5bf824d))

# [0.5.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.5.0-alpha.1...v0.5.0-alpha.2) (2021-02-02)

**Note:** Version bump only for package @coveo/atomic

# [0.5.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.5.0-alpha.0...v0.5.0-alpha.1) (2021-02-01)

**Note:** Version bump only for package @coveo/atomic

# [0.5.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.4.0...v0.5.0-alpha.0) (2021-02-01)

### Features

- **atomic:** atomic-pager & atomic-result-per-page components completion ([#456](https://github.com/coveo/ui-kit/issues/456)) ([af75a9b](https://github.com/coveo/ui-kit/commit/af75a9bc918d98ef8fe65d8b2899190e432de227))

# [0.4.0](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.11...v0.4.0) (2021-01-29)

**Note:** Version bump only for package @coveo/atomic

# [0.4.0-alpha.11](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.10...v0.4.0-alpha.11) (2021-01-29)

### Features

- **atomic:** Add documentation to search box ([#452](https://github.com/coveo/ui-kit/issues/452)) ([6dde213](https://github.com/coveo/ui-kit/commit/6dde213f4681b14a415570074185972eb2e97cc8))

# [0.4.0-alpha.9](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.8...v0.4.0-alpha.9) (2021-01-28)

**Note:** Version bump only for package @coveo/atomic

# [0.4.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.7...v0.4.0-alpha.8) (2021-01-28)

### Bug Fixes

- **atomic:** add error internal state property to all components ([#446](https://github.com/coveo/ui-kit/issues/446)) ([6fbfc59](https://github.com/coveo/ui-kit/commit/6fbfc59a8fcf1f5363f0c87c2368b948c4ce6e6a))

# [0.4.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.6...v0.4.0-alpha.7) (2021-01-28)

**Note:** Version bump only for package @coveo/atomic

# [0.4.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.4...v0.4.0-alpha.5) (2021-01-27)

### Features

- **atomic:** cypress tests for searchbox ([#441](https://github.com/coveo/ui-kit/issues/441)) ([d36259c](https://github.com/coveo/ui-kit/commit/d36259c7c087004759cd90af679405ae90555f60))

# [0.4.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.3...v0.4.0-alpha.4) (2021-01-27)

**Note:** Version bump only for package @coveo/atomic

# [0.4.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.2...v0.4.0-alpha.3) (2021-01-27)

### Bug Fixes

- **atomic:** fix purge css in prod ([#442](https://github.com/coveo/ui-kit/issues/442)) ([e8d4fbe](https://github.com/coveo/ui-kit/commit/e8d4fbef4e8d7f5e22b6b308fcb42fcf81848a1b))

# [0.4.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.1...v0.4.0-alpha.2) (2021-01-27)

**Note:** Version bump only for package @coveo/atomic

# [0.4.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.0...v0.4.0-alpha.1) (2021-01-26)

### Features

- **atomic:** add option to disable search parameter serialization ([#438](https://github.com/coveo/ui-kit/issues/438)) ([8108e43](https://github.com/coveo/ui-kit/commit/8108e4353f662dbb97dbcdf6f21ee6e424ea85e3))
- **atomic:** Search Box Component ([#432](https://github.com/coveo/ui-kit/issues/432)) ([d369edd](https://github.com/coveo/ui-kit/commit/d369edd7510968e5c110f514f4e25146b39ef127))

# [0.4.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.3.0...v0.4.0-alpha.0) (2021-01-25)

### Features

- **atomic:** improve initialization decorators in order to offer a complete component boilerplate ([#427](https://github.com/coveo/ui-kit/issues/427)) ([be8541d](https://github.com/coveo/ui-kit/commit/be8541d1a36c2cfdcc3cf4245c15c7b170b6aa03))

# [0.3.0](https://github.com/coveo/ui-kit/compare/v0.3.0-alpha.5...v0.3.0) (2021-01-25)

**Note:** Version bump only for package @coveo/atomic

# [0.3.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.3.0-alpha.4...v0.3.0-alpha.5) (2021-01-25)

**Note:** Version bump only for package @coveo/atomic

# [0.3.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.3.0-alpha.3...v0.3.0-alpha.4) (2021-01-22)

**Note:** Version bump only for package @coveo/atomic

# [0.3.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.3.0-alpha.2...v0.3.0-alpha.3) (2021-01-22)

### Features

- **atomic:** add build step which splits a main locales JSON file into 1 JSON file per locale ([#431](https://github.com/coveo/ui-kit/issues/431)) ([0804e21](https://github.com/coveo/ui-kit/commit/0804e21c3dfd2312e2fee86ef44312170dd564e5))

# [0.3.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.3.0-alpha.1...v0.3.0-alpha.2) (2021-01-21)

**Note:** Version bump only for package @coveo/atomic

# [0.3.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.3.0-alpha.0...v0.3.0-alpha.1) (2021-01-20)

### Features

- **atomic:** Added Tailwind CSS to Atomic ([#410](https://github.com/coveo/ui-kit/issues/410)) ([7f3f5aa](https://github.com/coveo/ui-kit/commit/7f3f5aa72edce74108249e82c09737b059590bf3))

# [0.3.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.2.2-alpha.0...v0.3.0-alpha.0) (2021-01-20)

**Note:** Version bump only for package @coveo/atomic

## [0.2.2-alpha.0](https://github.com/coveo/ui-kit/compare/v0.2.1...v0.2.2-alpha.0) (2021-01-19)

**Note:** Version bump only for package @coveo/atomic

## [0.2.1](https://github.com/coveo/ui-kit/compare/v0.2.1-alpha.0...v0.2.1) (2021-01-19)

**Note:** Version bump only for package @coveo/atomic

## [0.2.1-alpha.0](https://github.com/coveo/ui-kit/compare/v0.2.0...v0.2.1-alpha.0) (2021-01-19)

**Note:** Version bump only for package @coveo/atomic

# [0.2.0](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.11...v0.2.0) (2021-01-15)

**Note:** Version bump only for package @coveo/atomic

# [0.2.0-alpha.11](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.10...v0.2.0-alpha.11) (2021-01-15)

### Features

- **atomic:** add initial localization with i18next ([#416](https://github.com/coveo/ui-kit/issues/416)) ([176f9da](https://github.com/coveo/ui-kit/commit/176f9da1b889491fb3998ef24cdfc0fc101a0a54))

# [0.2.0-alpha.10](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.9...v0.2.0-alpha.10) (2021-01-12)

**Note:** Version bump only for package @coveo/atomic

# [0.2.0-alpha.9](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.8...v0.2.0-alpha.9) (2021-01-12)

### Features

- **headless:** add support for deselecting breadcrumb directly from the manager ([#406](https://github.com/coveo/ui-kit/issues/406)) ([ae7ecaf](https://github.com/coveo/ui-kit/commit/ae7ecaf859ec02374ee06d3599fd546d6312995a))

# [0.2.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.6...v0.2.0-alpha.7) (2021-01-07)

**Note:** Version bump only for package @coveo/atomic

# [0.2.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.5...v0.2.0-alpha.6) (2021-01-05)

**Note:** Version bump only for package @coveo/atomic

# [0.2.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.4...v0.2.0-alpha.5) (2020-12-29)

**Note:** Version bump only for package @coveo/atomic

# [0.2.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.3...v0.2.0-alpha.4) (2020-12-22)

**Note:** Version bump only for package @coveo/atomic

# [0.2.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.1.0...v0.2.0-alpha.3) (2020-12-21)

### Features

- **headless:** send context info inside analytics event payload ([#389](https://github.com/coveo/ui-kit/issues/389)) ([f97f9e4](https://github.com/coveo/ui-kit/commit/f97f9e4a416ad3b7f58451035ded5b28f31eda5a))

# [0.2.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.1.0...v0.2.0-alpha.2) (2020-12-18)

### Features

- **headless:** send context info inside analytics event payload ([#389](https://github.com/coveo/ui-kit/issues/389)) ([f97f9e4](https://github.com/coveo/ui-kit/commit/f97f9e4a416ad3b7f58451035ded5b28f31eda5a))

# [0.2.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.1.0...v0.2.0-alpha.1) (2020-12-18)

### Features

- **headless:** send context info inside analytics event payload ([#389](https://github.com/coveo/ui-kit/issues/389)) ([f97f9e4](https://github.com/coveo/ui-kit/commit/f97f9e4a416ad3b7f58451035ded5b28f31eda5a))

# [0.2.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.1.0...v0.2.0-alpha.0) (2020-12-18)

### Features

- **headless:** send context info inside analytics event payload ([#389](https://github.com/coveo/ui-kit/issues/389)) ([f97f9e4](https://github.com/coveo/ui-kit/commit/f97f9e4a416ad3b7f58451035ded5b28f31eda5a))

# [0.1.0](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.113...v0.1.0) (2020-12-18)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.113](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.112...v0.1.0-alpha.113) (2020-12-18)

### Bug Fixes

- **headless:** make validateResultPayload less strict ([#388](https://github.com/coveo/ui-kit/issues/388)) ([197da05](https://github.com/coveo/ui-kit/commit/197da05c0051b2fdeeb992b7ca5ff9f22d1d0832))

# [0.1.0-alpha.112](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.111...v0.1.0-alpha.112) (2020-12-18)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.111](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.110...v0.1.0-alpha.111) (2020-12-17)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.110](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.109...v0.1.0-alpha.110) (2020-12-17)

### Bug Fixes

- **headless:** get queryCorrections from fetched response instead of retried response ([#377](https://github.com/coveo/ui-kit/issues/377)) ([3a00391](https://github.com/coveo/ui-kit/commit/3a00391d0a43a16b4ef7f1cfe1e0d1f232f0d42f))

# [0.1.0-alpha.109](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.108...v0.1.0-alpha.109) (2020-12-17)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.108](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.107...v0.1.0-alpha.108) (2020-12-17)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.107](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.106...v0.1.0-alpha.107) (2020-12-16)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.106](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.105...v0.1.0-alpha.106) (2020-12-16)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.105](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.104...v0.1.0-alpha.105) (2020-12-16)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.104](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.103...v0.1.0-alpha.104) (2020-12-16)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.103](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.102...v0.1.0-alpha.103) (2020-12-15)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.102](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.101...v0.1.0-alpha.102) (2020-12-15)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.101](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.100...v0.1.0-alpha.101) (2020-12-15)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.100](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.99...v0.1.0-alpha.100) (2020-12-15)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.99](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.98...v0.1.0-alpha.99) (2020-12-14)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.98](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.97...v0.1.0-alpha.98) (2020-12-14)

### Features

- **atomic,headless:** add infinite scroll with preventative measures for consecutive queries ([#347](https://github.com/coveo/ui-kit/issues/347)) ([bc49c12](https://github.com/coveo/ui-kit/commit/bc49c120e49e654b2f82d07a3f0fd7c60ef4e2cd))

# [0.1.0-alpha.97](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.96...v0.1.0-alpha.97) (2020-12-11)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.96](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.95...v0.1.0-alpha.96) (2020-12-11)

### Bug Fixes

- **headless:** logActionErrorMiddleware should only stop on SchemaValidationError ([#353](https://github.com/coveo/ui-kit/issues/353)) ([ddd72ec](https://github.com/coveo/ui-kit/commit/ddd72ec9728ac548a1203e6325ed86cefb1bf37f))

# [0.1.0-alpha.95](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.94...v0.1.0-alpha.95) (2020-12-11)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.94](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.93...v0.1.0-alpha.94) (2020-12-10)

### Features

- **headless:** change ResultTemplateManager to a method and log error on validation ([#349](https://github.com/coveo/ui-kit/issues/349)) ([8f6b2d8](https://github.com/coveo/ui-kit/commit/8f6b2d87ae76ffbad011ba5bdce64fb7c5ab0758))

# [0.1.0-alpha.93](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.92...v0.1.0-alpha.93) (2020-12-10)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.92](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.91...v0.1.0-alpha.92) (2020-12-09)

### Features

- **headless:** prevent calling fetchMoreResults multiple times ([#342](https://github.com/coveo/ui-kit/issues/342)) ([d34e9c1](https://github.com/coveo/ui-kit/commit/d34e9c177d1d7a0c89c716f864778e1c743cf912))

# [0.1.0-alpha.91](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.90...v0.1.0-alpha.91) (2020-12-09)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.90](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.89...v0.1.0-alpha.90) (2020-12-09)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.89](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.88...v0.1.0-alpha.89) (2020-12-09)

### Features

- **atomic,headless:** improve engine error handling ([#331](https://github.com/coveo/ui-kit/issues/331)) ([bc8082f](https://github.com/coveo/ui-kit/commit/bc8082f151bf81d606efc6b398bb757de08f3fc1))

# [0.1.0-alpha.88](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.87...v0.1.0-alpha.88) (2020-12-08)

### Features

- **atomic,headless:** set atomic facet's facetId to deterministic value from controller. ([#330](https://github.com/coveo/ui-kit/issues/330)) ([f39855c](https://github.com/coveo/ui-kit/commit/f39855cb195f69e743a0c60175ce27ddefe2a860))

# [0.1.0-alpha.87](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.86...v0.1.0-alpha.87) (2020-12-08)

### Features

- **atomic:** breadcrumbs styling ([#264](https://github.com/coveo/ui-kit/issues/264)) ([d9dbcc4](https://github.com/coveo/ui-kit/commit/d9dbcc422c7e244209c94135b6e2e56775d995c8))

# [0.1.0-alpha.86](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.85...v0.1.0-alpha.86) (2020-12-08)

### Bug Fixes

- **headless:** fix facet search for headless controllers facet controllers ([#325](https://github.com/coveo/ui-kit/issues/325)) ([d104f1e](https://github.com/coveo/ui-kit/commit/d104f1e9a7cfe8bd6d98deb181ca46cac69cf4eb))
- **headless:** fix log custom event with new ua version ([#327](https://github.com/coveo/ui-kit/issues/327)) ([c41bbb6](https://github.com/coveo/ui-kit/commit/c41bbb6ffe82e96f6362bd3a357e30020eb31de2))

# [0.1.0-alpha.85](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.84...v0.1.0-alpha.85) (2020-12-07)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.84](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.83...v0.1.0-alpha.84) (2020-12-07)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.83](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.82...v0.1.0-alpha.83) (2020-12-07)

### Features

- **headless:** added middleware to preprocess responses ([#304](https://github.com/coveo/ui-kit/issues/304)) ([20a834d](https://github.com/coveo/ui-kit/commit/20a834d214b6690740c00df3f9c448370bf1e136))

# [0.1.0-alpha.82](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.81...v0.1.0-alpha.82) (2020-12-07)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.81](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.80...v0.1.0-alpha.81) (2020-12-07)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.80](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.79...v0.1.0-alpha.80) (2020-12-04)

### Features

- **headless,atomic:** add basic debug mode ([#296](https://github.com/coveo/ui-kit/issues/296)) ([c1af0a5](https://github.com/coveo/ui-kit/commit/c1af0a55fcc8130f54999a4fbc382edb8695f270))

# [0.1.0-alpha.79](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.78...v0.1.0-alpha.79) (2020-12-03)

### Features

- **headless:** support more search parameters in url ([#308](https://github.com/coveo/ui-kit/issues/308)) ([d78b31f](https://github.com/coveo/ui-kit/commit/d78b31f383d15a2aca4c67ac9e2f7430fc985c8b))

# [0.1.0-alpha.78](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.77...v0.1.0-alpha.78) (2020-12-03)

### Features

- **atomic:** tab styling ([#307](https://github.com/coveo/ui-kit/issues/307)) ([19a46ef](https://github.com/coveo/ui-kit/commit/19a46ef40f11280dddcb91fc4fe0c6f235578b3f))

# [0.1.0-alpha.77](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.76...v0.1.0-alpha.77) (2020-12-03)

### Bug Fixes

- **headless:** generate facet ids deterministically ([#303](https://github.com/coveo/ui-kit/issues/303)) ([892ddcb](https://github.com/coveo/ui-kit/commit/892ddcb4847a8bb254d9e479c5ff5a9a23197626))

# [0.1.0-alpha.76](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.75...v0.1.0-alpha.76) (2020-12-02)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.75](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.74...v0.1.0-alpha.75) (2020-12-02)

### Features

- **headless,atomic:** add infinite scrolling ([#305](https://github.com/coveo/ui-kit/issues/305)) ([ea1f55b](https://github.com/coveo/ui-kit/commit/ea1f55b347d0f70454e84bb54961b3c1d3d939a8))

# [0.1.0-alpha.74](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.73...v0.1.0-alpha.74) (2020-12-01)

### Features

- **headless:** export analytics actions for all features ([#298](https://github.com/coveo/ui-kit/issues/298)) ([fe5ffc0](https://github.com/coveo/ui-kit/commit/fe5ffc0e0033d1795afac7eee6829486febfac2e))

# [0.1.0-alpha.73](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.72...v0.1.0-alpha.73) (2020-12-01)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.72](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.71...v0.1.0-alpha.72) (2020-12-01)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.71](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.70...v0.1.0-alpha.71) (2020-12-01)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.70](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.69...v0.1.0-alpha.70) (2020-11-30)

### Bug Fixes

- **atomic:** dependabot stencil/sass upgrade ([0ca590e](https://github.com/coveo/ui-kit/commit/0ca590ebd0354c798396b54af303e13096ad9d2d))

# [0.1.0-alpha.69](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.68...v0.1.0-alpha.69) (2020-11-30)

### Features

- **headless:** add search-parameter-manager controller ([#283](https://github.com/coveo/ui-kit/issues/283)) ([4b3b7ed](https://github.com/coveo/ui-kit/commit/4b3b7ed58e68355eaeaa595689748ba3b28963e1))

# [0.1.0-alpha.68](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.67...v0.1.0-alpha.68) (2020-11-30)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.67](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.66...v0.1.0-alpha.67) (2020-11-27)

### Bug Fixes

- **atomic:** fix empty string for results to include ([#290](https://github.com/coveo/ui-kit/issues/290)) ([91b3f1d](https://github.com/coveo/ui-kit/commit/91b3f1dbe0bb324ac8f4adab505bc2c6386091c7))

# [0.1.0-alpha.66](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.65...v0.1.0-alpha.66) (2020-11-27)

### Features

- **headless:** add fieldsToInclude on headless result list controller ([#272](https://github.com/coveo/ui-kit/issues/272)) ([697034e](https://github.com/coveo/ui-kit/commit/697034e1aa55af533c488fa2b72503507beac4d6))

# [0.1.0-alpha.65](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.64...v0.1.0-alpha.65) (2020-11-27)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.64](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.63...v0.1.0-alpha.64) (2020-11-26)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.63](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.62...v0.1.0-alpha.63) (2020-11-26)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.62](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.61...v0.1.0-alpha.62) (2020-11-23)

### Features

- **headless:** expose hook to preprocess analytics events ([2012fe7](https://github.com/coveo/ui-kit/commits/2012fe795d74a6e21ed2c1d1c91e32ce7d19d3d0))

# [0.1.0-alpha.61](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.60...v0.1.0-alpha.61) (2020-11-20)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.60](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.59...v0.1.0-alpha.60) (2020-11-20)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.59](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.58...v0.1.0-alpha.59) (2020-11-20)

### Bug Fixes

- **atomic:** fix query suggest click, add key attr to results, add small styling fixes ([4180053](https://github.com/coveo/ui-kit/commits/4180053761e11a3a5e6e30119081ee5d8199ee7c))

# [0.1.0-alpha.58](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.57...v0.1.0-alpha.58) (2020-11-19)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.57](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.56...v0.1.0-alpha.57) (2020-11-19)

### Features

- **atomic:** various improvements for the feedback demo (mostly customization) ([e928bf2](https://github.com/coveo/ui-kit/commits/e928bf26c78e29fb713d1d514b53f7b399097442))

# [0.1.0-alpha.56](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.55...v0.1.0-alpha.56) (2020-11-19)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.55](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.54...v0.1.0-alpha.55) (2020-11-18)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.54](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.53...v0.1.0-alpha.54) (2020-11-17)

### Bug Fixes

- **atomic:** register fields before the first query is executed ([0cb8857](https://github.com/coveo/ui-kit/commits/0cb88575f3889a2e50bbce05057df593210a13df))

# [0.1.0-alpha.53](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.52...v0.1.0-alpha.53) (2020-11-17)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.52](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.51...v0.1.0-alpha.52) (2020-11-16)

### Features

- **headless:** validate facet controller options ([b93463e](https://github.com/coveo/ui-kit/commits/b93463e4b70acde18922aa424ca19498b18e5805))

# [0.1.0-alpha.51](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.50...v0.1.0-alpha.51) (2020-11-13)

### Features

- **atomic:** add styling for results ([3c31eee](https://github.com/coveo/ui-kit/commits/3c31eeee6cc299ec20624b42733a0443bb7be43b))

# [0.1.0-alpha.50](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.49...v0.1.0-alpha.50) (2020-11-13)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.49](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.48...v0.1.0-alpha.49) (2020-11-12)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.48](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.47...v0.1.0-alpha.48) (2020-11-12)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.47](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.46...v0.1.0-alpha.47) (2020-11-11)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.46](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.45...v0.1.0-alpha.46) (2020-11-11)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.45](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.44...v0.1.0-alpha.45) (2020-11-11)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.44](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.43...v0.1.0-alpha.44) (2020-11-11)

### Features

- **atomic:** add styling for Sort & fix combobox issues ([dcd2f81](https://github.com/coveo/ui-kit/commits/dcd2f81ac91448e9875f315acf9ed05b3a17c9f0))

# [0.1.0-alpha.43](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.42...v0.1.0-alpha.43) (2020-11-11)

### Features

- **atomic:** add styling for query summary ([4256e5d](https://github.com/coveo/ui-kit/commits/4256e5d444ba9188fe01dacf1b82b5e1a5a2d6e6))

# [0.1.0-alpha.42](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.41...v0.1.0-alpha.42) (2020-11-11)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.41](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.40...v0.1.0-alpha.41) (2020-11-10)

### Bug Fixes

- **atomic:** replace initialization-utils unit tests ([b2df117](https://github.com/coveo/ui-kit/commits/b2df1178dd3c42948231831f23a3c20ec2b63743))

### Features

- **atomic:** add styling for Pager and Results Per Page ([b1edf27](https://github.com/coveo/ui-kit/commits/b1edf27076c895b987a44c4f8972124c68d8c95a))

# [0.1.0-alpha.40](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.39...v0.1.0-alpha.40) (2020-11-10)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.39](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.38...v0.1.0-alpha.39) (2020-11-09)

### Features

- **atomic:** Add Search Box interactivity and remove sub components ([34867ec](https://github.com/coveo/ui-kit/commits/34867ec9bc6bc8cfdf961de2b5c36b94aa005e70))

# [0.1.0-alpha.38](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.37...v0.1.0-alpha.38) (2020-11-06)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.37](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.36...v0.1.0-alpha.37) (2020-11-05)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.36](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.35...v0.1.0-alpha.36) (2020-11-05)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.35](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.34...v0.1.0-alpha.35) (2020-11-04)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.34](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.33...v0.1.0-alpha.34) (2020-11-04)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.33](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.32...v0.1.0-alpha.33) (2020-11-04)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.32](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.31...v0.1.0-alpha.32) (2020-11-03)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.31](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.30...v0.1.0-alpha.31) (2020-11-03)

### Features

- **atomic:** Add Bootstrap and styling to the Search Box ([85850bc](https://github.com/coveo/ui-kit/commits/85850bcf2f3a9cc241251fc82eedc5d7c438d833))

# [0.1.0-alpha.30](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.29...v0.1.0-alpha.30) (2020-11-03)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.29](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.28...v0.1.0-alpha.29) (2020-10-30)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.28](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.27...v0.1.0-alpha.28) (2020-10-29)

### Features

- **headless:** add recommendation controller ([1e50a46](https://github.com/coveo/ui-kit/commits/1e50a461e38617a15cc64a3155f05bfb85100f70))

# [0.1.0-alpha.27](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.26...v0.1.0-alpha.27) (2020-10-29)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.26](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.25...v0.1.0-alpha.26) (2020-10-29)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.24](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.23...v0.1.0-alpha.24) (2020-10-28)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.23](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.22...v0.1.0-alpha.23) (2020-10-27)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.22](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.21...v0.1.0-alpha.22) (2020-10-27)

### Features

- **atomic:** document slots & add examples ([b8627a5](https://github.com/coveo/ui-kit/commits/b8627a5ea8e7d508331969a2e41533b3fa7d07c8))

# [0.1.0-alpha.21](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.20...v0.1.0-alpha.21) (2020-10-27)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.20](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.19...v0.1.0-alpha.20) (2020-10-26)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.19](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.18...v0.1.0-alpha.19) (2020-10-26)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.18](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.17...v0.1.0-alpha.18) (2020-10-23)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.17](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.16...v0.1.0-alpha.17) (2020-10-23)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.16](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.15...v0.1.0-alpha.16) (2020-10-22)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.15](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.14...v0.1.0-alpha.15) (2020-10-22)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.14](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.13...v0.1.0-alpha.14) (2020-10-22)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.13](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.12...v0.1.0-alpha.13) (2020-10-22)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.12](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.11...v0.1.0-alpha.12) (2020-10-22)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.11](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.10...v0.1.0-alpha.11) (2020-10-21)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.10](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.9...v0.1.0-alpha.10) (2020-10-21)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.9](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.8...v0.1.0-alpha.9) (2020-10-20)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.7...v0.1.0-alpha.8) (2020-10-20)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.6...v0.1.0-alpha.7) (2020-10-20)

**Note:** Version bump only for package @coveo/atomic

# [0.1.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.5...v0.1.0-alpha.6) (2020-10-19)

**Note:** Version bump only for package @coveo/atomic

## 0.1.0-alpha.5

### Features

- **atomic:** Initialize engine & components only after access token is available ([1e8317c](https://github.com/coveo/ui-kit/commits/1e8317ca2bafc83e37fed0d854e2ccd1bcc95a90))

## 0.1.0-alpha.4

**Note:** Version bump only for package @coveo/atomic

## 0.1.0-alpha.3

**Note:** Version bump only for package @coveo/atomic

## 0.1.0-alpha.2

**Note:** Version bump only for package @coveo/atomic

## 0.1.0-alpha.0

**Note:** Version bump only for package @coveo/atomic

## 0.0.2-alpha.2

**Note:** Version bump only for package @coveo/atomic

## 0.0.2-alpha.1

**Note:** Version bump only for package @coveo/atomic

## 0.0.2-alpha.0

**Note:** Version bump only for package @coveo/atomic

## 0.0.1

Initial version
