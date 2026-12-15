## 3.47.1

### Patch Changes

- Updated dependencies [[`594caf6`](https://github.com/coveo/ui-kit/commit/594caf6880cd03370e41a8a01fb8431c5e57a5b3), [`12c351e`](https://github.com/coveo/ui-kit/commit/12c351e9e311c261e8c4b15b73e00eedf576ede0)]:
  - @coveo/headless@3.62.1

## 3.47.0

### Minor Changes

- [#9362](https://github.com/coveo/ui-kit/pull/9362) [`8bebfa4`](https://github.com/coveo/ui-kit/commit/8bebfa45f6f6cc67189ce4beeb8847681c988350) - `c-quantic-sort` now checks the selected custom sort option and shows its label. It used to match each `c-quantic-sort-option` by its `value`, so unless `value` was exactly the sort expression that Headless returns, such as `date descending`, the dropdown showed that expression and no option was checked. `c-quantic-sort` now computes the value from the `criterion`, as it already did for its default options, so the `value` property of `c-quantic-sort-option` is ignored and deprecated, and setting it logs a deprecation warning once per page. Remove `value` from every `c-quantic-sort-option`: the next major version removes it.

- [#9236](https://github.com/coveo/ui-kit/pull/9236) [`97ac08e`](https://github.com/coveo/ui-kit/commit/97ac08e7cc014f3727bc361a0ffca7359e058d86) - Added deprecation notices for three changes coming in the next major version. `c-quantic-did-you-mean` now warns when `query-correction-mode` isn't set, because its default changes from `legacy` to `next`: set it explicitly, `legacy` keeps the current behavior. `RecentQueryUtils.formatRecentQuery` from `c/quanticUtils` is deprecated and warns when called: use `getHeadlessBundle(engineId).HighlightUtils.highlightString()` from `c/quanticHeadlessLoader` instead. `c-quantic-tab` now warns when `name` isn't set, because `name` becomes required: set it on every tab, using the value of its `label` to keep the same identifier. Each warning is logged once per page.

### Patch Changes

- [#9342](https://github.com/coveo/ui-kit/pull/9342) [`d1cdc7d`](https://github.com/coveo/ui-kit/commit/d1cdc7ddaf468fc318e1f9024bc78f2e52554f8e) - In `docs/out/quantic-docs.json`, deprecated component properties are no longer marked as required, and each property now has a `deprecated` field that holds its deprecation message, or `false`. The deprecated `title` property of `quantic-refine-toggle` and `result` property of `quantic-result-action` were listed as required, so the reference told readers to set properties that log a deprecation warning.

- [#9130](https://github.com/coveo/ui-kit/pull/9130) [`d17989c`](https://github.com/coveo/ui-kit/commit/d17989ce57c2fcb21baebe3aee9ff3cc236f4d11) - Always include the fields needed to open Salesforce records (`sfid`, `sfkbid`, `sfkavid`, `sfparentid` and `documenttype`) in `quantic-result-list`, `quantic-folded-result-list` and `quantic-recommendation-list`, whatever `fields-to-include` holds, so their result links open the Salesforce record. `quantic-result-label` now recognizes knowledge articles by `sfkbid` and `sfkavid`, the same way as `quantic-result-link`, instead of `sfknowledgearticleid`, so they keep their knowledge icon and label with a custom `fields-to-include`.
- Updated dependencies [[`e33a469`](https://github.com/coveo/ui-kit/commit/e33a469bd2427282e0a93c211bcb35dac568e22a), [`f885121`](https://github.com/coveo/ui-kit/commit/f8851219348c2a03bc6cdab3c49ea2a59c5a22af), [`3dfacb5`](https://github.com/coveo/ui-kit/commit/3dfacb5bbdb6a01a195dc1ed3d63a2f79957cbeb), [`28e4828`](https://github.com/coveo/ui-kit/commit/28e4828d861daf139f39a2ab6146565e7d38905d), [`c30901d`](https://github.com/coveo/ui-kit/commit/c30901d5db5c4f6c91620ecfc9c3bb873ee28fb1), [`e9d3046`](https://github.com/coveo/ui-kit/commit/e9d3046e1a5f8a46d184c5619da23fe97167bbd1), [`984c2b4`](https://github.com/coveo/ui-kit/commit/984c2b435613ae3b3186e0026421eac0882648a9), [`874534b`](https://github.com/coveo/ui-kit/commit/874534b42670da6a7029befa68062252e856eff4), [`04ccc7a`](https://github.com/coveo/ui-kit/commit/04ccc7a28252c76ebcc9ff21eb2541e7f38db083)]:
  - @coveo/headless@3.62.0

## 3.46.0

### Minor Changes

- [#9234](https://github.com/coveo/ui-kit/pull/9234) [`9c897da`](https://github.com/coveo/ui-kit/commit/9c897da12954d0f80eb42a316fcf72f7c25d5a36) - Added consistent names for three properties and deprecated the old ones, which now log a console warning and will be removed in the next major version. In `quantic-result-link`, use `field` instead of `displayedField`. In `quantic-refine-toggle`, use `tooltip` instead of `title`. In `quantic-smart-snippet`, use `maxCollapsedHeight` instead of `maximumSnippetHeight`.

- [#9228](https://github.com/coveo/ui-kit/pull/9228) [`0e47f35`](https://github.com/coveo/ui-kit/commit/0e47f35f251337b2eef8d9684822297713203bbc) - Deprecate the `withToggle` property of `QuanticGeneratedAnswer`, and log a warning in the console once per page when it is set. Version 4 removes it, and the generated answer is always shown. To save space, set `collapsible` instead. `collapsible` has no effect when the component has an `agent-id` and follow-up questions are enabled.

### Patch Changes

- Updated dependencies [[`95498be`](https://github.com/coveo/ui-kit/commit/95498bea75ff6df146f8cc5987c5f9ebbd496129), [`6761240`](https://github.com/coveo/ui-kit/commit/6761240bd3006be22014b73f4528d2635fb67ae7), [`22a9b1a`](https://github.com/coveo/ui-kit/commit/22a9b1a97f1e2a6cc13a38acada4c2ac4a47824d), [`a324016`](https://github.com/coveo/ui-kit/commit/a32401682eaaf334e7e62c4f9ec27be504ba8eeb), [`9f3e6a0`](https://github.com/coveo/ui-kit/commit/9f3e6a0a4be54eaef755285c7cfbac3bc06a5f37), [`639430d`](https://github.com/coveo/ui-kit/commit/639430d13edc08ed3869954f1ace3d41b1a9be9e), [`0943bd8`](https://github.com/coveo/ui-kit/commit/0943bd859a320b4ae2a664275e37c5eb99bce6f5), [`bd38c21`](https://github.com/coveo/ui-kit/commit/bd38c21b9b22f881300cf165d5e6713564320c6c), [`0e47f35`](https://github.com/coveo/ui-kit/commit/0e47f35f251337b2eef8d9684822297713203bbc), [`1a61e27`](https://github.com/coveo/ui-kit/commit/1a61e27fd0bf7d2659a7bab3aab5ef006fc0b489)]:
  - @coveo/headless@3.61.0

## 3.45.9

### Patch Changes

- Updated dependencies [[`1de3ea5`](https://github.com/coveo/ui-kit/commit/1de3ea5428b33aaafe50f7b1e304e1f9319292f6), [`91ae6ef`](https://github.com/coveo/ui-kit/commit/91ae6efefe8e770932a8b69fa6fc9280c23e6a99), [`685012b`](https://github.com/coveo/ui-kit/commit/685012baad423ce18217fbadc642283314c7d4b7), [`af6bdf7`](https://github.com/coveo/ui-kit/commit/af6bdf7723c1d128d15b34b639fa926f73e2096a), [`d15c508`](https://github.com/coveo/ui-kit/commit/d15c5088298a6e1555851d912d561d9adb5afcb8), [`d6c0252`](https://github.com/coveo/ui-kit/commit/d6c02526763dcc3f766b40670c6038ad136fb7cd), [`d334a4b`](https://github.com/coveo/ui-kit/commit/d334a4be4b33d24e08d37b5b192aa83315ab994a), [`883b598`](https://github.com/coveo/ui-kit/commit/883b598ebf4fddb9e6b0506b8f88261576e17c62), [`2df76b7`](https://github.com/coveo/ui-kit/commit/2df76b78414dd09b2d183f6984b60ae474c14403), [`4cec1cc`](https://github.com/coveo/ui-kit/commit/4cec1ccc2d764829899a13754c6eade9b2f64b26), [`aa09802`](https://github.com/coveo/ui-kit/commit/aa09802b7d02be159c28231d3c94aed863e68f2d), [`c7a446a`](https://github.com/coveo/ui-kit/commit/c7a446abcb67553e1200c2043f620a03c18c8746), [`138eca7`](https://github.com/coveo/ui-kit/commit/138eca753b29e98c36effe77e274b880381f3031), [`b026655`](https://github.com/coveo/ui-kit/commit/b026655a036537eb71ba1d25b546a6923b3e47bc), [`3c850c7`](https://github.com/coveo/ui-kit/commit/3c850c7387bdae33e9a332b22103842be3b1f6fa), [`02514bb`](https://github.com/coveo/ui-kit/commit/02514bb55ae943a7b648d4adb768a9d6bccf3cf6), [`e0ff680`](https://github.com/coveo/ui-kit/commit/e0ff680f7079713bf91b8ce0b3f6328a80c22c13), [`b50ca02`](https://github.com/coveo/ui-kit/commit/b50ca02cf4d77e08207aec10a57d1655e210b42e), [`987a91c`](https://github.com/coveo/ui-kit/commit/987a91c03b37cf78954ce957cb51364c8783099a), [`b50ca02`](https://github.com/coveo/ui-kit/commit/b50ca02cf4d77e08207aec10a57d1655e210b42e), [`f2e9c0a`](https://github.com/coveo/ui-kit/commit/f2e9c0afcdf121fdb3ecf72be7cc575e3cd2ce53), [`51082a0`](https://github.com/coveo/ui-kit/commit/51082a0f4df6f187872743529e7c7d6eb57fb758), [`72a1fec`](https://github.com/coveo/ui-kit/commit/72a1fecdd3fc3394e6452ddfc0f04c80ba9431f1), [`a5648ad`](https://github.com/coveo/ui-kit/commit/a5648ad6113759e46c697f305405dba007eeb1a2), [`bdf7784`](https://github.com/coveo/ui-kit/commit/bdf778431f7c678219304a63b2bda8f4991dbee8), [`50c4560`](https://github.com/coveo/ui-kit/commit/50c4560969adfd792172775421762bd2a872ff15)]:
  - @coveo/headless@3.60.0

## 3.45.8

### Patch Changes

- [#8918](https://github.com/coveo/ui-kit/pull/8918) [`fafe41f`](https://github.com/coveo/ui-kit/commit/fafe41f255c6364b75926bd50858d25a4e967048) - Replaced the deprecated `if:true` and `if:false` template directives with `lwc:if` and `lwc:else` in Quantic components.

- Updated dependencies [[`2472f58`](https://github.com/coveo/ui-kit/commit/2472f5888fcf47b0055b59a69a09bdb310fbb22f), [`aea49cd`](https://github.com/coveo/ui-kit/commit/aea49cdaef393bf7d6d7b4b519fff9e6f0c23730), [`e7a84e1`](https://github.com/coveo/ui-kit/commit/e7a84e1272991e411bff60adb003a4a0b3ba9efb), [`0fc1e71`](https://github.com/coveo/ui-kit/commit/0fc1e714a1dc481bf3b3963f994015bf068ca6de), [`ecdf14b`](https://github.com/coveo/ui-kit/commit/ecdf14b11720a71736a0393fd06024d6c96d2b20), [`95d6e97`](https://github.com/coveo/ui-kit/commit/95d6e97e9c6b471425ad1a6b82fd0eea5547b8f9), [`a925e7f`](https://github.com/coveo/ui-kit/commit/a925e7f253283cd88734c6d045bf27c2dcecf769), [`350dd35`](https://github.com/coveo/ui-kit/commit/350dd35c0b5678edcae305058bc9a86cadfc10f6)]:
  - @coveo/headless@3.59.0

## 3.45.7

### Patch Changes

- [#8819](https://github.com/coveo/ui-kit/pull/8819) [`7793aa1`](https://github.com/coveo/ui-kit/commit/7793aa1b669cdd3dd1e73bdfd7c0aa5c00939b6f) - In `quanticGeneratedAnswer`, the title is now "AI-generated answer" and the default disclaimer now reads "AI-generated content may contain errors. Verify important information." The disclaimer is now displayed while the answer streams, not only once it completes. The screen reader announcement made when an answer finishes generating now starts with "AI-generated answer:" instead of "Answer generated:", and ends with the disclaimer. The visible disclaimer is now a `<small>` element. The announced disclaimer comes from the new `quantic_RGADisclaimerAnnouncement` label, so it can be overridden separately from the visible `quantic_RGADisclaimer` text.

  These changes support the transparency obligations for AI-generated content in [Article 50 of the EU AI Act (Regulation (EU) 2024/1689)](https://eur-lex.europa.eu/eli/reg/2024/1689/oj).

## 3.45.6

### Patch Changes

- Updated dependencies [[`8a12041`](https://github.com/coveo/ui-kit/commit/8a12041619d0ebbabfc9f017a7e959291d5911a1)]:
  - @coveo/headless@3.58.1

## 3.45.5

### Patch Changes

- Updated dependencies [[`5d3b308`](https://github.com/coveo/ui-kit/commit/5d3b308072ac7b92324e50acb68e34088ce05f18), [`8af7566`](https://github.com/coveo/ui-kit/commit/8af7566cac333724f18d96d4a7d27ac09f415d5f), [`a873e42`](https://github.com/coveo/ui-kit/commit/a873e42c94519da6e7545b4f63b8c1973b30b2ec), [`0a95379`](https://github.com/coveo/ui-kit/commit/0a953790155e0411965e315e6232d1a46e8e5084), [`480c745`](https://github.com/coveo/ui-kit/commit/480c745440f52308eaf97f139d0220939d809525), [`a292905`](https://github.com/coveo/ui-kit/commit/a2929053c49aa386ad4a2b0a8399ea1796bfefe8), [`2f1cde8`](https://github.com/coveo/ui-kit/commit/2f1cde8075b46addfa1d9ae4489227022829920f)]:
  - @coveo/headless@3.58.0

## 3.45.4

### Patch Changes

- [#8618](https://github.com/coveo/ui-kit/pull/8618) [`f04803d`](https://github.com/coveo/ui-kit/commit/f04803da81c88186bf121e39a22cf5e4ff17eb17) - Fixed the `QuanticSearchBox` and `QuanticStandaloneSearchBox` placeholder being empty by default. When no `placeholder` is set, it now falls back to the new `quantic_SearchBoxPlaceholder` custom label, which can be overridden independently of the `quantic_Search` label used by facet search inputs.

- Updated dependencies [[`ef62433`](https://github.com/coveo/ui-kit/commit/ef62433af99d60c4aac4edf94c273ceba9108e96)]:
  - @coveo/headless@3.57.3

## 3.45.3

### Patch Changes

- [#8558](https://github.com/coveo/ui-kit/pull/8558) [`aabf1fb`](https://github.com/coveo/ui-kit/commit/aabf1fbded35e4bb1f03ecc89e8a5834d12bf594) - Reduce the z-index of the expandable search box to prevent a conflict with a Salesforce component.

- Updated dependencies [[`2535634`](https://github.com/coveo/ui-kit/commit/25356348d331a6e123735a73df411589b2bc2a7f)]:
  - coveo.analytics@2.33.1
  - @coveo/headless@3.57.2

## 3.45.2

### Patch Changes

- Updated dependencies [[`cf041b2`](https://github.com/coveo/ui-kit/commit/cf041b24270e676226781613a705d98042b4d728), [`3c4e3d2`](https://github.com/coveo/ui-kit/commit/3c4e3d2567eb327d3a79caf2e10b915a5a2a6a46)]:
  - @coveo/headless@3.57.1

## 3.45.1

### Patch Changes

- [#8514](https://github.com/coveo/ui-kit/pull/8514) [`5af7f28`](https://github.com/coveo/ui-kit/commit/5af7f281d0188dfd34fb650576d09b249d754b4c) - Fix loading shimmer misalignment issue.

- Updated dependencies [[`3ed8932`](https://github.com/coveo/ui-kit/commit/3ed89324378ac78465eccd7c377dc304e5fd8dcf), [`a01e1f3`](https://github.com/coveo/ui-kit/commit/a01e1f3e38255bbc42ebaf0604977f5576d6bb74), [`9e88f88`](https://github.com/coveo/ui-kit/commit/9e88f885cf4f126f405d4248073544cedbd0f404), [`c3d3669`](https://github.com/coveo/ui-kit/commit/c3d36693a342c9467b4e65e3f1773b894821f7a8)]:
  - @coveo/headless@3.57.0

## 3.45.0

### Minor Changes

- [#8464](https://github.com/coveo/ui-kit/pull/8464) [`e8c6ee4`](https://github.com/coveo/ui-kit/commit/e8c6ee4a5080953a2497664acf807dcf02102620) - Added the `quantic-load-more-results` component, letting users load additional results for both Search and Insight Panel use cases.

### Patch Changes

- [#8466](https://github.com/coveo/ui-kit/pull/8466) [`9579bda`](https://github.com/coveo/ui-kit/commit/9579bda4e359767ed509aa90e1385ecb30688f4c) - Fix quanticResultLink to better handle feedComment documents.

- Updated dependencies [[`818bdf0`](https://github.com/coveo/ui-kit/commit/818bdf001edfdafa887ea49c0880f3cb2ce7e9ce), [`01434bc`](https://github.com/coveo/ui-kit/commit/01434bcbd3ee4e6545fa874bb0f0f5e4d0b46ef8), [`e8c6ee4`](https://github.com/coveo/ui-kit/commit/e8c6ee4a5080953a2497664acf807dcf02102620), [`fa2e9de`](https://github.com/coveo/ui-kit/commit/fa2e9de00d868bb4c10215fffcfa09c4acf7d2af)]:
  - @coveo/headless@3.56.0

## 3.44.3

### Patch Changes

- [#8446](https://github.com/coveo/ui-kit/pull/8446) [`c9ce121`](https://github.com/coveo/ui-kit/commit/c9ce1215855bc40b97a2db763db7102764f175b6) - fixed support for citation anchoring for search agent

- [#8414](https://github.com/coveo/ui-kit/pull/8414) [`e41fa5d`](https://github.com/coveo/ui-kit/commit/e41fa5d403b8763a4a43994c6193e3e1c7db3dab) - Improvements to the quantic headless loader error handling and documentation.

- [#8391](https://github.com/coveo/ui-kit/pull/8391) [`7c9fe6a`](https://github.com/coveo/ui-kit/commit/7c9fe6a637353a29ff70e6ce3d853b264aace4c4) - Rename the pre-provisioned Quantic E2E runner to `e2e:pre-provisioned` to distinguish it from the generic E2E task.

- Updated dependencies [[`463927f`](https://github.com/coveo/ui-kit/commit/463927fd7fe3b41ed55879a0643267d0b2008595)]:
  - @coveo/headless@3.55.4

## 3.44.2

### Patch Changes

- [#8222](https://github.com/coveo/ui-kit/pull/8222) [`f5b3816`](https://github.com/coveo/ui-kit/commit/f5b38169eec0c68e21acbd2fba5a7e74fb88dae1) - Refactored the quantic tab bar component to improve performance.

- Updated dependencies [[`b48aa94`](https://github.com/coveo/ui-kit/commit/b48aa94f676580bf1530c5455c296e25fe4b252f), [`2901b89`](https://github.com/coveo/ui-kit/commit/2901b893b763b9636a9be2639346663e929ca09d)]:
  - @coveo/headless@3.55.3

## 3.44.1

### Patch Changes

- [#8242](https://github.com/coveo/ui-kit/pull/8242) [`ce53caf`](https://github.com/coveo/ui-kit/commit/ce53caf6fd3f7ebe4b24190f9bb7cb691b3b9347) - Improved the responsiveness of the `quantic-pager` component so that its navigation and page buttons wrap onto multiple lines instead of overflowing or being clipped when the component is displayed in a narrow container, such as in the Insight Panel.

## 3.44.0

### Minor Changes

- [#8218](https://github.com/coveo/ui-kit/pull/8218) [`f468eb2`](https://github.com/coveo/ui-kit/commit/f468eb2ea13dd98aa085320f5c5a61aad4b0381c) - Added the `generateAutomaticRanges` public property to `QuanticTimeframeFacet`, allowing the component to display automatically generated date ranges returned by the API in addition to manually defined `c-quantic-timeframe` ranges.

### Patch Changes

- Updated dependencies [[`3d91eec`](https://github.com/coveo/ui-kit/commit/3d91eecae945b274ef9a3b8f9d714fabd05e9970)]:
  - @coveo/headless@3.55.2

## 3.43.6

### Patch Changes

- Updated dependencies [[`13d3dd7`](https://github.com/coveo/ui-kit/commit/13d3dd79e7830713da507a297a301d54dba1e0a9), [`73d36e2`](https://github.com/coveo/ui-kit/commit/73d36e25d157834023f865e08e5bf07b562488ec), [`7373b67`](https://github.com/coveo/ui-kit/commit/7373b67f8f2747021e718525c1501c0804e07dfd)]:
  - coveo.analytics@2.33.0
  - @coveo/headless@3.55.1

## 3.43.5

### Patch Changes

- Updated dependencies [[`a1b2af5`](https://github.com/coveo/ui-kit/commit/a1b2af5c56bacd9a3756f55322295da8c13a5217), [`7fd1533`](https://github.com/coveo/ui-kit/commit/7fd15334c494ef03d11016fbf673d97cd9108e8e)]:
  - coveo.analytics@2.32.0
  - @coveo/headless@3.55.0

## 3.43.4

### Patch Changes

- [#8079](https://github.com/coveo/ui-kit/pull/8079) [`2d908c1`](https://github.com/coveo/ui-kit/commit/2d908c18dfa2979f9cb4eaff005eab368e961123) - migration of spacing and sizing to slds2

- [#8059](https://github.com/coveo/ui-kit/pull/8059) [`5df60ec`](https://github.com/coveo/ui-kit/commit/5df60ec8c1b143c063f690b7c5a6fa48609afc2f) - Migrated color issues in quantic to respect SLDS 2 and added a kiro agent that is able to migrate code to SLDS 2.

- [#8053](https://github.com/coveo/ui-kit/pull/8053) [`756fdd5`](https://github.com/coveo/ui-kit/commit/756fdd5d697958a416276f78952c20a9eddffc9d) - Fixed an issue where the generated answer error state would not render for a follow-up question when the failure occurred before any SSE event was received (e.g., a network error), since the error object in that case has no error code.

- [#8083](https://github.com/coveo/ui-kit/pull/8083) [`d53cbe6`](https://github.com/coveo/ui-kit/commit/d53cbe603ed6729b703b597e8cdc83ef295647de) - Fixed slds2 migration warnings for border related issues.

- Updated dependencies [[`b69393a`](https://github.com/coveo/ui-kit/commit/b69393a3663b8b295964fbf6f75c8c3c5acd9bc5), [`f1ee3a9`](https://github.com/coveo/ui-kit/commit/f1ee3a9e6c1d281e437733fda9cc0d8b02beba2c), [`333a834`](https://github.com/coveo/ui-kit/commit/333a83499f3accd3ecaed83f2634dcd4bdd6b595), [`c2ebb1b`](https://github.com/coveo/ui-kit/commit/c2ebb1b490e2dd0ac8710c017825376c2ee94fe0), [`30abbfb`](https://github.com/coveo/ui-kit/commit/30abbfb43f4e0c303bcba6619768c93dec4a0e71), [`0047895`](https://github.com/coveo/ui-kit/commit/00478950dddf7005a1f8079c99f7a0edee9b5278), [`1dcb32f`](https://github.com/coveo/ui-kit/commit/1dcb32f02bc848b115a6016a083242cce9200cb2), [`e463261`](https://github.com/coveo/ui-kit/commit/e463261abb4edb95a009cf416c484f09af0e010f), [`1dcb32f`](https://github.com/coveo/ui-kit/commit/1dcb32f02bc848b115a6016a083242cce9200cb2)]:
  - coveo.analytics@2.31.0
  - @coveo/headless@3.54.0

## 3.43.3

### Patch Changes

- [#8049](https://github.com/coveo/ui-kit/pull/8049) [`8c6d484`](https://github.com/coveo/ui-kit/commit/8c6d484c87e75a08d787d057a917eccac4d38586) - Made the quanticGeneratedAnswer timeline dot and lines interactive to expand/collapse.

- [#8043](https://github.com/coveo/ui-kit/pull/8043) [`42f1e58`](https://github.com/coveo/ui-kit/commit/42f1e58bfbb5aeeee832d7da07b3bc77ededeff7) - fixed the issue with the no answer message not displaying after triggering the generated answer manually

- Updated dependencies [[`42f1e58`](https://github.com/coveo/ui-kit/commit/42f1e58bfbb5aeeee832d7da07b3bc77ededeff7), [`51e15d1`](https://github.com/coveo/ui-kit/commit/51e15d1435d7435a0701754d9e418d6d87d376c3)]:
  - @coveo/headless@3.53.2

## 3.43.2

### Patch Changes

- [#7997](https://github.com/coveo/ui-kit/pull/7997) [`0dd5704`](https://github.com/coveo/ui-kit/commit/0dd57045f21029ff175ff787637c98b9e5572bba) - Fixed thread component displaying gaps in the timeline when the questions are on multiple lines.

## 3.43.1

### Patch Changes

- [#7923](https://github.com/coveo/ui-kit/pull/7923) [`b2983bf`](https://github.com/coveo/ui-kit/commit/b2983bfa8126a61bb07a71867e7dfc506722cd9d) - quanticGenerateAnswerBody reused in generated answer template of the quanticGeneratedAnswer component

## 3.43.0

### Minor Changes

- [#7898](https://github.com/coveo/ui-kit/pull/7898) [`61487c9`](https://github.com/coveo/ui-kit/commit/61487c9c104f1dff59d5607136dbcb039671ac8b) - Display generated search queries in the agent stream of thought component

### Patch Changes

- [#7908](https://github.com/coveo/ui-kit/pull/7908) [`0d32606`](https://github.com/coveo/ui-kit/commit/0d32606aaf95f00ad4ecd0f4e644c64b5300b197) - Addition of a 300-character limit to the ask follow up input component with a live character counter

- Updated dependencies [[`6580723`](https://github.com/coveo/ui-kit/commit/65807231404d5f3357be02f91ff8dfadae694904), [`6bd6624`](https://github.com/coveo/ui-kit/commit/6bd662476610fbe9815919551b6c40d2b0060c52)]:
  - @coveo/headless@3.53.1

## 3.42.1

### Patch Changes

- Updated dependencies [[`50a5c0a`](https://github.com/coveo/ui-kit/commit/50a5c0aa676f602ac3419f03042c4fc4ad8aa8f1), [`87bd287`](https://github.com/coveo/ui-kit/commit/87bd2875ae3fbfc2377e10d6a95f5a8b3c68516f)]:
  - @coveo/headless@3.53.0

## 3.42.0

### Minor Changes

- [#7822](https://github.com/coveo/ui-kit/pull/7822) [`57018fd`](https://github.com/coveo/ui-kit/commit/57018fd16e8dd4aad09079582d5f8f9db926c2d8) - implementation of search agent in the quantic generated answer component

### Patch Changes

- [#7827](https://github.com/coveo/ui-kit/pull/7827) [`908d6da`](https://github.com/coveo/ui-kit/commit/908d6da4c42cd1f85ca79c3590c97e720c5ad0e7) - Made the quanticGeneratedAnswerFollowUpInput expandable

- Updated dependencies [[`2da911b`](https://github.com/coveo/ui-kit/commit/2da911b4ef71004d9d78b73d0797f1357bad333a), [`e870314`](https://github.com/coveo/ui-kit/commit/e8703145ba2a9b6fb10b3d3e00720e5cd37d376f), [`ddaf248`](https://github.com/coveo/ui-kit/commit/ddaf2489a8899ffb97516429007a7b1f0318683d), [`b5730e5`](https://github.com/coveo/ui-kit/commit/b5730e5415e424d1926533ba08cadbeb4b137781)]:
  - @coveo/headless@3.52.0

## 3.41.0

### Minor Changes

- [#7661](https://github.com/coveo/ui-kit/pull/7661) [`2352be8`](https://github.com/coveo/ui-kit/commit/2352be8292cd2f00aec221264f006a6256910610) - Creation of the new QuanticGeneratedAnswerThread component

- [#7645](https://github.com/coveo/ui-kit/pull/7645) [`55a25ae`](https://github.com/coveo/ui-kit/commit/55a25aeb34dfaf4d4cf869651609bc525b5b678d) - Extracting the generated answer body into a reusable Quantic component that emits answerId-scoped interactions for generated-answer content, citations, and actions.

- [#7753](https://github.com/coveo/ui-kit/pull/7753) [`c4b2224`](https://github.com/coveo/ui-kit/commit/c4b22243d002177188732a7949ffad96fab78076) - Creation of the new QuanticGeneratedAnswerStreamOfThought component

### Patch Changes

- Updated dependencies [[`a25786a`](https://github.com/coveo/ui-kit/commit/a25786abf99c9cd1168e193bd0c6ef5b296f22e9), [`fe7ee7d`](https://github.com/coveo/ui-kit/commit/fe7ee7db35b0cb8f36f08a6e0660a43940f402aa)]:
  - @coveo/headless@3.51.5

## 3.40.0

### Minor Changes

- [#7718](https://github.com/coveo/ui-kit/pull/7718) [`b19e6c9`](https://github.com/coveo/ui-kit/commit/b19e6c986da6ed10fb723a43434636b7805bca6d) - Started supporting inline links with analytics in generated answers

### Patch Changes

- [#7758](https://github.com/coveo/ui-kit/pull/7758) [`c3ad452`](https://github.com/coveo/ui-kit/commit/c3ad452a63b2c0f76258df3932559d738d1d1cd1) - Made the quanticGeneratedAnswer content scrollable

## 3.39.1

### Patch Changes

- [#7714](https://github.com/coveo/ui-kit/pull/7714) [`0405a9a`](https://github.com/coveo/ui-kit/commit/0405a9ae8f4f97158d27ff9f46a0d23ba3adcb7d) - refactored the quanticutils

- Updated dependencies [[`9bd57e7`](https://github.com/coveo/ui-kit/commit/9bd57e7de3b5e388d52192b3f4e47009a4e7cd81)]:
  - @coveo/headless@3.51.4

## 3.39.0

### Minor Changes

- [#7704](https://github.com/coveo/ui-kit/pull/7704) [`0b83ae1`](https://github.com/coveo/ui-kit/commit/0b83ae1c531da479fed8f30283db0bda8272ba14) - feat(quantic): create the QuanticGeneratedAnswerFollowUpInput component

## 3.38.2

### Patch Changes

- Updated dependencies [[`380ad1b`](https://github.com/coveo/ui-kit/commit/380ad1bf0a79ab7dc92077af4c959d9cfa167356)]:
  - @coveo/headless@3.51.3

## 3.38.1

### Patch Changes

- Updated dependencies [[`2abc0a0`](https://github.com/coveo/ui-kit/commit/2abc0a0cf854db560cf56e9337314c3736c45d88)]:
  - @coveo/headless@3.51.2

## 3.38.0

### Minor Changes

- [#7600](https://github.com/coveo/ui-kit/pull/7600) [`2e69b7c`](https://github.com/coveo/ui-kit/commit/2e69b7cecac201f88420bebb869c9b1b078438a1) Thanks [@mmitiche](https://github.com/mmitiche)! - Creation of the new Quantic Thread Item component

### Patch Changes

- [#7625](https://github.com/coveo/ui-kit/pull/7625) [`a0618c0`](https://github.com/coveo/ui-kit/commit/a0618c0b4c4e388ff782954ac6abd95885ee7ab6) Thanks [@SimonMilord](https://github.com/SimonMilord)! - Refactored the quantic generated answer layout to match atomic's

- [#7637](https://github.com/coveo/ui-kit/pull/7637) [`d5d4d75`](https://github.com/coveo/ui-kit/commit/d5d4d75a882074bbeb5875ed95504a30ff84df91) Thanks [@renovate-coveo](https://github.com/apps/renovate-coveo)! - Update production dependencies

- Updated dependencies [[`d5d4d75`](https://github.com/coveo/ui-kit/commit/d5d4d75a882074bbeb5875ed95504a30ff84df91), [`821d429`](https://github.com/coveo/ui-kit/commit/821d429d3cc247e387cfb3e5834ddc8b65443142)]:
  - @coveo/headless@3.51.1

## 3.37.10

### Patch Changes

- [#7572](https://github.com/coveo/ui-kit/pull/7572) [`959f15e`](https://github.com/coveo/ui-kit/commit/959f15ea071f763889887c13f34a80ca2bc206b2) Thanks [@SimonMilord](https://github.com/SimonMilord)! - Unwrap result objects before passing them to child components to reduce Locker proxy layering overhead.

- Updated dependencies [[`41fdd60`](https://github.com/coveo/ui-kit/commit/41fdd609cb0b8b0d4b821f9818189fc49f727417), [`d12be29`](https://github.com/coveo/ui-kit/commit/d12be299fa235fe6810c268f2c89be296063ee60), [`8445bf2`](https://github.com/coveo/ui-kit/commit/8445bf241db3aab5f0cd148c43ac3f4425f22cb1), [`bd4bb98`](https://github.com/coveo/ui-kit/commit/bd4bb98837c2eb0acb7f38848c0d792f8bf1efa9)]:
  - @coveo/headless@3.51.0

## 3.37.9

### Patch Changes

- [#7490](https://github.com/coveo/ui-kit/pull/7490) [`21c4042`](https://github.com/coveo/ui-kit/commit/21c40423ce461e4dd960b91f1441407905b6111c) Thanks [@renovate-coveo](https://github.com/apps/renovate-coveo)! - - Bump coveo.analytics from 2.30.54 to 2.30.55
  - Bump cssnano from 7.1.5 to 7.1.7
  - Bump dompurify from 3.4.0 to 3.4.1
  - Bump i18next-http-backend from 3.0.4 to 3.0.5

- [#7528](https://github.com/coveo/ui-kit/pull/7528) [`b9ad623`](https://github.com/coveo/ui-kit/commit/b9ad6230be96dec1ae9bc08a91191616c4aa0fa2) Thanks [@erocheleau](https://github.com/erocheleau)! - Prevent Quantic search boxes from submitting while IME text composition is being confirmed.

- Updated dependencies [[`a191d11`](https://github.com/coveo/ui-kit/commit/a191d119ea1913c76aacb266c1345be6e4eecbe0), [`cc116bf`](https://github.com/coveo/ui-kit/commit/cc116bf10f4708d9636eb3e0279af57a1e43e050), [`925acd8`](https://github.com/coveo/ui-kit/commit/925acd8912103422c19ae02fff22972634e14a28)]:
  - @coveo/headless@3.50.1

## 3.37.8

### Patch Changes

- Updated dependencies [[`2453994`](https://github.com/coveo/ui-kit/commit/245399483d93d17cfc0d01f2f7b9eebcf2859089), [`861d8ca`](https://github.com/coveo/ui-kit/commit/861d8cae4cb73fee10c9fd753e5874baebf539bf)]:
  - @coveo/headless@3.50.0

## 3.37.7

### Patch Changes

- [#7423](https://github.com/coveo/ui-kit/pull/7423) [`f76c16f`](https://github.com/coveo/ui-kit/commit/f76c16f6f3dcde4e83563cebaf80c067901e5b34) Thanks [@renovate-coveo](https://github.com/apps/renovate-coveo)! - Bump production dependencies

- [#7445](https://github.com/coveo/ui-kit/pull/7445) [`9b32c5b`](https://github.com/coveo/ui-kit/commit/9b32c5b8a0403f7498e42f4f850a0afeade06e37) Thanks [@SimonMilord](https://github.com/SimonMilord)! - Make `target` the source of truth for Quantic result link navigation so Salesforce record links respect anchor targets.

- Updated dependencies [[`f76c16f`](https://github.com/coveo/ui-kit/commit/f76c16f6f3dcde4e83563cebaf80c067901e5b34), [`bd26438`](https://github.com/coveo/ui-kit/commit/bd264389ad421e622ab3a4ac3d324bd8e1fce60a), [`2dd45bc`](https://github.com/coveo/ui-kit/commit/2dd45bcdabd1ec7683cc1f341a9ba4747671e222), [`6db3fdb`](https://github.com/coveo/ui-kit/commit/6db3fdbc9e669dd4f3d4a0f900401700d86f7505), [`39c2c10`](https://github.com/coveo/ui-kit/commit/39c2c102e585df4861a65d6b6350c5ff35774e35)]:
  - @coveo/headless@3.49.4

## 3.37.6

### Patch Changes

- Updated dependencies [[`f1924b8`](https://github.com/coveo/ui-kit/commit/f1924b800f40b0ed2f857ed18323ae85585854d3)]:
  - @coveo/headless@3.49.3

## 3.37.5

### Patch Changes

- Updated dependencies [[`7b7de89`](https://github.com/coveo/ui-kit/commit/7b7de897f4c06e35e9c87189c2bc56cc078e6291)]:
  - @coveo/headless@3.49.2

## 3.37.4

### Patch Changes

- [#7340](https://github.com/coveo/ui-kit/pull/7340) [`6f552a4`](https://github.com/coveo/ui-kit/commit/6f552a46175dcd559b07a3b01913e8c4bc706cd2) Thanks [@SimonMilord](https://github.com/SimonMilord)! - fixed issue where locker proxies were making highlights to slow down the quickview

## 3.37.3

### Patch Changes

- Updated dependencies [[`5148ad6`](https://github.com/coveo/ui-kit/commit/5148ad665cdaf50a8118a45a03a48d4dbd8b456a)]:
  - @coveo/headless@3.49.1

## 3.37.2

- chore: replace biome with oxlint / oxfmt (#7328) ([3b8d688](https://github.com/coveo/ui-kit/commits/3b8d688)), closes [#7328](https://github.com/coveo/ui-kit/issues/7328)
- chore(atomic): streamline build process (#7229) ([219d2a8](https://github.com/coveo/ui-kit/commits/219d2a8)), closes [#7229](https://github.com/coveo/ui-kit/issues/7229)

## 3.37.0

- feat(headless): add conversationId to generatedStreamEnd events (#7304) ([f346d1e](https://github.com/coveo/ui-kit/commits/f346d1e)), closes [#7304](https://github.com/coveo/ui-kit/issues/7304)

## 3.36.10

- fix(deps): update all dependencies j:kit-282 (major) (#6195) ([a5df20c](https://github.com/coveo/ui-kit/commits/a5df20c)), closes [#6195](https://github.com/coveo/ui-kit/issues/6195)

## 3.36.9

- fix(deps): update all dependencies j:kit-282 (#6191) ([9ec6cc5](https://github.com/coveo/ui-kit/commits/9ec6cc5)), closes [#6191](https://github.com/coveo/ui-kit/issues/6191)
- fix(deps): update dependency @coveo/relay to v2 j:kit-282 (#7136) ([0e49e7c](https://github.com/coveo/ui-kit/commits/0e49e7c)), closes [#7136](https://github.com/coveo/ui-kit/issues/7136)
- ci: migrate npm publishing to OIDC trusted publishers (#7198) ([c97eff5](https://github.com/coveo/ui-kit/commits/c97eff5)), closes [#7198](https://github.com/coveo/ui-kit/issues/7198)

## 3.36.3

- docs(quantic): vale language fixes (#6857) ([26448b5](https://github.com/coveo/ui-kit/commits/26448b5)), closes [#6857](https://github.com/coveo/ui-kit/issues/6857)
- doc(quantic): link fix (#7033) ([916308c](https://github.com/coveo/ui-kit/commits/916308c)), closes [#7033](https://github.com/coveo/ui-kit/issues/7033)

## 3.36.1

- feat(quantic): Added properties and slot to quanticCitation for actionable citations (#6952) ([94c6df1](https://github.com/coveo/ui-kit/commits/94c6df1)), closes [#6952](https://github.com/coveo/ui-kit/issues/6952)

## 3.35.1

- fix(quantic): HIP overflows to the right issue (#6940) ([1625316](https://github.com/coveo/ui-kit/commits/1625316)), closes [#6940](https://github.com/coveo/ui-kit/issues/6940)

## 3.35.0

- feat(quantic): Re-add the delay behaviour of tooltip on citation hover (#6775) ([52ccf0e](https://github.com/coveo/ui-kit/commits/52ccf0e)), closes [#6775](https://github.com/coveo/ui-kit/issues/6775)
- chore: ensuring script samples are correct (#6798) ([884a3c6](https://github.com/coveo/ui-kit/commits/884a3c6)), closes [#6798](https://github.com/coveo/ui-kit/issues/6798)

## 3.34.2

- [Version Bump][skip ci]: ui-kit publish ([b2a83c4](https://github.com/coveo/ui-kit/commits/b2a83c4))
- Add Node.js 24 (Krypton LTS) support and update CI (#6756) ([1ee69fa](https://github.com/coveo/ui-kit/commits/1ee69fa)), closes [#6756](https://github.com/coveo/ui-kit/issues/6756)

## 3.34.1

- Add Node.js 24 (Krypton LTS) support and update CI (#6756) ([1ee69fa](https://github.com/coveo/ui-kit/commits/1ee69fa)), closes [#6756](https://github.com/coveo/ui-kit/issues/6756)

## 3.34.0

- fix(quantic): better handle pushing recent results to avoid salesforce proxy extensibility errors (# ([c0b0b71](https://github.com/coveo/ui-kit/commits/c0b0b71)), closes [#6706](https://github.com/coveo/ui-kit/issues/6706)
- fix(quantic): fixed issue with generated answer not collapsing in safari for markdown content (#6724 ([ad8307e](https://github.com/coveo/ui-kit/commits/ad8307e)), closes [#6724](https://github.com/coveo/ui-kit/issues/6724)
- feat(atomic): migrate atomic-rating-facet from Stencil to Lit (#6640) ([5b23931](https://github.com/coveo/ui-kit/commits/5b23931)), closes [#6640](https://github.com/coveo/ui-kit/issues/6640)

## 3.33.6

- [Version Bump][skip ci]: ui-kit publish ([cfc527e](https://github.com/coveo/ui-kit/commits/cfc527e))
- fix(quantic): optimized the loading of the bueno script in quantic (#6630) ([e392c77](https://github.com/coveo/ui-kit/commits/e392c77)), closes [#6630](https://github.com/coveo/ui-kit/issues/6630)

## 3.33.5

- fix(quantic): optimized the loading of the bueno script in quantic (#6630) ([e392c77](https://github.com/coveo/ui-kit/commits/e392c77)), closes [#6630](https://github.com/coveo/ui-kit/issues/6630)

## 3.33.4

- docs: correct JSDoc grammar and terminology across packages (#6531) ([356975a](https://github.com/coveo/ui-kit/commits/356975a)), closes [#6531](https://github.com/coveo/ui-kit/issues/6531)
- fix(quantic): making the citation tooltip hoverable (#6436) ([021a156](https://github.com/coveo/ui-kit/commits/021a156)), closes [#6436](https://github.com/coveo/ui-kit/issues/6436)

## 3.33.3

- enabled recent queries test for insight use case (#6421) ([73fac60](https://github.com/coveo/ui-kit/commits/73fac60)), closes [#6421](https://github.com/coveo/ui-kit/issues/6421)
- fix(quantic): fix setup scratch org step in CI (#6449) ([8c148c3](https://github.com/coveo/ui-kit/commits/8c148c3)), closes [#6449](https://github.com/coveo/ui-kit/issues/6449)

## 3.33.2

- [Version Bump][skip ci]: ui-kit publish ([b33d02f](https://github.com/coveo/ui-kit/commits/b33d02f))
- ci: migrate to pnpm (#6135) ([00e44cd](https://github.com/coveo/ui-kit/commits/00e44cd)), closes [#6135](https://github.com/coveo/ui-kit/issues/6135)

## 3.33.1

- ci: migrate to pnpm (#6135) ([00e44cd](https://github.com/coveo/ui-kit/commits/00e44cd)), closes [#6135](https://github.com/coveo/ui-kit/issues/6135)

## 3.33.0

- chore(quantic): parallelize scratch org setup (#6169) ([97e664c](https://github.com/coveo/ui-kit/commits/97e664c)), closes [#6169](https://github.com/coveo/ui-kit/issues/6169)
- feat(quantic): Proposed Spanish Custom Labels for Quantic use. (#5457) ([9b8cae3](https://github.com/coveo/ui-kit/commits/9b8cae3)), closes [#5457](https://github.com/coveo/ui-kit/issues/5457)
- feat(headless, quantic): recent queries feature made available for the insight use case (#6114) ([3f66527](https://github.com/coveo/ui-kit/commits/3f66527)), closes [#6114](https://github.com/coveo/ui-kit/issues/6114)
- fix(docs): address missing parameter on insight panel interface (#6198) ([c25378b](https://github.com/coveo/ui-kit/commits/c25378b)), closes [#6198](https://github.com/coveo/ui-kit/issues/6198)

## 3.32.0

- feat(quantic): ux improvements for quantic generated answer (#6186) ([a417c3f](https://github.com/coveo/ui-kit/commits/a417c3f)), closes [#6186](https://github.com/coveo/ui-kit/issues/6186)
- fix(quantic): quantic e2e tests fixed (#6187) ([55be436](https://github.com/coveo/ui-kit/commits/55be436)), closes [#6187](https://github.com/coveo/ui-kit/issues/6187)

## 3.31.3

- chore(quantic): salesforce cli version updated (#6164) ([be6ce9c](https://github.com/coveo/ui-kit/commits/be6ce9c)), closes [#6164](https://github.com/coveo/ui-kit/issues/6164)

## 3.31.2

- feat(quantic): contextual CRGA added to example insight panel (#6131) ([e19cc0d](https://github.com/coveo/ui-kit/commits/e19cc0d)), closes [#6131](https://github.com/coveo/ui-kit/issues/6131)
- fix(headless): fix analytics not logged after submitting a feedback (#6091) ([836ecb8](https://github.com/coveo/ui-kit/commits/836ecb8)), closes [#6091](https://github.com/coveo/ui-kit/issues/6091)

## 3.30.5

- chore: more cleanup of dependencies in multiples packages (#6119) ([ff6c837](https://github.com/coveo/ui-kit/commits/ff6c837)), closes [#6119](https://github.com/coveo/ui-kit/issues/6119)
- chore(quantic): fixing linter issues related to fonts SLDS 2 migration (#6101) ([96ab0b8](https://github.com/coveo/ui-kit/commits/96ab0b8)), closes [#6101](https://github.com/coveo/ui-kit/issues/6101)

## 3.30.4

- chore: cleanup quantic dependencies (#6077) ([9492ff0](https://github.com/coveo/ui-kit/commits/9492ff0)), closes [#6077](https://github.com/coveo/ui-kit/issues/6077)

## 3.30.3

- fix(headless): fixed and simplified state reset logic generated answer with answer api (#6064) ([3cd6b2e](https://github.com/coveo/ui-kit/commits/3cd6b2e)), closes [#6064](https://github.com/coveo/ui-kit/issues/6064)
- chore(quantic): improvements to JSDOC in quanticUtils file (#6061) ([82d922a](https://github.com/coveo/ui-kit/commits/82d922a)), closes [#6061](https://github.com/coveo/ui-kit/issues/6061)
- fixed issue in turbo config that was preventing doc inclusion in npm package (#6065) ([175b4bf](https://github.com/coveo/ui-kit/commits/175b4bf)), closes [#6065](https://github.com/coveo/ui-kit/issues/6065)

## 3.30.2

- [Version Bump][skip ci]: ui-kit publish ([a3fb13e](https://github.com/coveo/ui-kit/commits/a3fb13e))
- chore: sync-up arborist & npm, add missing vitest.config.js, add missing eslint-parser (#6048) ([7e9ce3b](https://github.com/coveo/ui-kit/commits/7e9ce3b)), closes [#6048](https://github.com/coveo/ui-kit/issues/6048)

## 3.30.1

- chore: sync-up arborist & npm, add missing vitest.config.js, add missing eslint-parser (#6048) ([7e9ce3b](https://github.com/coveo/ui-kit/commits/7e9ce3b)), closes [#6048](https://github.com/coveo/ui-kit/issues/6048)

## 3.30.0

- fix(quantic): issue with answer api caching state in redux RTK (#5887) ([8c9d1c5](https://github.com/coveo/ui-kit/commits/8c9d1c5)), closes [#5887](https://github.com/coveo/ui-kit/issues/5887)
- feat(quantic): Add an examplePageViewTracker with unit tests (#5973) ([dacf921](https://github.com/coveo/ui-kit/commits/dacf921)), closes [#5973](https://github.com/coveo/ui-kit/issues/5973)

## 3.29.5

- test(quantic): added tests for generated answer component with the answer API (#5803) ([b99fbdf](https://github.com/coveo/ui-kit/commits/b99fbdf)), closes [#5803](https://github.com/coveo/ui-kit/issues/5803)

## 3.29.4

- fix(headless): analytics with crga (#5857) ([4d1d43d](https://github.com/coveo/ui-kit/commits/4d1d43d)), closes [#5857](https://github.com/coveo/ui-kit/issues/5857) [#5811](https://github.com/coveo/ui-kit/issues/5811)
- docs: broken links (#5825) ([6976ef9](https://github.com/coveo/ui-kit/commits/6976ef9)), closes [#5825](https://github.com/coveo/ui-kit/issues/5825)

## 3.29.3

- fix(quantic): updated misleading comment around access tokens and platform tokens (#5832) ([f242db4](https://github.com/coveo/ui-kit/commits/f242db4)), closes [#5832](https://github.com/coveo/ui-kit/issues/5832)

## 3.29.0

- feat: Migrate monorepo build system from NX to Turborepo (#5733) ([e7e1237](https://github.com/coveo/ui-kit/commits/e7e1237)), closes [#5733](https://github.com/coveo/ui-kit/issues/5733)
- feat(quantic): added citation anchoring logic to the quantic citations (#5718) ([cf4a881](https://github.com/coveo/ui-kit/commits/cf4a881)), closes [#5718](https://github.com/coveo/ui-kit/issues/5718)
- chore: migrate from master to main (#5822) ([5372fa4](https://github.com/coveo/ui-kit/commits/5372fa4)), closes [#5822](https://github.com/coveo/ui-kit/issues/5822)
- chore: update dependencies (major) (#5793) ([8cbf5bc](https://github.com/coveo/ui-kit/commits/8cbf5bc)), closes [#5793](https://github.com/coveo/ui-kit/issues/5793)
- fix: Revert "fix(analytics): generativeQuestionAnsweringId (#5787)" (#5811) ([b3a9f93](https://github.com/coveo/ui-kit/commits/b3a9f93)), closes [#5787](https://github.com/coveo/ui-kit/issues/5787) [#5811](https://github.com/coveo/ui-kit/issues/5811)
- fix(analytics): generativeQuestionAnsweringId (#5787) ([d50bade](https://github.com/coveo/ui-kit/commits/d50bade)), closes [#5787](https://github.com/coveo/ui-kit/issues/5787)
- fix(deps): update all dependencies j:kit-282 (#5770) ([214bb00](https://github.com/coveo/ui-kit/commits/214bb00)), closes [#5770](https://github.com/coveo/ui-kit/issues/5770)
- fix(quantic): made sure that clearFiltersOnTabChange value is properly parsed as boolean (#5774) ([cf7009e](https://github.com/coveo/ui-kit/commits/cf7009e)), closes [#5774](https://github.com/coveo/ui-kit/issues/5774)

## 3.28.1

- fix(quantic): fixed the console error test that was skipped (#5759) ([21695c0](https://github.com/coveo/ui-kit/commits/21695c0)), closes [#5759](https://github.com/coveo/ui-kit/issues/5759)
- fix(quantic): remove/replace unsupported styling hooks for slds2 (#5743) ([ca99131](https://github.com/coveo/ui-kit/commits/ca99131)), closes [#5743](https://github.com/coveo/ui-kit/issues/5743)
- fix(quantic): wrong event name used in resultSendAsEmail (#5767) ([3768ab6](https://github.com/coveo/ui-kit/commits/3768ab6)), closes [#5767](https://github.com/coveo/ui-kit/issues/5767)
- chore(quantic): fix issues with class overrides for slds2 migration (#5749) ([6a5d453](https://github.com/coveo/ui-kit/commits/6a5d453)), closes [#5749](https://github.com/coveo/ui-kit/issues/5749)
- chore(quantic): removed unnecessary usage of data-cy selectors following cypress removal (#5742) ([6e5dfd7](https://github.com/coveo/ui-kit/commits/6e5dfd7)), closes [#5742](https://github.com/coveo/ui-kit/issues/5742)
- test(quantic): add unit tests for QuanticPager (#5761) ([dee27ba](https://github.com/coveo/ui-kit/commits/dee27ba)), closes [#5761](https://github.com/coveo/ui-kit/issues/5761)
- feat(quantic): user actions feature integrated in the example insight panel (#5721) ([a37c371](https://github.com/coveo/ui-kit/commits/a37c371)), closes [#5721](https://github.com/coveo/ui-kit/issues/5721)
- chore(atomic-angular, atomic-react, auth, bueno, headless-react): remove unused exports, code and de ([6f8efc1](https://github.com/coveo/ui-kit/commits/6f8efc1)), closes [#5690](https://github.com/coveo/ui-kit/issues/5690)

## 3.27.0

- fix(deps): update all dependencies j:kit-282 (#5723) ([6c032c9](https://github.com/coveo/ui-kit/commits/6c032c9)), closes [#5723](https://github.com/coveo/ui-kit/issues/5723)
- fix(quantic): ignore console error check in flaky/failing test (#5717) ([e2a9111](https://github.com/coveo/ui-kit/commits/e2a9111)), closes [#5717](https://github.com/coveo/ui-kit/issues/5717)
- chore(quantic): cypress removed from the quantic library (#5668) ([16192e6](https://github.com/coveo/ui-kit/commits/16192e6)), closes [#5668](https://github.com/coveo/ui-kit/issues/5668)
- chore(quantic): remove ckeditor (#5685) ([83ceb31](https://github.com/coveo/ui-kit/commits/83ceb31)), closes [#5685](https://github.com/coveo/ui-kit/issues/5685)
- feat(quantic): fix issues with zero length no unit errors in slds 2 linter (#5615) ([b571e53](https://github.com/coveo/ui-kit/commits/b571e53)), closes [#5615](https://github.com/coveo/ui-kit/issues/5615)
- feat(quantic): replaced sds styling hooks (#5616) ([8d42056](https://github.com/coveo/ui-kit/commits/8d42056)), closes [#5616](https://github.com/coveo/ui-kit/issues/5616)

## 3.26.2

- style(quantic): properly lint check and lint fix (#5619) ([e000a11](https://github.com/coveo/ui-kit/commits/e000a11)), closes [#5619](https://github.com/coveo/ui-kit/issues/5619)
- fix(deps): update all dependencies j:kit-282 (#5605) ([8132ed8](https://github.com/coveo/ui-kit/commits/8132ed8)), closes [#5605](https://github.com/coveo/ui-kit/issues/5605)

## 3.26.0

- feat(quantic): wire clearFiltersOnTabChange in quanticTab (#5574) ([40e5fe6](https://github.com/coveo/ui-kit/commits/40e5fe6)), closes [#5574](https://github.com/coveo/ui-kit/issues/5574)
- docs(quantic):improving js doc of public property dependsOn in facet components (#5586) ([9a8ac5f](https://github.com/coveo/ui-kit/commits/9a8ac5f)), closes [#5586](https://github.com/coveo/ui-kit/issues/5586)
- fix(quantic): flaky playwright tests (#5575) ([83e222a](https://github.com/coveo/ui-kit/commits/83e222a)), closes [#5575](https://github.com/coveo/ui-kit/issues/5575)

## 3.25.0

- chore(lint): integrate biome (#5507) ([53bcada](https://github.com/coveo/ui-kit/commits/53bcada)), closes [#5507](https://github.com/coveo/ui-kit/issues/5507)
- chore(quantic): added useful commands for deploying code (#5547) ([e4bf3d3](https://github.com/coveo/ui-kit/commits/e4bf3d3)), closes [#5547](https://github.com/coveo/ui-kit/issues/5547)
- feat(quantic): added the logic to support sending the case context in the payload of insight search ([86a8c3c](https://github.com/coveo/ui-kit/commits/86a8c3c)), closes [#5463](https://github.com/coveo/ui-kit/issues/5463)
- test(quantic): Playwright migration for the example insight panel component (#5485) ([77b153c](https://github.com/coveo/ui-kit/commits/77b153c)), closes [#5485](https://github.com/coveo/ui-kit/issues/5485)
- test(quantic): Playwright migration for the example search page component (#5513) ([503ad14](https://github.com/coveo/ui-kit/commits/503ad14)), closes [#5513](https://github.com/coveo/ui-kit/issues/5513)
- test(quantic): quanticFoldedResultList migration to Playwright and unit tests (#5520) ([6ee6229](https://github.com/coveo/ui-kit/commits/6ee6229)), closes [#5520](https://github.com/coveo/ui-kit/issues/5520)

## 3.24.1

- fix(deps): update all dependencies j:kit-282 (#5522) ([ee7a9ab](https://github.com/coveo/ui-kit/commits/ee7a9ab)), closes [#5522](https://github.com/coveo/ui-kit/issues/5522)
- fix(quantic): quantic searchbox always clears filters on suggestion click (#5495) ([735a423](https://github.com/coveo/ui-kit/commits/735a423)), closes [#5495](https://github.com/coveo/ui-kit/issues/5495)
- test(quantic): Playwright migration for quantic searchbox component (#5449) ([f003f4c](https://github.com/coveo/ui-kit/commits/f003f4c)), closes [#5449](https://github.com/coveo/ui-kit/issues/5449)
- test(quantic): standalone searchbox tests (#5428) ([6eed3a2](https://github.com/coveo/ui-kit/commits/6eed3a2)), closes [#5428](https://github.com/coveo/ui-kit/issues/5428)

## 3.24.0

- fix(deps): update all dependencies j:kit-282 (#5476) ([c5ea600](https://github.com/coveo/ui-kit/commits/c5ea600)), closes [#5476](https://github.com/coveo/ui-kit/issues/5476)
- feat(quantic): added attach results feature to the example insight panel (#5432) ([1986dd3](https://github.com/coveo/ui-kit/commits/1986dd3)), closes [#5432](https://github.com/coveo/ui-kit/issues/5432)
- test(quantic): added unit tests for refine toggle component (#5397) ([cf02a08](https://github.com/coveo/ui-kit/commits/cf02a08)), closes [#5397](https://github.com/coveo/ui-kit/issues/5397)
- test(quantic): Playwright migration for quanticRecentResultsList component (#5381) ([07052a0](https://github.com/coveo/ui-kit/commits/07052a0)), closes [#5381](https://github.com/coveo/ui-kit/issues/5381)

## 3.23.0

- test(quantic): Tests for QuanticSearchBoxSuggestionsList (#5425) ([ea7abaf](https://github.com/coveo/ui-kit/commits/ea7abaf)), closes [#5425](https://github.com/coveo/ui-kit/issues/5425)
- fix(deps): update all dependencies j:kit-282 (#5068) ([2a0d833](https://github.com/coveo/ui-kit/commits/2a0d833)), closes [#5068](https://github.com/coveo/ui-kit/issues/5068)
- fix(deps): update all dependencies j:kit-282 (#5437) ([0c87df0](https://github.com/coveo/ui-kit/commits/0c87df0)), closes [#5437](https://github.com/coveo/ui-kit/issues/5437)
- chore(headless): stop bundling ESM headless for NPM (#5346) ([7de844f](https://github.com/coveo/ui-kit/commits/7de844f)), closes [#5346](https://github.com/coveo/ui-kit/issues/5346)
- chore(quantic): await playwright floating promises (#5407) ([66ce04d](https://github.com/coveo/ui-kit/commits/66ce04d)), closes [#5407](https://github.com/coveo/ui-kit/issues/5407)
- feat(quantic): added the send as email result action to the Example Insight Panel (#5371) ([8b318b7](https://github.com/coveo/ui-kit/commits/8b318b7)), closes [#5371](https://github.com/coveo/ui-kit/issues/5371)

## 3.22.2

- [Version Bump][skip ci]: ui-kit publish ([4c36602](https://github.com/coveo/ui-kit/commits/4c36602))
- fix(quantic): updated section to create scratch org in the readme (#5380) ([2cea093](https://github.com/coveo/ui-kit/commits/2cea093)), closes [#5380](https://github.com/coveo/ui-kit/issues/5380)
- test(quantic): introducing ep to playwright (#5297) ([33949a9](https://github.com/coveo/ui-kit/commits/33949a9)), closes [#5297](https://github.com/coveo/ui-kit/issues/5297)
- test(quantic): Playwright tests migration for quanticRecommendationList (#5323) ([9b6f217](https://github.com/coveo/ui-kit/commits/9b6f217)), closes [#5323](https://github.com/coveo/ui-kit/issues/5323)
- test(quantic): quantic modal jest tests (#5361) ([1739dfc](https://github.com/coveo/ui-kit/commits/1739dfc)), closes [#5361](https://github.com/coveo/ui-kit/issues/5361)

## 3.22.1

- fix(quantic): updated section to create scratch org in the readme (#5380) ([2cea093](https://github.com/coveo/ui-kit/commits/2cea093)), closes [#5380](https://github.com/coveo/ui-kit/issues/5380)
- test(quantic): introducing ep to playwright (#5297) ([33949a9](https://github.com/coveo/ui-kit/commits/33949a9)), closes [#5297](https://github.com/coveo/ui-kit/issues/5297)
- test(quantic): Playwright tests migration for quanticRecommendationList (#5323) ([9b6f217](https://github.com/coveo/ui-kit/commits/9b6f217)), closes [#5323](https://github.com/coveo/ui-kit/issues/5323)
- test(quantic): quantic modal jest tests (#5361) ([1739dfc](https://github.com/coveo/ui-kit/commits/1739dfc)), closes [#5361](https://github.com/coveo/ui-kit/issues/5361)

## 3.22.0

- test(quantic): added unit test and e2e test for the quantic date facet component (#5331) ([51c2448](https://github.com/coveo/ui-kit/commits/51c2448)), closes [#5331](https://github.com/coveo/ui-kit/issues/5331)
- test(quantic): exclude some cypress tests that are already migrated to playwright (#5354) ([d801fa5](https://github.com/coveo/ui-kit/commits/d801fa5)), closes [#5354](https://github.com/coveo/ui-kit/issues/5354)
- test(quantic): Playwright migration for the quanticRecentQueriesList component (#5289) ([bb752b6](https://github.com/coveo/ui-kit/commits/bb752b6)), closes [#5289](https://github.com/coveo/ui-kit/issues/5289)
- test(quantic): playwright tests for quanticResultList (#5319) ([e593f8f](https://github.com/coveo/ui-kit/commits/e593f8f)), closes [#5319](https://github.com/coveo/ui-kit/issues/5319)
- test(quantic): result template jest tests (#5332) ([b307a27](https://github.com/coveo/ui-kit/commits/b307a27)), closes [#5332](https://github.com/coveo/ui-kit/issues/5332)
- feat(quantic): added post to feed result action to the example insight panel (#5336) ([3685abd](https://github.com/coveo/ui-kit/commits/3685abd)), closes [#5336](https://github.com/coveo/ui-kit/issues/5336)

## 3.21.0

- test(quantic): unit tests and e2e tests for quantic category facet added (#5281) ([1adaa33](https://github.com/coveo/ui-kit/commits/1adaa33)), closes [#5281](https://github.com/coveo/ui-kit/issues/5281)
- feat(quantic): aligning styling of example insight panel with the hosted insight panel (#5262) ([2d65609](https://github.com/coveo/ui-kit/commits/2d65609)), closes [#5262](https://github.com/coveo/ui-kit/issues/5262)

## 3.20.1

- test(quantic): added unit tests for quantic aria live (#5263) ([6c67544](https://github.com/coveo/ui-kit/commits/6c67544)), closes [#5263](https://github.com/coveo/ui-kit/issues/5263)
- test(quantic): playwright tests for notify trigger (#5210) ([a2f9cb2](https://github.com/coveo/ui-kit/commits/a2f9cb2)), closes [#5210](https://github.com/coveo/ui-kit/issues/5210)
- fix(quantic): Generated Answer doesn't display correct formatted answers (#5248) ([7a86cc5](https://github.com/coveo/ui-kit/commits/7a86cc5)), closes [#5248](https://github.com/coveo/ui-kit/issues/5248)
- chore(quantic): added logic to support sharding (#5212) ([b7dcf2c](https://github.com/coveo/ui-kit/commits/b7dcf2c)), closes [#5212](https://github.com/coveo/ui-kit/issues/5212)

## 3.20.0

- [Version Bump][skip ci]: ui-kit publish ([084ad17](https://github.com/coveo/ui-kit/commits/084ad17))
- [Version Bump][skip ci]: ui-kit publish ([dd9325e](https://github.com/coveo/ui-kit/commits/dd9325e))
- [Version Bump][skip ci]: ui-kit publish ([4c08d65](https://github.com/coveo/ui-kit/commits/4c08d65))
- [Version Bump][skip ci]: ui-kit publish ([d9abb20](https://github.com/coveo/ui-kit/commits/d9abb20))
- [Version Bump][skip ci]: ui-kit publish ([ea556e6](https://github.com/coveo/ui-kit/commits/ea556e6))
- [Version Bump][skip ci]: ui-kit publish ([2110a9e](https://github.com/coveo/ui-kit/commits/2110a9e))
- [Version Bump][skip ci]: ui-kit publish ([c2ba448](https://github.com/coveo/ui-kit/commits/c2ba448))
- [Version Bump][skip ci]: ui-kit publish ([e8b1c6a](https://github.com/coveo/ui-kit/commits/e8b1c6a))
- [Version Bump][skip ci]: ui-kit publish ([05f5f59](https://github.com/coveo/ui-kit/commits/05f5f59))
- chore(atomic,quantic): move tests scripts orchestrations to nx (#5197) ([22bf157](https://github.com/coveo/ui-kit/commits/22bf157)), closes [#5197](https://github.com/coveo/ui-kit/issues/5197)
- feat(headless, quantic): added logic to automatically fetch insight interface when building an insig ([f34191b](https://github.com/coveo/ui-kit/commits/f34191b)), closes [#5187](https://github.com/coveo/ui-kit/issues/5187)
- fix(headless, atomic): ensure components are enabled/disabled correctly when an invalid tab id is pr ([1a6fc46](https://github.com/coveo/ui-kit/commits/1a6fc46)), closes [#4944](https://github.com/coveo/ui-kit/issues/4944)
- test(quantic): add playwright tests for result quickview (#5087) ([eb657c0](https://github.com/coveo/ui-kit/commits/eb657c0)), closes [#5087](https://github.com/coveo/ui-kit/issues/5087)
- test(quantic): added unit tests and e2e for quantic numeric facet component (#5186) ([67ba0ef](https://github.com/coveo/ui-kit/commits/67ba0ef)), closes [#5186](https://github.com/coveo/ui-kit/issues/5186)
- test(quantic): added unit tests and e2e for quantic timeframe facet (#5208) ([f41ed31](https://github.com/coveo/ui-kit/commits/f41ed31)), closes [#5208](https://github.com/coveo/ui-kit/issues/5208)
- test(quantic): document suggestion e2e (#5176) ([f855ccd](https://github.com/coveo/ui-kit/commits/f855ccd)), closes [#5176](https://github.com/coveo/ui-kit/issues/5176)
- test(quantic): document suggestion jest tests (#5146) ([da8cb20](https://github.com/coveo/ui-kit/commits/da8cb20)), closes [#5146](https://github.com/coveo/ui-kit/issues/5146)
- test(quantic): e2e tests and unit tests added for quantic facet (#5141) ([0de4aa9](https://github.com/coveo/ui-kit/commits/0de4aa9)), closes [#5141](https://github.com/coveo/ui-kit/issues/5141)
- test(quantic): e2e tests and unit tests added for the QuanticDidYouMean component (#5175) ([320e70e](https://github.com/coveo/ui-kit/commits/320e70e)), closes [#5175](https://github.com/coveo/ui-kit/issues/5175)
- test(quantic): Playwright migration for quantic result copy to clipboard E2E tests (#5182) ([76e518c](https://github.com/coveo/ui-kit/commits/76e518c)), closes [#5182](https://github.com/coveo/ui-kit/issues/5182)
- test(quantic): quantic placeholder cypress to jest tests (#5104) ([1bddb93](https://github.com/coveo/ui-kit/commits/1bddb93)), closes [#5104](https://github.com/coveo/ui-kit/issues/5104)
- test(quantic): query summary tests (#5183) ([2e375b7](https://github.com/coveo/ui-kit/commits/2e375b7)), closes [#5183](https://github.com/coveo/ui-kit/issues/5183)
- chore: author & sign generated ci commit (#5149) ([1c22fb1](https://github.com/coveo/ui-kit/commits/1c22fb1)), closes [#5149](https://github.com/coveo/ui-kit/issues/5149)
- chore(quantic): disable debug on jsdoc (#5134) ([6a3e2f5](https://github.com/coveo/ui-kit/commits/6a3e2f5)), closes [#5134](https://github.com/coveo/ui-kit/issues/5134)
- chore(quantic): ensure directory exist when writing doc (#5136) ([a06dcac](https://github.com/coveo/ui-kit/commits/a06dcac)), closes [#5136](https://github.com/coveo/ui-kit/issues/5136)
- chore(quantic): folder solutionExamples created for a better structure (#5196) ([6da5350](https://github.com/coveo/ui-kit/commits/6da5350)), closes [#5196](https://github.com/coveo/ui-kit/issues/5196)
- feat(quantic): quantic insight summary component created (#5185) ([5c00d33](https://github.com/coveo/ui-kit/commits/5c00d33)), closes [#5185](https://github.com/coveo/ui-kit/issues/5185)
- feat(quantic): added origin context to quantic insight interface (#5142) ([4cde171](https://github.com/coveo/ui-kit/commits/4cde171)), closes [#5142](https://github.com/coveo/ui-kit/issues/5142)
- fix(quantic): added name attribute to the Quantic tab component (#5130) ([bbb3096](https://github.com/coveo/ui-kit/commits/bbb3096)), closes [#5130](https://github.com/coveo/ui-kit/issues/5130)
- fix(quantic): breadcrumb value not displayed for date and numeric filters (#5145) ([dcaf869](https://github.com/coveo/ui-kit/commits/dcaf869)), closes [#5145](https://github.com/coveo/ui-kit/issues/5145) [github.com/coveo/ui-kit/blob/bbb30961fedc4168dcae81aad561f5c864d7c4a5/packages/quantic/force-app/main/default/lwc/quanticNumericFacet/quanticNumericFacet.js#L340-L344](https://github.com/coveo/ui-kit/blob/bbb30961fedc4168dcae81aad561f5c864d7c4a5/packages/quantic/force-app/main/default/lwc/quanticNumericFacet/quanticNumericFacet.js#L340-L344) [github.com/coveo/ui-kit/blob/bbb30961fedc4168dcae81aad561f5c864d7c4a5/packages/quantic/force-app/main/default/lwc/quanticTimeframeFacet/quanticTimeframeFacet.js#L490-L492](https://github.com/coveo/ui-kit/blob/bbb30961fedc4168dcae81aad561f5c864d7c4a5/packages/quantic/force-app/main/default/lwc/quanticTimeframeFacet/quanticTimeframeFacet.js#L490-L492)
- fix(quantic): handle corner-cases for ResultsPerPage (#5096) ([c006fbe](https://github.com/coveo/ui-kit/commits/c006fbe)), closes [#5096](https://github.com/coveo/ui-kit/issues/5096)
- fix(quantic): improved condition that indicates when to display timeframe facet (#5143) ([591167c](https://github.com/coveo/ui-kit/commits/591167c)), closes [#5143](https://github.com/coveo/ui-kit/issues/5143)
- fix(quantic): made sure test folders are excluded from quantic npm package (#5108) ([9c01cf6](https://github.com/coveo/ui-kit/commits/9c01cf6)), closes [#5108](https://github.com/coveo/ui-kit/issues/5108)
- fix(quantic): unneeded key attribute removed from quantic number button element (#5107) ([980d6b5](https://github.com/coveo/ui-kit/commits/980d6b5)), closes [#5107](https://github.com/coveo/ui-kit/issues/5107)
- ci: more explicit nx build cache (#5051) ([8170c8b](https://github.com/coveo/ui-kit/commits/8170c8b)), closes [#5051](https://github.com/coveo/ui-kit/issues/5051) [github.com/coveo/ui-kit/blob/0bb6ae688ed45139dc67cdb21e2691d6ea741e96/nx.json#L48](https://github.com/coveo/ui-kit/blob/0bb6ae688ed45139dc67cdb21e2691d6ea741e96/nx.json#L48)

## 3.19.0

- [Version Bump][skip ci]: ui-kit publish ([dd9325e](https://github.com/coveo/ui-kit/commits/dd9325e))
- chore(atomic,quantic): move tests scripts orchestrations to nx (#5197) ([22bf157](https://github.com/coveo/ui-kit/commits/22bf157)), closes [#5197](https://github.com/coveo/ui-kit/issues/5197)
- feat(headless, quantic): added logic to automatically fetch insight interface when building an insig ([f34191b](https://github.com/coveo/ui-kit/commits/f34191b)), closes [#5187](https://github.com/coveo/ui-kit/issues/5187)
- test(quantic): added unit tests and e2e for quantic numeric facet component (#5186) ([67ba0ef](https://github.com/coveo/ui-kit/commits/67ba0ef)), closes [#5186](https://github.com/coveo/ui-kit/issues/5186)
- test(quantic): added unit tests and e2e for quantic timeframe facet (#5208) ([f41ed31](https://github.com/coveo/ui-kit/commits/f41ed31)), closes [#5208](https://github.com/coveo/ui-kit/issues/5208)
- test(quantic): document suggestion e2e (#5176) ([f855ccd](https://github.com/coveo/ui-kit/commits/f855ccd)), closes [#5176](https://github.com/coveo/ui-kit/issues/5176)
- test(quantic): Playwright migration for quantic result copy to clipboard E2E tests (#5182) ([76e518c](https://github.com/coveo/ui-kit/commits/76e518c)), closes [#5182](https://github.com/coveo/ui-kit/issues/5182)
- test(quantic): query summary tests (#5183) ([2e375b7](https://github.com/coveo/ui-kit/commits/2e375b7)), closes [#5183](https://github.com/coveo/ui-kit/issues/5183)
- chore(quantic): folder solutionExamples created for a better structure (#5196) ([6da5350](https://github.com/coveo/ui-kit/commits/6da5350)), closes [#5196](https://github.com/coveo/ui-kit/issues/5196)
- feat(quantic): quantic insight summary component created (#5185) ([5c00d33](https://github.com/coveo/ui-kit/commits/5c00d33)), closes [#5185](https://github.com/coveo/ui-kit/issues/5185)

## 3.18.0

- test(quantic): added unit tests and e2e for quantic numeric facet component (#5186) ([67ba0ef](https://github.com/coveo/ui-kit/commits/67ba0ef)), closes [#5186](https://github.com/coveo/ui-kit/issues/5186)
- test(quantic): added unit tests and e2e for quantic timeframe facet (#5208) ([f41ed31](https://github.com/coveo/ui-kit/commits/f41ed31)), closes [#5208](https://github.com/coveo/ui-kit/issues/5208)
- test(quantic): document suggestion e2e (#5176) ([f855ccd](https://github.com/coveo/ui-kit/commits/f855ccd)), closes [#5176](https://github.com/coveo/ui-kit/issues/5176)
- test(quantic): Playwright migration for quantic result copy to clipboard E2E tests (#5182) ([76e518c](https://github.com/coveo/ui-kit/commits/76e518c)), closes [#5182](https://github.com/coveo/ui-kit/issues/5182)
- test(quantic): query summary tests (#5183) ([2e375b7](https://github.com/coveo/ui-kit/commits/2e375b7)), closes [#5183](https://github.com/coveo/ui-kit/issues/5183)
- chore(atomic,quantic): move tests scripts orchestrations to nx (#5197) ([22bf157](https://github.com/coveo/ui-kit/commits/22bf157)), closes [#5197](https://github.com/coveo/ui-kit/issues/5197)
- feat(headless, quantic): added logic to automatically fetch insight interface when building an insig ([f34191b](https://github.com/coveo/ui-kit/commits/f34191b)), closes [#5187](https://github.com/coveo/ui-kit/issues/5187)
- chore(quantic): folder solutionExamples created for a better structure (#5196) ([6da5350](https://github.com/coveo/ui-kit/commits/6da5350)), closes [#5196](https://github.com/coveo/ui-kit/issues/5196)
- feat(quantic): quantic insight summary component created (#5185) ([5c00d33](https://github.com/coveo/ui-kit/commits/5c00d33)), closes [#5185](https://github.com/coveo/ui-kit/issues/5185)

## 3.17.1

- test(quantic): e2e tests and unit tests added for the QuanticDidYouMean component (#5175) ([320e70e](https://github.com/coveo/ui-kit/commits/320e70e)), closes [#5175](https://github.com/coveo/ui-kit/issues/5175)

## 3.17.0

- test(quantic): document suggestion jest tests (#5146) ([da8cb20](https://github.com/coveo/ui-kit/commits/da8cb20)), closes [#5146](https://github.com/coveo/ui-kit/issues/5146)
- test(quantic): e2e tests and unit tests added for quantic facet (#5141) ([0de4aa9](https://github.com/coveo/ui-kit/commits/0de4aa9)), closes [#5141](https://github.com/coveo/ui-kit/issues/5141)
- chore: author & sign generated ci commit (#5149) ([1c22fb1](https://github.com/coveo/ui-kit/commits/1c22fb1)), closes [#5149](https://github.com/coveo/ui-kit/issues/5149)
- feat(quantic): added origin context to quantic insight interface (#5142) ([4cde171](https://github.com/coveo/ui-kit/commits/4cde171)), closes [#5142](https://github.com/coveo/ui-kit/issues/5142)

## 3.16.5

- fix(quantic): added name attribute to the Quantic tab component (#5130) ([bbb3096](https://github.com/coveo/ui-kit/commits/bbb3096)), closes [#5130](https://github.com/coveo/ui-kit/issues/5130)
- fix(quantic): breadcrumb value not displayed for date and numeric filters (#5145) ([dcaf869](https://github.com/coveo/ui-kit/commits/dcaf869)), closes [#5145](https://github.com/coveo/ui-kit/issues/5145) [github.com/coveo/ui-kit/blob/bbb30961fedc4168dcae81aad561f5c864d7c4a5/packages/quantic/force-app/main/default/lwc/quanticNumericFacet/quanticNumericFacet.js#L340-L344](https://github.com/coveo/ui-kit/blob/bbb30961fedc4168dcae81aad561f5c864d7c4a5/packages/quantic/force-app/main/default/lwc/quanticNumericFacet/quanticNumericFacet.js#L340-L344) [github.com/coveo/ui-kit/blob/bbb30961fedc4168dcae81aad561f5c864d7c4a5/packages/quantic/force-app/main/default/lwc/quanticTimeframeFacet/quanticTimeframeFacet.js#L490-L492](https://github.com/coveo/ui-kit/blob/bbb30961fedc4168dcae81aad561f5c864d7c4a5/packages/quantic/force-app/main/default/lwc/quanticTimeframeFacet/quanticTimeframeFacet.js#L490-L492)
- fix(quantic): improved condition that indicates when to display timeframe facet (#5143) ([591167c](https://github.com/coveo/ui-kit/commits/591167c)), closes [#5143](https://github.com/coveo/ui-kit/issues/5143)

## 3.16.4

- chore(quantic): disable debug on jsdoc (#5134) ([6a3e2f5](https://github.com/coveo/ui-kit/commits/6a3e2f5)), closes [#5134](https://github.com/coveo/ui-kit/issues/5134)
- chore(quantic): ensure directory exist when writing doc (#5136) ([a06dcac](https://github.com/coveo/ui-kit/commits/a06dcac)), closes [#5136](https://github.com/coveo/ui-kit/issues/5136)
- [Version Bump][skip ci]: ui-kit publish ([c2ba448](https://github.com/coveo/ui-kit/commits/c2ba448))
- test(quantic): add playwright tests for result quickview (#5087) ([eb657c0](https://github.com/coveo/ui-kit/commits/eb657c0)), closes [#5087](https://github.com/coveo/ui-kit/issues/5087)

## 3.16.3

- test(quantic): add playwright tests for result quickview (#5087) ([eb657c0](https://github.com/coveo/ui-kit/commits/eb657c0)), closes [#5087](https://github.com/coveo/ui-kit/issues/5087)

## 3.16.2

- test(quantic): quantic placeholder cypress to jest tests (#5104) ([1bddb93](https://github.com/coveo/ui-kit/commits/1bddb93)), closes [#5104](https://github.com/coveo/ui-kit/issues/5104)

## 3.16.1

- fix(headless, atomic): ensure components are enabled/disabled correctly when an invalid tab id is pr ([1a6fc46](https://github.com/coveo/ui-kit/commits/1a6fc46)), closes [#4944](https://github.com/coveo/ui-kit/issues/4944)
- ci: more explicit nx build cache (#5051) ([8170c8b](https://github.com/coveo/ui-kit/commits/8170c8b)), closes [#5051](https://github.com/coveo/ui-kit/issues/5051) [github.com/coveo/ui-kit/blob/0bb6ae688ed45139dc67cdb21e2691d6ea741e96/nx.json#L48](https://github.com/coveo/ui-kit/blob/0bb6ae688ed45139dc67cdb21e2691d6ea741e96/nx.json#L48)
- fix(quantic): handle corner-cases for ResultsPerPage (#5096) ([c006fbe](https://github.com/coveo/ui-kit/commits/c006fbe)), closes [#5096](https://github.com/coveo/ui-kit/issues/5096)
- fix(quantic): made sure test folders are excluded from quantic npm package (#5108) ([9c01cf6](https://github.com/coveo/ui-kit/commits/9c01cf6)), closes [#5108](https://github.com/coveo/ui-kit/issues/5108)
- fix(quantic): unneeded key attribute removed from quantic number button element (#5107) ([980d6b5](https://github.com/coveo/ui-kit/commits/980d6b5)), closes [#5107](https://github.com/coveo/ui-kit/issues/5107)

## 3.16.0

- feat(headless): Augment the parameter used to call logSelectDocumentSuggestion to allow it to proper ([00dce09](https://github.com/coveo/ui-kit/commits/00dce09)), closes [#5034](https://github.com/coveo/ui-kit/issues/5034)
- feat(headless): replaced searchUid by responseId and adapted to latest genqa analytics schemas (#501 ([2f2c123](https://github.com/coveo/ui-kit/commits/2f2c123)), closes [#5018](https://github.com/coveo/ui-kit/issues/5018)
- fix(quantic): added origin context to quantic case assist interface (#5091) ([33435f6](https://github.com/coveo/ui-kit/commits/33435f6)), closes [#5091](https://github.com/coveo/ui-kit/issues/5091)
- fix(quantic): custom no-answer message displayed when search returns no results (#5084) ([1a38e96](https://github.com/coveo/ui-kit/commits/1a38e96)), closes [#5084](https://github.com/coveo/ui-kit/issues/5084)
- fix(quantic): fixed how the quantic\_\_loadingstatechange event is handled (#5090) ([b874a79](https://github.com/coveo/ui-kit/commits/b874a79)), closes [#5090](https://github.com/coveo/ui-kit/issues/5090)
- chore: bunch o' updates (#5082) ([e036cab](https://github.com/coveo/ui-kit/commits/e036cab)), closes [#5082](https://github.com/coveo/ui-kit/issues/5082)

## 3.15.4

- fix(quantic): delay caused by recent queries fixed (#5060) ([31a14b9](https://github.com/coveo/ui-kit/commits/31a14b9)), closes [#5060](https://github.com/coveo/ui-kit/issues/5060)
- fix(quantic): fixed issue with custom facet captions inside the refine modal (#5075) ([d9be647](https://github.com/coveo/ui-kit/commits/d9be647)), closes [#5075](https://github.com/coveo/ui-kit/issues/5075)
- fix(quanticDocs): answer config id default value (#4970) ([707af1e](https://github.com/coveo/ui-kit/commits/707af1e)), closes [#4970](https://github.com/coveo/ui-kit/issues/4970)
- chore: split release:phase1 & release:phase3 in two phases (#5042) ([e00bd41](https://github.com/coveo/ui-kit/commits/e00bd41)), closes [#5042](https://github.com/coveo/ui-kit/issues/5042)

## 3.15.3

- fix(atomic): fix generated answer scrollable table overflow when table too small (#5040) ([868c089](https://github.com/coveo/ui-kit/commits/868c089)), closes [#5040](https://github.com/coveo/ui-kit/issues/5040)
- fix(quantic): citation url in tooltip issue fixed (#5048) ([48b5724](https://github.com/coveo/ui-kit/commits/48b5724)), closes [#5048](https://github.com/coveo/ui-kit/issues/5048)
- fix(quantic): failing playwright tests for facet manager in quantic (#5054) ([0136764](https://github.com/coveo/ui-kit/commits/0136764)), closes [#5054](https://github.com/coveo/ui-kit/issues/5054)
- fix(quantic): removing demo code (#5058) ([0102cbb](https://github.com/coveo/ui-kit/commits/0102cbb)), closes [#5058](https://github.com/coveo/ui-kit/issues/5058)

## 3.15.2

- fix(deps): update all dependencies j:kit-282 (#5032) ([38b18f5](https://github.com/coveo/ui-kit/commits/38b18f5)), closes [#5032](https://github.com/coveo/ui-kit/issues/5032)

## 3.15.0

- test(quantic): playwright e2e and unit tests created for quantic case classification component (#496 ([460387c](https://github.com/coveo/ui-kit/commits/460387c)), closes [#4967](https://github.com/coveo/ui-kit/issues/4967)
- test(quantic): Playwright migration for facet manager E2E tests (#4943) ([37ab740](https://github.com/coveo/ui-kit/commits/37ab740)), closes [#4943](https://github.com/coveo/ui-kit/issues/4943)
- feat(quantic): Allow RGA component to provide a custom "no answer" message when no answer is shown ( ([068c05a](https://github.com/coveo/ui-kit/commits/068c05a)), closes [#4919](https://github.com/coveo/ui-kit/issues/4919)

## 3.14.3

- chore(bueno): improve exports, externalize dependencies from bundles (#4987) ([ab8931e](https://github.com/coveo/ui-kit/commits/ab8931e)), closes [#4987](https://github.com/coveo/ui-kit/issues/4987)
- fix(deps): update all dependencies j:kit-282 (#4974) ([0181892](https://github.com/coveo/ui-kit/commits/0181892)), closes [#4974](https://github.com/coveo/ui-kit/issues/4974)
- fix(deps): update all dependencies j:kit-282 (#5008) ([ae6b710](https://github.com/coveo/ui-kit/commits/ae6b710)), closes [#5008](https://github.com/coveo/ui-kit/issues/5008)
- test(quantic): fixed quantic timeframe facets e2e cypress test (#4972) ([0a59bf6](https://github.com/coveo/ui-kit/commits/0a59bf6)), closes [#4972](https://github.com/coveo/ui-kit/issues/4972)

## 3.14.1

- fix(answerConfigurationId): remove internal tag (#4922) ([c8dd23b](https://github.com/coveo/ui-kit/commits/c8dd23b)), closes [#4922](https://github.com/coveo/ui-kit/issues/4922)
- fix(deps): update all dependencies j:kit-282 (#4957) ([8302720](https://github.com/coveo/ui-kit/commits/8302720)), closes [#4957](https://github.com/coveo/ui-kit/issues/4957)
- test(quantic): Add tests for feedback modal edge cases in quanticSmartSnippet e2e tests (#4939) ([08648b4](https://github.com/coveo/ui-kit/commits/08648b4)), closes [#4939](https://github.com/coveo/ui-kit/issues/4939)
- test(quantic): SFINT-5832 Sort E2E tests migrate from Cypress to Playwright (#4777) ([9c846ba](https://github.com/coveo/ui-kit/commits/9c846ba)), closes [#4777](https://github.com/coveo/ui-kit/issues/4777)

## 3.14.0

- fix(deps): update all dependencies j:kit-282 (#4903) ([192cf67](https://github.com/coveo/ui-kit/commits/192cf67)), closes [#4903](https://github.com/coveo/ui-kit/issues/4903)
- fix(deps): update all dependencies j:kit-282 (#4933) ([9016283](https://github.com/coveo/ui-kit/commits/9016283)), closes [#4933](https://github.com/coveo/ui-kit/issues/4933)
- feat(quantic): add collapsible max height option to the quanticGeneratedAnswer component (#4871) ([a92f563](https://github.com/coveo/ui-kit/commits/a92f563)), closes [#4871](https://github.com/coveo/ui-kit/issues/4871)
- feat(quantic): Migration of Quantic Smart Snippet suggestions to Playwright (#4888) ([7b277e1](https://github.com/coveo/ui-kit/commits/7b277e1)), closes [#4888](https://github.com/coveo/ui-kit/issues/4888)
- feat(quantic): QuanticResultsPerPage fixes and refactor tests (#4889) ([0d63ca9](https://github.com/coveo/ui-kit/commits/0d63ca9)), closes [#4889](https://github.com/coveo/ui-kit/issues/4889)
- chore(tests): fix flakiness issue (#4905) ([ab7f0d5](https://github.com/coveo/ui-kit/commits/ab7f0d5)), closes [#4905](https://github.com/coveo/ui-kit/issues/4905) [github.com/cypress-io/cypress/issues/29085#issuecomment-2040258080](https://github.com/cypress-io/cypress/issues/29085#issuecomment-2040258080) [docs.cypress.io/app/references/changelog#13-7-3](https://docs.cypress.io/app/references/changelog#13-7-3) [github.com/coveo/ui-kit/pull/4905#discussion_r1933951647](https://github.com/coveo/ui-kit/pull/4905#discussion_r1933951647)
- fix(headless+atomic): make recent queries case insensitive + display recent query even if it fully m ([6ceebaa](https://github.com/coveo/ui-kit/commits/6ceebaa)), closes [#4854](https://github.com/coveo/ui-kit/issues/4854)

## 3.13.0

- fix(deps): update all dependencies j:kit-282 (#4881) ([9cac893](https://github.com/coveo/ui-kit/commits/9cac893)), closes [#4881](https://github.com/coveo/ui-kit/issues/4881)
- fix(quantic): CRGA component not showing collapsed when answer appears without streaming (#4840) ([0cfeec7](https://github.com/coveo/ui-kit/commits/0cfeec7)), closes [#4840](https://github.com/coveo/ui-kit/issues/4840)
- feat(quantic): Smart Snippets E2E Cypress to Playwright + unit tests Migration (#4785) ([240f26e](https://github.com/coveo/ui-kit/commits/240f26e)), closes [#4785](https://github.com/coveo/ui-kit/issues/4785)

## 3.12.0

- test(quantic): Tabs E2E Cypress to Playwright + unit tests Migration (#4802) ([99ce0d0](https://github.com/coveo/ui-kit/commits/99ce0d0)), closes [#4802](https://github.com/coveo/ui-kit/issues/4802)
- fix(deps): update all dependencies j:kit-282 (#4847) ([e42499f](https://github.com/coveo/ui-kit/commits/e42499f)), closes [#4847](https://github.com/coveo/ui-kit/issues/4847)
- feat(SFINT-5848): Playwright migration for QuanticBreadcrumbManager tests (#4826) ([cf8bb89](https://github.com/coveo/ui-kit/commits/cf8bb89)), closes [#4826](https://github.com/coveo/ui-kit/issues/4826)
- chore: fix desynced package-lock (#4842) ([7ae9c0f](https://github.com/coveo/ui-kit/commits/7ae9c0f)), closes [#4842](https://github.com/coveo/ui-kit/issues/4842)
- chore: remove unused dependencies (#4825) ([5b3a877](https://github.com/coveo/ui-kit/commits/5b3a877)), closes [#4825](https://github.com/coveo/ui-kit/issues/4825)

## 3.11.1

- fix(deps): update all dependencies j:kit-282 (#4753) ([8a2cae4](https://github.com/coveo/ui-kit/commits/8a2cae4)), closes [#4753](https://github.com/coveo/ui-kit/issues/4753)
- fix(deps): update all dependencies j:kit-282 (#4808) ([c1ad91c](https://github.com/coveo/ui-kit/commits/c1ad91c)), closes [#4808](https://github.com/coveo/ui-kit/issues/4808)
- fix(deps): update all dependencies j:kit-282 (major) (#4754) ([0a3e0d5](https://github.com/coveo/ui-kit/commits/0a3e0d5)), closes [#4754](https://github.com/coveo/ui-kit/issues/4754)
- fix(deps): update all dependencies j:kit-282 (major) (#4813) ([4023170](https://github.com/coveo/ui-kit/commits/4023170)), closes [#4813](https://github.com/coveo/ui-kit/issues/4813)
- fix(quantic): fixed issue with breadcrumb component when facet ids are used (#4791) ([87491c6](https://github.com/coveo/ui-kit/commits/87491c6)), closes [#4791](https://github.com/coveo/ui-kit/issues/4791)
- docs(quantic): user actions toggle missing props (#4797) ([6d0c097](https://github.com/coveo/ui-kit/commits/6d0c097)), closes [#4797](https://github.com/coveo/ui-kit/issues/4797)
- test(quantic): added playwright tests and unit test for quantic generated answer component (#4803) ([99ed76a](https://github.com/coveo/ui-kit/commits/99ed76a)), closes [#4803](https://github.com/coveo/ui-kit/issues/4803)

## 3.11.0

- feat(quantic): make quantic notifications component dismissible (#4733) ([96cc465](https://github.com/coveo/ui-kit/commits/96cc465)), closes [#4733](https://github.com/coveo/ui-kit/issues/4733)
- test(quantic): playwright tests added for user actions feature (#4758) ([53c1c10](https://github.com/coveo/ui-kit/commits/53c1c10)), closes [#4758](https://github.com/coveo/ui-kit/issues/4758)
- test(quantic): support e2e testing with LWS and with Locker Service with Playwright (#4711) ([4368ee0](https://github.com/coveo/ui-kit/commits/4368ee0)), closes [#4711](https://github.com/coveo/ui-kit/issues/4711)
- fix(headless): update the rga events to send the searchId instead of the streamId as response id (#4 ([d95ed0a](https://github.com/coveo/ui-kit/commits/d95ed0a)), closes [#4766](https://github.com/coveo/ui-kit/issues/4766)

## 3.10.0

- fix(deps): update dependency dompurify to v3.2.0 j:kit-282 (#4724) ([290a8b6](https://github.com/coveo/ui-kit/commits/290a8b6)), closes [#4724](https://github.com/coveo/ui-kit/issues/4724)
- fix(quantic): es build plugin added to allow rtk query to work inside salesforce (#4731) ([c80badf](https://github.com/coveo/ui-kit/commits/c80badf)), closes [#4731](https://github.com/coveo/ui-kit/issues/4731)
- fix(quantic): ignored e2e tests folder when building npm quantic package (#4730) ([09d465e](https://github.com/coveo/ui-kit/commits/09d465e)), closes [#4730](https://github.com/coveo/ui-kit/issues/4730)
- fix(quantic): property validation added with dependent facets (#4697) ([110d834](https://github.com/coveo/ui-kit/commits/110d834)), closes [#4697](https://github.com/coveo/ui-kit/issues/4697)
- fix(quantic): weird height issue in generated answers containing lists (#4728) ([a3b8f8d](https://github.com/coveo/ui-kit/commits/a3b8f8d)), closes [#4728](https://github.com/coveo/ui-kit/issues/4728)
- chore(deps): update @babel packages j:kit-282 (#4739) ([1e348ba](https://github.com/coveo/ui-kit/commits/1e348ba)), closes [#4739](https://github.com/coveo/ui-kit/issues/4739)
- chore(deps): update all dependencies j:kit-282 (#4705) ([34921b9](https://github.com/coveo/ui-kit/commits/34921b9)), closes [#4705](https://github.com/coveo/ui-kit/issues/4705) [#8203](https://github.com/coveo/ui-kit/issues/8203)
- chore(deps): update all dependencies j:kit-282 (major) (#4748) ([cc95ed7](https://github.com/coveo/ui-kit/commits/cc95ed7)), closes [#4748](https://github.com/coveo/ui-kit/issues/4748)
- feat(quantic): added logic to include quantic version in analytic payloads (#4685) ([db71478](https://github.com/coveo/ui-kit/commits/db71478)), closes [#4685](https://github.com/coveo/ui-kit/issues/4685)
- feat(quantic): answer config id property added in quantic generated answer component (#4660) ([275265c](https://github.com/coveo/ui-kit/commits/275265c)), closes [#4660](https://github.com/coveo/ui-kit/issues/4660)
- feat(quantic): Exposed the options to be be passed in Did You Mean controller in the QuanticDidYouMe ([4ccf316](https://github.com/coveo/ui-kit/commits/4ccf316)), closes [#4682](https://github.com/coveo/ui-kit/issues/4682)

## 3.9.0

- fix(quantic): fixed display of timestamps in youtube templates (#4676) ([b053628](https://github.com/coveo/ui-kit/commits/b053628)), closes [#4676](https://github.com/coveo/ui-kit/issues/4676)
- fix(quantic): fs-extra set as a dependency instead of a dev dependency to fix library instalation (# ([9771d76](https://github.com/coveo/ui-kit/commits/9771d76)), closes [#4669](https://github.com/coveo/ui-kit/issues/4669)
- fix(quantic): issue with date filter and numeric filters when used with dependant facets (#4680) ([a08e057](https://github.com/coveo/ui-kit/commits/a08e057)), closes [#4680](https://github.com/coveo/ui-kit/issues/4680)
- test(quantic): first setup of playwright added in Quantic (#4597) ([6f21e25](https://github.com/coveo/ui-kit/commits/6f21e25)), closes [#4597](https://github.com/coveo/ui-kit/issues/4597)
- feat(quantic): Fix the styling of the quantic sort component when inside refine modal (#4652) ([78cca9c](https://github.com/coveo/ui-kit/commits/78cca9c)), closes [#4652](https://github.com/coveo/ui-kit/issues/4652)

## 3.8.0

- ci: fix .tmp quantic folder breaking commit generated files (#4671) ([bafea04](https://github.com/coveo/ui-kit/commits/bafea04)), closes [#4671](https://github.com/coveo/ui-kit/issues/4671)
- feat(quantic): support of dependant facets added (#4656) ([16b32ee](https://github.com/coveo/ui-kit/commits/16b32ee)), closes [#4656](https://github.com/coveo/ui-kit/issues/4656)
- fix(quantic): babel async await plugin setup added to fix quantic issue with firefox (#4620) ([ce8d7c8](https://github.com/coveo/ui-kit/commits/ce8d7c8)), closes [#4620](https://github.com/coveo/ui-kit/issues/4620)

## 3.7.0

- feat(quantic): adjusted logic to support custom tabs in the quantic tab bar component (#4619) ([a395a3c](https://github.com/coveo/ui-kit/commits/a395a3c)), closes [#4619](https://github.com/coveo/ui-kit/issues/4619)

## 3.6.0

- [Version Bump][skip ci]: ui-kit publish ([afbd8fc](https://github.com/coveo/ui-kit/commits/afbd8fc))
- [Version Bump][skip ci]: ui-kit publish ([4e3d244](https://github.com/coveo/ui-kit/commits/4e3d244))
- feat(quantic): Exposed clearFilters option in quantic searchboxes (#4606) ([8b2b75d](https://github.com/coveo/ui-kit/commits/8b2b75d)), closes [#4606](https://github.com/coveo/ui-kit/issues/4606)
- chore: allow running on node 22 (#4605) ([573b7f3](https://github.com/coveo/ui-kit/commits/573b7f3)), closes [#4605](https://github.com/coveo/ui-kit/issues/4605)

## 3.5.0

- [Version Bump][skip ci]: ui-kit publish ([4e3d244](https://github.com/coveo/ui-kit/commits/4e3d244))
- feat(quantic): Exposed clearFilters option in quantic searchboxes (#4606) ([8b2b75d](https://github.com/coveo/ui-kit/commits/8b2b75d)), closes [#4606](https://github.com/coveo/ui-kit/issues/4606)
- chore: allow running on node 22 (#4605) ([573b7f3](https://github.com/coveo/ui-kit/commits/573b7f3)), closes [#4605](https://github.com/coveo/ui-kit/issues/4605)

## 3.4.0

- feat(quantic): Exposed clearFilters option in quantic searchboxes (#4606) ([8b2b75d](https://github.com/coveo/ui-kit/commits/8b2b75d)), closes [#4606](https://github.com/coveo/ui-kit/issues/4606)
- chore: allow running on node 22 (#4605) ([573b7f3](https://github.com/coveo/ui-kit/commits/573b7f3)), closes [#4605](https://github.com/coveo/ui-kit/issues/4605)

## 3.3.0

- feat(quantic): added E2E and unit tests for insight notify trigger in quantic (#4528) ([a114213](https://github.com/coveo/ui-kit/commits/a114213)), closes [#4528](https://github.com/coveo/ui-kit/issues/4528)
- feat(quantic): added support to the custom sort property in the quantic facet component (#4600) ([44563fd](https://github.com/coveo/ui-kit/commits/44563fd)), closes [#4600](https://github.com/coveo/ui-kit/issues/4600)
- fix(quantic): fix search box scroll issue (#4573) ([aa7afda](https://github.com/coveo/ui-kit/commits/aa7afda)), closes [#4573](https://github.com/coveo/ui-kit/issues/4573)
- fix(quantic): fixed sf proxy issue with excludedCustomActions property (#4566) ([52f4a6b](https://github.com/coveo/ui-kit/commits/52f4a6b)), closes [#4566](https://github.com/coveo/ui-kit/issues/4566)
- fix(quantic): improved the logic that displays view events as links (#4579) ([1461a93](https://github.com/coveo/ui-kit/commits/1461a93)), closes [#4579](https://github.com/coveo/ui-kit/issues/4579)
- test(quantic): fixed quantic e2e after salesforce 25 winter release (#4559) ([6069c5d](https://github.com/coveo/ui-kit/commits/6069c5d)), closes [#4559](https://github.com/coveo/ui-kit/issues/4559)
- feat(atomic, headless): leverage totalNumberOfChildResults in folded results (#4513) ([9dc3af1](https://github.com/coveo/ui-kit/commits/9dc3af1)), closes [#4513](https://github.com/coveo/ui-kit/issues/4513)
- chore: promote the v3 branch when publishing on v3 (#4585) ([7b9144d](https://github.com/coveo/ui-kit/commits/7b9144d)), closes [#4585](https://github.com/coveo/ui-kit/issues/4585) [#4584](https://github.com/coveo/ui-kit/issues/4584)

## 3.2.5

- fix(atomic): broken HTML because of formatting in CRGA markdown heading (#4522) ([9e15c6c](https://github.com/coveo/ui-kit/commits/9e15c6c)), closes [#4522](https://github.com/coveo/ui-kit/issues/4522) [github.com/coveo/ui-kit/blob/main/packages/atomic/src/components/common/generated-answer/generated-content/markdown-utils.ts#L50](https://github.com/coveo/ui-kit/blob/main/packages/atomic/src/components/common/generated-answer/generated-content/markdown-utils.ts#L50)

## 3.2.1

- chore(quantic): skip consistently failing quantic tests (#4540) ([4a1b1f6](https://github.com/coveo/ui-kit/commits/4a1b1f6)), closes [#4540](https://github.com/coveo/ui-kit/issues/4540)
- test(quantic): ep analytics tests fixed in the e2e (#4529) ([435e2c2](https://github.com/coveo/ui-kit/commits/435e2c2)), closes [#4529](https://github.com/coveo/ui-kit/issues/4529)

## 3.2.0

- fix(atomic, headless): use `next` as default value for queryCorrectionMode (#4495) ([ddce004](https://github.com/coveo/ui-kit/commits/ddce004)), closes [#4495](https://github.com/coveo/ui-kit/issues/4495)
- fix(quantic,atomic): fixed timezone issue with user actions timeline (#4514) ([1142855](https://github.com/coveo/ui-kit/commits/1142855)), closes [#4514](https://github.com/coveo/ui-kit/issues/4514)
- feat(headless): change citation from custom to click event (#4492) ([1cc5aee](https://github.com/coveo/ui-kit/commits/1cc5aee)), closes [#4492](https://github.com/coveo/ui-kit/issues/4492)
- feat(quantic): quantic user actions toggle component created (#4494) ([374918c](https://github.com/coveo/ui-kit/commits/374918c)), closes [#4494](https://github.com/coveo/ui-kit/issues/4494)
- feat(quantic): user actions timeline component created (#4477) ([bc54381](https://github.com/coveo/ui-kit/commits/bc54381)), closes [#4477](https://github.com/coveo/ui-kit/issues/4477)
- fix(quantic): added missing privilege to insight token provider class (#4489) ([8208b17](https://github.com/coveo/ui-kit/commits/8208b17)), closes [#4489](https://github.com/coveo/ui-kit/issues/4489)
- fix(quantic): alignment of time frame facet inputs fixed (#4491) ([e0c140d](https://github.com/coveo/ui-kit/commits/e0c140d)), closes [#4491](https://github.com/coveo/ui-kit/issues/4491)
- fix(quantic): Clear icon not being displayed after selecting a suggestion in quantic searchbox (#448 ([80e6ba1](https://github.com/coveo/ui-kit/commits/80e6ba1)), closes [#4481](https://github.com/coveo/ui-kit/issues/4481)
- fix(quantic): fix quick view modal close icon after salesforce winter 25 (#4490) ([aca3516](https://github.com/coveo/ui-kit/commits/aca3516)), closes [#4490](https://github.com/coveo/ui-kit/issues/4490)
- fix(quantic): Limit the document.referrer to 256 chars in quantic interfaces (#4496) ([908de9d](https://github.com/coveo/ui-kit/commits/908de9d)), closes [#4496](https://github.com/coveo/ui-kit/issues/4496)

## 3.1.0

- feat(headless): analytics actions updated to send valid ep events (#4450) ([0a60d40](https://github.com/coveo/ui-kit/commits/0a60d40)), closes [#4450](https://github.com/coveo/ui-kit/issues/4450)
- feat(quantic): quantic user action component created (#4472) ([7add130](https://github.com/coveo/ui-kit/commits/7add130)), closes [#4472](https://github.com/coveo/ui-kit/issues/4472)
- feat(quantic): quantic user actions session component created (#4473) ([0882dbc](https://github.com/coveo/ui-kit/commits/0882dbc)), closes [#4473](https://github.com/coveo/ui-kit/issues/4473)

## 3.0.4

- test(quantic): added new apex class test to increase code coverage (#4464) ([b595d0d](https://github.com/coveo/ui-kit/commits/b595d0d)), closes [#4464](https://github.com/coveo/ui-kit/issues/4464)

## 3.0.1

- fix(quantic, searchbox): Issue with searchbox suggestions list flashing after selecting recent query ([6f75ad6](https://github.com/coveo/ui-kit/commits/6f75ad6)), closes [#4401](https://github.com/coveo/ui-kit/issues/4401)

## 3.0.0

- chore!: update node engine definition in all exported packages (#4330) ([d6d8a1a](https://github.com/coveo/ui-kit/commits/d6d8a1a)), closes [#4330](https://github.com/coveo/ui-kit/issues/4330)
- chore(headless, atomic, quantic)!: remove deprecated functions/properties (#4350) ([8de5406](https://github.com/coveo/ui-kit/commits/8de5406)), closes [#4350](https://github.com/coveo/ui-kit/issues/4350)
- chore(headless)!: remove deprecated product listing (#4347) ([df967ba](https://github.com/coveo/ui-kit/commits/df967ba)), closes [#4347](https://github.com/coveo/ui-kit/issues/4347)
- feat!: remove the organizationEndpoints configuration option (#4339) ([d3e1041](https://github.com/coveo/ui-kit/commits/d3e1041)), closes [#4339](https://github.com/coveo/ui-kit/issues/4339)
- feat(quantic)!: logic to handle opening smart snippet source inside salesforce added (#4323) ([7dca4f5](https://github.com/coveo/ui-kit/commits/7dca4f5)), closes [#4323](https://github.com/coveo/ui-kit/issues/4323)
- feat(quantic)!: Change names of DOM Events used, to add the 'quantic\_\_' prefix (#4383) ([86519d1](https://github.com/coveo/ui-kit/commits/86519d1)), closes [#4383](https://github.com/coveo/ui-kit/issues/4383)
- feat(quantic)!: initial value for the originLevel3 updated to be a valid value (#4312) ([48f332e](https://github.com/coveo/ui-kit/commits/48f332e)), closes [#4312](https://github.com/coveo/ui-kit/issues/4312)
- feat(quantic)!: property name of the Quantic Document Suggestions updated (#4334) ([65e58fd](https://github.com/coveo/ui-kit/commits/65e58fd)), closes [#4334](https://github.com/coveo/ui-kit/issues/4334)
- feat(quantic)!: rephrase feature removed from quantic generated component (#4411) ([799751a](https://github.com/coveo/ui-kit/commits/799751a)), closes [#4411](https://github.com/coveo/ui-kit/issues/4411)
- fix(quantic)!: deleted unnecessary properties, methods and labels (#4338) ([5dfc143](https://github.com/coveo/ui-kit/commits/5dfc143)), closes [#4338](https://github.com/coveo/ui-kit/issues/4338)
- fix(quantic)!: examples component moved under the examples folder (#4356) ([fb1a93c](https://github.com/coveo/ui-kit/commits/fb1a93c)), closes [#4356](https://github.com/coveo/ui-kit/issues/4356)
- fix(quantic)!: quantic result badge renamed to quantic result tag (#4414) ([a9bc33b](https://github.com/coveo/ui-kit/commits/a9bc33b)), closes [#4414](https://github.com/coveo/ui-kit/issues/4414)
- feat(atomic): user actions timeline component created (#4272) ([7c110bc](https://github.com/coveo/ui-kit/commits/7c110bc)), closes [#4272](https://github.com/coveo/ui-kit/issues/4272)
- feat(quantic): set analyticsMode: legacy on all Quantic Interfaces (#4385) ([cb20ded](https://github.com/coveo/ui-kit/commits/cb20ded)), closes [#4385](https://github.com/coveo/ui-kit/issues/4385)
- fix(quantic): Tooltip missing on long recent queries/suggestions in quantic searchbox (#4320) ([a88f947](https://github.com/coveo/ui-kit/commits/a88f947)), closes [#4320](https://github.com/coveo/ui-kit/issues/4320)
- fix(quantic): Dropdown alignment issue in quanticSort component (#4351) ([cd26983](https://github.com/coveo/ui-kit/commits/cd26983)), closes [#4351](https://github.com/coveo/ui-kit/issues/4351)
- fix(quantic): expandable searchbox not collapsing back to normal height after clearing (#4379) ([6892957](https://github.com/coveo/ui-kit/commits/6892957)), closes [#4379](https://github.com/coveo/ui-kit/issues/4379)
- fix(quantic): Standalone searchbox dropdown overlaps with integrated searchbox in HSP (#4359) ([4426e5e](https://github.com/coveo/ui-kit/commits/4426e5e)), closes [#4359](https://github.com/coveo/ui-kit/issues/4359)

### BREAKING CHANGE

- logic to handle opening smart snippet source inside salesforce added (#4323)
- Change names of DOM Events used, to add the 'quantic\_\_' prefix (#4383)
- deleted unnecessary properties, methods and labels (#4338)
- examples component moved under the examples folder (#4356)
- initial value for the originLevel3 updated to be a valid value (#4312)
- property name of the Quantic Document Suggestions updated (#4334)
- quantic result badge renamed to quantic result tag (#4414)
- remove deprecated functions/properties (#4350)
- remove deprecated product listing (#4347)
- remove the organizationEndpoints configuration option (#4339)
- rephrase feature removed from quantic generated component (#4411)
- update node engine definition in all exported packages (#4330)

## 2.57.0

### Features

- **headless:** Add locale to insight search ([#4302](https://github.com/coveo/ui-kit/issues/4302)) ([3bea5b6](https://github.com/coveo/ui-kit/commits/3bea5b6df981f514f158fc530ee2e4428421b3e6))

## 2.56.0

### Features

- **quantic:** Add option for rephrase buttons, remove citations numbers ([#4277](https://github.com/coveo/ui-kit/issues/4277)) ([e65b99f](https://github.com/coveo/ui-kit/commits/e65b99f2bf1b8f2fead1595942a439731dd3f623))
- **quantic:** added support for custom options in the quanticSort component ([#4101](https://github.com/coveo/ui-kit/issues/4101)) ([ecb5e24](https://github.com/coveo/ui-kit/commits/ecb5e2484b80822356dba24130e8058deb1413a6))

## 2.55.0

### Bug Fixes

- **quantic:** fix issue with persisting search box suggestion value on blur ([#4279](https://github.com/coveo/ui-kit/issues/4279)) ([c4e2c7c](https://github.com/coveo/ui-kit/commits/c4e2c7c6a4a36d67499f67a858ea2b9e233e1c5f))
- **quantic:** Issue with overflowing code markdown in generated answer ([#4263](https://github.com/coveo/ui-kit/issues/4263)) ([aab5a7f](https://github.com/coveo/ui-kit/commits/aab5a7f33524fc3526a83060a3b913eccf34ac69))
- **quantic:** styling issue fixed with quantic facet search component ([#4265](https://github.com/coveo/ui-kit/issues/4265)) ([b94476d](https://github.com/coveo/ui-kit/commits/b94476dd746c87ffd0e9340e66d1703fb7728e7a))

### Features

- **genqa:** filter citations that points to same document ([#4250](https://github.com/coveo/ui-kit/issues/4250)) ([7f04f73](https://github.com/coveo/ui-kit/commits/7f04f7349ad2f25a7100d7d537686a3a06a25188))

## 2.54.1

### Bug Fixes

- **ep:** do not send actionCause w/ breadcrumbResetAll ([#4207](https://github.com/coveo/ui-kit/issues/4207)) ([bcecc55](https://github.com/coveo/ui-kit/commits/bcecc552b433b5da3b9940bae96c725ea731df90))

## 2.54.0

### Bug Fixes

- **quantic:** styling of the search box input adjusted ([#4220](https://github.com/coveo/ui-kit/issues/4220)) ([6cf2171](https://github.com/coveo/ui-kit/commits/6cf2171525e062ccd18a97b3ad94d16e0cbcb8a2))

### Features

- **quantic:** quantic search box improvements ([#4120](https://github.com/coveo/ui-kit/issues/4120)) ([f2363fa](https://github.com/coveo/ui-kit/commits/f2363fa2beeb8abc444acd2fa8b210a970916c80))

## 2.53.0

### Features

- **quantic:** new feedback modal for RGA ([#4162](https://github.com/coveo/ui-kit/issues/4162)) ([ada849a](https://github.com/coveo/ui-kit/commits/ada849a8c75a2db44c7c80c1737a6f766d1b4836))

## 2.52.3

### Bug Fixes

- **SFINT-5598:** Always send contentFormat even with rephrase RGA ([#4134](https://github.com/coveo/ui-kit/issues/4134)) ([3890010](https://github.com/coveo/ui-kit/commits/389001005a577b9787bcdd46369909c77a13ec5f))

## 2.52.1

### Features

- **headless:** update rga and smart snippets feedback events ([#4105](https://github.com/coveo/ui-kit/issues/4105)) ([5b8eab2](https://github.com/coveo/ui-kit/commits/5b8eab22499d695a89c5633a365569e7f039b3d9))

## 2.51.0

### Features

- **quantic:** rich text formatting for quantic RGA ([#4015](https://github.com/coveo/ui-kit/issues/4015)) ([bb4f76a](https://github.com/coveo/ui-kit/commits/bb4f76aa2ee627e0315b7930e89a2f399d35e914))

## 2.50.9

### Bug Fixes

- **quantic:** fix unexpected back browser button behaviour with standalone search box ([#4077](https://github.com/coveo/ui-kit/issues/4077)) ([afa8303](https://github.com/coveo/ui-kit/commits/afa8303543ceeb4ee525c872449c5b2cbb6ab1ce))
- **quantic:** issue occurring with result title and quick view in salesforce service console addressed ([#4078](https://github.com/coveo/ui-kit/issues/4078)) ([71bc15b](https://github.com/coveo/ui-kit/commits/71bc15b9efebcfb5e56f53a27fb250513b28bade))

## 2.50.7

## 2.50.6

## 2.50.5

## 2.50.4

## 2.50.3

## 2.50.2

## 2.50.1

### Bug Fixes

- **headless:** generated-answer-state expanded should be false ([#3848](https://github.com/coveo/ui-kit/issues/3848)) ([8c22beb](https://github.com/coveo/ui-kit/commits/8c22beba0c6a4fabad5bddd0d47af16d52c58242))
- **quantic:** answer generation glitch ([#3843](https://github.com/coveo/ui-kit/issues/3843)) ([f6bebd6](https://github.com/coveo/ui-kit/commits/f6bebd6c134e5f3c688684d8108efda2fbd3c817))
- **quantic:** fixed issue with glitchy state caused by the standalone search box ([#3864](https://github.com/coveo/ui-kit/issues/3864)) ([8694f94](https://github.com/coveo/ui-kit/commits/8694f94206ad9d661b67a9bdc07a8728c1c3e959))
- **quantic:** fixed issue with reseting feedback state after new queries ([#3836](https://github.com/coveo/ui-kit/issues/3836)) ([707e6c9](https://github.com/coveo/ui-kit/commits/707e6c9baaa229d4f1479b54f723e23798523d4e))
- **quantic:** skipping temporarily failing smart snippets cypress tests ([#3870](https://github.com/coveo/ui-kit/issues/3870)) ([d94f9e0](https://github.com/coveo/ui-kit/commits/d94f9e0981e0d694c3bb3fe85693021913e04d5d))

## 2.50.0

### Features

- **headless:** adapting the analytics sent for the qna features to send the response id ([#3812](https://github.com/coveo/ui-kit/issues/3812)) ([3727e7a](https://github.com/coveo/ui-kit/commits/3727e7aff19b9838cdbe74356eae12cd4e77178c))

## 2.49.1

### Bug Fixes

- **headless:** qna answer type for rga updated to be valid with new analytics schema ([#3780](https://github.com/coveo/ui-kit/issues/3780)) ([9b5eb13](https://github.com/coveo/ui-kit/commits/9b5eb13e38a923b3e9b8c37fb7c2d8060406cd4e))

## 2.49.0

### Features

- **quantic:** Update the styling of the rephrase buttons ([#3750](https://github.com/coveo/ui-kit/issues/3750)) ([d5d114e](https://github.com/coveo/ui-kit/commits/d5d114ec7fcef7909e8212e88ccbccb66092ec1a))

## 2.48.0

### Features

- **headless:** case assist analytics migrated to the event protocol ([#3742](https://github.com/coveo/ui-kit/issues/3742)) ([dd22a28](https://github.com/coveo/ui-kit/commits/dd22a282844e1de2a7787c29c92ad8c80663f8a7))

## 2.47.1

### Bug Fixes

- **quantic:** avoid pushing to recent results when use case is not search ([#3731](https://github.com/coveo/ui-kit/issues/3731)) ([5166de0](https://github.com/coveo/ui-kit/commits/5166de06911ce737f191cce1c34ff6e38d2cef57))

## 2.47.0

### Features

- **quantic:** disclaimer message for rga ([#3739](https://github.com/coveo/ui-kit/issues/3739)) ([a085429](https://github.com/coveo/ui-kit/commits/a0854298b7e78dec6e4a301f3912e3d00c5a8e05))

## 2.46.11

### Bug Fixes

- **quantic:** SmartSnippet to open in a new tab ([#3721](https://github.com/coveo/ui-kit/issues/3721)) ([1d4958a](https://github.com/coveo/ui-kit/commits/1d4958a8850175f6e849137789d8c32ef38f4438))

## 2.46.10

## 2.46.4

### Features

- **quantic|atomic:** update genQA answer section title ([#3674](https://github.com/coveo/ui-kit/issues/3674)) ([1aaeb08](https://github.com/coveo/ui-kit/commits/1aaeb08802fd71ad9bdc98c213c830f676088adb))

## 2.46.1

## 2.46.0

### Features

- **quantic:** logic to open links in salesforce refactored ([#3636](https://github.com/coveo/ui-kit/issues/3636)) ([d968b19](https://github.com/coveo/ui-kit/commits/d968b19dfb3d1869e43e08ebcff3d24b7df1d146))

## 2.45.1

## 2.45.0

### Bug Fixes

- **quantic:** adding support to opening case comments in Salesforce sub tabs ([#3626](https://github.com/coveo/ui-kit/issues/3626)) ([ec0c2dc](https://github.com/coveo/ui-kit/commits/ec0c2dc261017fecb1bfd7c219bf122448ab061f))
- **Quantic:** Should not return placeholder instead of field value ([#3615](https://github.com/coveo/ui-kit/issues/3615)) ([ec47b16](https://github.com/coveo/ui-kit/commits/ec47b16dc7b2c74fbc2cc38be99f5d1e3f302384))

### Features

- **quantic:** recommendations controller APEX class created ([#3611](https://github.com/coveo/ui-kit/issues/3611)) ([cd03248](https://github.com/coveo/ui-kit/commits/cd03248ba6dec9869be5d9cf440833dcde49a202))
- **quantic:** styling rules updated to support salesforce community builder customization ([#3603](https://github.com/coveo/ui-kit/issues/3603)) ([25002cd](https://github.com/coveo/ui-kit/commits/25002cda865b3492a6a531a43997bc1426540e8a))

## 2.44.3

### Bug Fixes

- **quantic:** fixed issue with timeframe facet not communicating properly with the refine toggle ([#3588](https://github.com/coveo/ui-kit/issues/3588)) ([4856465](https://github.com/coveo/ui-kit/commits/4856465e87371d871696890c96827570b163fdbb))

## 2.44.2

## 2.44.1

### Bug Fixes

- **deps:** update all dependencies j:kit-282 ([#3576](https://github.com/coveo/ui-kit/issues/3576)) ([4887772](https://github.com/coveo/ui-kit/commits/48877723d6f8c5e5446a48296326519f009ae850))
- **quantic:** minor styling issue fixed with rephrase buttons of the generated answer component ([#3587](https://github.com/coveo/ui-kit/issues/3587)) ([0ea8fbd](https://github.com/coveo/ui-kit/commits/0ea8fbd16741cec54aca2c2f0a45cbe1bd9021f2))

## 2.44.0

### Bug Fixes

- **quantic:** Fix an issue with the results not re-rendering between queries ([#3562](https://github.com/coveo/ui-kit/issues/3562)) ([4a70334](https://github.com/coveo/ui-kit/commits/4a70334c03b7e58dc33a36d128ca64c47736befa))
- **quantic:** improved the Quantic Printable URI to support opening links inside salesforce ([#3579](https://github.com/coveo/ui-kit/issues/3579)) ([37e6b96](https://github.com/coveo/ui-kit/commits/37e6b962ba709dc3e7be216ea9370679683d4f95))
- **quantic:** Pressing ENTER key while targeting the clear icon submits search request in standalone searchbox ([#3537](https://github.com/coveo/ui-kit/issues/3537)) ([a8fd585](https://github.com/coveo/ui-kit/commits/a8fd5855cc745711fe5e4d0d4611e08948a4f7be))

### Features

- **quantic:** added support to entering line breaks in expandable search box ([#3569](https://github.com/coveo/ui-kit/issues/3569)) ([60ccf6e](https://github.com/coveo/ui-kit/commits/60ccf6e12fe0540bc8c3fd1a00ecdb9e1e7b4f49))

## 2.43.4

### Bug Fixes

- **deps:** update all dependencies j:kit-282 ([#3535](https://github.com/coveo/ui-kit/issues/3535)) ([8cbc113](https://github.com/coveo/ui-kit/commits/8cbc113c323134c73ec9643260ee4580289e891b))
- **quantic:** fixed couple issues with generated answer and the expandable search box components ([#3549](https://github.com/coveo/ui-kit/issues/3549)) ([445bb5c](https://github.com/coveo/ui-kit/commits/445bb5c0409e9bac009c68ee052d950c3bfa12ab))
- **quantic:** fixed issue with the Quantic Search Box Input ([#3548](https://github.com/coveo/ui-kit/issues/3548)) ([327a31f](https://github.com/coveo/ui-kit/commits/327a31f9bccfe6e9bcd4702138a49a1cb05c9110))

## 2.43.3

### Bug Fixes

- **quantic:** adjust citation tooltip width in specific situations inside Salesforce ([#3538](https://github.com/coveo/ui-kit/issues/3538)) ([5f6ffa0](https://github.com/coveo/ui-kit/commits/5f6ffa089ba0537a4484c927269aebfed93354db))
- **quantic:** fixed issue of copy to clipboard button not being displayed ([#3542](https://github.com/coveo/ui-kit/issues/3542)) ([27bed45](https://github.com/coveo/ui-kit/commits/27bed45a003273f67630b460e941935f951c0fc8))

## 2.43.2

### Bug Fixes

- **deps:** update all dependencies j:kit-282 ([#3522](https://github.com/coveo/ui-kit/issues/3522)) ([59c3ac7](https://github.com/coveo/ui-kit/commits/59c3ac76c8a5c4d61cb2fa7cfc90fd2b901b0535))

## 2.43.1

### Bug Fixes

- **quantic:** fix genQA copy-to-clipboard e2e ([#3511](https://github.com/coveo/ui-kit/issues/3511)) ([bfbe402](https://github.com/coveo/ui-kit/commits/bfbe402aa3c646db7fd10def17ef5b3dd2269f73))

## 2.43.0

### Bug Fixes

- **deps:** update stencil j:kit-282 ([#3492](https://github.com/coveo/ui-kit/issues/3492)) ([83dfb8d](https://github.com/coveo/ui-kit/commits/83dfb8dbbd89524a694bcd39ce807143a073ac2c))

### Features

- **rga:** hide copy to clipboard button when Clipboard API is not defined ([#3499](https://github.com/coveo/ui-kit/issues/3499)) ([6672909](https://github.com/coveo/ui-kit/commits/66729095b6dcf54c3b3bcc82c6ab1e5142991712))

## 2.42.1

## 2.42.0

### Bug Fixes

- **quantic:** color styling issue fixed with the citations inside salesforce ([#3466](https://github.com/coveo/ui-kit/issues/3466)) ([b653a47](https://github.com/coveo/ui-kit/commits/b653a4758a92c5e126bde0f8e36c38e3b7f1dff9))

### Features

- **quantic:** added feature to support opening citation sources inside Salesforce ([#3456](https://github.com/coveo/ui-kit/issues/3456)) ([a56b074](https://github.com/coveo/ui-kit/commits/a56b0748746de99d0c2e8f84410eeb0604077de3))
- **quantic:** added relevant generative answering (rga) example in the quantic examples org ([#3452](https://github.com/coveo/ui-kit/issues/3452)) ([b16990e](https://github.com/coveo/ui-kit/commits/b16990e55ac07b1b1846bd133b76d5338874cb24))
- **quantic:** new public property fieldsToIncludeInCitations added to the QuanticGeneratedAnswer component ([#3467](https://github.com/coveo/ui-kit/issues/3467)) ([f80d3b4](https://github.com/coveo/ui-kit/commits/f80d3b44126d557d48fe0a9640638e03c6239b43))

## 2.41.0

### Bug Fixes

- **quantic:** Fix few issues related to overflow in mobile view ([#3454](https://github.com/coveo/ui-kit/issues/3454)) ([268edb9](https://github.com/coveo/ui-kit/commits/268edb9ce08d1bfc63251a6c08a2e4ac43265843))
- **quantic:** Fix issue where tooltip is displayed under elements above the generated answer component ([#3455](https://github.com/coveo/ui-kit/issues/3455)) ([8d747a0](https://github.com/coveo/ui-kit/commits/8d747a06ed3e05399d01d366b6289780b5e02898))
- **quantic:** issue fixed with negative generated answer feedback modal ([#3433](https://github.com/coveo/ui-kit/issues/3433)) ([eb20591](https://github.com/coveo/ui-kit/commits/eb2059190308ff1ad4bb8e4e2447a406f322e21a))

### Features

- **quantic:** Better handling of Salesforce Result links ([#3427](https://github.com/coveo/ui-kit/issues/3427)) ([020f87e](https://github.com/coveo/ui-kit/commits/020f87ea1fead4cea6ad87dbf63441fbbe118774))

## 2.40.0

### Bug Fixes

- **genai:** dispatch like and dislike properly ([#3393](https://github.com/coveo/ui-kit/issues/3393)) ([43ca99a](https://github.com/coveo/ui-kit/commits/43ca99a3be81fd2948d6eb457419d978255cd72f))
- **quantic:** added needed salesforce fields to default fields to include ([#3413](https://github.com/coveo/ui-kit/issues/3413)) ([047e780](https://github.com/coveo/ui-kit/commits/047e780c1d3a27f83308b587774afa92c4dd2243))
- **quantic:** fix citation pop over glitch ([#3394](https://github.com/coveo/ui-kit/issues/3394)) ([521f4d4](https://github.com/coveo/ui-kit/commits/521f4d42679e772dcf97b821a013f33b318bd300))
- **quantic:** fix clear button outline styling of expandable search box ([#3421](https://github.com/coveo/ui-kit/issues/3421)) ([0cf0481](https://github.com/coveo/ui-kit/commits/0cf048122759a2cf44fc3a43882be9a5eef16267))
- **quantic:** fix issue with expandable searchbox hiding tabs ([#3404](https://github.com/coveo/ui-kit/issues/3404)) ([8ab8716](https://github.com/coveo/ui-kit/commits/8ab87167f2fd0328ad13f0321ccc0876747d7cd1))
- **quantic:** make sure the rephrase buttons in rga are right aligned ([#3402](https://github.com/coveo/ui-kit/issues/3402)) ([5549745](https://github.com/coveo/ui-kit/commits/554974531a51a8ebb8ea614078ea20be04c94f2f))
- **RGA:** no longer showing citation popover on small screens ([#3398](https://github.com/coveo/ui-kit/issues/3398)) ([4b170f6](https://github.com/coveo/ui-kit/commits/4b170f6949812a8218fef0deae115597728bc421))

### Features

- **doc:** generate documentation for generated answer in headless, atomic and quantic ([#3397](https://github.com/coveo/ui-kit/issues/3397)) ([c5df083](https://github.com/coveo/ui-kit/commits/c5df0835dde13ea54376a04ba4945427ac7155e9))
- **quantic:** make quantic citations use the headless interactive citation controller ([#3412](https://github.com/coveo/ui-kit/issues/3412)) ([0438978](https://github.com/coveo/ui-kit/commits/0438978f3b8e85da793f5da51780a85bcec2d7d4))
- **quantic:** quantic tooltip made responsive ([#3428](https://github.com/coveo/ui-kit/issues/3428)) ([633784d](https://github.com/coveo/ui-kit/commits/633784d19da510499c9f8fffe17ea9d4a65009a6))

## 2.39.1

### Bug Fixes

- **quantic:** fixed issue with pasting query in search box ([#3375](https://github.com/coveo/ui-kit/issues/3375)) ([1ef3674](https://github.com/coveo/ui-kit/commits/1ef36747a5804f4b31cbad95edacea2b6d9b526e))
- **quantic:** minor issues fixed in the Quantic Generated answer component ([#3391](https://github.com/coveo/ui-kit/issues/3391)) ([902d3e8](https://github.com/coveo/ui-kit/commits/902d3e8e9d174134a86d78e4df0c69fb31d66ab7))

### Features

- **quantic:** improved accessibility of the Quantic Generated Answer component ([#3372](https://github.com/coveo/ui-kit/issues/3372)) ([c9e418d](https://github.com/coveo/ui-kit/commits/c9e418de84dafda467acc7ec8f71c0f54d54d0f4))

## 2.38.0

### Bug Fixes

- **deps:** update all dependencies j:kit-282 ([#3366](https://github.com/coveo/ui-kit/issues/3366)) ([da241a8](https://github.com/coveo/ui-kit/commits/da241a81d2747c57968caf6da55778fe8db9e6d5))

### Features

- **quantic:** added the ability to have text highlighting in a quantic search interface ([#3361](https://github.com/coveo/ui-kit/issues/3361)) ([24f7bd6](https://github.com/coveo/ui-kit/commits/24f7bd6437126cd14556dc499e19e6bca0b8e67e))
- **quantic:** citations details feature added when hovering over a citation ([#3356](https://github.com/coveo/ui-kit/issues/3356)) ([f8b807f](https://github.com/coveo/ui-kit/commits/f8b807f8cf616bff07edd5530abdd80e38ef742f))
- **quantic:** refactored QuanticResultAction to make it use the QuanticTooltip component ([#3359](https://github.com/coveo/ui-kit/issues/3359)) ([9221f84](https://github.com/coveo/ui-kit/commits/9221f84316b8dfd060e4285950241fc57ba2e7ac))

## 2.37.3

### Bug Fixes

- **deps:** update all dependencies j:kit-282 ([#3347](https://github.com/coveo/ui-kit/issues/3347)) ([047b2a8](https://github.com/coveo/ui-kit/commits/047b2a8e8d82445c1fb800c5ac19428223cf4e56))

### Features

- double publish the NPM packages into GitHub packages for use by internal repositories also using the [@coveo](https://github.com/coveo) scope ([#3251](https://github.com/coveo/ui-kit/issues/3251)) ([4d413e6](https://github.com/coveo/ui-kit/commits/4d413e6bb27065b6667f4705db17b21d6112128b))
- **quantic:** added support for the reformulate feature for rga in quantic ([#3333](https://github.com/coveo/ui-kit/issues/3333)) ([0236019](https://github.com/coveo/ui-kit/commits/02360194a75e3726a944da1c45529885b6626c94))
- **quantic:** copy to clipboard button added to quantic rga ([#3341](https://github.com/coveo/ui-kit/issues/3341)) ([a524fe2](https://github.com/coveo/ui-kit/commits/a524fe2a5e5ec0eb9da3111244c91787bbb64fb8))

## 2.36.0

### Features

- **quantic:** toggle button to show and hide generated answer added ([#3286](https://github.com/coveo/ui-kit/issues/3286)) ([d82f5ab](https://github.com/coveo/ui-kit/commits/d82f5ab4cadd038b87d43c999fd19953fb3cadec))

## 2.35.0

### Bug Fixes

- **headless:** prioritize root result when filtering out duplicates in folded collection ([#3265](https://github.com/coveo/ui-kit/issues/3265)) ([0ae8c4b](https://github.com/coveo/ui-kit/commits/0ae8c4b9f6852ae878d47ec63355086f765abd7f))
- **quantic:** fixed case classification cypress test ([#3289](https://github.com/coveo/ui-kit/issues/3289)) ([76b9590](https://github.com/coveo/ui-kit/commits/76b9590865ac6975d3e23e7b43707808fa0e9462))

### Features

- **quantic:** feedback modal feature added to the quantic generated answer ([#3280](https://github.com/coveo/ui-kit/issues/3280)) ([b6c78d8](https://github.com/coveo/ui-kit/commits/b6c78d892379523ad1bf9ee2ed09d1d35f625d12))

## 2.34.0

### Features

- **quantic:** new quantic notifications component created ([#3223](https://github.com/coveo/ui-kit/issues/3223)) ([4f89c9e](https://github.com/coveo/ui-kit/commits/4f89c9e79cabe6401416d0ebc7ffc19eee44e48a))

## 2.33.1

## 2.33.0

### Bug Fixes

- **quantic:** issue related to a race condition fixed when opening/closing a quantic interface ([#3212](https://github.com/coveo/ui-kit/issues/3212)) ([1fb22bf](https://github.com/coveo/ui-kit/commits/1fb22bf53522e5719e75f3d5a2b56570ac065f21))
- **quantic:** slot added to the Quantic No Results component ([#3211](https://github.com/coveo/ui-kit/issues/3211)) ([78708c4](https://github.com/coveo/ui-kit/commits/78708c40ac559a709b62aa90aafdadb2b5fbf54d))
- **quantic:** spacing on expandable searchbox ([#3206](https://github.com/coveo/ui-kit/issues/3206)) ([b60a594](https://github.com/coveo/ui-kit/commits/b60a594811315d8e392c86b0f6a9535d77c1fea8))

### Features

- **quantic:** query pipeline trigger logic added to Quantic Did You Mean component ([#3210](https://github.com/coveo/ui-kit/issues/3210)) ([3236f23](https://github.com/coveo/ui-kit/commits/3236f233b51e9b4966a0cc725ce044c8a63b3fd9))

## 2.32.1

## 2.32.0

### Features

- **headless-react:** add headless react util defineSearchEngine ([#3107](https://github.com/coveo/ui-kit/issues/3107)) ([1d63e43](https://github.com/coveo/ui-kit/commits/1d63e431c427de9022238216cc5128b237b836b4))

## 2.31.1

### Features

- **quantic:** Added the expandable textArea searchbox in Quantic ([#3144](https://github.com/coveo/ui-kit/issues/3144)) ([b22fcd6](https://github.com/coveo/ui-kit/commits/b22fcd60aa21a2471b1140b8d0ab1b9ccb40636a))

## 2.30.4

### Bug Fixes

- **headless:** bump coveo.analytics to fix click tracking issue on ios safari ([#3141](https://github.com/coveo/ui-kit/issues/3141)) ([402473f](https://github.com/coveo/ui-kit/commits/402473fe67709e70f27c1edfd92fa8e7227e07e7))
- **quantic:** Added tooltips for quantic feedback component ([#3133](https://github.com/coveo/ui-kit/issues/3133)) ([3e74e77](https://github.com/coveo/ui-kit/commits/3e74e774123947622cda4483c098600f95025620))
- **quantic:** Fixed the misalignment of 1px in citations titles ([#3131](https://github.com/coveo/ui-kit/issues/3131)) ([fec8cbf](https://github.com/coveo/ui-kit/commits/fec8cbfe76f985269d96e9daf1dfd8c0f9613089))

## 2.30.1

### Bug Fixes

- **quantic:** js doc comment of the new quantic generated answer component fixed ([#3106](https://github.com/coveo/ui-kit/issues/3106)) ([38e1735](https://github.com/coveo/ui-kit/commits/38e1735f028f694fd921d142306c333e378d3342))

### Features

- **quantic:** retry prompt added to the quantic generated answer component ([#3095](https://github.com/coveo/ui-kit/issues/3095)) ([545aa53](https://github.com/coveo/ui-kit/commits/545aa533f51f80fa4425a43b9a754c8273848d1e))

## 2.29.0

### Bug Fixes

- **headless:** make the generated answer interface extend from the controller interface ([#3085](https://github.com/coveo/ui-kit/issues/3085)) ([62b6709](https://github.com/coveo/ui-kit/commits/62b6709f8d363886883f26a7aa7d0b6c748437db))
- **quantic:** Fix some styling issues for the source citations component ([#3087](https://github.com/coveo/ui-kit/issues/3087)) ([5756285](https://github.com/coveo/ui-kit/commits/575628522c4eaac4c61dc84b36841338dd7728a5))

### Features

- **quantic:** Replace quanticResultLabel by quanticColoredResultBadge in ExampleInsightPanel ([#3092](https://github.com/coveo/ui-kit/issues/3092)) ([a9ac7b3](https://github.com/coveo/ui-kit/commits/a9ac7b36450504886ae57b3619fc33e94ecbbd13))

## 2.28.0

### Features

- **quantic:** GEN AI source citations component created for quantic ([#3063](https://github.com/coveo/ui-kit/issues/3063)) ([399dca8](https://github.com/coveo/ui-kit/commits/399dca8c347b854e502e7a3531246e9fc1b46737))
- **quantic:** origin context added to analytics of the recommendations components ([#3041](https://github.com/coveo/ui-kit/issues/3041)) ([f50febd](https://github.com/coveo/ui-kit/commits/f50febd894f320116ff9a7ea0874455dcb296301))
- **quantic:** quantic generated answer component created ([#3068](https://github.com/coveo/ui-kit/issues/3068)) ([8aa4c5e](https://github.com/coveo/ui-kit/commits/8aa4c5e22418078e3b931a882861af0cdec0370a))

## 2.27.2

### Bug Fixes

- **quantic:** fixed condition to display the no more child results message ([#3059](https://github.com/coveo/ui-kit/issues/3059)) ([9f27c95](https://github.com/coveo/ui-kit/commits/9f27c959c18909d36b98d717ac88f19b983431af))

## 2.27.1

### Bug Fixes

- **quantic:** optimized the time needed to perform a quick view open operation ([#3016](https://github.com/coveo/ui-kit/issues/3016)) ([547c049](https://github.com/coveo/ui-kit/commits/547c049f00376bc3186dc190ace6361fe933e86b))

## 2.27.0

### Features

- **quantic:** Added disableDynamicNavigation in quanticRefineToggle and quanticRefineModalContent components ([#3000](https://github.com/coveo/ui-kit/issues/3000)) ([22fa83f](https://github.com/coveo/ui-kit/commits/22fa83fe97572fde7c45d7329bbfea57454aface))
- **quantic:** aria-live logic added to insight, folding and recommendations components ([#3009](https://github.com/coveo/ui-kit/issues/3009)) ([ad5b28c](https://github.com/coveo/ui-kit/commits/ad5b28cff11aa4dacd498eae4f2e8d73375eae39))
- **quantic:** quantic viewed by customer badge component created ([#3010](https://github.com/coveo/ui-kit/issues/3010)) ([b56df57](https://github.com/coveo/ui-kit/commits/b56df5768c93e8c71ba3856499165b0c9631eb4a))
- **quantic:** support carousel display in the quantic recommendation list component ([#2992](https://github.com/coveo/ui-kit/issues/2992)) ([635c56e](https://github.com/coveo/ui-kit/commits/635c56edb70d71ed031ad3446e884788e46aa9fa))

## 2.26.4

### Bug Fixes

- **quantic:** Changed the quantic_OpensInSalesforceSubTab to something more generic ([#3005](https://github.com/coveo/ui-kit/issues/3005)) ([a1e4492](https://github.com/coveo/ui-kit/commits/a1e4492354b4228af86c69dd8351b8ae8d4a8ea6))

## 2.26.3

## 2.26.2

### Bug Fixes

- **SFINT-5094:** Attempt to fix the quantic package release ([#3006](https://github.com/coveo/ui-kit/issues/3006)) ([a317e7f](https://github.com/coveo/ui-kit/commits/a317e7f645f8ca4ba9fdd2aa7a465a2493dde6fe))

## 2.26.1

## 2.26.0

### Bug Fixes

- **quantic:** missing documentation for the slot "children" added ([#2977](https://github.com/coveo/ui-kit/issues/2977)) ([1bbd557](https://github.com/coveo/ui-kit/commits/1bbd55786b8d226afa8c62e3967cad5673c8375e))

### Features

- **quantic:** Added check for collection children in quanticResultChildren component ([#2959](https://github.com/coveo/ui-kit/issues/2959)) ([ed59162](https://github.com/coveo/ui-kit/commits/ed59162e984c3d1a129a3a656c4812a0fb6b659a))
- **quantic:** Added FTs for insight use case in the folded result list ([#2963](https://github.com/coveo/ui-kit/issues/2963)) ([3a2c290](https://github.com/coveo/ui-kit/commits/3a2c290e651691207f795329c146bcf4740ef681))
- **quantic:** quantic recommendation interface component created ([#2986](https://github.com/coveo/ui-kit/issues/2986)) ([1c85c60](https://github.com/coveo/ui-kit/commits/1c85c600bec241125f9f91d7ca25b545a706cb67))

## 2.25.0

### Features

- **quantic:** new property fetchOnInit added to the Quantic Case Classification ([#2953](https://github.com/coveo/ui-kit/issues/2953)) ([7caf7d2](https://github.com/coveo/ui-kit/commits/7caf7d26942c847aadc5649d4d47d3ed1d85f501))

## 2.24.3

### Bug Fixes

- **quantic:** styling bug fixed in firefox ([#2931](https://github.com/coveo/ui-kit/issues/2931)) ([a690eff](https://github.com/coveo/ui-kit/commits/a690efff325da87f7a8a31e36b843088a6657007))

### Features

- **quantic:** hide when empty property added to the quantic recent results and recent queries components ([#2927](https://github.com/coveo/ui-kit/issues/2927)) ([22ab4e6](https://github.com/coveo/ui-kit/commits/22ab4e65155b3dcf1cf019444e38d6f96814cd73))
- **quantic:** logic added to properly handle the initialization errors in the Quantic components ([#2879](https://github.com/coveo/ui-kit/issues/2879)) ([63697ac](https://github.com/coveo/ui-kit/commits/63697ac5904a4f4fdfc441268a5a7074fbaa6ee7))
- **quantic:** Modified quantic exampleInsightPanel to support the folding feature for result list ([#2936](https://github.com/coveo/ui-kit/issues/2936)) ([5803711](https://github.com/coveo/ui-kit/commits/580371146d3900d48b91442fc34066df17325011))

## 2.23.2

### Bug Fixes

- **quantic:** properly encoding the uri in the quantic standalone search box ([#2903](https://github.com/coveo/ui-kit/issues/2903)) ([640a828](https://github.com/coveo/ui-kit/commits/640a8288c765564a15f675c5f37fb4fba94a1823))
- **quantic:** fixed bug with the target property of the quantic result link ([#2907](https://github.com/coveo/ui-kit/issues/2907)) ([232f88f](https://github.com/coveo/ui-kit/commits/232f88fb873e548af86cffc1ca277a7de3e35ae0))

# Change Log

All notable changes to this project will be documented in this file.
See [Conventional Commits](https://conventionalcommits.org) for commit guidelines.

# [2.23.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.22.8...@coveo/quantic@2.23.0) (2023-05-17)

### Bug Fixes

- **headless:** serialize and deserialize endInclusive parameters for range facets (numeric, dates) ([#2883](https://github.com/coveo/ui-kit/issues/2883)) ([ff411f0](https://github.com/coveo/ui-kit/commit/ff411f01157f32e68e62fa1a6a38e6f686cb900c))
- **quantic:** padding of the feedback options adjusted in the quantic smart snippet component ([#2894](https://github.com/coveo/ui-kit/issues/2894)) ([6187a59](https://github.com/coveo/ui-kit/commit/6187a5992f5ce8313d7af4e69d9ea718b377111f))

### Features

- **quantic:** expose the fetchClassificationOnChange & fetchDocumentSuggestionOnChange properties ([#2859](https://github.com/coveo/ui-kit/issues/2859)) ([388aba4](https://github.com/coveo/ui-kit/commit/388aba4da36361ec4699e4287a47ccd47f49a579))

## [2.22.8](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.22.7...@coveo/quantic@2.22.8) (2023-05-11)

**Note:** Version bump only for package @coveo/quantic

## [2.22.7](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.22.6...@coveo/quantic@2.22.7) (2023-05-11)

**Note:** Version bump only for package @coveo/quantic

## [2.22.6](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.22.5...@coveo/quantic@2.22.6) (2023-05-09)

**Note:** Version bump only for package @coveo/quantic

## [2.22.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.22.4...@coveo/quantic@2.22.5) (2023-05-08)

**Note:** Version bump only for package @coveo/quantic

## [2.22.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.22.3...@coveo/quantic@2.22.4) (2023-05-05)

**Note:** Version bump only for package @coveo/quantic

## [2.22.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.22.2...@coveo/quantic@2.22.3) (2023-05-04)

**Note:** Version bump only for package @coveo/quantic

## [2.22.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.22.1...@coveo/quantic@2.22.2) (2023-05-04)

### Bug Fixes

- **SFINT-4968:** fix the InsightTokenProvider ([#2857](https://github.com/coveo/ui-kit/issues/2857)) ([bba8263](https://github.com/coveo/ui-kit/commit/bba8263cbd90176a0b739d2cf462c9df9ab8d179))

## [2.22.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.22.0...@coveo/quantic@2.22.1) (2023-05-01)

**Note:** Version bump only for package @coveo/quantic

# [2.22.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.21.7...@coveo/quantic@2.22.0) (2023-04-27)

### Features

- **smart snippet:** add headless smart snippet support for insight engine ([#2836](https://github.com/coveo/ui-kit/issues/2836)) ([95257b0](https://github.com/coveo/ui-kit/commit/95257b068cceec85ce03855af83a393aeda4350d))

## [2.21.7](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.21.6...@coveo/quantic@2.21.7) (2023-04-27)

**Note:** Version bump only for package @coveo/quantic

## [2.21.6](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.21.5...@coveo/quantic@2.21.6) (2023-04-27)

**Note:** Version bump only for package @coveo/quantic

## [2.21.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.21.4...@coveo/quantic@2.21.5) (2023-04-26)

**Note:** Version bump only for package @coveo/quantic

## [2.21.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.21.3...@coveo/quantic@2.21.4) (2023-04-25)

**Note:** Version bump only for package @coveo/quantic

## [2.21.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.21.2...@coveo/quantic@2.21.3) (2023-04-24)

**Note:** Version bump only for package @coveo/quantic

## [2.21.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.21.1...@coveo/quantic@2.21.2) (2023-04-18)

**Note:** Version bump only for package @coveo/quantic

## [2.21.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.21.0...@coveo/quantic@2.21.1) (2023-04-14)

### Bug Fixes

- **quantic:** condition that detects if more child results are available in collection fixed ([#2818](https://github.com/coveo/ui-kit/issues/2818)) ([7e2d1a4](https://github.com/coveo/ui-kit/commit/7e2d1a47c35212966d31b7e9d74c3a1df37d293d))
- **quantic:** transforming the numberOfFoldedResults property to a numeric value ([#2816](https://github.com/coveo/ui-kit/issues/2816)) ([982958c](https://github.com/coveo/ui-kit/commit/982958c1bd1b76eef0e3523f566e918b584b1359))

# [2.21.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.20.3...@coveo/quantic@2.21.0) (2023-04-13)

### Features

- **quantic:** Creation of a quanticQuickviewContent component ([#2797](https://github.com/coveo/ui-kit/issues/2797)) ([932e110](https://github.com/coveo/ui-kit/commit/932e110b369516be147f7b37ea978efd9834ecc0))
- **quantic:** modified quanticResultLink to support salesforceResult in salesforce console Tab ([#2804](https://github.com/coveo/ui-kit/issues/2804)) ([bac4c98](https://github.com/coveo/ui-kit/commit/bac4c9893e4cbb1bfcd978bfbfb9d736cd903340))

## [2.20.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.20.2...@coveo/quantic@2.20.3) (2023-04-12)

**Note:** Version bump only for package @coveo/quantic

## [2.20.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.20.1...@coveo/quantic@2.20.2) (2023-04-12)

**Note:** Version bump only for package @coveo/quantic

## [2.20.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.20.0...@coveo/quantic@2.20.1) (2023-04-11)

### Bug Fixes

- **quantic:** missing french translations of the labels used in the quantic recent queries ([#2801](https://github.com/coveo/ui-kit/issues/2801)) ([71c783e](https://github.com/coveo/ui-kit/commit/71c783e9d989573f40959ff0aeb93b5c5afdab5c))

# [2.20.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.19.0...@coveo/quantic@2.20.0) (2023-04-06)

### Features

- **SFINT-4880:** Added default searchhub as an example ([#2811](https://github.com/coveo/ui-kit/issues/2811)) ([4df9182](https://github.com/coveo/ui-kit/commit/4df918204f512287c86bf1de378c2a3d97c7ef25))

# [2.19.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.18.0...@coveo/quantic@2.19.0) (2023-04-03)

### Features

- **quantic:** quantic folded result list created ([#2786](https://github.com/coveo/ui-kit/issues/2786)) ([907fc96](https://github.com/coveo/ui-kit/commit/907fc9610938a67b008a3b2b20721021323955d3))

# [2.18.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.17.4...@coveo/quantic@2.18.0) (2023-04-03)

### Bug Fixes

- **quantic:** fixed a problem when deselecting breadcrumb values ([#2796](https://github.com/coveo/ui-kit/issues/2796)) ([758f2f0](https://github.com/coveo/ui-kit/commit/758f2f0f0f5a1d6dbf94c279563c04d999cc699a))
- **quantic:** fixed a problem with the quantic tab bar component when there is no active tab ([#2793](https://github.com/coveo/ui-kit/issues/2793)) ([5c99e47](https://github.com/coveo/ui-kit/commit/5c99e470b90acaa269d2e65f1f6871a48fa62c4b))

### Features

- **quantic:** quantic result children component created ([#2775](https://github.com/coveo/ui-kit/issues/2775)) ([ef11c93](https://github.com/coveo/ui-kit/commit/ef11c934a46c0bdc3ff69eec537c75a9a2889154))

## [2.17.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.17.3...@coveo/quantic@2.17.4) (2023-03-22)

**Note:** Version bump only for package @coveo/quantic

## [2.17.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.17.2...@coveo/quantic@2.17.3) (2023-03-22)

**Note:** Version bump only for package @coveo/quantic

## [2.17.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.17.1...@coveo/quantic@2.17.2) (2023-03-20)

### Bug Fixes

- **quantic:** invalid inline links disabled in the smart snippet answer ([#2766](https://github.com/coveo/ui-kit/issues/2766)) ([bc06fc7](https://github.com/coveo/ui-kit/commit/bc06fc77bdc7f68ae87218697831f5e6120a3ad5))

## [2.17.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.17.0...@coveo/quantic@2.17.1) (2023-03-20)

**Note:** Version bump only for package @coveo/quantic

# [2.17.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.16.0...@coveo/quantic@2.17.0) (2023-03-17)

### Bug Fixes

- **quantic:** fixed the sizing of the smartSnippet headings to match suggestions ([#2772](https://github.com/coveo/ui-kit/issues/2772)) ([be699f7](https://github.com/coveo/ui-kit/commit/be699f7523adb578cfc60601b32c57139a252334))

### Features

- **quantic:** add support for custom facet value captions ([#2769](https://github.com/coveo/ui-kit/issues/2769)) ([6d42a8c](https://github.com/coveo/ui-kit/commit/6d42a8cf3eb49356ac3cb052b5ea170185353f03))
- **quantic:** Exposed the headless recommendations scripts in coveoHeadless static resources ([#2780](https://github.com/coveo/ui-kit/issues/2780)) ([8b5ec7c](https://github.com/coveo/ui-kit/commit/8b5ec7c162a907b9ce30c69fef565365b973b82a))

# [2.16.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.15.3...@coveo/quantic@2.16.0) (2023-03-15)

### Bug Fixes

- **quantic:** Fixed few issues related to smartSnippetFeedback component ([#2774](https://github.com/coveo/ui-kit/issues/2774)) ([ba3d538](https://github.com/coveo/ui-kit/commit/ba3d53864a0123f5692d6404143d620a5cf6ba36))

### Features

- **Quantic:** added smartSnippet and smartSnippetSuggestions components to exampleS… ([#2770](https://github.com/coveo/ui-kit/issues/2770)) ([183a243](https://github.com/coveo/ui-kit/commit/183a2431d1883a7aacc6a0f5dd7bf28ec3c08880))

## [2.15.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.15.2...@coveo/quantic@2.15.3) (2023-03-14)

**Note:** Version bump only for package @coveo/quantic

## [2.15.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.15.1...@coveo/quantic@2.15.2) (2023-03-10)

**Note:** Version bump only for package @coveo/quantic

## [2.15.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.15.0...@coveo/quantic@2.15.1) (2023-03-06)

### Bug Fixes

- **quantic:** improved aria labels of the facet values ([#2751](https://github.com/coveo/ui-kit/issues/2751)) ([bf96881](https://github.com/coveo/ui-kit/commit/bf968818ab4426b422282f7f5b874b9aeb22ebac))

# [2.15.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.14.0...@coveo/quantic@2.15.0) (2023-02-28)

### Bug Fixes

- **quantic:** fix styling issues in quantic ([#2749](https://github.com/coveo/ui-kit/issues/2749)) ([ae7ef77](https://github.com/coveo/ui-kit/commit/ae7ef773fa4226f70aed3817414b8049fe630383))
- **quantic:** overflow issue fixed in the quantic smart snippet source component ([#2746](https://github.com/coveo/ui-kit/issues/2746)) ([7595a23](https://github.com/coveo/ui-kit/commit/7595a233f68318af2839d15fa52c79d94e3c851a))
- **quantic:** removed the result from the event sent by the result action component ([#2744](https://github.com/coveo/ui-kit/issues/2744)) ([41498c3](https://github.com/coveo/ui-kit/commit/41498c3dbbd56e86dc950b53a9af0b072817b626))

### Features

- **quantic:** add the feedback feature to the quantic smart snippet ([#2727](https://github.com/coveo/ui-kit/issues/2727)) ([73335f6](https://github.com/coveo/ui-kit/commit/73335f6d937560a23ca7c9769fe6f783f8065c8e))

# [2.14.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.13.3...@coveo/quantic@2.14.0) (2023-02-22)

### Features

- **quantic:** quantic feedback modal component created ([#2722](https://github.com/coveo/ui-kit/issues/2722)) ([1fb7fe8](https://github.com/coveo/ui-kit/commit/1fb7fe84f814a6504471714b99e2fe1a1587ea61))

## [2.13.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.13.2...@coveo/quantic@2.13.3) (2023-02-22)

**Note:** Version bump only for package @coveo/quantic

## [2.13.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.13.1...@coveo/quantic@2.13.2) (2023-02-22)

**Note:** Version bump only for package @coveo/quantic

## [2.13.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.13.0...@coveo/quantic@2.13.1) (2023-02-21)

### Bug Fixes

- **quantic:** pre install script adapted to work on windows ([#2736](https://github.com/coveo/ui-kit/issues/2736)) ([f7ac959](https://github.com/coveo/ui-kit/commit/f7ac9595d8fd8862c76c61f1ac3054372e44e75c))
- **quantic:** numeric facet displayed only when it contains facet values ([#2735](https://github.com/coveo/ui-kit/issues/2735)) ([53a9d35](https://github.com/coveo/ui-kit/commit/53a9d358cddfcdaf9f57040a3576035b43910159))

# [2.13.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.12.0...@coveo/quantic@2.13.0) (2023-02-20)

### Features

- **quantic:** quantic smart snippet suggestions component created ([#2729](https://github.com/coveo/ui-kit/issues/2729)) ([74b5c91](https://github.com/coveo/ui-kit/commit/74b5c9117a48d8bc5032b087cf96acc4dec30b62))

# [2.12.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.11.1...@coveo/quantic@2.12.0) (2023-02-16)

### Features

- **quantic:** quantic Feedback component created ([#2714](https://github.com/coveo/ui-kit/issues/2714)) ([7c7240d](https://github.com/coveo/ui-kit/commit/7c7240d64d8203f7ec8094d813c51a8f4a8b0577))

## [2.11.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.11.0...@coveo/quantic@2.11.1) (2023-02-15)

**Note:** Version bump only for package @coveo/quantic

# [2.11.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.10.2...@coveo/quantic@2.11.0) (2023-02-10)

### Features

- **quantic:** new Quantic Smart Snippet component created ([#2711](https://github.com/coveo/ui-kit/issues/2711)) ([00a5e51](https://github.com/coveo/ui-kit/commit/00a5e51aa29906d4c25fc279ea8762197073b4f2))

## [2.10.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.10.1...@coveo/quantic@2.10.2) (2023-02-09)

### Bug Fixes

- **headless:** remove facetSearch analytics ([#2720](https://github.com/coveo/ui-kit/issues/2720)) ([22a1b8b](https://github.com/coveo/ui-kit/commit/22a1b8bdeecf4214247c65cdab3d7f9a5d3dca58))

## [2.10.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.10.0...@coveo/quantic@2.10.1) (2023-02-08)

**Note:** Version bump only for package @coveo/quantic

# [2.10.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.9.11...@coveo/quantic@2.10.0) (2023-02-06)

### Features

- **quantic:** QuanticSmartSnippetSource created ([#2707](https://github.com/coveo/ui-kit/issues/2707)) ([5a48387](https://github.com/coveo/ui-kit/commit/5a48387c009a6d50d99296b14c0f96158250a03c))
- **quantic:** quantic smart snippet answer created ([#2708](https://github.com/coveo/ui-kit/issues/2708)) ([7e19ec9](https://github.com/coveo/ui-kit/commit/7e19ec91ec9fa734c54a29e1d4982c33f528a330))

## [2.9.11](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.9.10...@coveo/quantic@2.9.11) (2023-02-06)

**Note:** Version bump only for package @coveo/quantic

## [2.9.10](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.9.9...@coveo/quantic@2.9.10) (2023-02-06)

**Note:** Version bump only for package @coveo/quantic

## [2.9.9](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.9.8...@coveo/quantic@2.9.9) (2023-02-02)

**Note:** Version bump only for package @coveo/quantic

## [2.9.8](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.9.7...@coveo/quantic@2.9.8) (2023-02-01)

**Note:** Version bump only for package @coveo/quantic

## [2.9.7](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.9.6...@coveo/quantic@2.9.7) (2023-01-25)

### Bug Fixes

- **quantic:** linkify property disabled in Quantic Summary and Quantic No Results ([#2695](https://github.com/coveo/ui-kit/issues/2695)) ([e873ab3](https://github.com/coveo/ui-kit/commit/e873ab3f218688b7066bd2946f99935c98632f13))

## [2.9.6](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.9.5...@coveo/quantic@2.9.6) (2023-01-25)

**Note:** Version bump only for package @coveo/quantic

## [2.9.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.9.4...@coveo/quantic@2.9.5) (2023-01-24)

### Bug Fixes

- **quantic:** issues in the QuanticColoredResultBadge component fixed ([#2687](https://github.com/coveo/ui-kit/issues/2687)) ([c276161](https://github.com/coveo/ui-kit/commit/c276161b5403ef87bba2f2dd4715d37437b7ee02))

## [2.9.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.9.3...@coveo/quantic@2.9.4) (2023-01-24)

### Bug Fixes

- **quantic:** fixed width of inputs for numericFacet ([#2688](https://github.com/coveo/ui-kit/issues/2688)) ([3403137](https://github.com/coveo/ui-kit/commit/34031377514080fb21f8fd55822df869299345d0))
- **quantic:** issue fixed with the QuanticResultText ([#2680](https://github.com/coveo/ui-kit/issues/2680)) ([bc6387d](https://github.com/coveo/ui-kit/commit/bc6387d9d2930a5267880b2519e6f4c89ae9de82))
- **quantic:** padding added to the QuanticPlaceholder component ([#2677](https://github.com/coveo/ui-kit/issues/2677)) ([d2675a0](https://github.com/coveo/ui-kit/commit/d2675a002915813412bb5562e08e31616beb2c40))

## [2.9.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.9.2...@coveo/quantic@2.9.3) (2023-01-23)

**Note:** Version bump only for package @coveo/quantic

## [2.9.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.9.1...@coveo/quantic@2.9.2) (2023-01-19)

### Bug Fixes

- **quantic:** fixed alignment of input when error state is on for numericFacet ([#2666](https://github.com/coveo/ui-kit/issues/2666)) ([53d2c9b](https://github.com/coveo/ui-kit/commit/53d2c9b5df5e70e417ed2b0a8d23eef1cb82139c))

## [2.9.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.9.0...@coveo/quantic@2.9.1) (2023-01-18)

### Bug Fixes

- **quantic:** added spacing above error message in insight panel ([#2669](https://github.com/coveo/ui-kit/issues/2669)) ([3f5cef1](https://github.com/coveo/ui-kit/commit/3f5cef13969333bb7a1501cdc6d90598b5ce6415))

# [2.9.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.8.2...@coveo/quantic@2.9.0) (2023-01-18)

### Features

- **quantic:** colored result badge svcc-2706 ([#2653](https://github.com/coveo/ui-kit/issues/2653)) ([073eb60](https://github.com/coveo/ui-kit/commit/073eb603c5dabd365261ad649f4020e8fc506292))

## [2.8.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.8.1...@coveo/quantic@2.8.2) (2023-01-16)

**Note:** Version bump only for package @coveo/quantic

## [2.8.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.8.0...@coveo/quantic@2.8.1) (2023-01-13)

**Note:** Version bump only for package @coveo/quantic

# [2.8.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.7.5...@coveo/quantic@2.8.0) (2023-01-13)

### Features

- **quantic:** the quantic result field component created ([#2656](https://github.com/coveo/ui-kit/issues/2656)) ([57afc24](https://github.com/coveo/ui-kit/commit/57afc24d9bce8f66dc9fb8ecbf2c7c16819e5d4d))

## [2.7.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.7.4...@coveo/quantic@2.7.5) (2023-01-12)

### Bug Fixes

- **quantic:** hover state removed from result only when the modal quickview is closed ([#2649](https://github.com/coveo/ui-kit/issues/2649)) ([0f6c800](https://github.com/coveo/ui-kit/commit/0f6c800f437ccf892b19c0930c90267305154e86))

## [2.7.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.7.3...@coveo/quantic@2.7.4) (2023-01-12)

**Note:** Version bump only for package @coveo/quantic

## [2.7.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.7.2...@coveo/quantic@2.7.3) (2023-01-11)

**Note:** Version bump only for package @coveo/quantic

## [2.7.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.7.1...@coveo/quantic@2.7.2) (2023-01-09)

**Note:** Version bump only for package @coveo/quantic

## [2.7.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.7.0...@coveo/quantic@2.7.1) (2023-01-05)

**Note:** Version bump only for package @coveo/quantic

# [2.7.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.6.0...@coveo/quantic@2.7.0) (2023-01-05)

### Bug Fixes

- **quantic:** issue fixed in the QuanticRefineToggleModel ([#2626](https://github.com/coveo/ui-kit/issues/2626)) ([04fe29a](https://github.com/coveo/ui-kit/commit/04fe29abe85d0c764323ca03daf4c31cf8a6519f))

### Features

- **headless:** add support for attached results feature ([#2605](https://github.com/coveo/ui-kit/issues/2605)) ([9a7b2fb](https://github.com/coveo/ui-kit/commit/9a7b2fbe9c50762b581cc360d55f164b24103251))

# [2.6.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.5.0...@coveo/quantic@2.6.0) (2022-12-21)

### Bug Fixes

- **quantic:** fallback copyToClipboard method added to support this operation when Locker is ON ([#2622](https://github.com/coveo/ui-kit/issues/2622)) ([5d694c2](https://github.com/coveo/ui-kit/commit/5d694c28a6acbe29dcffb1fc6a781328a5c31be6))

### Features

- **Quantic:** close dropdown when Tab outside and CSS ([#2627](https://github.com/coveo/ui-kit/issues/2627)) ([4472b77](https://github.com/coveo/ui-kit/commit/4472b77cdeebbb5819b77aa076b521c7bb1282ae))

# [2.5.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.4.0...@coveo/quantic@2.5.0) (2022-12-21)

### Bug Fixes

- **quantic:** behaviour of the result actions on click fixed ([#2621](https://github.com/coveo/ui-kit/issues/2621)) ([3206d8b](https://github.com/coveo/ui-kit/commit/3206d8b4389b2d739c87c1a5d6be1152eb74a9c6))

### Features

- **quantic:** new internal property isHovered added to the QuanticResult component ([#2617](https://github.com/coveo/ui-kit/issues/2617)) ([e71c28e](https://github.com/coveo/ui-kit/commit/e71c28e190ec29a96cef19cf2794bcff9c86e440))

# [2.4.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.3.0...@coveo/quantic@2.4.0) (2022-12-19)

### Features

- **quantic:** added quantic-result-multi-value-text component ([#2624](https://github.com/coveo/ui-kit/issues/2624)) ([12e7cc6](https://github.com/coveo/ui-kit/commit/12e7cc611e3837f5084b9a6ee4af415e37eae55b))

# [2.3.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.2.0...@coveo/quantic@2.3.0) (2022-12-19)

### Features

- **Quantic:** fix triggering query suggestions for any key press ([#2615](https://github.com/coveo/ui-kit/issues/2615)) ([a74e6ba](https://github.com/coveo/ui-kit/commit/a74e6bafad2b9d29acd3f700cc313836700118af))

# [2.2.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.1.0...@coveo/quantic@2.2.0) (2022-12-16)

### Features

- **quantic:** added quantic-result-date component ([#2608](https://github.com/coveo/ui-kit/issues/2608)) ([06b04ee](https://github.com/coveo/ui-kit/commit/06b04ee4df7801c00b4a642bdb202024e4cc961b))
- **quantic:** added quantic-result-number component ([#2618](https://github.com/coveo/ui-kit/issues/2618)) ([3af3284](https://github.com/coveo/ui-kit/commit/3af3284ec4be2162f76c79ce7d1580bf5b061b11))
- **quantic:** added quantic-result-text component ([#2603](https://github.com/coveo/ui-kit/issues/2603)) ([ed6cbdd](https://github.com/coveo/ui-kit/commit/ed6cbddd030c6bbe12cef254456de4c6ae22004d))

# [2.1.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.0.1...@coveo/quantic@2.1.0) (2022-12-15)

### Features

- **quantic:** result-action variant added to the QuanticResultQuickview component ([#2613](https://github.com/coveo/ui-kit/issues/2613)) ([11431f4](https://github.com/coveo/ui-kit/commit/11431f4593dfe6a4d7bc66d646b01f945f4c5e59))

## [2.0.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@2.0.0...@coveo/quantic@2.0.1) (2022-12-15)

### Bug Fixes

- fixed v2 dependency linking ([#2614](https://github.com/coveo/ui-kit/issues/2614)) ([e9d8762](https://github.com/coveo/ui-kit/commit/e9d87627d21cf91dc258414f69e4cb5c13de39c3))

# [2.0.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.55.0...@coveo/quantic@2.0.0) (2022-12-14)

### Bug Fixes

- **headless:** made result template manager throw errors instead of logging errors ([#2518](https://github.com/coveo/ui-kit/issues/2518)) ([5d54709](https://github.com/coveo/ui-kit/commit/5d547095c68615120a4b087b3c993c111b3d6169))
- **headless:** made trigger notify and execute events plural ([#2533](https://github.com/coveo/ui-kit/issues/2533)) ([dee24ad](https://github.com/coveo/ui-kit/commit/dee24ad9fc911e34111eb994c6b364d72a20b68f))
- **headless:** modify delimiting character for facet in url manager ([#2545](https://github.com/coveo/ui-kit/issues/2545)) ([9f43709](https://github.com/coveo/ui-kit/commit/9f437099b31c055c5181463eb1954b923a74f023))
- **headless:** add actionCause and customData to missing /v2 calls ([#2572](https://github.com/coveo/ui-kit/issues/2572)) ([130e94c](https://github.com/coveo/ui-kit/commit/130e94cede829f4417f86364de188e418480b083))
- **headless:** use new preparable analytics ([#2604](https://github.com/coveo/ui-kit/pull/2604)) ([4349fb9](https://github.com/coveo/ui-kit/commit/4349fb9169768b243a5753488a25d34216de1591))

### Features

- **headless:** added platform-specific origins to requests ([#2472](https://github.com/coveo/ui-kit/issues/2472)) ([88d2f11](https://github.com/coveo/ui-kit/commit/88d2f111f0bfd846b93b051b176dfc59a19d1a76))
- **headless:** added actionCause and customData to /v2 analytics object ([#2490](https://github.com/coveo/ui-kit/issues/2490)) ([2e2963d](https://github.com/coveo/ui-kit/commit/2e2963d287b6524f8f62ec79927d10e0c0190f71))
- **headless:** refactored field suggestion options ([#2581](https://github.com/coveo/ui-kit/issues/2581)) ([4a5577e](https://github.com/coveo/ui-kit/commit/4a5577ec78461a1456c81a43385be34f6546b0fc))

# [1.55.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.54.0...@coveo/quantic@1.55.0) (2022-12-13)

### Features

- **headless:** add src to use quickview in iframe ([#2597](https://github.com/coveo/ui-kit/issues/2597)) ([faca366](https://github.com/coveo/ui-kit/commit/faca3665bcf6109ac237db977b8b4918360428bf))

# [1.54.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.53.5...@coveo/quantic@1.54.0) (2022-12-12)

### Features

- **quantic:** QuanticResultCopyToClipboard component created ([#2558](https://github.com/coveo/ui-kit/issues/2558)) ([ddedd97](https://github.com/coveo/ui-kit/commit/ddedd978c4e11e8226f3ffe39bcff3dd5f06d6d5))

## [1.53.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.53.4...@coveo/quantic@1.53.5) (2022-12-09)

**Note:** Version bump only for package @coveo/quantic

## [1.53.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.53.3...@coveo/quantic@1.53.4) (2022-12-08)

### Bug Fixes

- **quantic:** styling of the ExampleQuanticRefineToggle fixed ([#2588](https://github.com/coveo/ui-kit/issues/2588)) ([83d11a0](https://github.com/coveo/ui-kit/commit/83d11a0733adc4aa2fcf4fdf786dec09912c12f4))
- **quantic:** Updated the way of setting an internal property in the Quantic Refine Toggle ([#2587](https://github.com/coveo/ui-kit/issues/2587)) ([b619259](https://github.com/coveo/ui-kit/commit/b61925922b33901ddc7b129b37c7ca542c8ded03))

## [1.53.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.53.2...@coveo/quantic@1.53.3) (2022-12-01)

**Note:** Version bump only for package @coveo/quantic

## [1.53.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.53.1...@coveo/quantic@1.53.2) (2022-11-30)

**Note:** Version bump only for package @coveo/quantic

## [1.53.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.53.0...@coveo/quantic@1.53.1) (2022-11-30)

**Note:** Version bump only for package @coveo/quantic

# [1.53.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.52.2...@coveo/quantic@1.53.0) (2022-11-28)

### Features

- **quantic:** new QuanticResultAction component created ([#2550](https://github.com/coveo/ui-kit/issues/2550)) ([74a35f9](https://github.com/coveo/ui-kit/commit/74a35f9d8b03141b39818ef78b557fc327c66c36))

## [1.52.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.52.1...@coveo/quantic@1.52.2) (2022-11-28)

**Note:** Version bump only for package @coveo/quantic

## [1.52.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.52.0...@coveo/quantic@1.52.1) (2022-11-24)

### Bug Fixes

- **quantic:** changed assertion to hash ([#2562](https://github.com/coveo/ui-kit/issues/2562)) ([4bf473d](https://github.com/coveo/ui-kit/commit/4bf473d0ddf9ea6097e1cd23bf05135d21446a91))

# [1.52.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.51.1...@coveo/quantic@1.52.0) (2022-11-22)

### Bug Fixes

- **quantic:** fixed tab dropdown visibility ([#2559](https://github.com/coveo/ui-kit/issues/2559)) ([601dddb](https://github.com/coveo/ui-kit/commit/601dddbb32055afd56a4edadb738f782279a81bc))

### Features

- **quantic:** added link value for numeric facet ([#2557](https://github.com/coveo/ui-kit/issues/2557)) ([7bf6724](https://github.com/coveo/ui-kit/commit/7bf6724115a8e7ed4c9a2e62549ecbf963ce53bf))

## [1.51.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.51.0...@coveo/quantic@1.51.1) (2022-11-10)

### Bug Fixes

- **quantic:** corner case in QuanticTabBar addressed ([#2544](https://github.com/coveo/ui-kit/issues/2544)) ([26488de](https://github.com/coveo/ui-kit/commit/26488deea2ba9272073d592cad99f94686f208b0))

# [1.51.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.50.1...@coveo/quantic@1.51.0) (2022-11-10)

### Features

- **quantic:** added example insight panel ([#2538](https://github.com/coveo/ui-kit/issues/2538)) ([df2bc9d](https://github.com/coveo/ui-kit/commit/df2bc9de2491274a963f65c1c8846de461ce847f))

## [1.50.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.50.0...@coveo/quantic@1.50.1) (2022-11-10)

**Note:** Version bump only for package @coveo/quantic

# [1.50.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.49.2...@coveo/quantic@1.50.0) (2022-11-10)

### Features

- **quantic:** possibility to have a white background in the QuanticTabBar component added ([#2547](https://github.com/coveo/ui-kit/issues/2547)) ([9b56de7](https://github.com/coveo/ui-kit/commit/9b56de754a4e7cc5edec89a9012d1d461c2ab8e9))

## [1.49.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.49.1...@coveo/quantic@1.49.2) (2022-11-08)

**Note:** Version bump only for package @coveo/quantic

## [1.49.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.49.0...@coveo/quantic@1.49.1) (2022-11-04)

### Bug Fixes

- **quantic:** display of QuerySummary adjusted in the example search page ([#2532](https://github.com/coveo/ui-kit/issues/2532)) ([1b54d47](https://github.com/coveo/ui-kit/commit/1b54d47c3c2dd8802f48754760d60a88f1a47645))
- **quantic:** padding of the QuanticSort component fixed ([#2537](https://github.com/coveo/ui-kit/issues/2537)) ([28f2b31](https://github.com/coveo/ui-kit/commit/28f2b31c4a098dd8cc4c70bc872249abd634cde6))

# [1.49.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.48.5...@coveo/quantic@1.49.0) (2022-11-03)

### Features

- **quantic:** QuanticQueryError updated to support the insight use case ([#2530](https://github.com/coveo/ui-kit/issues/2530)) ([8295192](https://github.com/coveo/ui-kit/commit/82951929f5e0d0c2e74c13cb9dfc8e05ef3ecc73))

## [1.48.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.48.4...@coveo/quantic@1.48.5) (2022-11-02)

**Note:** Version bump only for package @coveo/quantic

## [1.48.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.48.3...@coveo/quantic@1.48.4) (2022-11-02)

### Bug Fixes

- **quantic:** fixed facet value overflow ([#2528](https://github.com/coveo/ui-kit/issues/2528)) ([5b0c5e2](https://github.com/coveo/ui-kit/commit/5b0c5e2464e7e50ac3d4cb8a14ed7bc35009d9bc))

## [1.48.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.48.2...@coveo/quantic@1.48.3) (2022-11-01)

**Note:** Version bump only for package @coveo/quantic

## [1.48.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.48.1...@coveo/quantic@1.48.2) (2022-10-31)

**Note:** Version bump only for package @coveo/quantic

## [1.48.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.48.0...@coveo/quantic@1.48.1) (2022-10-28)

### Bug Fixes

- **quantic:** AriaLiveRegion created before calling its methods in the Quantic summary ([#2515](https://github.com/coveo/ui-kit/issues/2515)) ([fc72655](https://github.com/coveo/ui-kit/commit/fc72655e3524e76c6d7409e94e6e388457e60312))

# [1.48.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.47.0...@coveo/quantic@1.48.0) (2022-10-21)

### Features

- **quantic:** Accessibility of the Quickview and the Quantic Modal improved ([#2495](https://github.com/coveo/ui-kit/issues/2495)) ([1892617](https://github.com/coveo/ui-kit/commit/18926178d38b98da1e75167571d14fb275d864f3))

# [1.47.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.46.2...@coveo/quantic@1.47.0) (2022-10-18)

### Bug Fixes

- **quantic:** event name updated to respect LWC standards ([#2502](https://github.com/coveo/ui-kit/issues/2502)) ([485bb42](https://github.com/coveo/ui-kit/commit/485bb4264df4c0e750efdd62d2e09016c8f0bed7))

### Features

- **quantic:** accessibility of the Quantic facets improved ([#2408](https://github.com/coveo/ui-kit/issues/2408)) ([4c7a88e](https://github.com/coveo/ui-kit/commit/4c7a88e66b9cae0d5ea06f739ef2ed86926ae571))
- **quantic:** add focus trap to preview modal ([#2425](https://github.com/coveo/ui-kit/issues/2425)) ([f4334db](https://github.com/coveo/ui-kit/commit/f4334db3414ea8b196bc351eedd9d0174a2fe075))
- **quantic:** aria-controls correctly set in the QuanticSearchBox ([#2498](https://github.com/coveo/ui-kit/issues/2498)) ([3b71eb1](https://github.com/coveo/ui-kit/commit/3b71eb1239e3f9624429911f18c9b4407dcf1c0e))
- **quantic:** Contrast of several elements have been fixed to respect a11y standards ([#2497](https://github.com/coveo/ui-kit/issues/2497)) ([af726a6](https://github.com/coveo/ui-kit/commit/af726a6da5876e0593eda489ff282b66698807f0))

## [1.46.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.46.1...@coveo/quantic@1.46.2) (2022-10-11)

**Note:** Version bump only for package @coveo/quantic

## [1.46.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.46.0...@coveo/quantic@1.46.1) (2022-10-06)

### Bug Fixes

- **quantic:** overflow hidden added to prevent horizontal scroll in the QuanticTabBar ([#2486](https://github.com/coveo/ui-kit/issues/2486)) ([4101554](https://github.com/coveo/ui-kit/commit/410155488b17cca2360a452fe294bfe9178c5e89))

# [1.46.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.45.1...@coveo/quantic@1.46.0) (2022-10-05)

### Bug Fixes

- **quantic:** logic added to avoid having an empty refine modal ([#2469](https://github.com/coveo/ui-kit/issues/2469)) ([73dc1f8](https://github.com/coveo/ui-kit/commit/73dc1f823d9cafac9dd391d4c7e23341c1ad9218))

### Features

- **quantic:** Quantic Modal made more accessible ([#2479](https://github.com/coveo/ui-kit/issues/2479)) ([9259b82](https://github.com/coveo/ui-kit/commit/9259b82d5d62398ca692f0e8411aebf2aae712a3))

## [1.45.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.45.0...@coveo/quantic@1.45.1) (2022-10-03)

**Note:** Version bump only for package @coveo/quantic

# [1.45.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.44.13...@coveo/quantic@1.45.0) (2022-09-30)

### Features

- **quantic:** labels added to numeric facet inputs ([#2474](https://github.com/coveo/ui-kit/issues/2474)) ([8ccd67f](https://github.com/coveo/ui-kit/commit/8ccd67f522472d6c1cd2f6b9f7110f6a817bebd0))

## [1.44.13](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.44.12...@coveo/quantic@1.44.13) (2022-09-22)

**Note:** Version bump only for package @coveo/quantic

## [1.44.12](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.44.11...@coveo/quantic@1.44.12) (2022-09-22)

**Note:** Version bump only for package @coveo/quantic

## [1.44.11](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.44.10...@coveo/quantic@1.44.11) (2022-09-22)

**Note:** Version bump only for package @coveo/quantic

## [1.44.10](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.44.9...@coveo/quantic@1.44.10) (2022-09-21)

### Bug Fixes

- **quantic:** links generated inside facet values ([#2443](https://github.com/coveo/ui-kit/issues/2443)) ([230d29e](https://github.com/coveo/ui-kit/commit/230d29e747ce794b25eacd9a2c543afb85e92bf2))

## [1.44.9](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.44.8...@coveo/quantic@1.44.9) (2022-09-21)

**Note:** Version bump only for package @coveo/quantic

## [1.44.8](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.44.7...@coveo/quantic@1.44.8) (2022-09-20)

**Note:** Version bump only for package @coveo/quantic

## [1.44.7](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.44.6...@coveo/quantic@1.44.7) (2022-09-19)

**Note:** Version bump only for package @coveo/quantic

## [1.44.6](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.44.5...@coveo/quantic@1.44.6) (2022-09-19)

**Note:** Version bump only for package @coveo/quantic

## [1.44.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.44.4...@coveo/quantic@1.44.5) (2022-09-16)

**Note:** Version bump only for package @coveo/quantic

## [1.44.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.44.3...@coveo/quantic@1.44.4) (2022-09-16)

**Note:** Version bump only for package @coveo/quantic

## [1.44.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.44.2...@coveo/quantic@1.44.3) (2022-09-16)

**Note:** Version bump only for package @coveo/quantic

## [1.44.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.44.1...@coveo/quantic@1.44.2) (2022-09-15)

**Note:** Version bump only for package @coveo/quantic

## [1.44.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.44.0...@coveo/quantic@1.44.1) (2022-09-14)

**Note:** Version bump only for package @coveo/quantic

# [1.44.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.43.2...@coveo/quantic@1.44.0) (2022-09-12)

### Features

- **quantic:** add focus to selected category facet ([#2398](https://github.com/coveo/ui-kit/issues/2398)) ([5c417fd](https://github.com/coveo/ui-kit/commit/5c417fd69f41094ef276237c3f6c9819972b1ba2))
- **quantic:** Aria-live regions announcements for quantic components ([#2383](https://github.com/coveo/ui-kit/issues/2383)) ([f61cc7f](https://github.com/coveo/ui-kit/commit/f61cc7f8607e9a2c89f63ed9761e6a00e726b617))

## [1.43.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.43.1...@coveo/quantic@1.43.2) (2022-09-09)

### Bug Fixes

- **quantic:** Display the click URI in the QuanticResultLink when the title is not present ([#2403](https://github.com/coveo/ui-kit/issues/2403)) ([c38d7e4](https://github.com/coveo/ui-kit/commit/c38d7e4018dc5378148a2a9455d3ff90a66295a8))
- **quantic:** issue fixed when QuanticTabBar doesn't contain any tab ([#2397](https://github.com/coveo/ui-kit/issues/2397)) ([bec9924](https://github.com/coveo/ui-kit/commit/bec9924dc06fecba106cb896d6ee67cbcb6bb595))
- **quantic:** removed unnecessary margins from result template slots ([#2402](https://github.com/coveo/ui-kit/issues/2402)) ([f2ef2a3](https://github.com/coveo/ui-kit/commit/f2ef2a3fa26faab14bdeb3e4e4cff1f5627b728f))

## [1.43.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.43.0...@coveo/quantic@1.43.1) (2022-09-08)

### Bug Fixes

- **quantic:** new title for the refine toggle when it's disabled ([#2400](https://github.com/coveo/ui-kit/issues/2400)) ([d81ba15](https://github.com/coveo/ui-kit/commit/d81ba156f30beb99ae1bb70a3c3b0f62b44b6a0a))

# [1.43.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.42.1...@coveo/quantic@1.43.0) (2022-09-07)

### Features

- **quantic:** add labels for buttons ([#2369](https://github.com/coveo/ui-kit/issues/2369)) ([8abd555](https://github.com/coveo/ui-kit/commit/8abd5551434b9dfa728d92d389d8c76a2b1cdc1a))
- **quantic:** Quickview header icon now has a label ([#2361](https://github.com/coveo/ui-kit/issues/2361)) ([792f2b2](https://github.com/coveo/ui-kit/commit/792f2b282562d4534436b08da64cdaeb30cd524a))

## [1.42.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.42.0...@coveo/quantic@1.42.1) (2022-09-07)

**Note:** Version bump only for package @coveo/quantic

# [1.42.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.41.1...@coveo/quantic@1.42.0) (2022-09-07)

### Features

- **quantic:** add focus control for facetValue ([#2379](https://github.com/coveo/ui-kit/issues/2379)) ([1a4983a](https://github.com/coveo/ui-kit/commit/1a4983a6a6e4aeb35b4857b15b4b07d264032c62))
- **quantic:** change sortCriteria for facetValue ([#2388](https://github.com/coveo/ui-kit/issues/2388)) ([792d512](https://github.com/coveo/ui-kit/commit/792d5124e2dcd0b7855c99609425db38468afc5e))

## [1.41.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.41.0...@coveo/quantic@1.41.1) (2022-09-06)

**Note:** Version bump only for package @coveo/quantic

# [1.41.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.40.1...@coveo/quantic@1.41.0) (2022-09-02)

### Bug Fixes

- **quantic:** added the missing title of the refine toggle button ([#2387](https://github.com/coveo/ui-kit/issues/2387)) ([cf7c98a](https://github.com/coveo/ui-kit/commit/cf7c98a9f965257481e2d2989be1715eb9b919f2))
- **quantic:** JS doc comment fixed to generate the correct documentation for the QuanticNoResults component ([#2376](https://github.com/coveo/ui-kit/issues/2376)) ([285ffdc](https://github.com/coveo/ui-kit/commit/285ffdca7fe95d7fee55cb8af138d8da5ddaa28e))
- **quantic:** logic added to disable refine toggle when there is nothing to show in the filters tab ([#2375](https://github.com/coveo/ui-kit/issues/2375)) ([5a02c13](https://github.com/coveo/ui-kit/commit/5a02c132fe1abff2c20b00b2d0704199650a3b86))

### Features

- **quantic:** add focus control to modal ([#2374](https://github.com/coveo/ui-kit/issues/2374)) ([dbbfb32](https://github.com/coveo/ui-kit/commit/dbbfb32ca5003fff3a43e55fba322275f2a59f33))

## [1.40.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.40.0...@coveo/quantic@1.40.1) (2022-08-26)

### Bug Fixes

- **quantic:** destroy Engine performed when the QuanticInsightInterface is disconnected ([#2372](https://github.com/coveo/ui-kit/issues/2372)) ([5e5c9c5](https://github.com/coveo/ui-kit/commit/5e5c9c59e0286ef0996c2065a3a16b76ac49210e))

# [1.40.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.39.2...@coveo/quantic@1.40.0) (2022-08-25)

### Features

- **quantic:** added keydown listener for tab dropdown menu items ([#2324](https://github.com/coveo/ui-kit/issues/2324)) ([0f0d94c](https://github.com/coveo/ui-kit/commit/0f0d94cb7c29dc2f2d311fd583e9d4aae1d530de))

## [1.39.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.39.1...@coveo/quantic@1.39.2) (2022-08-24)

**Note:** Version bump only for package @coveo/quantic

## [1.39.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.39.0...@coveo/quantic@1.39.1) (2022-08-24)

**Note:** Version bump only for package @coveo/quantic

# [1.39.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.38.0...@coveo/quantic@1.39.0) (2022-08-22)

### Features

- **quantic:** added ariaLabel for quanticNumberButton ([#2352](https://github.com/coveo/ui-kit/issues/2352)) ([83eebbf](https://github.com/coveo/ui-kit/commit/83eebbf87fecf4685eee187b7fede4ba4758d549))
- **quantic:** added ariaLabel for timeframeFacet. ([#2348](https://github.com/coveo/ui-kit/issues/2348)) ([1a74d67](https://github.com/coveo/ui-kit/commit/1a74d67cf61b8b12e214636a49a56cd30def4a89))

# [1.38.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.37.0...@coveo/quantic@1.38.0) (2022-08-22)

### Features

- **quantic:** remove lightning-tile from QuanticResult ([#2319](https://github.com/coveo/ui-kit/issues/2319)) ([c711ba7](https://github.com/coveo/ui-kit/commit/c711ba76885f34ecb1f1e76ca89bfd87b77f527b))

# [1.37.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.36.0...@coveo/quantic@1.37.0) (2022-08-19)

### Bug Fixes

- **quantic:** making the QuanticNoResult use the correct headless bundle ([#2351](https://github.com/coveo/ui-kit/issues/2351)) ([a0448cc](https://github.com/coveo/ui-kit/commit/a0448cc2ce7dd150857f55aa545d1661cf0db8b6))

### Features

- **quantic:** new QuanticColoredResultBadge component created ([#2350](https://github.com/coveo/ui-kit/issues/2350)) ([d7aa619](https://github.com/coveo/ui-kit/commit/d7aa619a4f054aa6077e41b7267917295384651f))

# [1.36.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.35.0...@coveo/quantic@1.36.0) (2022-08-18)

### Features

- **quantic:** added aria-pressed for pager ([#2333](https://github.com/coveo/ui-kit/issues/2333)) ([e266af9](https://github.com/coveo/ui-kit/commit/e266af98c39bee1a2f5ec88dac5ef60e6852f110)), closes [#2306](https://github.com/coveo/ui-kit/issues/2306)

# [1.35.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.34.4...@coveo/quantic@1.35.0) (2022-08-17)

### Features

- **quantic:** added focus indicator for facet addMore addLess buttons. ([#2339](https://github.com/coveo/ui-kit/issues/2339)) ([8ad149f](https://github.com/coveo/ui-kit/commit/8ad149f204c402180574d6aa34d2eedfe34c2a93))

## [1.34.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.34.3...@coveo/quantic@1.34.4) (2022-08-17)

**Note:** Version bump only for package @coveo/quantic

## [1.34.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.34.2...@coveo/quantic@1.34.3) (2022-08-16)

**Note:** Version bump only for package @coveo/quantic

## [1.34.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.34.1...@coveo/quantic@1.34.2) (2022-08-16)

### Bug Fixes

- **quantic:** changed ... to expand from a A tag to a button ([#2234](https://github.com/coveo/ui-kit/issues/2234)) ([f554676](https://github.com/coveo/ui-kit/commit/f554676205d985ddfbe37c6910a5ca4d4c59225f))

## [1.34.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.34.0...@coveo/quantic@1.34.1) (2022-08-16)

**Note:** Version bump only for package @coveo/quantic

# [1.34.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.33.0...@coveo/quantic@1.34.0) (2022-08-15)

### Features

- **quantic:** added accessibility functionality to quanticFacetValue ([#2237](https://github.com/coveo/ui-kit/issues/2237)) ([b062c18](https://github.com/coveo/ui-kit/commit/b062c186f26725b7a50cf84d5f2ca8c5993477d3))

# [1.33.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.32.2...@coveo/quantic@1.33.0) (2022-08-08)

### Features

- **quantic:** added accessibility for quanticTab ([#2238](https://github.com/coveo/ui-kit/issues/2238)) ([5668a69](https://github.com/coveo/ui-kit/commit/5668a6987647859d188f76560b9b4e956736a056))

## [1.32.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.32.1...@coveo/quantic@1.32.2) (2022-08-02)

**Note:** Version bump only for package @coveo/quantic

## [1.32.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.32.0...@coveo/quantic@1.32.1) (2022-08-01)

**Note:** Version bump only for package @coveo/quantic

# [1.32.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.31.1...@coveo/quantic@1.32.0) (2022-07-28)

### Features

- **quantic:** Remove usage of header elements ([#2261](https://github.com/coveo/ui-kit/issues/2261)) ([f97d79a](https://github.com/coveo/ui-kit/commit/f97d79a649cbc441c3f52b32ea6f5390ad2c7a1c))

## [1.31.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.31.0...@coveo/quantic@1.31.1) (2022-07-28)

**Note:** Version bump only for package @coveo/quantic

# [1.31.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.30.7...@coveo/quantic@1.31.0) (2022-07-28)

### Bug Fixes

- **quantic:** Fix voiceover breadcrumb and style ([#2240](https://github.com/coveo/ui-kit/issues/2240)) ([c780cae](https://github.com/coveo/ui-kit/commit/c780cae77959096722ceecca1488cbd2951d0214))

### Features

- **quantic:** Recent queries accessibility fix ([#2247](https://github.com/coveo/ui-kit/issues/2247)) ([2e41e6d](https://github.com/coveo/ui-kit/commit/2e41e6d083aeb472a1a89ac6130eca5585c318be))
- **quantic:** update Quantic components to work with different engines ([#2239](https://github.com/coveo/ui-kit/issues/2239)) ([bd245a7](https://github.com/coveo/ui-kit/commit/bd245a7f18aa767c3369fc64f7fa9b3991adcc17))

## [1.30.7](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.30.6...@coveo/quantic@1.30.7) (2022-07-27)

**Note:** Version bump only for package @coveo/quantic

## [1.30.6](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.30.5...@coveo/quantic@1.30.6) (2022-07-25)

**Note:** Version bump only for package @coveo/quantic

## [1.30.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.30.4...@coveo/quantic@1.30.5) (2022-07-25)

**Note:** Version bump only for package @coveo/quantic

## [1.30.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.30.3...@coveo/quantic@1.30.4) (2022-07-25)

**Note:** Version bump only for package @coveo/quantic

## [1.30.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.30.2...@coveo/quantic@1.30.3) (2022-07-22)

**Note:** Version bump only for package @coveo/quantic

## [1.30.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.30.1...@coveo/quantic@1.30.2) (2022-07-22)

**Note:** Version bump only for package @coveo/quantic

## [1.30.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.30.0...@coveo/quantic@1.30.1) (2022-07-21)

**Note:** Version bump only for package @coveo/quantic

# [1.30.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.29.3...@coveo/quantic@1.30.0) (2022-07-21)

### Features

- **quantic:** Fix Breadcrumb values for screen readers ([#2226](https://github.com/coveo/ui-kit/issues/2226)) ([e967892](https://github.com/coveo/ui-kit/commit/e9678924f67ef36a031eda28e08a83b6eb048279))

## [1.29.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.29.2...@coveo/quantic@1.29.3) (2022-07-15)

### Bug Fixes

- **quantic:** added apex tests to meet min coverage ([#2220](https://github.com/coveo/ui-kit/issues/2220)) ([87d39df](https://github.com/coveo/ui-kit/commit/87d39df517219a62ef9fd606505f9510c852e16c))

## [1.29.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.29.1...@coveo/quantic@1.29.2) (2022-07-15)

**Note:** Version bump only for package @coveo/quantic

## [1.29.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.29.0...@coveo/quantic@1.29.1) (2022-07-14)

**Note:** Version bump only for package @coveo/quantic

# [1.29.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.28.8...@coveo/quantic@1.29.0) (2022-07-14)

### Features

- **quantic:** add QuanticInsightInterface component ([#2116](https://github.com/coveo/ui-kit/issues/2116)) ([2c5de03](https://github.com/coveo/ui-kit/commit/2c5de03d09973a565cd2dd262bf838df28392ed8))

## [1.28.8](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.28.7...@coveo/quantic@1.28.8) (2022-07-13)

**Note:** Version bump only for package @coveo/quantic

## [1.28.7](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.28.6...@coveo/quantic@1.28.7) (2022-07-12)

**Note:** Version bump only for package @coveo/quantic

## [1.28.6](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.28.5...@coveo/quantic@1.28.6) (2022-07-11)

**Note:** Version bump only for package @coveo/quantic

## [1.28.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.28.4...@coveo/quantic@1.28.5) (2022-07-11)

**Note:** Version bump only for package @coveo/quantic

## [1.28.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.28.3...@coveo/quantic@1.28.4) (2022-07-08)

**Note:** Version bump only for package @coveo/quantic

## [1.28.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.28.2...@coveo/quantic@1.28.3) (2022-07-08)

**Note:** Version bump only for package @coveo/quantic

## [1.28.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.28.1...@coveo/quantic@1.28.2) (2022-07-08)

**Note:** Version bump only for package @coveo/quantic

## [1.28.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.28.0...@coveo/quantic@1.28.1) (2022-07-07)

**Note:** Version bump only for package @coveo/quantic

# [1.28.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.27.1...@coveo/quantic@1.28.0) (2022-07-07)

### Features

- npm workspace migration ([#2180](https://github.com/coveo/ui-kit/issues/2180)) ([f3b6997](https://github.com/coveo/ui-kit/commit/f3b69977675837dbed5ebe1eb3cb7fb2c98305ea))

## [1.27.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.27.0...@coveo/quantic@1.27.1) (2022-07-06)

**Note:** Version bump only for package @coveo/quantic

# [1.27.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.26.9...@coveo/quantic@1.27.0) (2022-07-06)

### Features

- **headless:** Add analytics actions to insight-search ([#2147](https://github.com/coveo/ui-kit/issues/2147)) ([e5c72ad](https://github.com/coveo/ui-kit/commit/e5c72ad5c2073dd7ebeb3afc087246735c99a4e2))

## [1.26.9](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.26.8...@coveo/quantic@1.26.9) (2022-07-05)

### Bug Fixes

- **atomic:** add explicit types for different types of store ([#2190](https://github.com/coveo/ui-kit/issues/2190)) ([16afb1e](https://github.com/coveo/ui-kit/commit/16afb1ea91a4b97ca5a34585b342dc6208dc9ed0))

## [1.26.8](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.26.7...@coveo/quantic@1.26.8) (2022-07-05)

**Note:** Version bump only for package @coveo/quantic

## [1.26.7](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.26.6...@coveo/quantic@1.26.7) (2022-07-05)

### Bug Fixes

- **atomic:** revert aliases ([#2187](https://github.com/coveo/ui-kit/issues/2187)) ([702946a](https://github.com/coveo/ui-kit/commit/702946ae3de6f52370ab15bcee50d18e3f5b8fc2))

## [1.26.6](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.26.5...@coveo/quantic@1.26.6) (2022-07-04)

### Bug Fixes

- **atomic:** add insight and case assist to headless files ([#2185](https://github.com/coveo/ui-kit/issues/2185)) ([6d85aca](https://github.com/coveo/ui-kit/commit/6d85acab276cbf845ab947d555cbe162bbb6c5c1))

## [1.26.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.26.4...@coveo/quantic@1.26.5) (2022-06-30)

**Note:** Version bump only for package @coveo/quantic

## [1.26.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.26.3...@coveo/quantic@1.26.4) (2022-06-30)

**Note:** Version bump only for package @coveo/quantic

## [1.26.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.26.2...@coveo/quantic@1.26.3) (2022-06-30)

**Note:** Version bump only for package @coveo/quantic

## [1.26.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.26.1...@coveo/quantic@1.26.2) (2022-06-29)

### Bug Fixes

- **quantic:** corner case addressed in the QuanticTabBar component ([#2173](https://github.com/coveo/ui-kit/issues/2173)) ([7f81513](https://github.com/coveo/ui-kit/commit/7f81513b33cb6b4544f76afeca41d715d9e1ce1f))

## [1.26.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.26.0...@coveo/quantic@1.26.1) (2022-06-29)

**Note:** Version bump only for package @coveo/quantic

# [1.26.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.25.18...@coveo/quantic@1.26.0) (2022-06-28)

### Features

- **atomic:** add functionality arrow button scroll ([#2130](https://github.com/coveo/ui-kit/issues/2130)) ([9b1b77b](https://github.com/coveo/ui-kit/commit/9b1b77be3bc17a8788acf272b3876f329ab4ecd7))

## [1.25.18](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.25.17...@coveo/quantic@1.25.18) (2022-06-28)

### Bug Fixes

- make lockfiles part of the PR generated files ([#2167](https://github.com/coveo/ui-kit/issues/2167)) ([0b1d12a](https://github.com/coveo/ui-kit/commit/0b1d12a5f47879583ace719f0ebf03f0490499a5))

## [1.25.17](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.25.16...@coveo/quantic@1.25.17) (2022-06-27)

**Note:** Version bump only for package @coveo/quantic

## [1.25.16](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.25.15...@coveo/quantic@1.25.16) (2022-06-27)

**Note:** Version bump only for package @coveo/quantic

## [1.25.15](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.25.14...@coveo/quantic@1.25.15) (2022-06-24)

**Note:** Version bump only for package @coveo/quantic

## [1.25.14](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.25.13...@coveo/quantic@1.25.14) (2022-06-23)

**Note:** Version bump only for package @coveo/quantic

## [1.25.13](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.25.12...@coveo/quantic@1.25.13) (2022-06-22)

**Note:** Version bump only for package @coveo/quantic

## [1.25.12](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.25.11...@coveo/quantic@1.25.12) (2022-06-21)

### Bug Fixes

- **headless:** update recent queries only when query has results ([#2110](https://github.com/coveo/ui-kit/issues/2110)) ([623674b](https://github.com/coveo/ui-kit/commit/623674b6d64d0f03a129651fdfa859b570baff54))

## [1.25.11](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.25.10...@coveo/quantic@1.25.11) (2022-06-21)

**Note:** Version bump only for package @coveo/quantic

## [1.25.10](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.25.9...@coveo/quantic@1.25.10) (2022-06-20)

**Note:** Version bump only for package @coveo/quantic

## [1.25.9](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.25.8...@coveo/quantic@1.25.9) (2022-06-20)

### Bug Fixes

- **quantic:** automatically closing the tab dropdown when it loses focus ([#2114](https://github.com/coveo/ui-kit/issues/2114)) ([0488be6](https://github.com/coveo/ui-kit/commit/0488be63cb0981494eddfc9940ac77c976ab24b2))

## [1.25.8](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.25.7...@coveo/quantic@1.25.8) (2022-06-20)

### Bug Fixes

- **quantic:** display clear all filters button only when there is active filters ([#2106](https://github.com/coveo/ui-kit/issues/2106)) ([9aabbf9](https://github.com/coveo/ui-kit/commit/9aabbf953c0803749f4cd34cda6385fa29ee6f16))

## [1.25.7](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.25.6...@coveo/quantic@1.25.7) (2022-06-20)

**Note:** Version bump only for package @coveo/quantic

## [1.25.6](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.25.5...@coveo/quantic@1.25.6) (2022-06-20)

**Note:** Version bump only for package @coveo/quantic

## [1.25.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.25.4...@coveo/quantic@1.25.5) (2022-06-17)

**Note:** Version bump only for package @coveo/quantic

## [1.25.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.25.3...@coveo/quantic@1.25.4) (2022-06-17)

**Note:** Version bump only for package @coveo/quantic

## [1.25.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.25.2...@coveo/quantic@1.25.3) (2022-06-17)

**Note:** Version bump only for package @coveo/quantic

## [1.25.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.25.1...@coveo/quantic@1.25.2) (2022-06-16)

**Note:** Version bump only for package @coveo/quantic

## [1.25.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.25.0...@coveo/quantic@1.25.1) (2022-06-16)

**Note:** Version bump only for package @coveo/quantic

# [1.25.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.24.0...@coveo/quantic@1.25.0) (2022-06-13)

### Bug Fixes

- commit package-lock files right when bumping, undo last bump & fix region ([#2074](https://github.com/coveo/ui-kit/issues/2074)) ([28ad872](https://github.com/coveo/ui-kit/commit/28ad872363d2b84711865cda0c6d61bba7354927))

### Features

- **atomic,headless:** add support for allowed values for specific facets ([#2075](https://github.com/coveo/ui-kit/issues/2075)) ([5ad9bf1](https://github.com/coveo/ui-kit/commit/5ad9bf165813d3cc9d882ef8178da74f90260203))

# [1.24.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.23.0...@coveo/quantic@1.24.0) (2022-06-09)

### Features

- **quantic:** pre/post install npm scripts added ([#2035](https://github.com/coveo/ui-kit/issues/2035)) ([4fd7792](https://github.com/coveo/ui-kit/commit/4fd77922cc1f86b83f3705429ddca5eb95f0d81c))

# [1.23.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.22.2...@coveo/quantic@1.23.0) (2022-06-09)

### Features

- **atomic:** extract result list interface ([#2064](https://github.com/coveo/ui-kit/issues/2064)) ([4e0054d](https://github.com/coveo/ui-kit/commit/4e0054d4229fe594b8ab44954cf6941cf3745336))

## [1.22.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.22.1...@coveo/quantic@1.22.2) (2022-06-08)

### Bug Fixes

- **atomic:** fix issue with changing panels while results load ([#2060](https://github.com/coveo/ui-kit/issues/2060)) ([d10a8e9](https://github.com/coveo/ui-kit/commit/d10a8e90d170bc23dda19b3dd59aa9bf70f61a70))

## [1.22.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.22.0...@coveo/quantic@1.22.1) (2022-06-08)

### Bug Fixes

- **headless:** triggered notify-trigger subscriber when notifications are removed ([#2055](https://github.com/coveo/ui-kit/issues/2055)) ([8061479](https://github.com/coveo/ui-kit/commit/80614791c447451707bef8f52d78e9fb5de7c37e))
- **quantic:** updated the way to get the number of active filters from a category facet ([#2051](https://github.com/coveo/ui-kit/issues/2051)) ([a8133b8](https://github.com/coveo/ui-kit/commit/a8133b844248caa21d8c1c8b35afabfcdf44f635))

# [1.22.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.21.1...@coveo/quantic@1.22.0) (2022-06-07)

### Features

- **atomic:** hide facets on "no results" & "error" status (search layout) ([#2053](https://github.com/coveo/ui-kit/issues/2053)) ([5d75cd2](https://github.com/coveo/ui-kit/commit/5d75cd2e6f73777b44dda0e20a5c01b001315e8b))

## [1.21.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.21.0...@coveo/quantic@1.21.1) (2022-06-06)

### Bug Fixes

- **atomic:** made facet values focus when pressing show more/show less ([#2043](https://github.com/coveo/ui-kit/issues/2043)) ([1e77f3e](https://github.com/coveo/ui-kit/commit/1e77f3e8bbd23c97f240e11685fcabb5029bb50d))

# [1.21.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.20.1...@coveo/quantic@1.21.0) (2022-06-06)

### Features

- **headless:** add insight "get interface" action ([#2036](https://github.com/coveo/ui-kit/issues/2036)) ([942dfe8](https://github.com/coveo/ui-kit/commit/942dfe8d72de29ad4b2ac619dc2f9704148325d3))

## [1.20.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.20.0...@coveo/quantic@1.20.1) (2022-06-03)

### Bug Fixes

- **atomic:** add getAnimations() check ([#2040](https://github.com/coveo/ui-kit/issues/2040)) ([47161a3](https://github.com/coveo/ui-kit/commit/47161a3ec2ef14b9c454a04bad6abbdd21f0ef0d))

# [1.20.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.19.1...@coveo/quantic@1.20.0) (2022-06-02)

### Bug Fixes

- **quantic:** formattingFunction passed correctly to duplicated numeric and date facets ([#2023](https://github.com/coveo/ui-kit/issues/2023)) ([e1ac27a](https://github.com/coveo/ui-kit/commit/e1ac27a485cd7a73c3ea73fab7d180cab2bc4747))

### Features

- **atomic:** change dayjs language when i18n language changes ([#2033](https://github.com/coveo/ui-kit/issues/2033)) ([f6093cd](https://github.com/coveo/ui-kit/commit/f6093cd9f575a26c821b7bf2698bdcf429871c12))

## [1.19.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.19.0...@coveo/quantic@1.19.1) (2022-06-01)

**Note:** Version bump only for package @coveo/quantic

# [1.19.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.18.1...@coveo/quantic@1.19.0) (2022-05-30)

### Features

- **atomic:** add atomic-result-html component ([#2014](https://github.com/coveo/ui-kit/issues/2014)) ([ce1d9c2](https://github.com/coveo/ui-kit/commit/ce1d9c299b16d736730d9e7731f4bfa9c782a369))
- **headless:** add insight engine ([#2026](https://github.com/coveo/ui-kit/issues/2026)) ([aa79c31](https://github.com/coveo/ui-kit/commit/aa79c318226f4c297a4805d1d5f90444ab38c226))

## [1.18.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.18.0...@coveo/quantic@1.18.1) (2022-05-30)

### Bug Fixes

- **quantic:** property validation added for animation type in Quantic Modal ([#2021](https://github.com/coveo/ui-kit/issues/2021)) ([4c57b63](https://github.com/coveo/ui-kit/commit/4c57b63ae27ba56731080d264f2bba19a67f5186))

# [1.18.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.17.1...@coveo/quantic@1.18.0) (2022-05-26)

### Features

- **quantic:** New Quantic Tab Bar component created ([#1960](https://github.com/coveo/ui-kit/issues/1960)) ([5cf3b41](https://github.com/coveo/ui-kit/commit/5cf3b4137aae801685af1f9a0637e54fe48b6d56))

## [1.17.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.17.0...@coveo/quantic@1.17.1) (2022-05-26)

### Bug Fixes

- **atomic:** sanitize facet value to use them as parts ([#2024](https://github.com/coveo/ui-kit/issues/2024)) ([87259f0](https://github.com/coveo/ui-kit/commit/87259f097c39d26510024750f9714f88ff043066))

# [1.17.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.16.3...@coveo/quantic@1.17.0) (2022-05-25)

### Bug Fixes

- **atomic:** vertical align feedback modal reasons ([#2008](https://github.com/coveo/ui-kit/issues/2008)) ([8f41383](https://github.com/coveo/ui-kit/commit/8f413834fd8d48a27c04e22367bc198b451f53d4))

### Features

- **quantic:** Creation of the Quantic Refine Toggle component ([#1970](https://github.com/coveo/ui-kit/issues/1970)) ([1ed44f2](https://github.com/coveo/ui-kit/commit/1ed44f2733ea2011d524aaf8a408da5756e67e48))

## [1.16.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.16.2...@coveo/quantic@1.16.3) (2022-05-19)

### Bug Fixes

- **atomic:** fix regression on deprecated image prop for result list ([#2001](https://github.com/coveo/ui-kit/issues/2001)) ([c632c69](https://github.com/coveo/ui-kit/commit/c632c69480468b3cef144cd099a95819f69e0336))

## [1.16.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.16.1...@coveo/quantic@1.16.2) (2022-05-18)

**Note:** Version bump only for package @coveo/quantic

## [1.16.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.16.0...@coveo/quantic@1.16.1) (2022-05-17)

**Note:** Version bump only for package @coveo/quantic

# [1.16.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.15.0...@coveo/quantic@1.16.0) (2022-05-13)

### Features

- **quantic:** Create QuanticRefineModalContent component ([#1948](https://github.com/coveo/ui-kit/issues/1948)) ([97dca15](https://github.com/coveo/ui-kit/commit/97dca1547c17e72510d8cee34cb7f7cab217c9c4))

# [1.15.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.14.2...@coveo/quantic@1.15.0) (2022-05-11)

### Features

- **atomic:** network improvements ([#1981](https://github.com/coveo/ui-kit/issues/1981)) ([6490e0d](https://github.com/coveo/ui-kit/commit/6490e0dd0ca16e28e3aa715b87ed2cdeb66047f1))

## [1.14.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.14.1...@coveo/quantic@1.14.2) (2022-05-11)

**Note:** Version bump only for package @coveo/quantic

## [1.14.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.14.0...@coveo/quantic@1.14.1) (2022-05-09)

**Note:** Version bump only for package @coveo/quantic

# [1.14.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.13.10...@coveo/quantic@1.14.0) (2022-05-03)

### Features

- **quantic:** new Quantic Modal component created ([#1942](https://github.com/coveo/ui-kit/issues/1942)) ([440f69c](https://github.com/coveo/ui-kit/commit/440f69ced037feb217b7a89a8b628dee251f8fb0))

## [1.13.10](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.13.9...@coveo/quantic@1.13.10) (2022-04-28)

**Note:** Version bump only for package @coveo/quantic

## [1.13.9](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.13.8...@coveo/quantic@1.13.9) (2022-04-26)

### Bug Fixes

- **quantic:** initialized callback executing more than once fixed ([#1943](https://github.com/coveo/ui-kit/issues/1943)) ([6674b95](https://github.com/coveo/ui-kit/commit/6674b95fdbbde78319ecf0e17440ac29b5a7c98a))

## [1.13.8](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.13.7...@coveo/quantic@1.13.8) (2022-04-25)

**Note:** Version bump only for package @coveo/quantic

## [1.13.7](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.13.6...@coveo/quantic@1.13.7) (2022-04-22)

**Note:** Version bump only for package @coveo/quantic

## [1.13.6](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.13.5...@coveo/quantic@1.13.6) (2022-04-22)

### Bug Fixes

- **quantic:** added optional chaining to searchbox ([#1941](https://github.com/coveo/ui-kit/issues/1941)) ([ffdcfb9](https://github.com/coveo/ui-kit/commit/ffdcfb9d0ff645638a4f152b9b736d7ba51308c2))

## [1.13.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.13.4...@coveo/quantic@1.13.5) (2022-04-21)

### Bug Fixes

- **quantic:** fixed double search on timeframe facet clear ([#1940](https://github.com/coveo/ui-kit/issues/1940)) ([a212ef1](https://github.com/coveo/ui-kit/commit/a212ef1ba9a07af1c9b604232770e6d25bd78500))

## [1.13.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.13.3...@coveo/quantic@1.13.4) (2022-04-19)

**Note:** Version bump only for package @coveo/quantic

## [1.13.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.13.2...@coveo/quantic@1.13.3) (2022-04-18)

**Note:** Version bump only for package @coveo/quantic

## [1.13.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.13.1...@coveo/quantic@1.13.2) (2022-04-13)

**Note:** Version bump only for package @coveo/quantic

## [1.13.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.13.0...@coveo/quantic@1.13.1) (2022-04-11)

**Note:** Version bump only for package @coveo/quantic

# [1.13.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.12.11...@coveo/quantic@1.13.0) (2022-04-07)

### Features

- **headless, quantic:** search hub added to payload of case assist analytics" ([#1884](https://github.com/coveo/ui-kit/issues/1884)) ([a135b71](https://github.com/coveo/ui-kit/commit/a135b71c5e11ea25a351b0aeda8fb8c7b586d871))

## [1.12.11](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.12.10...@coveo/quantic@1.12.11) (2022-04-04)

**Note:** Version bump only for package @coveo/quantic

## [1.12.10](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.12.9...@coveo/quantic@1.12.10) (2022-03-31)

**Note:** Version bump only for package @coveo/quantic

## [1.12.9](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.12.8...@coveo/quantic@1.12.9) (2022-03-31)

**Note:** Version bump only for package @coveo/quantic

## [1.12.8](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.12.7...@coveo/quantic@1.12.8) (2022-03-29)

**Note:** Version bump only for package @coveo/quantic

## [1.12.7](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.12.6...@coveo/quantic@1.12.7) (2022-03-28)

**Note:** Version bump only for package @coveo/quantic

## [1.12.6](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.12.5...@coveo/quantic@1.12.6) (2022-03-28)

**Note:** Version bump only for package @coveo/quantic

## [1.12.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.12.4...@coveo/quantic@1.12.5) (2022-03-25)

**Note:** Version bump only for package @coveo/quantic

## [1.12.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.12.3...@coveo/quantic@1.12.4) (2022-03-24)

**Note:** Version bump only for package @coveo/quantic

## [1.12.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.12.2...@coveo/quantic@1.12.3) (2022-03-22)

**Note:** Version bump only for package @coveo/quantic

## [1.12.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.12.1...@coveo/quantic@1.12.2) (2022-03-18)

**Note:** Version bump only for package @coveo/quantic

## [1.12.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.12.0...@coveo/quantic@1.12.1) (2022-03-16)

### Bug Fixes

- **quantic:** persisting case classification values ([#1813](https://github.com/coveo/ui-kit/issues/1813)) ([7c6e7dd](https://github.com/coveo/ui-kit/commit/7c6e7dd6d353a8ae8d72e04e20e835748d4ee577))

# [1.12.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.11.5...@coveo/quantic@1.12.0) (2022-03-16)

### Bug Fixes

- **quantic:** improvement of the display behaviour of the suggestions ([#1815](https://github.com/coveo/ui-kit/issues/1815)) ([6365454](https://github.com/coveo/ui-kit/commit/636545419594a3708ea2c5690023eb9e639f3172))

### Features

- **quantic:** added searchhub and pipeline params to ssb ([#1803](https://github.com/coveo/ui-kit/issues/1803)) ([71e999b](https://github.com/coveo/ui-kit/commit/71e999ba7f0997cd6a97db9319b1156379ea9864))

## [1.11.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.11.4...@coveo/quantic@1.11.5) (2022-03-11)

**Note:** Version bump only for package @coveo/quantic

## [1.11.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.11.3...@coveo/quantic@1.11.4) (2022-03-09)

**Note:** Version bump only for package @coveo/quantic

## [1.11.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.11.2...@coveo/quantic@1.11.3) (2022-03-08)

**Note:** Version bump only for package @coveo/quantic

## [1.11.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.11.1...@coveo/quantic@1.11.2) (2022-03-08)

### Bug Fixes

- **quantic:** not displaying suggestions when they are not among all the available options ([#1791](https://github.com/coveo/ui-kit/issues/1791)) ([185a7aa](https://github.com/coveo/ui-kit/commit/185a7aa78c33e36b717c2d65039daf61b79fd0be))

## [1.11.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.11.0...@coveo/quantic@1.11.1) (2022-03-04)

**Note:** Version bump only for package @coveo/quantic

# [1.11.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.10.2...@coveo/quantic@1.11.0) (2022-03-03)

### Features

- **headless:** added disable facets functionality ([#1735](https://github.com/coveo/ui-kit/issues/1735)) ([c8862de](https://github.com/coveo/ui-kit/commit/c8862de04e92c4cb8c9b8d6f3f2510c6d1fd3ab2))

## [1.10.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.10.1...@coveo/quantic@1.10.2) (2022-03-02)

**Note:** Version bump only for package @coveo/quantic

## [1.10.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.10.0...@coveo/quantic@1.10.1) (2022-02-28)

### Bug Fixes

- **Quantic:** hide error message when fetching new classifications ([#1759](https://github.com/coveo/ui-kit/issues/1759)) ([0665702](https://github.com/coveo/ui-kit/commit/06657025def1fd76dc8fe767656ed64fdc710a87))

# [1.10.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.9.1...@coveo/quantic@1.10.0) (2022-02-28)

### Features

- **quantic:** updating behaviour of QuanticCaseClassification when fetching suggestions ([#1767](https://github.com/coveo/ui-kit/issues/1767)) ([5066107](https://github.com/coveo/ui-kit/commit/50661075fead656f19339e7d3377b7eca07947f2))

## [1.9.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.9.0...@coveo/quantic@1.9.1) (2022-02-28)

### Bug Fixes

- **headless, quantic:** Update analytics events sent when auto selecting the classification with the highest confidence ([#1740](https://github.com/coveo/ui-kit/issues/1740)) ([4145187](https://github.com/coveo/ui-kit/commit/414518781cbb7791b841e9596eb5317608fcb7a7))

# [1.9.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.8.17...@coveo/quantic@1.9.0) (2022-02-25)

### Features

- **case-assist:** add JSDoc support ([#1762](https://github.com/coveo/ui-kit/issues/1762)) ([bdf24cb](https://github.com/coveo/ui-kit/commit/bdf24cb0178b20fa2ff503ad86149cc04d43828b))

## [1.8.17](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.8.16...@coveo/quantic@1.8.17) (2022-02-24)

**Note:** Version bump only for package @coveo/quantic

## [1.8.16](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.8.15...@coveo/quantic@1.8.16) (2022-02-24)

### Bug Fixes

- **quantic:** fix standalone searchbox cypress tests ([#1756](https://github.com/coveo/ui-kit/issues/1756)) ([cf516df](https://github.com/coveo/ui-kit/commit/cf516df1117c8daacac928382eef4a699a000710))

## [1.8.15](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.8.14...@coveo/quantic@1.8.15) (2022-02-21)

**Note:** Version bump only for package @coveo/quantic

## [1.8.14](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.8.13...@coveo/quantic@1.8.14) (2022-02-21)

**Note:** Version bump only for package @coveo/quantic

## [1.8.13](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.8.12...@coveo/quantic@1.8.13) (2022-02-18)

### Bug Fixes

- **quantic:** not trauncate the date in quickview ([#1744](https://github.com/coveo/ui-kit/issues/1744)) ([544bc50](https://github.com/coveo/ui-kit/commit/544bc5012868fda9972a0ba0a2ef0f9013d80f7c))

## [1.8.12](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.8.11...@coveo/quantic@1.8.12) (2022-02-18)

**Note:** Version bump only for package @coveo/quantic

## [1.8.11](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.8.10...@coveo/quantic@1.8.11) (2022-02-16)

**Note:** Version bump only for package @coveo/quantic

## [1.8.10](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.8.9...@coveo/quantic@1.8.10) (2022-02-16)

### Bug Fixes

- **quantic:** fix searchbox button style ([#1739](https://github.com/coveo/ui-kit/issues/1739)) ([19f480f](https://github.com/coveo/ui-kit/commit/19f480f7fa90a7e63088064419c0d08235277604))
- **Quantic:** issue managing two document suggestions with the same title fixed ([#1736](https://github.com/coveo/ui-kit/issues/1736)) ([b34e937](https://github.com/coveo/ui-kit/commit/b34e937730b837a3842a5a916e2f30a37b7cfc4c))

## [1.8.9](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.8.8...@coveo/quantic@1.8.9) (2022-02-16)

### Bug Fixes

- **quantic:** fix quickview title too long ([#1729](https://github.com/coveo/ui-kit/issues/1729)) ([1f0c303](https://github.com/coveo/ui-kit/commit/1f0c3032310bc0ad73f028b33b310d2bf700f336))

## [1.8.8](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.8.7...@coveo/quantic@1.8.8) (2022-02-15)

**Note:** Version bump only for package @coveo/quantic

## [1.8.7](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.8.6...@coveo/quantic@1.8.7) (2022-02-15)

**Note:** Version bump only for package @coveo/quantic

## [1.8.6](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.8.5...@coveo/quantic@1.8.6) (2022-02-14)

### Bug Fixes

- **quantic:** fix flaky tests ([#1713](https://github.com/coveo/ui-kit/issues/1713)) ([21c1685](https://github.com/coveo/ui-kit/commit/21c168544f508a1b9dbf82c5f28e4adcbf8dd34f))

## [1.8.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.8.4...@coveo/quantic@1.8.5) (2022-02-11)

**Note:** Version bump only for package @coveo/quantic

## [1.8.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.8.3...@coveo/quantic@1.8.4) (2022-02-09)

**Note:** Version bump only for package @coveo/quantic

## [1.8.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.8.2...@coveo/quantic@1.8.3) (2022-02-07)

### Bug Fixes

- **headless, quantic:** Prevent search analytics event when using QV in case assist ([#1701](https://github.com/coveo/ui-kit/issues/1701)) ([4c3d63a](https://github.com/coveo/ui-kit/commit/4c3d63aeabed28fe9ca808eb8e1a640f2347143a))

## [1.8.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.8.1...@coveo/quantic@1.8.2) (2022-02-04)

**Note:** Version bump only for package @coveo/quantic

## [1.8.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.8.0...@coveo/quantic@1.8.1) (2022-02-02)

**Note:** Version bump only for package @coveo/quantic

# [1.8.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.7.8...@coveo/quantic@1.8.0) (2022-01-28)

### Features

- **quantic:** Document Suggestion Component ([#1641](https://github.com/coveo/ui-kit/issues/1641)) ([53adfb3](https://github.com/coveo/ui-kit/commit/53adfb343c4c4e80d9b7b04e3dba1edc159705dc))

## [1.7.8](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.7.7...@coveo/quantic@1.7.8) (2022-01-24)

**Note:** Version bump only for package @coveo/quantic

## [1.7.7](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.7.6...@coveo/quantic@1.7.7) (2022-01-21)

### Bug Fixes

- **quantic:** Fix flaky test quickview ([#1692](https://github.com/coveo/ui-kit/issues/1692)) ([d51f7af](https://github.com/coveo/ui-kit/commit/d51f7af5476c110e315b3a3fad2ac0a8b63b6dce))

## [1.7.6](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.7.5...@coveo/quantic@1.7.6) (2022-01-20)

**Note:** Version bump only for package @coveo/quantic

## [1.7.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.7.4...@coveo/quantic@1.7.5) (2022-01-19)

**Note:** Version bump only for package @coveo/quantic

## [1.7.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.7.3...@coveo/quantic@1.7.4) (2022-01-19)

### Bug Fixes

- Typos for occurrences ([a1d0d16](https://github.com/coveo/ui-kit/commit/a1d0d16b0440affeb00118b0b1cfabc5cf9d9cb1))

## [1.7.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.7.2...@coveo/quantic@1.7.3) (2022-01-18)

**Note:** Version bump only for package @coveo/quantic

## [1.7.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.7.1...@coveo/quantic@1.7.2) (2022-01-18)

### Bug Fixes

- **quantic:** added escape util for showing query in rich-text ([#1671](https://github.com/coveo/ui-kit/issues/1671)) ([71670dd](https://github.com/coveo/ui-kit/commit/71670dd2bdbbd1b46ce4a0df57bc7406bd84efa5))

## [1.7.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.7.0...@coveo/quantic@1.7.1) (2022-01-18)

**Note:** Version bump only for package @coveo/quantic

# [1.7.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.6.11...@coveo/quantic@1.7.0) (2022-01-14)

### Features

- **quantic:** Case Classification Component ([#1599](https://github.com/coveo/ui-kit/issues/1599)) ([057c597](https://github.com/coveo/ui-kit/commit/057c5979ea52191aa60e10f30fc436893c41e65e))

## [1.6.11](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.6.10...@coveo/quantic@1.6.11) (2022-01-13)

**Note:** Version bump only for package @coveo/quantic

## [1.6.10](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.6.9...@coveo/quantic@1.6.10) (2022-01-12)

**Note:** Version bump only for package @coveo/quantic

## [1.6.9](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.6.8...@coveo/quantic@1.6.9) (2022-01-12)

**Note:** Version bump only for package @coveo/quantic

## [1.6.8](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.6.7...@coveo/quantic@1.6.8) (2022-01-05)

**Note:** Version bump only for package @coveo/quantic

## [1.6.7](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.6.6...@coveo/quantic@1.6.7) (2022-01-05)

### Bug Fixes

- updated cypress version ([#1633](https://github.com/coveo/ui-kit/issues/1633)) ([c7545a3](https://github.com/coveo/ui-kit/commit/c7545a3d7f8e2135ae20e62e93180210fc001044))

## [1.6.6](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.6.5...@coveo/quantic@1.6.6) (2022-01-05)

**Note:** Version bump only for package @coveo/quantic

## [1.6.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.6.4...@coveo/quantic@1.6.5) (2022-01-04)

**Note:** Version bump only for package @coveo/quantic

## [1.6.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.6.3...@coveo/quantic@1.6.4) (2022-01-04)

### Bug Fixes

- **quantic:** added missing optional chaining ([#1626](https://github.com/coveo/ui-kit/issues/1626)) ([6e6f05a](https://github.com/coveo/ui-kit/commit/6e6f05a5f675bdb02a93ff8e1c291a38d0d9b0b4))

## [1.6.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.6.2...@coveo/quantic@1.6.3) (2022-01-03)

**Note:** Version bump only for package @coveo/quantic

## [1.6.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.6.1...@coveo/quantic@1.6.2) (2021-12-20)

**Note:** Version bump only for package @coveo/quantic

## [1.6.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.6.0...@coveo/quantic@1.6.1) (2021-12-17)

**Note:** Version bump only for package @coveo/quantic

# [1.6.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.5.2...@coveo/quantic@1.6.0) (2021-12-16)

### Features

- **quantic:** quanticCaseAssistInterface component added ([#1602](https://github.com/coveo/ui-kit/issues/1602)) ([05015cf](https://github.com/coveo/ui-kit/commit/05015cf51fc6d51d4c3b99b4f293a0c3e837351a))

## [1.5.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.5.1...@coveo/quantic@1.5.2) (2021-12-16)

### Bug Fixes

- **quantic:** Fix flaky test in E2E facet tests ([#1573](https://github.com/coveo/ui-kit/issues/1573)) ([bd23eef](https://github.com/coveo/ui-kit/commit/bd23eefb1315c0f3c0c06b4e0ea4da4ba7282ec8))
- **quantic:** removed default pipeline value ([#1592](https://github.com/coveo/ui-kit/issues/1592)) ([ab24ea5](https://github.com/coveo/ui-kit/commit/ab24ea52f4027be26a9768e40e29fb6c6b2c71bc))

## [1.5.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.5.0...@coveo/quantic@1.5.1) (2021-12-13)

**Note:** Version bump only for package @coveo/quantic

# [1.5.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.4.0...@coveo/quantic@1.5.0) (2021-12-10)

### Features

- **quantic:** remove old scratch organizations ([#1586](https://github.com/coveo/ui-kit/issues/1586)) ([4966c26](https://github.com/coveo/ui-kit/commit/4966c26ef7a03bd3c8da0034a3a9b59bdda18418))

# [1.4.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.3.0...@coveo/quantic@1.4.0) (2021-12-10)

### Features

- **quantic:** added jsdoc categories ([#1566](https://github.com/coveo/ui-kit/issues/1566)) ([73f383c](https://github.com/coveo/ui-kit/commit/73f383cb0336fc3dec1cc0873313aae31c8415fb))

# [1.3.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.2.2...@coveo/quantic@1.3.0) (2021-12-10)

### Features

- **quantic:** slots added in quick view ([#1575](https://github.com/coveo/ui-kit/issues/1575)) ([06112a1](https://github.com/coveo/ui-kit/commit/06112a1869d67e3ed9271c1c95141962b3b0f9b4))

## [1.2.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.2.1...@coveo/quantic@1.2.2) (2021-12-09)

**Note:** Version bump only for package @coveo/quantic

## [1.2.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.2.0...@coveo/quantic@1.2.1) (2021-12-09)

**Note:** Version bump only for package @coveo/quantic

# [1.2.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.1.11...@coveo/quantic@1.2.0) (2021-12-09)

### Features

- **quantic:** smallest pr ever ([#1563](https://github.com/coveo/ui-kit/issues/1563)) ([52dc6ef](https://github.com/coveo/ui-kit/commit/52dc6efa91ab6772d09c391220c7224956a1cc82))

## [1.1.11](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.1.10...@coveo/quantic@1.1.11) (2021-12-06)

### Bug Fixes

- **quantic:** Allow to display only the range filter when numberOfValues =0 in numeric-facet ([#1512](https://github.com/coveo/ui-kit/issues/1512)) ([28b8368](https://github.com/coveo/ui-kit/commit/28b8368e68544c0f29189454b0579366fac25b8f))

## [1.1.10](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.1.9...@coveo/quantic@1.1.10) (2021-12-06)

**Note:** Version bump only for package @coveo/quantic

## [1.1.9](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.1.8...@coveo/quantic@1.1.9) (2021-12-03)

**Note:** Version bump only for package @coveo/quantic

## [1.1.8](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.1.7...@coveo/quantic@1.1.8) (2021-12-02)

**Note:** Version bump only for package @coveo/quantic

## [1.1.7](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.1.6...@coveo/quantic@1.1.7) (2021-12-02)

**Note:** Version bump only for package @coveo/quantic

## [1.1.6](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.1.5...@coveo/quantic@1.1.6) (2021-12-01)

**Note:** Version bump only for package @coveo/quantic

## [1.1.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.1.4...@coveo/quantic@1.1.5) (2021-12-01)

**Note:** Version bump only for package @coveo/quantic

## [1.1.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.1.3...@coveo/quantic@1.1.4) (2021-12-01)

**Note:** Version bump only for package @coveo/quantic

## [1.1.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.1.2...@coveo/quantic@1.1.3) (2021-12-01)

**Note:** Version bump only for package @coveo/quantic

## [1.1.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.1.1...@coveo/quantic@1.1.2) (2021-11-30)

**Note:** Version bump only for package @coveo/quantic

## [1.1.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.1.0...@coveo/quantic@1.1.1) (2021-11-30)

**Note:** Version bump only for package @coveo/quantic

# [1.1.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.0.6...@coveo/quantic@1.1.0) (2021-11-29)

### Features

- **case-assist:** connect Case Assist analytics client in Headless ([#1518](https://github.com/coveo/ui-kit/issues/1518)) ([6e4a399](https://github.com/coveo/ui-kit/commit/6e4a399dd5187642631e0cca4a3daa3bc99aa26b))

## [1.0.6](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.0.5...@coveo/quantic@1.0.6) (2021-11-26)

**Note:** Version bump only for package @coveo/quantic

## [1.0.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.0.4...@coveo/quantic@1.0.5) (2021-11-26)

**Note:** Version bump only for package @coveo/quantic

## [1.0.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.0.3...@coveo/quantic@1.0.4) (2021-11-26)

**Note:** Version bump only for package @coveo/quantic

## [1.0.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.0.2...@coveo/quantic@1.0.3) (2021-11-25)

**Note:** Version bump only for package @coveo/quantic

## [1.0.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@1.0.1...@coveo/quantic@1.0.2) (2021-11-25)

**Note:** Version bump only for package @coveo/quantic

## [1.0.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.85.10...@coveo/quantic@1.0.1) (2021-11-25)

### Bug Fixes

- **quantic:** fix deployment ([#1520](https://github.com/coveo/ui-kit/issues/1520)) ([9819245](https://github.com/coveo/ui-kit/commit/98192453ecd57369dfb85e20b23c6a628e6fb856))

## [0.85.10](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.85.9...@coveo/quantic@0.85.10) (2021-11-23)

**Note:** Version bump only for package @coveo/quantic

## [0.85.9](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.85.8...@coveo/quantic@0.85.9) (2021-11-23)

**Note:** Version bump only for package @coveo/quantic

## [0.85.8](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.85.7...@coveo/quantic@0.85.8) (2021-11-22)

**Note:** Version bump only for package @coveo/quantic

## [0.85.7](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.85.6...@coveo/quantic@0.85.7) (2021-11-22)

**Note:** Version bump only for package @coveo/quantic

## [0.85.6](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.85.5...@coveo/quantic@0.85.6) (2021-11-18)

**Note:** Version bump only for package @coveo/quantic

## [0.85.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.85.4...@coveo/quantic@0.85.5) (2021-11-17)

### Bug Fixes

- **quantic:** update timeframe facet range validations ([#1488](https://github.com/coveo/ui-kit/issues/1488)) ([a52c9fe](https://github.com/coveo/ui-kit/commit/a52c9fe58b2caab753f6e215d1687f1e13302d6e))

## [0.85.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.85.3...@coveo/quantic@0.85.4) (2021-11-15)

**Note:** Version bump only for package @coveo/quantic

## [0.85.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.85.2...@coveo/quantic@0.85.3) (2021-11-14)

**Note:** Version bump only for package @coveo/quantic

## [0.85.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.85.1...@coveo/quantic@0.85.2) (2021-11-14)

**Note:** Version bump only for package @coveo/quantic

## [0.85.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.85.0...@coveo/quantic@0.85.1) (2021-11-12)

### Bug Fixes

- **quantic:** copy only main headless browser file ([#1480](https://github.com/coveo/ui-kit/issues/1480)) ([11a1549](https://github.com/coveo/ui-kit/commit/11a15498f337f99fd6f2191608312a2387aeaa6c))

# [0.85.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.84.2...@coveo/quantic@0.85.0) (2021-11-10)

### Features

- **quantic:** fixed facet count alignment ([#1467](https://github.com/coveo/ui-kit/issues/1467)) ([ae83e54](https://github.com/coveo/ui-kit/commit/ae83e54386c0c04940323dbb9ad2d8a89cf9d2c8))

## [0.84.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.84.1...@coveo/quantic@0.84.2) (2021-11-10)

**Note:** Version bump only for package @coveo/quantic

## [0.84.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.84.0...@coveo/quantic@0.84.1) (2021-11-10)

### Bug Fixes

- **quantic:** text truncating class returned to container in template ([#1464](https://github.com/coveo/ui-kit/issues/1464)) ([5c4a0af](https://github.com/coveo/ui-kit/commit/5c4a0af951effadbab934a7c1e480abfc15db2d7))

# [0.84.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.83.2...@coveo/quantic@0.84.0) (2021-11-09)

### Bug Fixes

- **quantic:** hide timeframe facet when results do not match the specified timeframes ([#1459](https://github.com/coveo/ui-kit/issues/1459)) ([eebf443](https://github.com/coveo/ui-kit/commit/eebf44305d928eaca82928c146d98084668e1988))

### Features

- **quantic:** removed delimitingCharacter ([#1458](https://github.com/coveo/ui-kit/issues/1458)) ([67c5f91](https://github.com/coveo/ui-kit/commit/67c5f91170e3713193c3c8bcae3ba99f47dde80f))

## [0.83.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.83.1...@coveo/quantic@0.83.2) (2021-11-09)

### Bug Fixes

- **quantic:** added result-template sections and icon maps ([#1442](https://github.com/coveo/ui-kit/issues/1442)) ([40ffb83](https://github.com/coveo/ui-kit/commit/40ffb838f76808ea1e12c6699fbeaa02d72916bd))
- **quantic:** added truncate and removed placeholder min-width ([#1452](https://github.com/coveo/ui-kit/issues/1452)) ([4beeec4](https://github.com/coveo/ui-kit/commit/4beeec487eb9f2bce6aec157606afd5240b00da6))
- **quantic:** fixed validation bug with numeric facet ([#1457](https://github.com/coveo/ui-kit/issues/1457)) ([d1bca6e](https://github.com/coveo/ui-kit/commit/d1bca6e5b36374ae425e4c850b45967d79536dab))
- **quantic:** remove timeframe facet from community builder ([#1451](https://github.com/coveo/ui-kit/issues/1451)) ([ddc9c6c](https://github.com/coveo/ui-kit/commit/ddc9c6c79aebd9b2f204712d4ce220732b9c5314))
- **quantic:** removed onchange handlers causing error ([#1454](https://github.com/coveo/ui-kit/issues/1454)) ([aebb895](https://github.com/coveo/ui-kit/commit/aebb895b2dfdc90ddb11dc379bede7399033e776))
- **quantic:** various timeframe facet issues ([#1456](https://github.com/coveo/ui-kit/issues/1456)) ([9df126c](https://github.com/coveo/ui-kit/commit/9df126c167f3b8b54f621dff5512bc8acfc4b85d))

## [0.83.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.83.0...@coveo/quantic@0.83.1) (2021-11-08)

### Bug Fixes

- **quantic:** fix facet manager issue in local dev server ([#1450](https://github.com/coveo/ui-kit/issues/1450)) ([7f0349e](https://github.com/coveo/ui-kit/commit/7f0349e6323f5bd61f115f5093b566d4686bd2c2))

# [0.83.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.82.0...@coveo/quantic@0.83.0) (2021-11-08)

### Bug Fixes

- **quantic:** support facet with child elements in facet manager ([#1443](https://github.com/coveo/ui-kit/issues/1443)) ([9842a2e](https://github.com/coveo/ui-kit/commit/9842a2ea3e61a0184db6622e008e1ce8f89c3964))

### Features

- **quantic:** add timeframe facet ([#1438](https://github.com/coveo/ui-kit/issues/1438)) ([d31aab6](https://github.com/coveo/ui-kit/commit/d31aab692230899bc1601ac16bc40ce4e5d6caba))

# [0.82.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.81.0...@coveo/quantic@0.82.0) (2021-11-05)

### Features

- **quantic:** added ResultList E2E tests ([#1428](https://github.com/coveo/ui-kit/issues/1428)) ([211af9b](https://github.com/coveo/ui-kit/commit/211af9bb2d56444c8e013f456fe70eeebb6a1a21))

# [0.81.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.80.7...@coveo/quantic@0.81.0) (2021-11-03)

### Features

- **quantic:** component metadata changes ([#1393](https://github.com/coveo/ui-kit/issues/1393)) ([e076bba](https://github.com/coveo/ui-kit/commit/e076bbad1b52b2cf102a9f409fd2fad1dfb6acfe))

## [0.80.7](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.80.6...@coveo/quantic@0.80.7) (2021-11-02)

### Bug Fixes

- **ci:** update production and qa docker containers ([#1423](https://github.com/coveo/ui-kit/issues/1423)) ([946a057](https://github.com/coveo/ui-kit/commit/946a057933dff770d1806a907de3fe30bdce1049))

## [0.80.6](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.80.5...@coveo/quantic@0.80.6) (2021-11-02)

### Bug Fixes

- **quantic:** changed quickview style and placement ([#1407](https://github.com/coveo/ui-kit/issues/1407)) ([19b62c1](https://github.com/coveo/ui-kit/commit/19b62c1bd8a618ffdbd96e863c7079140cf9161e))
- **quantic:** wrap number props ([#1422](https://github.com/coveo/ui-kit/issues/1422)) ([7aa18e9](https://github.com/coveo/ui-kit/commit/7aa18e90c91bc9d6985efbb776dd40d1ebbf460b))

## [0.80.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.80.4...@coveo/quantic@0.80.5) (2021-11-02)

### Bug Fixes

- **quantic:** hide facet search when there are fewer values than max ([#1402](https://github.com/coveo/ui-kit/issues/1402)) ([40f5903](https://github.com/coveo/ui-kit/commit/40f5903d94bcc005de6eb2ff5fa0a474fdd6223b))

## [0.80.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.80.3...@coveo/quantic@0.80.4) (2021-11-01)

**Note:** Version bump only for package @coveo/quantic

## [0.80.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.80.2...@coveo/quantic@0.80.3) (2021-11-01)

**Note:** Version bump only for package @coveo/quantic

## [0.80.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.80.1...@coveo/quantic@0.80.2) (2021-11-01)

**Note:** Version bump only for package @coveo/quantic

## [0.80.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.80.0...@coveo/quantic@0.80.1) (2021-10-29)

### Bug Fixes

- **quantic:** category facet parent alignment ([#1400](https://github.com/coveo/ui-kit/issues/1400)) ([0d3b2d4](https://github.com/coveo/ui-kit/commit/0d3b2d4e45ddb7e0e3fc2f3263f216b75f1d076d))

# [0.80.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.79.2...@coveo/quantic@0.80.0) (2021-10-29)

### Features

- **quantic:** added quickview component ([#1382](https://github.com/coveo/ui-kit/issues/1382)) ([39e0902](https://github.com/coveo/ui-kit/commit/39e090235485bed0966a686a8e24877cda4c48ab))

## [0.79.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.79.1...@coveo/quantic@0.79.2) (2021-10-28)

**Note:** Version bump only for package @coveo/quantic

## [0.79.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.79.0...@coveo/quantic@0.79.1) (2021-10-28)

### Bug Fixes

- **quantic:** improvements to numeric facet input validation ([#1396](https://github.com/coveo/ui-kit/issues/1396)) ([2c203cf](https://github.com/coveo/ui-kit/commit/2c203cf35696a5f1faeed95549184c85e93ccbed))

# [0.79.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.78.4...@coveo/quantic@0.79.0) (2021-10-27)

### Features

- **quantic:** add detailed reporter for Cypress tests ([#1372](https://github.com/coveo/ui-kit/issues/1372)) ([43fed34](https://github.com/coveo/ui-kit/commit/43fed34b7684a383372839ce299e11b48846ab3c))

## [0.78.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.78.3...@coveo/quantic@0.78.4) (2021-10-27)

**Note:** Version bump only for package @coveo/quantic

## [0.78.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.78.2...@coveo/quantic@0.78.3) (2021-10-25)

**Note:** Version bump only for package @coveo/quantic

## [0.78.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.78.1...@coveo/quantic@0.78.2) (2021-10-20)

### Bug Fixes

- **quantic:** use object type ([#1368](https://github.com/coveo/ui-kit/issues/1368)) ([359ec24](https://github.com/coveo/ui-kit/commit/359ec2478d18b9378b1be8aa19df97c6dacf7456))

## [0.78.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.78.0...@coveo/quantic@0.78.1) (2021-10-20)

**Note:** Version bump only for package @coveo/quantic

# [0.78.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.77.2...@coveo/quantic@0.78.0) (2021-10-19)

### Bug Fixes

- **quantic:** added error condition on placeholder ([#1344](https://github.com/coveo/ui-kit/issues/1344)) ([6bb9766](https://github.com/coveo/ui-kit/commit/6bb9766ff3a0bbc9217955589a59a77b8ef97744))
- **quantic:** css fixed for searchbox ([#1351](https://github.com/coveo/ui-kit/issues/1351)) ([d4637e2](https://github.com/coveo/ui-kit/commit/d4637e2a32acd8a1c6e9125ed5bcf89f7bef1f7a))
- **quantic:** joining multiple types when parsing jsdoc ([#1353](https://github.com/coveo/ui-kit/issues/1353)) ([8a711c3](https://github.com/coveo/ui-kit/commit/8a711c383f4348358fb1061483357e9dba111f37))

### Features

- **quantic:** set default tab is-active ([#1354](https://github.com/coveo/ui-kit/issues/1354)) ([6b013c8](https://github.com/coveo/ui-kit/commit/6b013c82a8a11d82c5d06eb49dcddcb20e27cb96))

## [0.77.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.77.1...@coveo/quantic@0.77.2) (2021-10-18)

### Bug Fixes

- **quantic:** disable flaky facet test ([#1350](https://github.com/coveo/ui-kit/issues/1350)) ([e9943ee](https://github.com/coveo/ui-kit/commit/e9943eef1216f5609f95e3c62f8ec1e12edfb90e))

## [0.77.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.77.0...@coveo/quantic@0.77.1) (2021-10-18)

### Bug Fixes

- **quantic:** removed some styling on quanticError to fix alignment ([#1345](https://github.com/coveo/ui-kit/issues/1345)) ([b80d54b](https://github.com/coveo/ui-kit/commit/b80d54b3883ea8eb63dba2763d071c118a117b1a))

# [0.77.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.76.2...@coveo/quantic@0.77.0) (2021-10-18)

### Features

- **quantic:** add tests for the Quantic Tab component ([#1341](https://github.com/coveo/ui-kit/issues/1341)) ([70ed75d](https://github.com/coveo/ui-kit/commit/70ed75dca37a615e434376a4cb49a9f65654987a))
- **quantic:** added knowledge article detection to quanticLabel ([#1346](https://github.com/coveo/ui-kit/issues/1346)) ([3a22c07](https://github.com/coveo/ui-kit/commit/3a22c073a73dd47e5e6230be1d2361ef627a6374))

## [0.76.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.76.1...@coveo/quantic@0.76.2) (2021-10-15)

### Bug Fixes

- **quantic:** replaced event detail content with primitive type ([#1342](https://github.com/coveo/ui-kit/issues/1342)) ([16c45bf](https://github.com/coveo/ui-kit/commit/16c45bf7e3432174197483272451f8fd4134570b))

## [0.76.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.76.0...@coveo/quantic@0.76.1) (2021-10-15)

### Bug Fixes

- **quantic:** fixed sort value not being updating and added FT ([#1336](https://github.com/coveo/ui-kit/issues/1336)) ([be64989](https://github.com/coveo/ui-kit/commit/be64989692fdf033163d697fcaab6c3993442ddc))
- **quantic:** missing wait for search request ([#1338](https://github.com/coveo/ui-kit/issues/1338)) ([32641ae](https://github.com/coveo/ui-kit/commit/32641ae03029101a33e4a82ecd889fd60c1f4d24))

# [0.76.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.75.0...@coveo/quantic@0.76.0) (2021-10-14)

### Features

- **quantic:** add tests for the QuanticResultsPerPage component ([#1329](https://github.com/coveo/ui-kit/issues/1329)) ([621ed70](https://github.com/coveo/ui-kit/commit/621ed70173fea19aeb22185683ae0be9a5d55e7e))

# [0.75.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.74.1...@coveo/quantic@0.75.0) (2021-10-14)

### Features

- **quantic:** persist Salesforce examples community as code ([#1330](https://github.com/coveo/ui-kit/issues/1330)) ([ea6cec9](https://github.com/coveo/ui-kit/commit/ea6cec93c6cebb6ef3aeb55f65844e0db75df711))

## [0.74.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.74.0...@coveo/quantic@0.74.1) (2021-10-14)

### Bug Fixes

- **quantic:** wait for community to be ready ([#1331](https://github.com/coveo/ui-kit/issues/1331)) ([21807f9](https://github.com/coveo/ui-kit/commit/21807f96a9cfcfc1845d3c5234718847134a3e60))

# [0.74.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.73.0...@coveo/quantic@0.74.0) (2021-10-14)

### Features

- **quantic:** Add custom filter functionality to numeric facets ([#1258](https://github.com/coveo/ui-kit/issues/1258)) ([3f61382](https://github.com/coveo/ui-kit/commit/3f613824bceb744b5e47456b62c17a495d0a4971))
- **quantic:** added placeholder component ([#1319](https://github.com/coveo/ui-kit/issues/1319)) ([37751f3](https://github.com/coveo/ui-kit/commit/37751f3c3f832dce2de8796d13f473430b6493a1))

# [0.73.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.72.1...@coveo/quantic@0.73.0) (2021-10-13)

### Features

- **quantic:** add facet manager component ([#1305](https://github.com/coveo/ui-kit/issues/1305)) ([4d9c1c9](https://github.com/coveo/ui-kit/commit/4d9c1c9a936a85cfa8efb23374378bf2116a23a5))

## [0.72.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.72.0...@coveo/quantic@0.72.1) (2021-10-12)

### Bug Fixes

- **quantic:** fixed link behaviour ([#1307](https://github.com/coveo/ui-kit/issues/1307)) ([3c30511](https://github.com/coveo/ui-kit/commit/3c3051188b232b20fc29f62753e481a870f8ef4b))

# [0.72.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.71.4...@coveo/quantic@0.72.0) (2021-10-12)

### Bug Fixes

- **quantic:** align show more button ([#1308](https://github.com/coveo/ui-kit/issues/1308)) ([316968c](https://github.com/coveo/ui-kit/commit/316968cb7faf49dd25556aa9fabb6d922bb572c6))
- **quantic:** Remove NumberOfSecond at the end of query summary message ([#1297](https://github.com/coveo/ui-kit/issues/1297)) ([681a881](https://github.com/coveo/ui-kit/commit/681a88138b4c8433cb00b01510aacee94058f51a))

### Features

- **quantic:** Improvements to default and example result templates ([#1300](https://github.com/coveo/ui-kit/issues/1300)) ([b02c8c9](https://github.com/coveo/ui-kit/commit/b02c8c98ec98d755178f438efc2cf178605be32a))

## [0.71.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.71.3...@coveo/quantic@0.71.4) (2021-10-07)

### Bug Fixes

- **quantic:** fix alignement for sort when query is too long ([#1296](https://github.com/coveo/ui-kit/issues/1296)) ([9e00110](https://github.com/coveo/ui-kit/commit/9e00110c7dc37016066b1dc2925f0fdc69f3302c))

## [0.71.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.71.2...@coveo/quantic@0.71.3) (2021-10-07)

**Note:** Version bump only for package @coveo/quantic

## [0.71.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.71.1...@coveo/quantic@0.71.2) (2021-10-06)

**Note:** Version bump only for package @coveo/quantic

## [0.71.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.71.0...@coveo/quantic@0.71.1) (2021-10-06)

### Bug Fixes

- **quantic:** fixed filter number of results alignment ([#1284](https://github.com/coveo/ui-kit/issues/1284)) ([774b233](https://github.com/coveo/ui-kit/commit/774b233c6cc0aee016c3d30c7dfc2cbd1e4d52a7))

# [0.71.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.70.2...@coveo/quantic@0.71.0) (2021-10-05)

### Features

- **quantic:** add pager end to end tests ([#1286](https://github.com/coveo/ui-kit/issues/1286)) ([0b5ce82](https://github.com/coveo/ui-kit/commit/0b5ce82f6c4fdc34597c40ba2c8db401dd957990))

## [0.70.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.70.1...@coveo/quantic@0.70.2) (2021-10-05)

**Note:** Version bump only for package @coveo/quantic

## [0.70.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.70.0...@coveo/quantic@0.70.1) (2021-10-04)

**Note:** Version bump only for package @coveo/quantic

# [0.70.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.69.0...@coveo/quantic@0.70.0) (2021-10-04)

### Bug Fixes

- **quantic:** fixed clear filter button alignment ([#1282](https://github.com/coveo/ui-kit/issues/1282)) ([a897d4c](https://github.com/coveo/ui-kit/commit/a897d4c7da745a04b9f8ef5dace267e588f1de99))
- **quantic:** update to breadcrumb style ([#1283](https://github.com/coveo/ui-kit/issues/1283)) ([57a7b3d](https://github.com/coveo/ui-kit/commit/57a7b3d7951b0b317bdde2e57d0d5652109c4e7d))

### Features

- **quantic:** added jsdoc generated documentation ([#1255](https://github.com/coveo/ui-kit/issues/1255)) ([a37a23f](https://github.com/coveo/ui-kit/commit/a37a23f6c93ccd3bd2929c49395cbc7c1e21a6bf)), closes [#1264](https://github.com/coveo/ui-kit/issues/1264)

# [0.69.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.68.0...@coveo/quantic@0.69.0) (2021-10-04)

### Features

- **quantic:** adding quantic tests in build pipeline ([#1200](https://github.com/coveo/ui-kit/issues/1200)) ([e8f1d3c](https://github.com/coveo/ui-kit/commit/e8f1d3cc310e061bcfa265b94d3e4cd6f9f75092))

# [0.68.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.67.0...@coveo/quantic@0.68.0) (2021-10-01)

### Features

- **quantic:** added some missing facet options ([#1277](https://github.com/coveo/ui-kit/issues/1277)) ([e7c9c56](https://github.com/coveo/ui-kit/commit/e7c9c56160599942874396ea90c713104bf343bd))

# [0.67.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.66.1...@coveo/quantic@0.67.0) (2021-10-01)

### Features

- **quantic:** tab expression default ([#1279](https://github.com/coveo/ui-kit/issues/1279)) ([5ff672c](https://github.com/coveo/ui-kit/commit/5ff672ce3534e3b8b96b0789a11cf7966619b761))

## [0.66.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.66.0...@coveo/quantic@0.66.1) (2021-09-30)

### Bug Fixes

- **quantic:** fix broken Cypress test ([#1265](https://github.com/coveo/ui-kit/issues/1265)) ([265dbe1](https://github.com/coveo/ui-kit/commit/265dbe16f002ffe8841fb64f4acd7d2ad3cb61e9))

# [0.66.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.65.0...@coveo/quantic@0.66.0) (2021-09-29)

### Features

- **quantic:** add apache 2.0 license ([#1270](https://github.com/coveo/ui-kit/issues/1270)) ([317ce6a](https://github.com/coveo/ui-kit/commit/317ce6a8523c7acd4eed2b52cff85c85f115ff62))

# [0.65.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.64.8...@coveo/quantic@0.65.0) (2021-09-29)

### Features

- **quantic:** added some missing component options ([#1256](https://github.com/coveo/ui-kit/issues/1256)) ([207e3e4](https://github.com/coveo/ui-kit/commit/207e3e4d0d499386b63cb2e6c0ff24c841d353f2))
- **quantic:** facet onhover style and display as link ([#1253](https://github.com/coveo/ui-kit/issues/1253)) ([2cb9e99](https://github.com/coveo/ui-kit/commit/2cb9e993c417a5475715bc948cf63812d46ba901))

## [0.64.8](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.64.7...@coveo/quantic@0.64.8) (2021-09-28)

**Note:** Version bump only for package @coveo/quantic

## [0.64.7](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.64.6...@coveo/quantic@0.64.7) (2021-09-28)

**Note:** Version bump only for package @coveo/quantic

## [0.64.6](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.64.5...@coveo/quantic@0.64.6) (2021-09-28)

### Bug Fixes

- **quantic:** improve/add missing quantic facet tests ([#1244](https://github.com/coveo/ui-kit/issues/1244)) ([49ea3f7](https://github.com/coveo/ui-kit/commit/49ea3f7c5d5a85255996f93db3ad3a0ab71c5465))

## [0.64.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.64.4...@coveo/quantic@0.64.5) (2021-09-27)

**Note:** Version bump only for package @coveo/quantic

## [0.64.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.64.3...@coveo/quantic@0.64.4) (2021-09-23)

### Bug Fixes

- **quantic:** fix the facet when click on collapse/expand button ([#1235](https://github.com/coveo/ui-kit/issues/1235)) ([45096b5](https://github.com/coveo/ui-kit/commit/45096b5bec32480fba43fff6c52254983fe39533))

## [0.64.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.64.2...@coveo/quantic@0.64.3) (2021-09-22)

### Bug Fixes

- **quantic:** fixed quantic RecentQueries onClick issue ([#1198](https://github.com/coveo/ui-kit/issues/1198)) ([9346062](https://github.com/coveo/ui-kit/commit/934606238a244f74faed0a6fc7f21df1bae731d0))

## [0.64.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.64.1...@coveo/quantic@0.64.2) (2021-09-21)

### Bug Fixes

- **quantic:** inverse button color ([#1217](https://github.com/coveo/ui-kit/issues/1217)) ([5e3bf4d](https://github.com/coveo/ui-kit/commit/5e3bf4d9c4648f806a3cbf9953bddf25e2623386))

## [0.64.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.64.0...@coveo/quantic@0.64.1) (2021-09-21)

**Note:** Version bump only for package @coveo/quantic

# [0.64.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.63.5...@coveo/quantic@0.64.0) (2021-09-20)

### Features

- **quantic:** Update hierarchic facet ([#1135](https://github.com/coveo/ui-kit/issues/1135)) ([f277dd3](https://github.com/coveo/ui-kit/commit/f277dd3457b0248fa182cc41d32432e00237336f))

## [0.63.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.63.4...@coveo/quantic@0.63.5) (2021-09-20)

**Note:** Version bump only for package @coveo/quantic

## [0.63.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.63.3...@coveo/quantic@0.63.4) (2021-09-16)

### Bug Fixes

- **quantic:** card and facet style changes ([#1205](https://github.com/coveo/ui-kit/issues/1205)) ([7b874ca](https://github.com/coveo/ui-kit/commit/7b874ca4a81418a63e9c57744beeb09f85592c15))

## [0.63.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.63.2...@coveo/quantic@0.63.3) (2021-09-15)

**Note:** Version bump only for package @coveo/quantic

## [0.63.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.63.1...@coveo/quantic@0.63.2) (2021-09-14)

### Bug Fixes

- **quantic:** fixed standalone searchbox issues ([#1190](https://github.com/coveo/ui-kit/issues/1190)) ([57f0af0](https://github.com/coveo/ui-kit/commit/57f0af0d2b38edde3f733f5083a768238196cbd8))
- **quantic:** merge error went through ([#1204](https://github.com/coveo/ui-kit/issues/1204)) ([a75d6e1](https://github.com/coveo/ui-kit/commit/a75d6e17935bc3dce8581f2eb8fe50080e7924c9))

## [0.63.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.63.0...@coveo/quantic@0.63.1) (2021-09-14)

**Note:** Version bump only for package @coveo/quantic

# [0.63.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.62.0...@coveo/quantic@0.63.0) (2021-09-13)

### Features

- **quantic:** add quantic facet tests ([#1189](https://github.com/coveo/ui-kit/issues/1189)) ([bb1b89f](https://github.com/coveo/ui-kit/commit/bb1b89f51592c993384fe27fb5377532129f3eed))

# [0.62.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.61.0...@coveo/quantic@0.62.0) (2021-09-13)

### Features

- **quantic:** changes to initialize function header ([#1193](https://github.com/coveo/ui-kit/issues/1193)) ([5bd0ed9](https://github.com/coveo/ui-kit/commit/5bd0ed9ff4a392e6c5fa5cc0f42a23303c3d9bb1))

# [0.61.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.60.0...@coveo/quantic@0.61.0) (2021-09-10)

### Features

- **quantic:** Add card container component ([#1188](https://github.com/coveo/ui-kit/issues/1188)) ([f4904bc](https://github.com/coveo/ui-kit/commit/f4904bc10931dd7c315720a3046f1cf189105621))

# [0.60.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.59.0...@coveo/quantic@0.60.0) (2021-09-09)

### Features

- **quantic:** added recent-queries component ([#1149](https://github.com/coveo/ui-kit/issues/1149)) ([d4dd34c](https://github.com/coveo/ui-kit/commit/d4dd34ce73ad6809ce2b64440bdffc72dfb86a66))

# [0.59.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.58.0...@coveo/quantic@0.59.0) (2021-09-07)

### Features

- **quantic:** add doc to help adding tests ([#1173](https://github.com/coveo/ui-kit/issues/1173)) ([5b24659](https://github.com/coveo/ui-kit/commit/5b246590bced3ac0412eed46f7c70ffa8eaa94b6))

# [0.58.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.57.2...@coveo/quantic@0.58.0) (2021-09-05)

### Features

- **quantic:** facet refactoring ([#1179](https://github.com/coveo/ui-kit/issues/1179)) ([f14f3db](https://github.com/coveo/ui-kit/commit/f14f3dbbd1212c79d258990f979b99579813a36b))

## [0.57.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.57.1...@coveo/quantic@0.57.2) (2021-09-03)

### Bug Fixes

- **quantic:** added facetid ([#1178](https://github.com/coveo/ui-kit/issues/1178)) ([71c6e08](https://github.com/coveo/ui-kit/commit/71c6e0863154235f8d8d31bd91a2c683644fd52c))

## [0.57.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.57.0...@coveo/quantic@0.57.1) (2021-09-03)

**Note:** Version bump only for package @coveo/quantic

# [0.57.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.56.0...@coveo/quantic@0.57.0) (2021-09-03)

### Bug Fixes

- **quantic:** typo in label names ([#1174](https://github.com/coveo/ui-kit/issues/1174)) ([aa6690a](https://github.com/coveo/ui-kit/commit/aa6690afccf38702b704b0ef5f6216d9984cab4f))

### Features

- **quantic:** script community deployment ([#1158](https://github.com/coveo/ui-kit/issues/1158)) ([dafeb5c](https://github.com/coveo/ui-kit/commit/dafeb5c024fe804c07efac63bad818587ad03b1d))

# [0.56.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.55.1...@coveo/quantic@0.56.0) (2021-09-02)

### Features

- **quantic:** added RecentResults component ([#1160](https://github.com/coveo/ui-kit/issues/1160)) ([0c0dba4](https://github.com/coveo/ui-kit/commit/0c0dba4dbad2ac95055d8155adfbc7cf6ce2e4b8))
- **quantic:** migrate all tests to community ([#1147](https://github.com/coveo/ui-kit/issues/1147)) ([3e4dcf8](https://github.com/coveo/ui-kit/commit/3e4dcf8510ad0d7a33d1793fc93041b5e8e231d7))

## [0.55.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.55.0...@coveo/quantic@0.55.1) (2021-09-01)

**Note:** Version bump only for package @coveo/quantic

# [0.55.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.54.1...@coveo/quantic@0.55.0) (2021-08-31)

### Features

- **quantic:** add component specific end-to-end tests using Salesforce example community ([#1027](https://github.com/coveo/ui-kit/issues/1027)) ([c05adf6](https://github.com/coveo/ui-kit/commit/c05adf661a86e6b40034087fea6bcad7cd76d3d5))

## [0.54.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.54.0...@coveo/quantic@0.54.1) (2021-08-31)

**Note:** Version bump only for package @coveo/quantic

# [0.54.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.53.4...@coveo/quantic@0.54.0) (2021-08-30)

### Features

- **quantic:** added props to facets ([#1122](https://github.com/coveo/ui-kit/issues/1122)) ([e578eff](https://github.com/coveo/ui-kit/commit/e578eff2e06775cb5bf606ba94956b0d4b292a2d))

## [0.53.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.53.3...@coveo/quantic@0.53.4) (2021-08-30)

### Bug Fixes

- **quantic:** pluralization with en-CA locale ([#1136](https://github.com/coveo/ui-kit/issues/1136)) ([03125d6](https://github.com/coveo/ui-kit/commit/03125d6db5e70bf9ff925a1a6e9eb224e6d131ca))

## [0.53.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.53.2...@coveo/quantic@0.53.3) (2021-08-30)

**Note:** Version bump only for package @coveo/quantic

## [0.53.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.53.1...@coveo/quantic@0.53.2) (2021-08-27)

**Note:** Version bump only for package @coveo/quantic

## [0.53.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.53.0...@coveo/quantic@0.53.1) (2021-08-26)

**Note:** Version bump only for package @coveo/quantic

# [0.53.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.52.4...@coveo/quantic@0.53.0) (2021-08-26)

### Features

- **quantic:** add basic cypress tests ([#951](https://github.com/coveo/ui-kit/issues/951)) ([0922bcb](https://github.com/coveo/ui-kit/commit/0922bcb1888adbad0846230b19b971d221d780fb))

## [0.52.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.52.3...@coveo/quantic@0.52.4) (2021-08-25)

### Bug Fixes

- **quantic:** shorten localized string description ([#1128](https://github.com/coveo/ui-kit/issues/1128)) ([75e58ec](https://github.com/coveo/ui-kit/commit/75e58ece559ab791e5270a52a018a32808fd675b))

## [0.52.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.52.2...@coveo/quantic@0.52.3) (2021-08-25)

**Note:** Version bump only for package @coveo/quantic

## [0.52.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.52.1...@coveo/quantic@0.52.2) (2021-08-25)

**Note:** Version bump only for package @coveo/quantic

## [0.52.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.52.0...@coveo/quantic@0.52.1) (2021-08-23)

**Note:** Version bump only for package @coveo/quantic

# [0.52.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.51.1...@coveo/quantic@0.52.0) (2021-08-23)

### Features

- **quantic:** add tab component ([#1114](https://github.com/coveo/ui-kit/issues/1114)) ([182b5c3](https://github.com/coveo/ui-kit/commit/182b5c32585aeb46cc3f37c0739b7b18ab2a1c3e))

## [0.51.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.51.0...@coveo/quantic@0.51.1) (2021-08-20)

**Note:** Version bump only for package @coveo/quantic

# [0.51.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.50.1...@coveo/quantic@0.51.0) (2021-08-20)

### Features

- **quantic:** standalone search box ([#1107](https://github.com/coveo/ui-kit/issues/1107)) ([88b26bb](https://github.com/coveo/ui-kit/commit/88b26bbf3a148cb77ce66cb0b1a7d5c9f77275bc))

## [0.50.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.50.0...@coveo/quantic@0.50.1) (2021-08-19)

**Note:** Version bump only for package @coveo/quantic

# [0.50.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.49.2...@coveo/quantic@0.50.0) (2021-08-19)

### Features

- **quantic:** added optional chaining ([#1104](https://github.com/coveo/ui-kit/issues/1104)) ([d85c9e4](https://github.com/coveo/ui-kit/commit/d85c9e4e5fcde7255850b576350c6b5a6e02bc2f))

## [0.49.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.49.1...@coveo/quantic@0.49.2) (2021-08-18)

**Note:** Version bump only for package @coveo/quantic

## [0.49.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.49.0...@coveo/quantic@0.49.1) (2021-08-18)

**Note:** Version bump only for package @coveo/quantic

# [0.49.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.48.1...@coveo/quantic@0.49.0) (2021-08-17)

### Features

- **quantic:** merge facet value components into one ([#1085](https://github.com/coveo/ui-kit/issues/1085)) ([6fa7fd0](https://github.com/coveo/ui-kit/commit/6fa7fd0964a18c50160daefd9713e9a48b0af8dc))

## [0.48.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.48.0...@coveo/quantic@0.48.1) (2021-08-17)

**Note:** Version bump only for package @coveo/quantic

# [0.48.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.47.0...@coveo/quantic@0.48.0) (2021-08-16)

### Features

- **quantic:** add quantic-search-box-suggestions-list component ([#1071](https://github.com/coveo/ui-kit/issues/1071)) ([7179311](https://github.com/coveo/ui-kit/commit/717931144af95204d235fc471d285eb463fdd2bc))

# [0.47.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.46.0...@coveo/quantic@0.47.0) (2021-08-16)

### Features

- **quantic:** SFINT-3987 Quantic QueryError component ([#990](https://github.com/coveo/ui-kit/issues/990)) ([43e3db2](https://github.com/coveo/ui-kit/commit/43e3db2731e496c0479c4679c3f088da3fc8cd02))

# [0.46.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.45.0...@coveo/quantic@0.46.0) (2021-08-13)

### Features

- **quantic:** update facets look and functionality ([#1011](https://github.com/coveo/ui-kit/issues/1011)) ([23efb05](https://github.com/coveo/ui-kit/commit/23efb0537cca1546e2e272c407ce6a14ea1a6722))

# [0.45.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.44.1...@coveo/quantic@0.45.0) (2021-08-11)

### Features

- **quantic:** create quantic package for salesforce using github actions ([#1072](https://github.com/coveo/ui-kit/issues/1072)) ([9144464](https://github.com/coveo/ui-kit/commit/91444648b7427575688cd3e08bb0e5761675b8db))

## [0.44.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.44.0...@coveo/quantic@0.44.1) (2021-08-10)

**Note:** Version bump only for package @coveo/quantic

# [0.44.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.43.1...@coveo/quantic@0.44.0) (2021-08-10)

### Features

- **quantic:** Quantic No Results Page Component ([#1009](https://github.com/coveo/ui-kit/issues/1009)) ([6b7d859](https://github.com/coveo/ui-kit/commit/6b7d8592b706a4cec30e1d2af28f5ff3e7843fca))

## [0.43.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.43.0...@coveo/quantic@0.43.1) (2021-08-10)

**Note:** Version bump only for package @coveo/quantic

# [0.43.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.42.3...@coveo/quantic@0.43.0) (2021-08-09)

### Features

- **quantic:** url sync event not working correctly due to missing binding ([#1068](https://github.com/coveo/ui-kit/issues/1068)) ([bbab918](https://github.com/coveo/ui-kit/commit/bbab918b424b5f26757c5308f3a5f483b933f21e))

## [0.42.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.42.2...@coveo/quantic@0.42.3) (2021-08-05)

**Note:** Version bump only for package @coveo/quantic

## [0.42.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.42.1...@coveo/quantic@0.42.2) (2021-08-03)

### Bug Fixes

- **quantic:** add default checked sort criterion and fix label wrap in quanticSort ([#1030](https://github.com/coveo/ui-kit/issues/1030)) ([1be19fc](https://github.com/coveo/ui-kit/commit/1be19fcfe4db052af204bfb7679826a46cb133f5))

## [0.42.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.42.0...@coveo/quantic@0.42.1) (2021-08-02)

**Note:** Version bump only for package @coveo/quantic

# [0.42.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.41.1...@coveo/quantic@0.42.0) (2021-08-02)

### Features

- **quantic:** added url manager to searchinterface ([#1017](https://github.com/coveo/ui-kit/issues/1017)) ([a9f5497](https://github.com/coveo/ui-kit/commit/a9f54975efc81305ac52bf93f4db7486ac838c31))

## [0.41.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.41.0...@coveo/quantic@0.41.1) (2021-07-30)

**Note:** Version bump only for package @coveo/quantic

# [0.41.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.40.4...@coveo/quantic@0.41.0) (2021-07-29)

### Features

- **quantic:** Update quantic-pager , quantic-results-per-page and quantic-sort ([#1008](https://github.com/coveo/ui-kit/issues/1008)) ([f86d5ad](https://github.com/coveo/ui-kit/commit/f86d5ad3f70a18c4bbc72279910f5e1c43838fe9))

## [0.40.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.40.3...@coveo/quantic@0.40.4) (2021-07-28)

**Note:** Version bump only for package @coveo/quantic

## [0.40.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.40.2...@coveo/quantic@0.40.3) (2021-07-28)

**Note:** Version bump only for package @coveo/quantic

## [0.40.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.40.1...@coveo/quantic@0.40.2) (2021-07-28)

**Note:** Version bump only for package @coveo/quantic

## [0.40.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.40.0...@coveo/quantic@0.40.1) (2021-07-28)

**Note:** Version bump only for package @coveo/quantic

# [0.40.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.39.0...@coveo/quantic@0.40.0) (2021-07-26)

### Features

- **quantic:** update sortBy look ([#976](https://github.com/coveo/ui-kit/issues/976)) ([9c4f310](https://github.com/coveo/ui-kit/commit/9c4f310bc8f24603c3ce07984ec96ca3dc963566))

# [0.39.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.38.0...@coveo/quantic@0.39.0) (2021-07-26)

### Features

- **quantic:** create-and-promote-quantic-package-with-github-actions ([#959](https://github.com/coveo/ui-kit/issues/959)) ([2d20100](https://github.com/coveo/ui-kit/commit/2d2010063aee99a22e9706cc21ef877eff5539fe))

# [0.38.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.37.1...@coveo/quantic@0.38.0) (2021-07-23)

### Features

- **quantic:** added localization for component labels ([#985](https://github.com/coveo/ui-kit/issues/985)) ([f9d1e04](https://github.com/coveo/ui-kit/commit/f9d1e04207485aaf79e50666227ef379ffa49dca))

## [0.37.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.37.0...@coveo/quantic@0.37.1) (2021-07-23)

**Note:** Version bump only for package @coveo/quantic

# [0.37.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.36.0...@coveo/quantic@0.37.0) (2021-07-21)

### Features

- **quantic:** update search bar look ([#970](https://github.com/coveo/ui-kit/issues/970)) ([c049cb3](https://github.com/coveo/ui-kit/commit/c049cb3cdbc7c9cfd6423d02390291653e011cdf))

# [0.36.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.35.0...@coveo/quantic@0.36.0) (2021-07-20)

### Features

- **quantic:** SFINT-3956 Quantic didYouMean component ([#969](https://github.com/coveo/ui-kit/issues/969)) ([2012c71](https://github.com/coveo/ui-kit/commit/2012c712c7a202a33a7850d577ca4e91fe5bafaa))

# [0.35.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.34.2...@coveo/quantic@0.35.0) (2021-07-15)

### Features

- **quantic:** fix-facets-selected-state ([#964](https://github.com/coveo/ui-kit/issues/964)) ([8012578](https://github.com/coveo/ui-kit/commit/8012578ae105bbd0c2384e8947d80c4c2e29e057))

## [0.34.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.34.1...@coveo/quantic@0.34.2) (2021-07-15)

**Note:** Version bump only for package @coveo/quantic

## [0.34.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.34.0...@coveo/quantic@0.34.1) (2021-07-14)

**Note:** Version bump only for package @coveo/quantic

# [0.34.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.33.1...@coveo/quantic@0.34.0) (2021-07-13)

### Features

- **quantic:** SFINT-3828 Quantic breadcrumb component ([#947](https://github.com/coveo/ui-kit/issues/947)) ([8b89600](https://github.com/coveo/ui-kit/commit/8b896005fe36cf7b441b80c4e774599e8f276b67))

## [0.33.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.33.0...@coveo/quantic@0.33.1) (2021-07-13)

**Note:** Version bump only for package @coveo/quantic

# [0.33.0](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.32.15...@coveo/quantic@0.33.0) (2021-07-12)

### Features

- **quantic:** detach headlessLoader from search context ([#697](https://github.com/coveo/ui-kit/issues/697)) ([4a50c0d](https://github.com/coveo/ui-kit/commit/4a50c0dfae0f115da4a14fa5e2b8399c210e6efb))

## [0.32.15](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.32.14...@coveo/quantic@0.32.15) (2021-07-09)

**Note:** Version bump only for package @coveo/quantic

## [0.32.14](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.32.13...@coveo/quantic@0.32.14) (2021-07-08)

**Note:** Version bump only for package @coveo/quantic

## [0.32.13](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.32.12...@coveo/quantic@0.32.13) (2021-07-08)

**Note:** Version bump only for package @coveo/quantic

## [0.32.12](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.32.11...@coveo/quantic@0.32.12) (2021-07-08)

**Note:** Version bump only for package @coveo/quantic

## [0.32.11](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.32.10...@coveo/quantic@0.32.11) (2021-07-06)

**Note:** Version bump only for package @coveo/quantic

## [0.32.10](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.32.9...@coveo/quantic@0.32.10) (2021-07-06)

**Note:** Version bump only for package @coveo/quantic

## [0.32.9](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.32.8...@coveo/quantic@0.32.9) (2021-07-06)

**Note:** Version bump only for package @coveo/quantic

## [0.32.8](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.32.7...@coveo/quantic@0.32.8) (2021-07-05)

### Bug Fixes

- **quantic:** jest unit tests ([#942](https://github.com/coveo/ui-kit/issues/942)) ([1ec27f4](https://github.com/coveo/ui-kit/commit/1ec27f4fac2abc0c80ba786eca608c6bc2dc52dd))

## [0.32.7](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.32.6...@coveo/quantic@0.32.7) (2021-07-05)

**Note:** Version bump only for package @coveo/quantic

## [0.32.6](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.32.5...@coveo/quantic@0.32.6) (2021-07-02)

**Note:** Version bump only for package @coveo/quantic

## [0.32.5](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.32.4...@coveo/quantic@0.32.5) (2021-07-02)

**Note:** Version bump only for package @coveo/quantic

## [0.32.4](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.32.3...@coveo/quantic@0.32.4) (2021-07-02)

**Note:** Version bump only for package @coveo/quantic

## [0.32.3](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.32.2...@coveo/quantic@0.32.3) (2021-06-30)

**Note:** Version bump only for package @coveo/quantic

## [0.32.2](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.32.1...@coveo/quantic@0.32.2) (2021-06-25)

**Note:** Version bump only for package @coveo/quantic

## [0.32.1](https://github.com/coveo/ui-kit/compare/@coveo/quantic@0.32.0...@coveo/quantic@0.32.1) (2021-06-23)

**Note:** Version bump only for package @coveo/quantic

## 0.32.0

### Features

- **headless:** v1 breaking changes ([#876](https://github.com/coveo/ui-kit/issues/876)) ([25a83d0](https://github.com/coveo/ui-kit/commit/25a83d0d08b758478b8941c0636d1948bb11cb59))

## 0.31.1

## 0.31.0

## 0.30.0

## 0.29.1

## 0.29.0

## 0.28.1

## 0.28.0

## 0.27.0

## 0.26.0

## 0.25.0

## 0.24.0

## 0.23.3

## 0.23.2

## 0.23.1

## 0.23.0

## 0.22.1

## 0.22.0

## 0.21.0

## 0.20.0

## 0.19.0

## 0.18.0

## 0.17.0

## 0.16.2

## 0.16.1

## 0.16.0

## 0.15.6

## 0.15.5

## 0.15.3

## 0.15.2

## 0.15.0

## 0.14.1

## 0.14.0

## 0.14.0-alpha.8

## 0.14.0-alpha.7

## 0.14.0-alpha.6

## 0.14.0-alpha.4

## 0.14.0-alpha.3

## 0.14.0-alpha.2

## 0.14.0-alpha.0

## 0.13.2-alpha.1

## 0.13.2-alpha.0

## 0.13.0

## 0.13.0-alpha.7

## 0.13.0-alpha.6

## 0.13.0-alpha.5

## 0.13.0-alpha.2

## 0.13.0-alpha.1

## 0.13.0-alpha.0

## 0.12.0

## 0.12.0-alpha.0

## 0.11.0

## 0.11.0-alpha.12

## 0.11.0-alpha.10

## 0.11.0-alpha.8

## 1.1.0-alpha.3

## 1.1.0-alpha.1

## 1.1.0-alpha.0

## 0.11.0-alpha.5

## 0.11.0-alpha.3

## 0.11.0-alpha.2

## 0.10.0

## 0.10.0-alpha.17

## 0.10.0-alpha.16

## 0.10.0-alpha.15

## 0.10.0-alpha.14

## 0.10.0-alpha.13

## 0.10.0-alpha.12

## 0.10.0-alpha.11

## 0.10.0-alpha.10

## 0.10.0-alpha.7

## 0.10.0-alpha.6

## 0.10.0-alpha.4

## 0.10.0-alpha.3

## 0.10.0-alpha.2

### Features

- **quantic:** renamed quantic components to avoid naming conflicts ([#657](https://github.com/coveo/ui-kit/issues/657)) ([2ea04ea](https://github.com/coveo/ui-kit/commit/2ea04eaf04ea8a2cbc550231b15084f0265684c0))

## 0.10.0-alpha.0

### Features

- **quantic:** removed atomic dependency ([#652](https://github.com/coveo/ui-kit/issues/652)) ([0814a26](https://github.com/coveo/ui-kit/commit/0814a267c0236e10d5c545a77850943b14094f98))

## 0.9.0

## 0.9.0-alpha.9

## 0.9.0-alpha.8

## 0.9.0-alpha.7

## 0.9.0-alpha.6

## 0.9.0-alpha.5

### Features

- **quantic:** searchbox without tributejs dependency ([#644](https://github.com/coveo/ui-kit/issues/644)) ([3ca96f3](https://github.com/coveo/ui-kit/commit/3ca96f3d88e030f0b275abf809184f820821ee17))

## 0.9.0-alpha.4

## 0.9.0-alpha.3

## 0.9.0-alpha.2

## 0.9.0-alpha.1

## 0.9.0-alpha.0

### Features

- **quantic:** enabled sibling components ([#572](https://github.com/coveo/ui-kit/issues/572)) ([60c31c8](https://github.com/coveo/ui-kit/commit/60c31c8d7d95cd06d5ccedde099a8c31c838ec70))

## 0.8.1-alpha.0

## 0.8.0

## 0.8.0-alpha.26

## 0.8.0-alpha.25

## 0.8.0-alpha.24

### Bug Fixes

- **quantic:** add missing files ([#622](https://github.com/coveo/ui-kit/issues/622)) ([e4776d5](https://github.com/coveo/ui-kit/commit/e4776d5f910abd20ec2d878bc2b5c9e44429d53e))

## 0.8.0-alpha.23

## 0.8.0-alpha.22

## 0.8.0-alpha.21

## 0.8.0-alpha.20

## 0.8.0-alpha.19

## 0.8.0-alpha.18

## 0.8.0-alpha.17

## 0.8.0-alpha.16

## 0.8.0-alpha.15

## 0.8.0-alpha.14

## 0.8.0-alpha.13

## 0.8.0-alpha.12

## 0.8.0-alpha.11

## 0.8.0-alpha.10

### Features

- **quantic:** add salesforce server tokens generation. ([#573](https://github.com/coveo/ui-kit/issues/573)) ([c3506ab](https://github.com/coveo/ui-kit/commit/c3506abe18a5f7a1a3c6153521bb18b11b2afd7a))

## 0.8.0-alpha.9

## 0.8.0-alpha.8

## 0.8.0-alpha.7

## 0.8.0-alpha.6

## 0.8.0-alpha.5

## 0.8.0-alpha.4

## 0.8.0-alpha.3

## 0.8.0-alpha.2

## 0.8.0-alpha.1

## 0.8.0-alpha.0

## 0.7.0

## 0.7.0-alpha.39

## 0.7.0-alpha.38

## 0.7.0-alpha.37

## 0.7.0-alpha.36

## 0.7.0-alpha.35

## 0.7.0-alpha.34

## 0.7.0-alpha.33

## 0.7.0-alpha.32

## 0.7.0-alpha.31

## 0.7.0-alpha.30

## 0.7.0-alpha.29

## 0.7.0-alpha.28

## 0.7.0-alpha.27

## 0.7.0-alpha.26

## 0.7.0-alpha.25

## 0.7.0-alpha.24

## 0.7.0-alpha.23

## 0.7.0-alpha.22

## 0.7.0-alpha.21

## 0.7.0-alpha.20

## 0.7.0-alpha.19

## 0.7.0-alpha.17

## 0.7.0-alpha.16

## 0.7.0-alpha.15

## 0.7.0-alpha.14

## 0.7.0-alpha.13

## 0.7.0-alpha.12

## 0.7.0-alpha.11

## 0.7.0-alpha.10

## 0.7.0-alpha.8

## 0.7.0-alpha.6

## 0.7.0-alpha.5

## 0.7.0-alpha.3

## 0.7.0-alpha.2

## 0.7.0-alpha.1

## 0.7.0-alpha.0

## 0.6.1-alpha.0

## 0.6.0

## 0.6.0-alpha.8

## 0.6.0-alpha.7

## 0.6.0-alpha.6

## 0.6.0-alpha.5

## 0.6.0-alpha.4

## 0.6.0-alpha.3

## 0.6.0-alpha.2

### Features

- **headless:** add preprocessRequest for both Analytics/SearchAPI ([#488](https://github.com/coveo/ui-kit/issues/488)) ([c026310](https://github.com/coveo/ui-kit/commit/c0263106cf6328556893874b37d7521e42f73d5a))

## 0.6.0-alpha.1

## 0.6.0-alpha.0

## 0.5.1-alpha.1

## 0.5.0

## 0.5.0-alpha.6

## 0.5.0-alpha.2

## 0.5.0-alpha.1

## 0.5.0-alpha.0

## 0.4.0

## 0.4.0-alpha.11

## 0.4.0-alpha.9

## 0.4.0-alpha.8

## 0.4.0-alpha.7

## 0.4.0-alpha.5

## 0.4.0-alpha.4

## 0.4.0-alpha.3

## 0.4.0-alpha.2

## 0.4.0-alpha.1

## 0.4.0-alpha.0

## 0.3.0

## 0.3.0-alpha.5

## 0.3.0-alpha.4

## 0.3.0-alpha.3

## 0.3.0-alpha.2

## 0.3.0-alpha.1

## 0.3.0-alpha.0

## 0.2.2-alpha.0

## 0.2.1

## 0.2.1-alpha.0

## 0.2.0

## 0.2.0-alpha.11

## 0.2.0-alpha.10

## 0.2.0-alpha.9

## 0.2.0-alpha.8

## 0.2.0-alpha.7

## 0.2.0-alpha.6

## 0.2.0-alpha.5

## 0.2.0-alpha.4

## 0.2.0-alpha.3

## 0.1.0

## 0.1.0-alpha.113

## 0.1.0-alpha.112

## 0.1.0-alpha.111

## 0.1.0-alpha.110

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

## 0.1.0-alpha.97

## 0.1.0-alpha.96

## 0.1.0-alpha.95

## 0.1.0-alpha.94

### Features

- **headless:** change ResultTemplateManager to a method and log error on validation ([#349](https://github.com/coveo/ui-kit/issues/349)) ([8f6b2d8](https://github.com/coveo/ui-kit/commit/8f6b2d87ae76ffbad011ba5bdce64fb7c5ab0758))

## 0.1.0-alpha.93

### Bug Fixes

- **headlesss:** fixed number of values for Category facet ([#350](https://github.com/coveo/ui-kit/issues/350)) ([a75636d](https://github.com/coveo/ui-kit/commit/a75636d2a46f840d0e4678972c0eb833f09f52e3))

## 0.1.0-alpha.92

## 0.1.0-alpha.91

## 0.1.0-alpha.90

## 0.1.0-alpha.89

## 0.1.0-alpha.88

## 0.1.0-alpha.87

## 0.1.0-alpha.86

### Bug Fixes

- **headless:** fix log custom event with new ua version ([#327](https://github.com/coveo/ui-kit/issues/327)) ([c41bbb6](https://github.com/coveo/ui-kit/commit/c41bbb6ffe82e96f6362bd3a357e30020eb31de2))

## 0.1.0-alpha.85

## 0.1.0-alpha.84

## 0.1.0-alpha.83

### Features

- **headless:** added middleware to preprocess responses ([#304](https://github.com/coveo/ui-kit/issues/304)) ([20a834d](https://github.com/coveo/ui-kit/commit/20a834d214b6690740c00df3f9c448370bf1e136))

## 0.1.0-alpha.82

## 0.1.0-alpha.81

## 0.1.0-alpha.80

## 0.1.0-alpha.79

## 0.1.0-alpha.78

## 0.1.0-alpha.77

## 0.1.0-alpha.76

## 0.1.0-alpha.75

## 0.1.0-alpha.74

### Features

- **headless:** export analytics actions for all features ([#298](https://github.com/coveo/ui-kit/issues/298)) ([fe5ffc0](https://github.com/coveo/ui-kit/commit/fe5ffc0e0033d1795afac7eee6829486febfac2e))

## 0.1.0-alpha.73

## 0.1.0-alpha.72

## 0.1.0-alpha.71

### Features

- **headless:** add Bueno Validation to HeadlessEngine ([#297](https://github.com/coveo/ui-kit/issues/297)) ([72f9bac](https://github.com/coveo/ui-kit/commit/72f9bacb1d792a96e582da71321421ef8ce7d309))

## 0.1.0-alpha.70

## 0.1.0-alpha.69

## 0.1.0-alpha.68

## 0.1.0-alpha.67

## 0.1.0-alpha.66

## 0.1.0-alpha.65

## 0.1.0-alpha.64

## 0.1.0-alpha.63

## 0.1.0-alpha.62

## 0.1.0-alpha.61

## 0.1.0-alpha.60

## 0.1.0-alpha.59

## 0.1.0-alpha.58

## 0.1.0-alpha.57

## 0.1.0-alpha.56

## 0.1.0-alpha.55

## 0.1.0-alpha.54

## 0.1.0-alpha.53

## 0.1.0-alpha.52

## 0.1.0-alpha.51

## 0.1.0-alpha.50

## 0.1.0-alpha.49

## 0.1.0-alpha.48

## 0.1.0-alpha.47

## 0.1.0-alpha.46

## 0.1.0-alpha.45

## 0.1.0-alpha.44

## 0.1.0-alpha.43

## 0.1.0-alpha.42

## 0.1.0-alpha.41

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

## 0.1.0-alpha.27

## 0.1.0-alpha.26

## 0.1.0-alpha.25

## 0.1.0-alpha.24

## 0.1.0-alpha.23

## 0.1.0-alpha.22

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

- **quantic:** Use kebab-case & PascalCase for LWCs ([14c10d2](https://github.com/coveo/ui-kit/commit/14c10d261353dfed3d41eef081f7774953f0ce77))

## [0.31.1](https://github.com/coveo/ui-kit/compare/v0.31.0...v0.31.1) (2021-06-22)

**Note:** Version bump only for package @coveo/quantic

# [0.31.0](https://github.com/coveo/ui-kit/compare/v0.30.0...v0.31.0) (2021-06-21)

**Note:** Version bump only for package @coveo/quantic

# [0.30.0](https://github.com/coveo/ui-kit/compare/v0.29.1...v0.30.0) (2021-06-21)

**Note:** Version bump only for package @coveo/quantic

## [0.29.1](https://github.com/coveo/ui-kit/compare/v0.29.0...v0.29.1) (2021-06-21)

**Note:** Version bump only for package @coveo/quantic

# [0.29.0](https://github.com/coveo/ui-kit/compare/v0.28.1...v0.29.0) (2021-06-21)

**Note:** Version bump only for package @coveo/quantic

## [0.28.1](https://github.com/coveo/ui-kit/compare/v0.28.0...v0.28.1) (2021-06-18)

**Note:** Version bump only for package @coveo/quantic

# [0.28.0](https://github.com/coveo/ui-kit/compare/v0.27.0...v0.28.0) (2021-06-18)

**Note:** Version bump only for package @coveo/quantic

# [0.27.0](https://github.com/coveo/ui-kit/compare/v0.26.0...v0.27.0) (2021-06-17)

**Note:** Version bump only for package @coveo/quantic

# [0.26.0](https://github.com/coveo/ui-kit/compare/v0.25.0...v0.26.0) (2021-06-17)

**Note:** Version bump only for package @coveo/quantic

# [0.25.0](https://github.com/coveo/ui-kit/compare/v0.24.0...v0.25.0) (2021-06-17)

**Note:** Version bump only for package @coveo/quantic

# [0.24.0](https://github.com/coveo/ui-kit/compare/v0.23.6...v0.24.0) (2021-06-17)

**Note:** Version bump only for package @coveo/quantic

## [0.23.3](https://github.com/coveo/ui-kit/compare/v0.23.2...v0.23.3) (2021-06-11)

**Note:** Version bump only for package @coveo/quantic

## [0.23.2](https://github.com/coveo/ui-kit/compare/v0.23.1...v0.23.2) (2021-06-10)

**Note:** Version bump only for package @coveo/quantic

## [0.23.1](https://github.com/coveo/ui-kit/compare/v0.23.0...v0.23.1) (2021-06-10)

**Note:** Version bump only for package @coveo/quantic

# [0.23.0](https://github.com/coveo/ui-kit/compare/v0.22.1...v0.23.0) (2021-06-10)

**Note:** Version bump only for package @coveo/quantic

## [0.22.1](https://github.com/coveo/ui-kit/compare/v0.22.0...v0.22.1) (2021-06-10)

**Note:** Version bump only for package @coveo/quantic

# [0.22.0](https://github.com/coveo/ui-kit/compare/v0.21.0...v0.22.0) (2021-06-09)

**Note:** Version bump only for package @coveo/quantic

# [0.21.0](https://github.com/coveo/ui-kit/compare/v0.20.0...v0.21.0) (2021-06-09)

**Note:** Version bump only for package @coveo/quantic

# [0.20.0](https://github.com/coveo/ui-kit/compare/v0.19.0...v0.20.0) (2021-06-08)

**Note:** Version bump only for package @coveo/quantic

# [0.19.0](https://github.com/coveo/ui-kit/compare/v0.18.0...v0.19.0) (2021-06-08)

**Note:** Version bump only for package @coveo/quantic

# [0.18.0](https://github.com/coveo/ui-kit/compare/v0.17.0...v0.18.0) (2021-06-08)

**Note:** Version bump only for package @coveo/quantic

# [0.17.0](https://github.com/coveo/ui-kit/compare/v0.16.2...v0.17.0) (2021-06-07)

**Note:** Version bump only for package @coveo/quantic

## [0.16.2](https://github.com/coveo/ui-kit/compare/v0.16.1...v0.16.2) (2021-06-02)

**Note:** Version bump only for package @coveo/quantic

## [0.16.1](https://github.com/coveo/ui-kit/compare/v0.16.0...v0.16.1) (2021-06-02)

**Note:** Version bump only for package @coveo/quantic

# [0.16.0](https://github.com/coveo/ui-kit/compare/v0.15.6...v0.16.0) (2021-06-02)

**Note:** Version bump only for package @coveo/quantic

## [0.15.6](https://github.com/coveo/ui-kit/compare/v0.15.5...v0.15.6) (2021-06-01)

**Note:** Version bump only for package @coveo/quantic

## [0.15.5](https://github.com/coveo/ui-kit/compare/v0.15.4...v0.15.5) (2021-06-01)

**Note:** Version bump only for package @coveo/quantic

## [0.15.3](https://github.com/coveo/ui-kit/compare/v0.15.2...v0.15.3) (2021-06-01)

**Note:** Version bump only for package @coveo/quantic

## [0.15.2](https://github.com/coveo/ui-kit/compare/v0.15.1...v0.15.2) (2021-05-31)

**Note:** Version bump only for package @coveo/quantic

# [0.15.0](https://github.com/coveo/ui-kit/compare/v0.14.2...v0.15.0) (2021-05-31)

**Note:** Version bump only for package @coveo/quantic

## [0.14.1](https://github.com/coveo/ui-kit/compare/v0.14.0...v0.14.1) (2021-05-19)

**Note:** Version bump only for package @coveo/quantic

# [0.14.0](https://github.com/coveo/ui-kit/compare/v0.14.0-alpha.8...v0.14.0) (2021-05-19)

**Note:** Version bump only for package @coveo/quantic

# [0.14.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.14.0-alpha.7...v0.14.0-alpha.8) (2021-05-18)

**Note:** Version bump only for package @coveo/quantic

# [0.14.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.14.0-alpha.6...v0.14.0-alpha.7) (2021-05-18)

**Note:** Version bump only for package @coveo/quantic

# [0.14.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.14.0-alpha.5...v0.14.0-alpha.6) (2021-05-17)

**Note:** Version bump only for package @coveo/quantic

# [0.14.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.14.0-alpha.3...v0.14.0-alpha.4) (2021-05-13)

**Note:** Version bump only for package @coveo/quantic

# [0.14.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.14.0-alpha.2...v0.14.0-alpha.3) (2021-05-13)

**Note:** Version bump only for package @coveo/quantic

# [0.14.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.14.0-alpha.1...v0.14.0-alpha.2) (2021-05-12)

**Note:** Version bump only for package @coveo/quantic

# [0.14.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.13.2-alpha.1...v0.14.0-alpha.0) (2021-05-11)

**Note:** Version bump only for package @coveo/quantic

## [0.13.2-alpha.1](https://github.com/coveo/ui-kit/compare/v0.13.2-alpha.0...v0.13.2-alpha.1) (2021-05-11)

**Note:** Version bump only for package @coveo/quantic

## [0.13.2-alpha.0](https://github.com/coveo/ui-kit/compare/v0.13.1...v0.13.2-alpha.0) (2021-05-11)

**Note:** Version bump only for package @coveo/quantic

# [0.13.0](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.10...v0.13.0) (2021-05-07)

**Note:** Version bump only for package @coveo/quantic

# [0.13.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.6...v0.13.0-alpha.7) (2021-05-06)

**Note:** Version bump only for package @coveo/quantic

# [0.13.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.5...v0.13.0-alpha.6) (2021-05-05)

**Note:** Version bump only for package @coveo/quantic

# [0.13.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.4...v0.13.0-alpha.5) (2021-05-05)

**Note:** Version bump only for package @coveo/quantic

# [0.13.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.1...v0.13.0-alpha.2) (2021-05-04)

**Note:** Version bump only for package @coveo/quantic

# [0.13.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.13.0-alpha.0...v0.13.0-alpha.1) (2021-05-04)

**Note:** Version bump only for package @coveo/quantic

# [0.13.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.12.0...v0.13.0-alpha.0) (2021-04-30)

**Note:** Version bump only for package @coveo/quantic

# [0.12.0](https://github.com/coveo/ui-kit/compare/v0.12.0-alpha.0...v0.12.0) (2021-04-29)

**Note:** Version bump only for package @coveo/quantic

# [0.12.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.11.1-alpha.0...v0.12.0-alpha.0) (2021-04-29)

**Note:** Version bump only for package @coveo/quantic

# [0.11.0](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.13...v0.11.0) (2021-04-29)

**Note:** Version bump only for package @coveo/quantic

# [0.11.0-alpha.12](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.11...v0.11.0-alpha.12) (2021-04-29)

**Note:** Version bump only for package @coveo/quantic

# [0.11.0-alpha.10](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.9...v0.11.0-alpha.10) (2021-04-27)

**Note:** Version bump only for package @coveo/quantic

# [0.11.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.7...v0.11.0-alpha.8) (2021-04-21)

**Note:** Version bump only for package @coveo/quantic

# [0.11.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.4...v0.11.0-alpha.5) (2021-04-19)

**Note:** Version bump only for package @coveo/quantic

# [0.11.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.2...v0.11.0-alpha.3) (2021-04-16)

**Note:** Version bump only for package @coveo/quantic

# [0.11.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.11.0-alpha.1...v0.11.0-alpha.2) (2021-04-15)

**Note:** Version bump only for package @coveo/quantic

# [0.10.0](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.20...v0.10.0) (2021-04-14)

**Note:** Version bump only for package @coveo/quantic

# [0.10.0-alpha.17](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.16...v0.10.0-alpha.17) (2021-04-13)

**Note:** Version bump only for package @coveo/quantic

# [0.10.0-alpha.16](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.15...v0.10.0-alpha.16) (2021-04-13)

**Note:** Version bump only for package @coveo/quantic

# [0.10.0-alpha.15](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.14...v0.10.0-alpha.15) (2021-04-12)

**Note:** Version bump only for package @coveo/quantic

# [0.10.0-alpha.14](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.13...v0.10.0-alpha.14) (2021-04-12)

**Note:** Version bump only for package @coveo/quantic

# [0.10.0-alpha.13](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.12...v0.10.0-alpha.13) (2021-04-12)

**Note:** Version bump only for package @coveo/quantic

# [0.10.0-alpha.12](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.11...v0.10.0-alpha.12) (2021-04-09)

**Note:** Version bump only for package @coveo/quantic

# [0.10.0-alpha.11](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.10...v0.10.0-alpha.11) (2021-04-09)

**Note:** Version bump only for package @coveo/quantic

# [0.10.0-alpha.10](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.9...v0.10.0-alpha.10) (2021-04-08)

**Note:** Version bump only for package @coveo/quantic

# [0.10.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.6...v0.10.0-alpha.7) (2021-04-06)

**Note:** Version bump only for package @coveo/quantic

# [0.10.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.5...v0.10.0-alpha.6) (2021-04-06)

**Note:** Version bump only for package @coveo/quantic

# [0.10.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.3...v0.10.0-alpha.4) (2021-03-31)

**Note:** Version bump only for package @coveo/quantic

# [0.10.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.2...v0.10.0-alpha.3) (2021-03-31)

**Note:** Version bump only for package @coveo/quantic

# [0.10.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.10.0-alpha.1...v0.10.0-alpha.2) (2021-03-31)

### Features

- **quantic:** renamed quantic components to avoid naming conflicts ([#657](https://github.com/coveo/ui-kit/issues/657)) ([2ea04ea](https://github.com/coveo/ui-kit/commits/2ea04eaf04ea8a2cbc550231b15084f0265684c0))

# [0.10.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.9.0...v0.10.0-alpha.0) (2021-03-30)

### Features

- **quantic:** removed atomic dependency ([#652](https://github.com/coveo/ui-kit/issues/652)) ([0814a26](https://github.com/coveo/ui-kit/commits/0814a267c0236e10d5c545a77850943b14094f98))

# [0.9.0](https://github.com/coveo/ui-kit/compare/v0.9.0-alpha.9...v0.9.0) (2021-03-26)

**Note:** Version bump only for package @coveo/quantic

# [0.9.0-alpha.9](https://github.com/coveo/ui-kit/compare/v0.9.0-alpha.8...v0.9.0-alpha.9) (2021-03-26)

**Note:** Version bump only for package @coveo/quantic

# [0.9.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.9.0-alpha.7...v0.9.0-alpha.8) (2021-03-26)

**Note:** Version bump only for package @coveo/quantic

# [0.9.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.9.0-alpha.6...v0.9.0-alpha.7) (2021-03-25)

**Note:** Version bump only for package @coveo/quantic

# [0.9.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.9.0-alpha.5...v0.9.0-alpha.6) (2021-03-25)

**Note:** Version bump only for package @coveo/quantic

# [0.9.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.9.0-alpha.4...v0.9.0-alpha.5) (2021-03-24)

### Features

- **quantic:** searchbox without tributejs dependency ([#644](https://github.com/coveo/ui-kit/issues/644)) ([3ca96f3](https://github.com/coveo/ui-kit/commits/3ca96f3d88e030f0b275abf809184f820821ee17))

# [0.9.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.9.0-alpha.3...v0.9.0-alpha.4) (2021-03-24)

**Note:** Version bump only for package @coveo/quantic

# [0.9.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.9.0-alpha.2...v0.9.0-alpha.3) (2021-03-19)

**Note:** Version bump only for package @coveo/quantic

# [0.9.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.9.0-alpha.1...v0.9.0-alpha.2) (2021-03-18)

**Note:** Version bump only for package @coveo/quantic

# [0.9.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.9.0-alpha.0...v0.9.0-alpha.1) (2021-03-18)

**Note:** Version bump only for package @coveo/quantic

# [0.9.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.8.1-alpha.0...v0.9.0-alpha.0) (2021-03-18)

### Features

- **quantic:** enabled sibling components ([#572](https://github.com/coveo/ui-kit/issues/572)) ([60c31c8](https://github.com/coveo/ui-kit/commits/60c31c8d7d95cd06d5ccedde099a8c31c838ec70))

## [0.8.1-alpha.0](https://github.com/coveo/ui-kit/compare/v0.8.0...v0.8.1-alpha.0) (2021-03-17)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.26...v0.8.0) (2021-03-17)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.26](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.25...v0.8.0-alpha.26) (2021-03-17)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.25](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.24...v0.8.0-alpha.25) (2021-03-16)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.24](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.23...v0.8.0-alpha.24) (2021-03-16)

### Bug Fixes

- **quantic:** add missing files ([#622](https://github.com/coveo/ui-kit/issues/622)) ([e4776d5](https://github.com/coveo/ui-kit/commits/e4776d5f910abd20ec2d878bc2b5c9e44429d53e))

# [0.8.0-alpha.23](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.22...v0.8.0-alpha.23) (2021-03-16)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.22](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.21...v0.8.0-alpha.22) (2021-03-15)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.21](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.20...v0.8.0-alpha.21) (2021-03-15)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.20](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.19...v0.8.0-alpha.20) (2021-03-15)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.19](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.18...v0.8.0-alpha.19) (2021-03-15)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.18](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.17...v0.8.0-alpha.18) (2021-03-15)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.17](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.16...v0.8.0-alpha.17) (2021-03-15)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.16](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.15...v0.8.0-alpha.16) (2021-03-12)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.15](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.14...v0.8.0-alpha.15) (2021-03-12)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.14](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.13...v0.8.0-alpha.14) (2021-03-12)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.13](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.12...v0.8.0-alpha.13) (2021-03-12)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.12](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.11...v0.8.0-alpha.12) (2021-03-11)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.11](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.10...v0.8.0-alpha.11) (2021-03-11)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.10](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.9...v0.8.0-alpha.10) (2021-03-11)

### Features

- **quantic:** add salesforce server tokens generation. ([#573](https://github.com/coveo/ui-kit/issues/573)) ([c3506ab](https://github.com/coveo/ui-kit/commits/c3506abe18a5f7a1a3c6153521bb18b11b2afd7a))

# [0.8.0-alpha.9](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.8...v0.8.0-alpha.9) (2021-03-11)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.7...v0.8.0-alpha.8) (2021-03-09)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.6...v0.8.0-alpha.7) (2021-03-09)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.5...v0.8.0-alpha.6) (2021-03-09)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.4...v0.8.0-alpha.5) (2021-03-09)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.3...v0.8.0-alpha.4) (2021-03-09)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.2...v0.8.0-alpha.3) (2021-03-09)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.1...v0.8.0-alpha.2) (2021-03-09)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.8.0-alpha.0...v0.8.0-alpha.1) (2021-03-08)

**Note:** Version bump only for package @coveo/quantic

# [0.8.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.7.0...v0.8.0-alpha.0) (2021-03-08)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.39...v0.7.0) (2021-03-08)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.39](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.38...v0.7.0-alpha.39) (2021-03-08)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.38](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.37...v0.7.0-alpha.38) (2021-03-08)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.37](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.36...v0.7.0-alpha.37) (2021-03-08)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.36](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.35...v0.7.0-alpha.36) (2021-03-08)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.35](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.34...v0.7.0-alpha.35) (2021-03-08)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.34](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.33...v0.7.0-alpha.34) (2021-03-05)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.33](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.32...v0.7.0-alpha.33) (2021-03-04)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.32](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.31...v0.7.0-alpha.32) (2021-03-04)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.31](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.30...v0.7.0-alpha.31) (2021-03-04)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.30](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.29...v0.7.0-alpha.30) (2021-03-04)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.29](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.28...v0.7.0-alpha.29) (2021-03-03)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.28](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.27...v0.7.0-alpha.28) (2021-03-03)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.27](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.26...v0.7.0-alpha.27) (2021-03-02)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.26](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.25...v0.7.0-alpha.26) (2021-03-02)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.25](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.24...v0.7.0-alpha.25) (2021-03-01)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.24](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.23...v0.7.0-alpha.24) (2021-02-26)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.23](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.22...v0.7.0-alpha.23) (2021-02-26)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.22](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.21...v0.7.0-alpha.22) (2021-02-26)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.21](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.20...v0.7.0-alpha.21) (2021-02-25)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.20](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.19...v0.7.0-alpha.20) (2021-02-24)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.19](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.18...v0.7.0-alpha.19) (2021-02-24)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.17](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.16...v0.7.0-alpha.17) (2021-02-23)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.16](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.15...v0.7.0-alpha.16) (2021-02-23)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.15](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.14...v0.7.0-alpha.15) (2021-02-22)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.14](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.13...v0.7.0-alpha.14) (2021-02-22)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.13](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.12...v0.7.0-alpha.13) (2021-02-22)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.12](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.11...v0.7.0-alpha.12) (2021-02-22)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.11](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.10...v0.7.0-alpha.11) (2021-02-21)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.10](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.9...v0.7.0-alpha.10) (2021-02-19)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.7...v0.7.0-alpha.8) (2021-02-18)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.5...v0.7.0-alpha.6) (2021-02-18)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.4...v0.7.0-alpha.5) (2021-02-18)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.2...v0.7.0-alpha.3) (2021-02-17)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.1...v0.7.0-alpha.2) (2021-02-17)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.7.0-alpha.0...v0.7.0-alpha.1) (2021-02-17)

**Note:** Version bump only for package @coveo/quantic

# [0.7.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.6.1-alpha.0...v0.7.0-alpha.0) (2021-02-17)

**Note:** Version bump only for package @coveo/quantic

## [0.6.1-alpha.0](https://github.com/coveo/ui-kit/compare/v0.6.0...v0.6.1-alpha.0) (2021-02-16)

**Note:** Version bump only for package @coveo/quantic

# [0.6.0](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.8...v0.6.0) (2021-02-16)

**Note:** Version bump only for package @coveo/quantic

# [0.6.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.7...v0.6.0-alpha.8) (2021-02-16)

**Note:** Version bump only for package @coveo/quantic

# [0.6.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.6...v0.6.0-alpha.7) (2021-02-15)

**Note:** Version bump only for package @coveo/quantic

# [0.6.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.5...v0.6.0-alpha.6) (2021-02-11)

**Note:** Version bump only for package @coveo/quantic

# [0.6.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.4...v0.6.0-alpha.5) (2021-02-11)

**Note:** Version bump only for package @coveo/quantic

# [0.6.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.3...v0.6.0-alpha.4) (2021-02-11)

**Note:** Version bump only for package @coveo/quantic

# [0.6.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.2...v0.6.0-alpha.3) (2021-02-11)

**Note:** Version bump only for package @coveo/quantic

# [0.6.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.1...v0.6.0-alpha.2) (2021-02-10)

### Features

- **headless:** add preprocessRequest for both Analytics/SearchAPI ([#488](https://github.com/coveo/ui-kit/issues/488)) ([c026310](https://github.com/coveo/ui-kit/commits/c0263106cf6328556893874b37d7521e42f73d5a))

# [0.6.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.6.0-alpha.0...v0.6.0-alpha.1) (2021-02-10)

**Note:** Version bump only for package @coveo/quantic

# [0.6.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.5.1-alpha.1...v0.6.0-alpha.0) (2021-02-08)

**Note:** Version bump only for package @coveo/quantic

## [0.5.1-alpha.1](https://github.com/coveo/ui-kit/compare/v0.5.1-alpha.0...v0.5.1-alpha.1) (2021-02-05)

**Note:** Version bump only for package @coveo/quantic

# [0.5.0](https://github.com/coveo/ui-kit/compare/v0.5.0-alpha.7...v0.5.0) (2021-02-04)

**Note:** Version bump only for package @coveo/quantic

# [0.5.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.5.0-alpha.5...v0.5.0-alpha.6) (2021-02-03)

**Note:** Version bump only for package @coveo/quantic

# [0.5.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.5.0-alpha.1...v0.5.0-alpha.2) (2021-02-02)

**Note:** Version bump only for package @coveo/quantic

# [0.5.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.5.0-alpha.0...v0.5.0-alpha.1) (2021-02-01)

**Note:** Version bump only for package @coveo/quantic

# [0.5.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.4.0...v0.5.0-alpha.0) (2021-02-01)

**Note:** Version bump only for package @coveo/quantic

# [0.4.0](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.11...v0.4.0) (2021-01-29)

**Note:** Version bump only for package @coveo/quantic

# [0.4.0-alpha.11](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.10...v0.4.0-alpha.11) (2021-01-29)

**Note:** Version bump only for package @coveo/quantic

# [0.4.0-alpha.9](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.8...v0.4.0-alpha.9) (2021-01-28)

**Note:** Version bump only for package @coveo/quantic

# [0.4.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.7...v0.4.0-alpha.8) (2021-01-28)

**Note:** Version bump only for package @coveo/quantic

# [0.4.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.6...v0.4.0-alpha.7) (2021-01-28)

**Note:** Version bump only for package @coveo/quantic

# [0.4.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.4...v0.4.0-alpha.5) (2021-01-27)

**Note:** Version bump only for package @coveo/quantic

# [0.4.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.3...v0.4.0-alpha.4) (2021-01-27)

**Note:** Version bump only for package @coveo/quantic

# [0.4.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.2...v0.4.0-alpha.3) (2021-01-27)

**Note:** Version bump only for package @coveo/quantic

# [0.4.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.1...v0.4.0-alpha.2) (2021-01-27)

**Note:** Version bump only for package @coveo/quantic

# [0.4.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.4.0-alpha.0...v0.4.0-alpha.1) (2021-01-26)

**Note:** Version bump only for package @coveo/quantic

# [0.4.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.3.0...v0.4.0-alpha.0) (2021-01-25)

**Note:** Version bump only for package @coveo/quantic

# [0.3.0](https://github.com/coveo/ui-kit/compare/v0.3.0-alpha.5...v0.3.0) (2021-01-25)

**Note:** Version bump only for package @coveo/quantic

# [0.3.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.3.0-alpha.4...v0.3.0-alpha.5) (2021-01-25)

**Note:** Version bump only for package @coveo/quantic

# [0.3.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.3.0-alpha.3...v0.3.0-alpha.4) (2021-01-22)

**Note:** Version bump only for package @coveo/quantic

# [0.3.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.3.0-alpha.2...v0.3.0-alpha.3) (2021-01-22)

**Note:** Version bump only for package @coveo/quantic

# [0.3.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.3.0-alpha.1...v0.3.0-alpha.2) (2021-01-21)

**Note:** Version bump only for package @coveo/quantic

# [0.3.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.3.0-alpha.0...v0.3.0-alpha.1) (2021-01-20)

**Note:** Version bump only for package @coveo/quantic

# [0.3.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.2.2-alpha.0...v0.3.0-alpha.0) (2021-01-20)

**Note:** Version bump only for package @coveo/quantic

## [0.2.2-alpha.0](https://github.com/coveo/ui-kit/compare/v0.2.1...v0.2.2-alpha.0) (2021-01-19)

**Note:** Version bump only for package @coveo/quantic

## [0.2.1](https://github.com/coveo/ui-kit/compare/v0.2.1-alpha.0...v0.2.1) (2021-01-19)

**Note:** Version bump only for package @coveo/quantic

## [0.2.1-alpha.0](https://github.com/coveo/ui-kit/compare/v0.2.0...v0.2.1-alpha.0) (2021-01-19)

**Note:** Version bump only for package @coveo/quantic

# [0.2.0](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.11...v0.2.0) (2021-01-15)

**Note:** Version bump only for package @coveo/quantic

# [0.2.0-alpha.11](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.10...v0.2.0-alpha.11) (2021-01-15)

**Note:** Version bump only for package @coveo/quantic

# [0.2.0-alpha.10](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.9...v0.2.0-alpha.10) (2021-01-12)

**Note:** Version bump only for package @coveo/quantic

# [0.2.0-alpha.9](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.8...v0.2.0-alpha.9) (2021-01-12)

**Note:** Version bump only for package @coveo/quantic

# [0.2.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.7...v0.2.0-alpha.8) (2021-01-07)

**Note:** Version bump only for package @coveo/quantic

# [0.2.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.6...v0.2.0-alpha.7) (2021-01-07)

**Note:** Version bump only for package @coveo/quantic

# [0.2.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.5...v0.2.0-alpha.6) (2021-01-05)

**Note:** Version bump only for package @coveo/quantic

# [0.2.0-alpha.5](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.4...v0.2.0-alpha.5) (2020-12-29)

**Note:** Version bump only for package @coveo/quantic

# [0.2.0-alpha.4](https://github.com/coveo/ui-kit/compare/v0.2.0-alpha.3...v0.2.0-alpha.4) (2020-12-22)

**Note:** Version bump only for package @coveo/quantic

# [0.2.0-alpha.3](https://github.com/coveo/ui-kit/compare/v0.1.0...v0.2.0-alpha.3) (2020-12-21)

**Note:** Version bump only for package @coveo/quantic

# [0.2.0-alpha.2](https://github.com/coveo/ui-kit/compare/v0.1.0...v0.2.0-alpha.2) (2020-12-18)

**Note:** Version bump only for package @coveo/quantic

# [0.2.0-alpha.1](https://github.com/coveo/ui-kit/compare/v0.1.0...v0.2.0-alpha.1) (2020-12-18)

**Note:** Version bump only for package @coveo/quantic

# [0.2.0-alpha.0](https://github.com/coveo/ui-kit/compare/v0.1.0...v0.2.0-alpha.0) (2020-12-18)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.113...v0.1.0) (2020-12-18)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.113](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.112...v0.1.0-alpha.113) (2020-12-18)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.112](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.111...v0.1.0-alpha.112) (2020-12-18)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.111](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.110...v0.1.0-alpha.111) (2020-12-17)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.110](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.109...v0.1.0-alpha.110) (2020-12-17)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.109](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.108...v0.1.0-alpha.109) (2020-12-17)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.108](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.107...v0.1.0-alpha.108) (2020-12-17)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.107](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.106...v0.1.0-alpha.107) (2020-12-16)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.106](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.105...v0.1.0-alpha.106) (2020-12-16)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.105](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.104...v0.1.0-alpha.105) (2020-12-16)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.104](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.103...v0.1.0-alpha.104) (2020-12-16)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.103](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.102...v0.1.0-alpha.103) (2020-12-15)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.102](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.101...v0.1.0-alpha.102) (2020-12-15)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.101](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.100...v0.1.0-alpha.101) (2020-12-15)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.100](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.99...v0.1.0-alpha.100) (2020-12-15)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.99](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.98...v0.1.0-alpha.99) (2020-12-14)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.98](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.97...v0.1.0-alpha.98) (2020-12-14)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.97](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.96...v0.1.0-alpha.97) (2020-12-11)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.96](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.95...v0.1.0-alpha.96) (2020-12-11)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.95](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.94...v0.1.0-alpha.95) (2020-12-11)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.94](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.93...v0.1.0-alpha.94) (2020-12-10)

### Features

- **headless:** change ResultTemplateManager to a method and log error on validation ([#349](https://github.com/coveo/ui-kit/issues/349)) ([8f6b2d8](https://github.com/coveo/ui-kit/commits/8f6b2d87ae76ffbad011ba5bdce64fb7c5ab0758))

# [0.1.0-alpha.93](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.92...v0.1.0-alpha.93) (2020-12-10)

### Bug Fixes

- **headless:** fixed number of values for Category facet ([#350](https://github.com/coveo/ui-kit/issues/350)) ([a75636d](https://github.com/coveo/ui-kit/commits/a75636d2a46f840d0e4678972c0eb833f09f52e3))

# [0.1.0-alpha.92](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.91...v0.1.0-alpha.92) (2020-12-09)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.91](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.90...v0.1.0-alpha.91) (2020-12-09)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.90](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.89...v0.1.0-alpha.90) (2020-12-09)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.89](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.88...v0.1.0-alpha.89) (2020-12-09)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.88](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.87...v0.1.0-alpha.88) (2020-12-08)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.87](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.86...v0.1.0-alpha.87) (2020-12-08)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.86](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.85...v0.1.0-alpha.86) (2020-12-08)

### Bug Fixes

- **headless:** fix log custom event with new ua version ([#327](https://github.com/coveo/ui-kit/issues/327)) ([c41bbb6](https://github.com/coveo/ui-kit/commits/c41bbb6ffe82e96f6362bd3a357e30020eb31de2))

# [0.1.0-alpha.85](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.84...v0.1.0-alpha.85) (2020-12-07)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.84](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.83...v0.1.0-alpha.84) (2020-12-07)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.83](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.82...v0.1.0-alpha.83) (2020-12-07)

### Features

- **headless:** added middleware to preprocess responses ([#304](https://github.com/coveo/ui-kit/issues/304)) ([20a834d](https://github.com/coveo/ui-kit/commits/20a834d214b6690740c00df3f9c448370bf1e136))

# [0.1.0-alpha.82](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.81...v0.1.0-alpha.82) (2020-12-07)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.81](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.80...v0.1.0-alpha.81) (2020-12-07)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.80](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.79...v0.1.0-alpha.80) (2020-12-04)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.79](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.78...v0.1.0-alpha.79) (2020-12-03)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.78](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.77...v0.1.0-alpha.78) (2020-12-03)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.77](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.76...v0.1.0-alpha.77) (2020-12-03)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.76](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.75...v0.1.0-alpha.76) (2020-12-02)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.75](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.74...v0.1.0-alpha.75) (2020-12-02)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.74](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.73...v0.1.0-alpha.74) (2020-12-01)

### Features

- **headless:** export analytics actions for all features ([#298](https://github.com/coveo/ui-kit/issues/298)) ([fe5ffc0](https://github.com/coveo/ui-kit/commits/fe5ffc0e0033d1795afac7eee6829486febfac2e))

# [0.1.0-alpha.73](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.72...v0.1.0-alpha.73) (2020-12-01)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.72](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.71...v0.1.0-alpha.72) (2020-12-01)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.71](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.70...v0.1.0-alpha.71) (2020-12-01)

### Features

- **headless:** add Bueno Validation to HeadlessEngine ([#297](https://github.com/coveo/ui-kit/issues/297)) ([72f9bac](https://github.com/coveo/ui-kit/commits/72f9bacb1d792a96e582da71321421ef8ce7d309))

# [0.1.0-alpha.70](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.69...v0.1.0-alpha.70) (2020-11-30)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.69](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.68...v0.1.0-alpha.69) (2020-11-30)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.68](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.67...v0.1.0-alpha.68) (2020-11-30)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.67](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.66...v0.1.0-alpha.67) (2020-11-27)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.66](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.65...v0.1.0-alpha.66) (2020-11-27)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.65](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.64...v0.1.0-alpha.65) (2020-11-27)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.64](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.63...v0.1.0-alpha.64) (2020-11-26)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.63](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.62...v0.1.0-alpha.63) (2020-11-26)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.62](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.61...v0.1.0-alpha.62) (2020-11-23)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.61](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.60...v0.1.0-alpha.61) (2020-11-20)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.60](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.59...v0.1.0-alpha.60) (2020-11-20)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.59](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.58...v0.1.0-alpha.59) (2020-11-20)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.58](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.57...v0.1.0-alpha.58) (2020-11-19)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.57](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.56...v0.1.0-alpha.57) (2020-11-19)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.56](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.55...v0.1.0-alpha.56) (2020-11-19)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.55](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.54...v0.1.0-alpha.55) (2020-11-18)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.54](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.53...v0.1.0-alpha.54) (2020-11-17)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.53](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.52...v0.1.0-alpha.53) (2020-11-17)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.52](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.51...v0.1.0-alpha.52) (2020-11-16)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.51](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.50...v0.1.0-alpha.51) (2020-11-13)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.50](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.49...v0.1.0-alpha.50) (2020-11-13)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.49](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.48...v0.1.0-alpha.49) (2020-11-12)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.48](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.47...v0.1.0-alpha.48) (2020-11-12)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.47](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.46...v0.1.0-alpha.47) (2020-11-11)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.46](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.45...v0.1.0-alpha.46) (2020-11-11)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.45](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.44...v0.1.0-alpha.45) (2020-11-11)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.44](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.43...v0.1.0-alpha.44) (2020-11-11)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.43](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.42...v0.1.0-alpha.43) (2020-11-11)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.42](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.41...v0.1.0-alpha.42) (2020-11-11)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.41](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.40...v0.1.0-alpha.41) (2020-11-10)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.40](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.39...v0.1.0-alpha.40) (2020-11-10)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.39](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.38...v0.1.0-alpha.39) (2020-11-09)

### Features

- **atomic:** Add Search Box interactivity and remove sub components ([34867ec](https://github.com/coveo/ui-kit/commits/34867ec9bc6bc8cfdf961de2b5c36b94aa005e70))

# [0.1.0-alpha.38](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.37...v0.1.0-alpha.38) (2020-11-06)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.37](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.36...v0.1.0-alpha.37) (2020-11-05)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.36](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.35...v0.1.0-alpha.36) (2020-11-05)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.35](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.34...v0.1.0-alpha.35) (2020-11-04)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.34](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.33...v0.1.0-alpha.34) (2020-11-04)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.33](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.32...v0.1.0-alpha.33) (2020-11-04)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.32](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.31...v0.1.0-alpha.32) (2020-11-03)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.31](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.30...v0.1.0-alpha.31) (2020-11-03)

### Features

- **atomic:** Add Bootstrap and styling to the Search Box ([85850bc](https://github.com/coveo/ui-kit/commits/85850bcf2f3a9cc241251fc82eedc5d7c438d833))

# [0.1.0-alpha.30](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.29...v0.1.0-alpha.30) (2020-11-03)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.29](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.28...v0.1.0-alpha.29) (2020-10-30)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.28](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.27...v0.1.0-alpha.28) (2020-10-29)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.27](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.26...v0.1.0-alpha.27) (2020-10-29)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.26](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.25...v0.1.0-alpha.26) (2020-10-29)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.25](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.24...v0.1.0-alpha.25) (2020-10-28)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.24](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.23...v0.1.0-alpha.24) (2020-10-28)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.23](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.22...v0.1.0-alpha.23) (2020-10-27)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.22](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.21...v0.1.0-alpha.22) (2020-10-27)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.21](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.20...v0.1.0-alpha.21) (2020-10-27)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.20](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.19...v0.1.0-alpha.20) (2020-10-26)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.19](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.18...v0.1.0-alpha.19) (2020-10-26)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.18](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.17...v0.1.0-alpha.18) (2020-10-23)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.17](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.16...v0.1.0-alpha.17) (2020-10-23)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.16](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.15...v0.1.0-alpha.16) (2020-10-22)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.15](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.14...v0.1.0-alpha.15) (2020-10-22)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.14](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.13...v0.1.0-alpha.14) (2020-10-22)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.13](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.12...v0.1.0-alpha.13) (2020-10-22)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.12](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.11...v0.1.0-alpha.12) (2020-10-22)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.11](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.10...v0.1.0-alpha.11) (2020-10-21)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.10](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.9...v0.1.0-alpha.10) (2020-10-21)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.9](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.8...v0.1.0-alpha.9) (2020-10-20)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.8](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.7...v0.1.0-alpha.8) (2020-10-20)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.7](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.6...v0.1.0-alpha.7) (2020-10-20)

**Note:** Version bump only for package @coveo/quantic

# [0.1.0-alpha.6](https://github.com/coveo/ui-kit/compare/v0.1.0-alpha.5...v0.1.0-alpha.6) (2020-10-19)

**Note:** Version bump only for package @coveo/quantic

## 0.1.0-alpha.5

### Features

- **quantic:** Use kebab-case & PascalCase for LWCs ([14c10d2](https://github.com/coveo/ui-kit/commits/14c10d261353dfed3d41eef081f7774953f0ce77))

## 0.1.0-alpha.4

**Note:** Version bump only for package @coveo/quantic

## 0.1.0-alpha.3

**Note:** Version bump only for package @coveo/quantic

## 0.1.0-alpha.2

**Note:** Version bump only for package @coveo/quantic

## 0.1.0-alpha.0

**Note:** Version bump only for package @coveo/quantic
