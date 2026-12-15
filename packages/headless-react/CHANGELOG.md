## 2.11.3

### Patch Changes

- Updated dependencies [[`594caf6`](https://github.com/coveo/ui-kit/commit/594caf6880cd03370e41a8a01fb8431c5e57a5b3), [`12c351e`](https://github.com/coveo/ui-kit/commit/12c351e9e311c261e8c4b15b73e00eedf576ede0)]:
  - @coveo/headless@3.62.1

## 2.11.2

### Patch Changes

- Updated dependencies [[`e33a469`](https://github.com/coveo/ui-kit/commit/e33a469bd2427282e0a93c211bcb35dac568e22a), [`f885121`](https://github.com/coveo/ui-kit/commit/f8851219348c2a03bc6cdab3c49ea2a59c5a22af), [`3dfacb5`](https://github.com/coveo/ui-kit/commit/3dfacb5bbdb6a01a195dc1ed3d63a2f79957cbeb), [`28e4828`](https://github.com/coveo/ui-kit/commit/28e4828d861daf139f39a2ab6146565e7d38905d), [`c30901d`](https://github.com/coveo/ui-kit/commit/c30901d5db5c4f6c91620ecfc9c3bb873ee28fb1), [`e9d3046`](https://github.com/coveo/ui-kit/commit/e9d3046e1a5f8a46d184c5619da23fe97167bbd1), [`984c2b4`](https://github.com/coveo/ui-kit/commit/984c2b435613ae3b3186e0026421eac0882648a9), [`874534b`](https://github.com/coveo/ui-kit/commit/874534b42670da6a7029befa68062252e856eff4), [`04ccc7a`](https://github.com/coveo/ui-kit/commit/04ccc7a28252c76ebcc9ff21eb2541e7f38db083)]:
  - @coveo/headless@3.62.0

## 2.11.1

### Patch Changes

- Updated dependencies [[`95498be`](https://github.com/coveo/ui-kit/commit/95498bea75ff6df146f8cc5987c5f9ebbd496129), [`6761240`](https://github.com/coveo/ui-kit/commit/6761240bd3006be22014b73f4528d2635fb67ae7), [`22a9b1a`](https://github.com/coveo/ui-kit/commit/22a9b1a97f1e2a6cc13a38acada4c2ac4a47824d), [`a324016`](https://github.com/coveo/ui-kit/commit/a32401682eaaf334e7e62c4f9ec27be504ba8eeb), [`9f3e6a0`](https://github.com/coveo/ui-kit/commit/9f3e6a0a4be54eaef755285c7cfbac3bc06a5f37), [`639430d`](https://github.com/coveo/ui-kit/commit/639430d13edc08ed3869954f1ace3d41b1a9be9e), [`0943bd8`](https://github.com/coveo/ui-kit/commit/0943bd859a320b4ae2a664275e37c5eb99bce6f5), [`bd38c21`](https://github.com/coveo/ui-kit/commit/bd38c21b9b22f881300cf165d5e6713564320c6c), [`0e47f35`](https://github.com/coveo/ui-kit/commit/0e47f35f251337b2eef8d9684822297713203bbc), [`1a61e27`](https://github.com/coveo/ui-kit/commit/1a61e27fd0bf7d2659a7bab3aab5ef006fc0b489)]:
  - @coveo/headless@3.61.0

## 2.11.0

### Minor Changes

- [`aa09802`](https://github.com/coveo/ui-kit/commit/aa09802b7d02be159c28231d3c94aed863e68f2d) - In the experimental commerce SSR sub-package, `defineCommerceEngine()` returns three engine definitions, `listingEngineDefinition`, `searchEngineDefinition` and `standaloneEngineDefinition`; `recommendationEngineDefinition` is removed. Recommendation slots are requested through the `recommendations` option of any `fetchStaticState()` call, and their hooks work inside any provider, so a page and its recommendations share one provider.

- [#8890](https://github.com/coveo/ui-kit/pull/8890) [`b50ca02`](https://github.com/coveo/ui-kit/commit/b50ca02cf4d77e08207aec10a57d1655e210b42e) - In the experimental SSR sub-packages, the hook of the built-in `context` controller is `useCommerceContext()` on the commerce definitions and `useSearchContext()` on the search definitions, instead of a `useContext()` that shadowed React's own hook. See the upgrade guide, "Context hooks".

- [#8890](https://github.com/coveo/ui-kit/pull/8890) [`b50ca02`](https://github.com/coveo/ui-kit/commit/b50ca02cf4d77e08207aec10a57d1655e210b42e) - The experimental SSR sub-packages of `@coveo/headless-react` gain `useHydration()`, which tells a component whether the page renders the static state (`static`), the hydrated engine (`hydrated`) or a failed hydration (`error`). The provider built by `buildProviderWithDefinition()` takes an `onHydrationError` prop: a failed hydration then keeps the static page rendered and calls it once, instead of reaching the nearest error boundary. `Hydration`, `HydrationStatus` and `ProviderProps` are exported.

- [#8890](https://github.com/coveo/ui-kit/pull/8890) [`b50ca02`](https://github.com/coveo/ui-kit/commit/b50ca02cf4d77e08207aec10a57d1655e210b42e) - In the experimental SSR sub-packages, the React wrappers follow the page-facts contract of the engine definitions: `fetchStaticState()` takes no `controllers` option, the static state carries no `controllerProps`, and the wrappers include the hooks of the built-in `parameterManager`, `context` and (commerce) `cart` controllers without the removed `defineCart()`, `defineContext()`, `defineParameterManager()` and `defineSearchParameterManager()` definers.

- [#8890](https://github.com/coveo/ui-kit/pull/8890) [`b50ca02`](https://github.com/coveo/ui-kit/commit/b50ca02cf4d77e08207aec10a57d1655e210b42e) - The experimental search SSR sub-package of `@coveo/headless-react` is now a React wrapper over the experimental search SSR API of `@coveo/headless`; it used to re-export the legacy `/ssr` API. `defineSearchEngine()` returns the search and standalone engine definitions, each with a `StateProvider`, together with `useEngine` and one hook per controller (including `useParameterManager`). `buildProviderWithDefinition()` is one function for search and commerce: it takes any engine definition that has a `StateProvider` and builds the provider that renders a static state and hydrates it. Both experimental sub-packages export `ControllerHook`, `InferControllerHooksMapFromDefinition`, `HydratableDefinition`, `StateProviderProps` and `UndefinedControllerError`.

### Patch Changes

- [#8932](https://github.com/coveo/ui-kit/pull/8932) [`4cec1cc`](https://github.com/coveo/ui-kit/commit/4cec1ccc2d764829899a13754c6eade9b2f64b26) - In the experimental commerce SSR sub-package, the new `CommerceStaticState` and `CommerceHydratedState` types take the controllers of the definition and its solution type, so editor tooltips and compiler errors list the controllers of the page by name, the baked-in ones included. The `HydratedState`, `FetchStaticState`, `HydrateStaticState`, `HydrateStaticStateOptions` and `CommerceEngineDefinitionBuildResult` types are removed: use `InferStaticState<typeof definition>` and `InferHydratedState<typeof definition>` instead. In the React wrapper, the `StateProvider` is typed with the controllers of its page, and `buildProviderWithDefinition()` infers its type parameters from the definition, so remove explicit type arguments. Both experimental SSR sub-packages now export `ControllerStaticState`, the type of each controller snapshot, so code that emits declarations can name it. The React wrapper exports `StateProviderProps`, and its controller hooks keep their subscription and their `methods` object for as long as the controller is the same, so a re-render of the provider no longer subscribes again or creates new `methods`.

- [#8930](https://github.com/coveo/ui-kit/pull/8930) [`e0ff680`](https://github.com/coveo/ui-kit/commit/e0ff680f7079713bf91b8ce0b3f6328a80c22c13) - In the experimental commerce SSR sub-package, the `staticState` prop of the provider built by `buildProviderWithDefinition()` is typed as exactly the static state returned by that definition's `fetchStaticState()`. A static state trimmed or built by hand, such as `{searchActions, controllers}`, no longer compiles: pass the value that `fetchStaticState()` returned, as is.

- [#8934](https://github.com/coveo/ui-kit/pull/8934) [`02514bb`](https://github.com/coveo/ui-kit/commit/02514bb55ae943a7b648d4adb768a9d6bccf3cf6) - The experimental commerce SSR sub-package re-exports the new `EngineDefinition` type, to type code that works with any engine definition.

- [#9054](https://github.com/coveo/ui-kit/pull/9054) [`883b598`](https://github.com/coveo/ui-kit/commit/883b598ebf4fddb9e6b0506b8f88261576e17c62) - In the experimental SSR sub-packages of `@coveo/headless-react`, `defineCommerceEngine()` and `defineSearchEngine()` throw when two controllers would get the same hook, such as a `commerceContext` controller next to the built-in `context` one (`useCommerceContext`), instead of keeping only one of the two hooks.

- [#9054](https://github.com/coveo/ui-kit/pull/9054) [`883b598`](https://github.com/coveo/ui-kit/commit/883b598ebf4fddb9e6b0506b8f88261576e17c62) - In the experimental SSR sub-packages of `@coveo/headless-react`, a provider that receives a newer static state renders it as static until it hydrates, and `useHydration()` reports `static` meanwhile, instead of keeping the previous page's live engine and controllers.

- [#8887](https://github.com/coveo/ui-kit/pull/8887) [`b026655`](https://github.com/coveo/ui-kit/commit/b026655a036537eb71ba1d25b546a6923b3e47bc) - The SSR hook errors no longer name providers that only exist in the samples: a hook used outside its provider, or a controller that the current engine definition does not include, now explain which provider or engine definition to use. In the experimental commerce SSR sub-package, passing a static state to the provider of another engine definition is a compile-time error, now that the static state carries its solution type.
- Updated dependencies [[`1de3ea5`](https://github.com/coveo/ui-kit/commit/1de3ea5428b33aaafe50f7b1e304e1f9319292f6), [`91ae6ef`](https://github.com/coveo/ui-kit/commit/91ae6efefe8e770932a8b69fa6fc9280c23e6a99), [`685012b`](https://github.com/coveo/ui-kit/commit/685012baad423ce18217fbadc642283314c7d4b7), [`af6bdf7`](https://github.com/coveo/ui-kit/commit/af6bdf7723c1d128d15b34b639fa926f73e2096a), [`d15c508`](https://github.com/coveo/ui-kit/commit/d15c5088298a6e1555851d912d561d9adb5afcb8), [`d6c0252`](https://github.com/coveo/ui-kit/commit/d6c02526763dcc3f766b40670c6038ad136fb7cd), [`d334a4b`](https://github.com/coveo/ui-kit/commit/d334a4be4b33d24e08d37b5b192aa83315ab994a), [`883b598`](https://github.com/coveo/ui-kit/commit/883b598ebf4fddb9e6b0506b8f88261576e17c62), [`2df76b7`](https://github.com/coveo/ui-kit/commit/2df76b78414dd09b2d183f6984b60ae474c14403), [`4cec1cc`](https://github.com/coveo/ui-kit/commit/4cec1ccc2d764829899a13754c6eade9b2f64b26), [`aa09802`](https://github.com/coveo/ui-kit/commit/aa09802b7d02be159c28231d3c94aed863e68f2d), [`c7a446a`](https://github.com/coveo/ui-kit/commit/c7a446abcb67553e1200c2043f620a03c18c8746), [`138eca7`](https://github.com/coveo/ui-kit/commit/138eca753b29e98c36effe77e274b880381f3031), [`b026655`](https://github.com/coveo/ui-kit/commit/b026655a036537eb71ba1d25b546a6923b3e47bc), [`3c850c7`](https://github.com/coveo/ui-kit/commit/3c850c7387bdae33e9a332b22103842be3b1f6fa), [`02514bb`](https://github.com/coveo/ui-kit/commit/02514bb55ae943a7b648d4adb768a9d6bccf3cf6), [`e0ff680`](https://github.com/coveo/ui-kit/commit/e0ff680f7079713bf91b8ce0b3f6328a80c22c13), [`b50ca02`](https://github.com/coveo/ui-kit/commit/b50ca02cf4d77e08207aec10a57d1655e210b42e), [`987a91c`](https://github.com/coveo/ui-kit/commit/987a91c03b37cf78954ce957cb51364c8783099a), [`b50ca02`](https://github.com/coveo/ui-kit/commit/b50ca02cf4d77e08207aec10a57d1655e210b42e), [`f2e9c0a`](https://github.com/coveo/ui-kit/commit/f2e9c0afcdf121fdb3ecf72be7cc575e3cd2ce53), [`51082a0`](https://github.com/coveo/ui-kit/commit/51082a0f4df6f187872743529e7c7d6eb57fb758), [`72a1fec`](https://github.com/coveo/ui-kit/commit/72a1fecdd3fc3394e6452ddfc0f04c80ba9431f1), [`a5648ad`](https://github.com/coveo/ui-kit/commit/a5648ad6113759e46c697f305405dba007eeb1a2), [`bdf7784`](https://github.com/coveo/ui-kit/commit/bdf778431f7c678219304a63b2bda8f4991dbee8), [`50c4560`](https://github.com/coveo/ui-kit/commit/50c4560969adfd792172775421762bd2a872ff15)]:
  - @coveo/headless@3.60.0

## 2.10.6

### Patch Changes

- [#8914](https://github.com/coveo/ui-kit/pull/8914) [`27a6be2`](https://github.com/coveo/ui-kit/commit/27a6be2bf86d893363c9a11ec38e9f95a7f661c3) - In the experimental commerce SSR sub-package, the provider built by `buildProviderWithDefinition()` now throws a failed hydration during render, so the nearest error boundary reports it instead of an unhandled promise rejection leaving the page non-interactive. It also ignores the result of a hydration that a newer static state superseded.

- Updated dependencies [[`2472f58`](https://github.com/coveo/ui-kit/commit/2472f5888fcf47b0055b59a69a09bdb310fbb22f), [`aea49cd`](https://github.com/coveo/ui-kit/commit/aea49cdaef393bf7d6d7b4b519fff9e6f0c23730), [`e7a84e1`](https://github.com/coveo/ui-kit/commit/e7a84e1272991e411bff60adb003a4a0b3ba9efb), [`0fc1e71`](https://github.com/coveo/ui-kit/commit/0fc1e714a1dc481bf3b3963f994015bf068ca6de), [`ecdf14b`](https://github.com/coveo/ui-kit/commit/ecdf14b11720a71736a0393fd06024d6c96d2b20), [`95d6e97`](https://github.com/coveo/ui-kit/commit/95d6e97e9c6b471425ad1a6b82fd0eea5547b8f9), [`a925e7f`](https://github.com/coveo/ui-kit/commit/a925e7f253283cd88734c6d045bf27c2dcecf769), [`350dd35`](https://github.com/coveo/ui-kit/commit/350dd35c0b5678edcae305058bc9a86cadfc10f6)]:
  - @coveo/headless@3.59.0

## 2.10.5

### Patch Changes

- Updated dependencies [[`8a12041`](https://github.com/coveo/ui-kit/commit/8a12041619d0ebbabfc9f017a7e959291d5911a1)]:
  - @coveo/headless@3.58.1

## 2.10.4

### Patch Changes

- [#8705](https://github.com/coveo/ui-kit/pull/8705) [`e056c30`](https://github.com/coveo/ui-kit/commit/e056c302347d5a0cc1cbbd98d9463a577a74871f) - Pass the `navigatorContext` prop of the `@coveo/headless-react/ssr-commerce` providers to `hydrateStaticState()` instead of setting it on the shared engine definition. Rendering a provider on the server no longer leaves that request's navigator context on the definition for later requests.

- [#8702](https://github.com/coveo/ui-kit/pull/8702) [`a292905`](https://github.com/coveo/ui-kit/commit/a2929053c49aa386ad4a2b0a8399ea1796bfefe8) - Fix three misleading deprecation notices on the SSR commerce sub-packages. `FetchStaticStateOptions` no longer points to `BuildConfig`, which `@coveo/headless/ssr-commerce` doesn't export. `defineCart` now names the cart controller. The `navigatorContext` prop of the `@coveo/headless-react/ssr-commerce` providers no longer says to set the navigator context when fetching the static state.

- Updated dependencies [[`5d3b308`](https://github.com/coveo/ui-kit/commit/5d3b308072ac7b92324e50acb68e34088ce05f18), [`8af7566`](https://github.com/coveo/ui-kit/commit/8af7566cac333724f18d96d4a7d27ac09f415d5f), [`a873e42`](https://github.com/coveo/ui-kit/commit/a873e42c94519da6e7545b4f63b8c1973b30b2ec), [`0a95379`](https://github.com/coveo/ui-kit/commit/0a953790155e0411965e315e6232d1a46e8e5084), [`480c745`](https://github.com/coveo/ui-kit/commit/480c745440f52308eaf97f139d0220939d809525), [`a292905`](https://github.com/coveo/ui-kit/commit/a2929053c49aa386ad4a2b0a8399ea1796bfefe8), [`2f1cde8`](https://github.com/coveo/ui-kit/commit/2f1cde8075b46addfa1d9ae4489227022829920f)]:
  - @coveo/headless@3.58.0

## 2.10.3

### Patch Changes

- Updated dependencies [[`ef62433`](https://github.com/coveo/ui-kit/commit/ef62433af99d60c4aac4edf94c273ceba9108e96)]:
  - @coveo/headless@3.57.3

## 2.10.2

### Patch Changes

- Updated dependencies []:
  - @coveo/headless@3.57.2

## 2.10.1

### Patch Changes

- Updated dependencies [[`cf041b2`](https://github.com/coveo/ui-kit/commit/cf041b24270e676226781613a705d98042b4d728), [`3c4e3d2`](https://github.com/coveo/ui-kit/commit/3c4e3d2567eb327d3a79caf2e10b915a5a2a6a46)]:
  - @coveo/headless@3.57.1

## 2.10.0

### Minor Changes

- [#8506](https://github.com/coveo/ui-kit/pull/8506) [`4f82bb4`](https://github.com/coveo/ui-kit/commit/4f82bb4f0d26c87c02494156109709e68905ad5f) - `@coveo/headless-react/ssr-commerce`: the provider returned by `buildProviderWithDefinition` now
  accepts an optional `accessToken` prop, forwarded to `hydrateStaticState()`.

  Pass the same token you passed to `fetchStaticState()` on the server so the hydrated engine keeps
  querying with the same permissions for facets, pagination, and every request issued after hydration.
  When omitted, the engine definition's configured access token is used, so this is backward compatible.

  Previously the provider built the hydration arguments internally, so React consumers had no way to
  supply a per-request token and the client engine silently fell back to the definition's token.

  To rotate an expiring token on the running engine, configure `renewAccessToken` on the engine
  configuration rather than changing the prop, which would rebuild the engine and lose its interaction
  state.

  `@coveo/headless-react/ssr-commerce-next` needs no change: its provider forwards the whole static
  state, and `fetchStaticState()` returns the per-request token as part of it, so the token already
  reaches the hydrated engine automatically. Added tests to keep that path from regressing.

### Patch Changes

- Updated dependencies [[`3ed8932`](https://github.com/coveo/ui-kit/commit/3ed89324378ac78465eccd7c377dc304e5fd8dcf), [`a01e1f3`](https://github.com/coveo/ui-kit/commit/a01e1f3e38255bbc42ebaf0604977f5576d6bb74), [`9e88f88`](https://github.com/coveo/ui-kit/commit/9e88f885cf4f126f405d4248073544cedbd0f404), [`c3d3669`](https://github.com/coveo/ui-kit/commit/c3d36693a342c9467b4e65e3f1773b894821f7a8)]:
  - @coveo/headless@3.57.0

## 2.9.33

### Patch Changes

- Updated dependencies [[`818bdf0`](https://github.com/coveo/ui-kit/commit/818bdf001edfdafa887ea49c0880f3cb2ce7e9ce), [`01434bc`](https://github.com/coveo/ui-kit/commit/01434bcbd3ee4e6545fa874bb0f0f5e4d0b46ef8), [`e8c6ee4`](https://github.com/coveo/ui-kit/commit/e8c6ee4a5080953a2497664acf807dcf02102620), [`fa2e9de`](https://github.com/coveo/ui-kit/commit/fa2e9de00d868bb4c10215fffcfa09c4acf7d2af)]:
  - @coveo/headless@3.56.0

## 2.9.32

### Patch Changes

- Updated dependencies [[`463927f`](https://github.com/coveo/ui-kit/commit/463927fd7fe3b41ed55879a0643267d0b2008595)]:
  - @coveo/headless@3.55.4

## 2.9.31

### Patch Changes

- Updated dependencies [[`b48aa94`](https://github.com/coveo/ui-kit/commit/b48aa94f676580bf1530c5455c296e25fe4b252f), [`2901b89`](https://github.com/coveo/ui-kit/commit/2901b893b763b9636a9be2639346663e929ca09d)]:
  - @coveo/headless@3.55.3

## 2.9.30

### Patch Changes

- Updated dependencies [[`3d91eec`](https://github.com/coveo/ui-kit/commit/3d91eecae945b274ef9a3b8f9d714fabd05e9970)]:
  - @coveo/headless@3.55.2

## 2.9.29

### Patch Changes

- Updated dependencies []:
  - @coveo/headless@3.55.1

## 2.9.28

### Patch Changes

- Updated dependencies [[`7fd1533`](https://github.com/coveo/ui-kit/commit/7fd15334c494ef03d11016fbf673d97cd9108e8e)]:
  - @coveo/headless@3.55.0

## 2.9.27

### Patch Changes

- Updated dependencies [[`e463261`](https://github.com/coveo/ui-kit/commit/e463261abb4edb95a009cf416c484f09af0e010f), [`1dcb32f`](https://github.com/coveo/ui-kit/commit/1dcb32f02bc848b115a6016a083242cce9200cb2)]:
  - @coveo/headless@3.54.0

## 2.9.26

### Patch Changes

- Updated dependencies [[`42f1e58`](https://github.com/coveo/ui-kit/commit/42f1e58bfbb5aeeee832d7da07b3bc77ededeff7), [`51e15d1`](https://github.com/coveo/ui-kit/commit/51e15d1435d7435a0701754d9e418d6d87d376c3)]:
  - @coveo/headless@3.53.2

## 2.9.25

### Patch Changes

- Updated dependencies [[`6580723`](https://github.com/coveo/ui-kit/commit/65807231404d5f3357be02f91ff8dfadae694904), [`6bd6624`](https://github.com/coveo/ui-kit/commit/6bd662476610fbe9815919551b6c40d2b0060c52)]:
  - @coveo/headless@3.53.1

## 2.9.24

### Patch Changes

- Updated dependencies [[`50a5c0a`](https://github.com/coveo/ui-kit/commit/50a5c0aa676f602ac3419f03042c4fc4ad8aa8f1), [`87bd287`](https://github.com/coveo/ui-kit/commit/87bd2875ae3fbfc2377e10d6a95f5a8b3c68516f)]:
  - @coveo/headless@3.53.0

## 2.9.23

### Patch Changes

- Updated dependencies [[`2da911b`](https://github.com/coveo/ui-kit/commit/2da911b4ef71004d9d78b73d0797f1357bad333a), [`e870314`](https://github.com/coveo/ui-kit/commit/e8703145ba2a9b6fb10b3d3e00720e5cd37d376f), [`ddaf248`](https://github.com/coveo/ui-kit/commit/ddaf2489a8899ffb97516429007a7b1f0318683d), [`b5730e5`](https://github.com/coveo/ui-kit/commit/b5730e5415e424d1926533ba08cadbeb4b137781)]:
  - @coveo/headless@3.52.0

## 2.9.22

### Patch Changes

- Updated dependencies [[`a25786a`](https://github.com/coveo/ui-kit/commit/a25786abf99c9cd1168e193bd0c6ef5b296f22e9), [`fe7ee7d`](https://github.com/coveo/ui-kit/commit/fe7ee7db35b0cb8f36f08a6e0660a43940f402aa)]:
  - @coveo/headless@3.51.5

## 2.9.21

### Patch Changes

- Updated dependencies [[`9bd57e7`](https://github.com/coveo/ui-kit/commit/9bd57e7de3b5e388d52192b3f4e47009a4e7cd81)]:
  - @coveo/headless@3.51.4

## 2.9.20

### Patch Changes

- Updated dependencies [[`380ad1b`](https://github.com/coveo/ui-kit/commit/380ad1bf0a79ab7dc92077af4c959d9cfa167356)]:
  - @coveo/headless@3.51.3

## 2.9.19

### Patch Changes

- Updated dependencies [[`2abc0a0`](https://github.com/coveo/ui-kit/commit/2abc0a0cf854db560cf56e9337314c3736c45d88)]:
  - @coveo/headless@3.51.2

## 2.9.18

### Patch Changes

- Updated dependencies [[`d5d4d75`](https://github.com/coveo/ui-kit/commit/d5d4d75a882074bbeb5875ed95504a30ff84df91), [`821d429`](https://github.com/coveo/ui-kit/commit/821d429d3cc247e387cfb3e5834ddc8b65443142)]:
  - @coveo/headless@3.51.1

## 2.9.17

### Patch Changes

- Updated dependencies [[`41fdd60`](https://github.com/coveo/ui-kit/commit/41fdd609cb0b8b0d4b821f9818189fc49f727417), [`d12be29`](https://github.com/coveo/ui-kit/commit/d12be299fa235fe6810c268f2c89be296063ee60), [`8445bf2`](https://github.com/coveo/ui-kit/commit/8445bf241db3aab5f0cd148c43ac3f4425f22cb1), [`bd4bb98`](https://github.com/coveo/ui-kit/commit/bd4bb98837c2eb0acb7f38848c0d792f8bf1efa9)]:
  - @coveo/headless@3.51.0

## 2.9.16

### Patch Changes

- Updated dependencies [[`a191d11`](https://github.com/coveo/ui-kit/commit/a191d119ea1913c76aacb266c1345be6e4eecbe0), [`cc116bf`](https://github.com/coveo/ui-kit/commit/cc116bf10f4708d9636eb3e0279af57a1e43e050), [`925acd8`](https://github.com/coveo/ui-kit/commit/925acd8912103422c19ae02fff22972634e14a28)]:
  - @coveo/headless@3.50.1

## 2.9.15

### Patch Changes

- Updated dependencies [[`2453994`](https://github.com/coveo/ui-kit/commit/245399483d93d17cfc0d01f2f7b9eebcf2859089), [`861d8ca`](https://github.com/coveo/ui-kit/commit/861d8cae4cb73fee10c9fd753e5874baebf539bf)]:
  - @coveo/headless@3.50.0

## 2.9.14

### Patch Changes

- Updated dependencies [[`f76c16f`](https://github.com/coveo/ui-kit/commit/f76c16f6f3dcde4e83563cebaf80c067901e5b34), [`bd26438`](https://github.com/coveo/ui-kit/commit/bd264389ad421e622ab3a4ac3d324bd8e1fce60a), [`2dd45bc`](https://github.com/coveo/ui-kit/commit/2dd45bcdabd1ec7683cc1f341a9ba4747671e222), [`6db3fdb`](https://github.com/coveo/ui-kit/commit/6db3fdbc9e669dd4f3d4a0f900401700d86f7505), [`39c2c10`](https://github.com/coveo/ui-kit/commit/39c2c102e585df4861a65d6b6350c5ff35774e35)]:
  - @coveo/headless@3.49.4

## 2.9.13

### Patch Changes

- Updated dependencies [[`f1924b8`](https://github.com/coveo/ui-kit/commit/f1924b800f40b0ed2f857ed18323ae85585854d3)]:
  - @coveo/headless@3.49.3

## 2.9.12

### Patch Changes

- Updated dependencies [[`7b7de89`](https://github.com/coveo/ui-kit/commit/7b7de897f4c06e35e9c87189c2bc56cc078e6291)]:
  - @coveo/headless@3.49.2

## 2.9.11

### Patch Changes

- Updated dependencies [[`5148ad6`](https://github.com/coveo/ui-kit/commit/5148ad665cdaf50a8118a45a03a48d4dbd8b456a)]:
  - @coveo/headless@3.49.1

## 2.9.10

- chore: replace biome with oxlint / oxfmt (#7328) ([3b8d688](https://github.com/coveo/ui-kit/commits/3b8d688)), closes [#7328](https://github.com/coveo/ui-kit/issues/7328)

## 2.9.8

- docs(headless-react): adjusting styleing of typedoc site; aligning TOC (#7261) ([cbbb2fb](https://github.com/coveo/ui-kit/commits/cbbb2fb)), closes [#7261](https://github.com/coveo/ui-kit/issues/7261)

## 2.9.6

- chore(deps): update dependency @biomejs/biome to v2.4.7 j:kit-282 (#6193) ([a72f939](https://github.com/coveo/ui-kit/commits/a72f939)), closes [#6193](https://github.com/coveo/ui-kit/issues/6193)
- ci: migrate npm publishing to OIDC trusted publishers (#7198) ([c97eff5](https://github.com/coveo/ui-kit/commits/c97eff5)), closes [#7198](https://github.com/coveo/ui-kit/issues/7198)
- Docs/doc 18865 add getting started headless react (#7253) ([c1dc59f](https://github.com/coveo/ui-kit/commits/c1dc59f)), closes [#7253](https://github.com/coveo/ui-kit/issues/7253)

## 2.9.0

- feat: add ProductEnrichment Controller in Commerce SSR (#6819) ([850047e](https://github.com/coveo/ui-kit/commits/850047e)), closes [#6819](https://github.com/coveo/ui-kit/issues/6819)

## 2.8.3

- docs(headless-react): typedoc site name (#6925) ([3aebbd9](https://github.com/coveo/ui-kit/commits/3aebbd9)), closes [#6925](https://github.com/coveo/ui-kit/issues/6925)

## 2.8.2

- [Version Bump][skip ci]: ui-kit publish ([b2a83c4](https://github.com/coveo/ui-kit/commits/b2a83c4))
- Add Node.js 24 (Krypton LTS) support and update CI (#6756) ([1ee69fa](https://github.com/coveo/ui-kit/commits/1ee69fa)), closes [#6756](https://github.com/coveo/ui-kit/issues/6756)

## 2.8.1

- Add Node.js 24 (Krypton LTS) support and update CI (#6756) ([1ee69fa](https://github.com/coveo/ui-kit/commits/1ee69fa)), closes [#6756](https://github.com/coveo/ui-kit/issues/6756)

## 2.8.0

- feat: migrating content from docs.coveo.com to typedoc (#6624) ([8a85527](https://github.com/coveo/ui-kit/commits/8a85527)), closes [#6624](https://github.com/coveo/ui-kit/issues/6624)

## 2.7.0

- feat(headless): support spotlight content for commerce COMHUB2-1228 (#6646) ([ba8c990](https://github.com/coveo/ui-kit/commits/ba8c990)), closes [#6646](https://github.com/coveo/ui-kit/issues/6646)

## 2.6.10

- [Version Bump][skip ci]: ui-kit publish ([b33d02f](https://github.com/coveo/ui-kit/commits/b33d02f))
- ci: migrate to pnpm (#6135) ([00e44cd](https://github.com/coveo/ui-kit/commits/00e44cd)), closes [#6135](https://github.com/coveo/ui-kit/issues/6135)

## 2.6.9

- ci: migrate to pnpm (#6135) ([00e44cd](https://github.com/coveo/ui-kit/commits/00e44cd)), closes [#6135](https://github.com/coveo/ui-kit/issues/6135)

## 2.6.7

- docs(headless-react): update sample links in README files to use the correct path (#6086) ([17e5c58](https://github.com/coveo/ui-kit/commits/17e5c58)), closes [#6086](https://github.com/coveo/ui-kit/issues/6086)

## 2.6.2

- chore(deps) update typedoc (#6124) ([657371a](https://github.com/coveo/ui-kit/commits/657371a)), closes [#6124](https://github.com/coveo/ui-kit/issues/6124)
- chore: more cleanup of dependencies in multiples packages (#6119) ([ff6c837](https://github.com/coveo/ui-kit/commits/ff6c837)), closes [#6119](https://github.com/coveo/ui-kit/issues/6119)

## 2.6.1

- chore(deps): update dependency typedoc to v0.28.8 j:kit-282 (#5819) ([fb042f4](https://github.com/coveo/ui-kit/commits/fb042f4)), closes [#5819](https://github.com/coveo/ui-kit/issues/5819)

## 2.6.0

- feat(headless-ssr): add per-call navigator context support (#5878) ([76f135a](https://github.com/coveo/ui-kit/commits/76f135a)), closes [#5878](https://github.com/coveo/ui-kit/issues/5878)

## 2.5.10

- chore(headless-react-ssr): create a folder for commerce next API (#5994) ([aaf190e](https://github.com/coveo/ui-kit/commits/aaf190e)), closes [#5994](https://github.com/coveo/ui-kit/issues/5994)
- [Version Bump][skip ci]: ui-kit publish ([a3fb13e](https://github.com/coveo/ui-kit/commits/a3fb13e))

## 2.5.8

- chore: fix vitest config (#6019) ([bd83d59](https://github.com/coveo/ui-kit/commits/bd83d59)), closes [#6019](https://github.com/coveo/ui-kit/issues/6019)

## 2.5.7

- test(headless-ssr): fix flaky SSR commerce tests (#5967) ([45c114a](https://github.com/coveo/ui-kit/commits/45c114a)), closes [#5967](https://github.com/coveo/ui-kit/issues/5967)
- test(headless-ssr): fix flaky SSR search tests (#5996) ([53cab85](https://github.com/coveo/ui-kit/commits/53cab85)), closes [#5996](https://github.com/coveo/ui-kit/issues/5996) [#5967](https://github.com/coveo/ui-kit/issues/5967)

## 2.5.5

- chore(headless-ssr): auto-include Essential OOTB Controllers in Commerce Engine Definition (#5865) ([846210d](https://github.com/coveo/ui-kit/commits/846210d)), closes [#5865](https://github.com/coveo/ui-kit/issues/5865)

## 2.5.1

- test(headless-ssr): fix window is not defined flakiness (#5849) ([894a8a1](https://github.com/coveo/ui-kit/commits/894a8a1)), closes [#5849](https://github.com/coveo/ui-kit/issues/5849)

## 2.5.0

- chore: migrate from master to main (#5822) ([5372fa4](https://github.com/coveo/ui-kit/commits/5372fa4)), closes [#5822](https://github.com/coveo/ui-kit/issues/5822)
- chore(headless-ssr): create ssr-next endpoints (#5779) ([4dd12f4](https://github.com/coveo/ui-kit/commits/4dd12f4)), closes [#5779](https://github.com/coveo/ui-kit/issues/5779)
- feat: Migrate monorepo build system from NX to Turborepo (#5733) ([e7e1237](https://github.com/coveo/ui-kit/commits/e7e1237)), closes [#5733](https://github.com/coveo/ui-kit/issues/5733)

## 2.4.39

- chore(atomic-angular, atomic-react, auth, bueno, headless-react): remove unused exports, code and de ([6f8efc1](https://github.com/coveo/ui-kit/commits/6f8efc1)), closes [#5690](https://github.com/coveo/ui-kit/issues/5690)
- chore: enable noUnusedVariables rule (#5670) ([6809d57](https://github.com/coveo/ui-kit/commits/6809d57)), closes [#5670](https://github.com/coveo/ui-kit/issues/5670)

## 2.4.37

- fix(deps): update all dependencies j:kit-282 (#5723) ([6c032c9](https://github.com/coveo/ui-kit/commits/6c032c9)), closes [#5723](https://github.com/coveo/ui-kit/issues/5723)
- chore: enable recommended biome rules for entire repo (#5662) ([015a764](https://github.com/coveo/ui-kit/commits/015a764)), closes [#5662](https://github.com/coveo/ui-kit/issues/5662)

## 2.4.36

- chore(deps): update vite to v3.2.4 j:kit-282 (#5604) ([8e8dd6a](https://github.com/coveo/ui-kit/commits/8e8dd6a)), closes [#5604](https://github.com/coveo/ui-kit/issues/5604)
- chore(headless-react): enable recommended biome rules (#5634) ([7df6bd6](https://github.com/coveo/ui-kit/commits/7df6bd6)), closes [#5634](https://github.com/coveo/ui-kit/issues/5634)

## 2.4.34

- chore(deps): update dependency typedoc to v0.28.7 j:kit-282 (#5591) ([f769419](https://github.com/coveo/ui-kit/commits/f769419)), closes [#5591](https://github.com/coveo/ui-kit/issues/5591)
- ci: fix flakiness in headless-react (#5585) ([5abcea5](https://github.com/coveo/ui-kit/commits/5abcea5)), closes [#5585](https://github.com/coveo/ui-kit/issues/5585)

## 2.4.33

- chore(lint): integrate biome (#5507) ([53bcada](https://github.com/coveo/ui-kit/commits/53bcada)), closes [#5507](https://github.com/coveo/ui-kit/issues/5507)

## 2.4.31

- chore(deps): update vite to v3.2.3 j:kit-282 (#5475) ([32f2b2e](https://github.com/coveo/ui-kit/commits/32f2b2e)), closes [#5475](https://github.com/coveo/ui-kit/issues/5475)

## 2.4.30

- fix(deps): update all dependencies j:kit-282 (#5068) ([2a0d833](https://github.com/coveo/ui-kit/commits/2a0d833)), closes [#5068](https://github.com/coveo/ui-kit/issues/5068)
- fix(headless-ssr-react): ensure provider's children are not remounted on hydration (#5404) ([d7fca8f](https://github.com/coveo/ui-kit/commits/d7fca8f)), closes [#5404](https://github.com/coveo/ui-kit/issues/5404)
- chore(deps): update vite to v3.2.1 j:kit-282 (#5410) ([02b0045](https://github.com/coveo/ui-kit/commits/02b0045)), closes [#5410](https://github.com/coveo/ui-kit/issues/5410)

## 2.4.29

- [Version Bump][skip ci]: ui-kit publish ([4c36602](https://github.com/coveo/ui-kit/commits/4c36602))
- docs(headless,headless-react): refactor typedoc to central location (#5265) ([3af380a](https://github.com/coveo/ui-kit/commits/3af380a)), closes [#5265](https://github.com/coveo/ui-kit/issues/5265)
- chore(deps): update dependency typedoc to v0.28.5 j:kit-282 (#5395) ([56d50ab](https://github.com/coveo/ui-kit/commits/56d50ab)), closes [#5395](https://github.com/coveo/ui-kit/issues/5395)
- chore(deps): update vite j:kit-282 (#5363) ([eb41b2c](https://github.com/coveo/ui-kit/commits/eb41b2c)), closes [#5363](https://github.com/coveo/ui-kit/issues/5363)

## 2.4.28

- chore(deps): update dependency typedoc to v0.28.5 j:kit-282 (#5395) ([56d50ab](https://github.com/coveo/ui-kit/commits/56d50ab)), closes [#5395](https://github.com/coveo/ui-kit/issues/5395)
- chore(deps): update vite j:kit-282 (#5363) ([eb41b2c](https://github.com/coveo/ui-kit/commits/eb41b2c)), closes [#5363](https://github.com/coveo/ui-kit/issues/5363)
- docs(headless,headless-react): refactor typedoc to central location (#5265) ([3af380a](https://github.com/coveo/ui-kit/commits/3af380a)), closes [#5265](https://github.com/coveo/ui-kit/issues/5265)

## 2.4.27

- chore(deps): update dependency eslint-plugin-react to v7.37.5 j:kit-282 (#5268) ([2c46a1e](https://github.com/coveo/ui-kit/commits/2c46a1e)), closes [#5268](https://github.com/coveo/ui-kit/issues/5268)
- chore(deps): update dependency typedoc to v0.28.4 j:kit-282 (#5362) ([fcb8490](https://github.com/coveo/ui-kit/commits/fcb8490)), closes [#5362](https://github.com/coveo/ui-kit/issues/5362)

## 2.4.25

- fix(deps): update dependency typescript to v5.8.3 j:kit-282 (#5269) ([83d3475](https://github.com/coveo/ui-kit/commits/83d3475)), closes [#5269](https://github.com/coveo/ui-kit/issues/5269)

## 2.4.23

- chore(deps): update dependency typedoc to v0.28.3 j:kit-282 (#5144) ([c3c313d](https://github.com/coveo/ui-kit/commits/c3c313d)), closes [#5144](https://github.com/coveo/ui-kit/issues/5144)
- chore(deps): update vite j:kit-282 (#5031) ([532ea61](https://github.com/coveo/ui-kit/commits/532ea61)), closes [#5031](https://github.com/coveo/ui-kit/issues/5031)

## 2.4.22

- [Version Bump][skip ci]: ui-kit publish ([084ad17](https://github.com/coveo/ui-kit/commits/084ad17))
- [Version Bump][skip ci]: ui-kit publish ([dd9325e](https://github.com/coveo/ui-kit/commits/dd9325e))
- [Version Bump][skip ci]: ui-kit publish ([4c08d65](https://github.com/coveo/ui-kit/commits/4c08d65))
- [Version Bump][skip ci]: ui-kit publish ([d9abb20](https://github.com/coveo/ui-kit/commits/d9abb20))
- [Version Bump][skip ci]: ui-kit publish ([ea556e6](https://github.com/coveo/ui-kit/commits/ea556e6))
- [Version Bump][skip ci]: ui-kit publish ([e8b1c6a](https://github.com/coveo/ui-kit/commits/e8b1c6a))
- [Version Bump][skip ci]: ui-kit publish ([05f5f59](https://github.com/coveo/ui-kit/commits/05f5f59))
- docs(headless, headless-react): typedoc styling update and nav cookies as functional (#5195) ([7e8c7bf](https://github.com/coveo/ui-kit/commits/7e8c7bf)), closes [#5195](https://github.com/coveo/ui-kit/issues/5195)
- Fix the tables dark theme issue for Headless Typedoc (#5077) ([cc7d962](https://github.com/coveo/ui-kit/commits/cc7d962)), closes [#5077](https://github.com/coveo/ui-kit/issues/5077)
- chore: author & sign generated ci commit (#5149) ([1c22fb1](https://github.com/coveo/ui-kit/commits/1c22fb1)), closes [#5149](https://github.com/coveo/ui-kit/issues/5149)
- chore: rename headless-ssr-commerce to headless-ssr-commerce-nextjs (#5179) ([44c8956](https://github.com/coveo/ui-kit/commits/44c8956)), closes [#5179](https://github.com/coveo/ui-kit/issues/5179)
- chore(deps): update vitest (#5188) ([749ab46](https://github.com/coveo/ui-kit/commits/749ab46)), closes [#5188](https://github.com/coveo/ui-kit/issues/5188)
- chore(react19): allow react19 w/ `@coveo/headless-react`, bump to 19 everywhereish. (#5171) ([823974d](https://github.com/coveo/ui-kit/commits/823974d)), closes [#5171](https://github.com/coveo/ui-kit/issues/5171)
- docs(headless-react): address broken typedoc links (#5124) ([4cc3445](https://github.com/coveo/ui-kit/commits/4cc3445)), closes [#5124](https://github.com/coveo/ui-kit/issues/5124)
- ci: more explicit nx build cache (#5051) ([8170c8b](https://github.com/coveo/ui-kit/commits/8170c8b)), closes [#5051](https://github.com/coveo/ui-kit/issues/5051) [github.com/coveo/ui-kit/blob/0bb6ae688ed45139dc67cdb21e2691d6ea741e96/nx.json#L48](https://github.com/coveo/ui-kit/blob/0bb6ae688ed45139dc67cdb21e2691d6ea741e96/nx.json#L48)

## 2.4.21

- [Version Bump][skip ci]: ui-kit publish ([dd9325e](https://github.com/coveo/ui-kit/commits/dd9325e))
- docs(headless, headless-react): typedoc styling update and nav cookies as functional (#5195) ([7e8c7bf](https://github.com/coveo/ui-kit/commits/7e8c7bf)), closes [#5195](https://github.com/coveo/ui-kit/issues/5195)
- chore: rename headless-ssr-commerce to headless-ssr-commerce-nextjs (#5179) ([44c8956](https://github.com/coveo/ui-kit/commits/44c8956)), closes [#5179](https://github.com/coveo/ui-kit/issues/5179)

## 2.4.20

- docs(headless, headless-react): typedoc styling update and nav cookies as functional (#5195) ([7e8c7bf](https://github.com/coveo/ui-kit/commits/7e8c7bf)), closes [#5195](https://github.com/coveo/ui-kit/issues/5195)
- chore: rename headless-ssr-commerce to headless-ssr-commerce-nextjs (#5179) ([44c8956](https://github.com/coveo/ui-kit/commits/44c8956)), closes [#5179](https://github.com/coveo/ui-kit/issues/5179)

## 2.4.19

- chore(deps): update vitest (#5188) ([749ab46](https://github.com/coveo/ui-kit/commits/749ab46)), closes [#5188](https://github.com/coveo/ui-kit/issues/5188)

## 2.4.18

- chore: author & sign generated ci commit (#5149) ([1c22fb1](https://github.com/coveo/ui-kit/commits/1c22fb1)), closes [#5149](https://github.com/coveo/ui-kit/issues/5149)
- chore(react19): allow react19 w/ `@coveo/headless-react`, bump to 19 everywhereish. (#5171) ([823974d](https://github.com/coveo/ui-kit/commits/823974d)), closes [#5171](https://github.com/coveo/ui-kit/issues/5171)

## 2.4.16

- docs(headless-react): address broken typedoc links (#5124) ([4cc3445](https://github.com/coveo/ui-kit/commits/4cc3445)), closes [#5124](https://github.com/coveo/ui-kit/issues/5124)

## 2.4.15

- ci: more explicit nx build cache (#5051) ([8170c8b](https://github.com/coveo/ui-kit/commits/8170c8b)), closes [#5051](https://github.com/coveo/ui-kit/issues/5051) [github.com/coveo/ui-kit/blob/0bb6ae688ed45139dc67cdb21e2691d6ea741e96/nx.json#L48](https://github.com/coveo/ui-kit/blob/0bb6ae688ed45139dc67cdb21e2691d6ea741e96/nx.json#L48)
- Fix the tables dark theme issue for Headless Typedoc (#5077) ([cc7d962](https://github.com/coveo/ui-kit/commits/cc7d962)), closes [#5077](https://github.com/coveo/ui-kit/issues/5077)

## 2.4.14

- chore: bunch o' updates (#5082) ([e036cab](https://github.com/coveo/ui-kit/commits/e036cab)), closes [#5082](https://github.com/coveo/ui-kit/issues/5082)

## 2.4.13

- chore: split release:phase1 & release:phase3 in two phases (#5042) ([e00bd41](https://github.com/coveo/ui-kit/commits/e00bd41)), closes [#5042](https://github.com/coveo/ui-kit/issues/5042)

## 2.4.11

- chore(deps): update dependency typedoc to v0.27.9 j:kit-282 (#5030) ([f8d3d0e](https://github.com/coveo/ui-kit/commits/f8d3d0e)), closes [#5030](https://github.com/coveo/ui-kit/issues/5030)
- fix(deps): update all dependencies j:kit-282 (#5032) ([38b18f5](https://github.com/coveo/ui-kit/commits/38b18f5)), closes [#5032](https://github.com/coveo/ui-kit/issues/5032)

## 2.4.8

- chore: update vite dependencies (#5010) ([b1f8764](https://github.com/coveo/ui-kit/commits/b1f8764)), closes [#5010](https://github.com/coveo/ui-kit/issues/5010)
- chore(deps): update dependency typedoc to v0.27.7 j:kit-282 (#4973) ([a8ed5e9](https://github.com/coveo/ui-kit/commits/a8ed5e9)), closes [#4973](https://github.com/coveo/ui-kit/issues/4973)
- fix(deps): update all dependencies j:kit-282 (#4974) ([0181892](https://github.com/coveo/ui-kit/commits/0181892)), closes [#4974](https://github.com/coveo/ui-kit/issues/4974)

## 2.4.7

- docs(headless,headless-react): typedoc styling update and link fix (#4963) ([22a8bea](https://github.com/coveo/ui-kit/commits/22a8bea)), closes [#4963](https://github.com/coveo/ui-kit/issues/4963)
- docs(headless-react): add strings stating the beta status of ssr commerce (#4960) ([ce3f9c2](https://github.com/coveo/ui-kit/commits/ce3f9c2)), closes [#4960](https://github.com/coveo/ui-kit/issues/4960)

## 2.4.6

- chore(deps): update vite to v2.1.9 j:kit-282 (#4956) ([ab2acbd](https://github.com/coveo/ui-kit/commits/ab2acbd)), closes [#4956](https://github.com/coveo/ui-kit/issues/4956)
- docs(headless,headless-react): support OneTrust preferences in typedoc sites (#4942) ([c353e4d](https://github.com/coveo/ui-kit/commits/c353e4d)), closes [#4942](https://github.com/coveo/ui-kit/issues/4942)

## 2.4.4

- docs(headless-react): more typedoc annotations (#4890) ([5e06b8b](https://github.com/coveo/ui-kit/commits/5e06b8b)), closes [#4890](https://github.com/coveo/ui-kit/issues/4890)

## 2.4.3

- fix(deps): update all dependencies j:kit-282 (#4881) ([9cac893](https://github.com/coveo/ui-kit/commits/9cac893)), closes [#4881](https://github.com/coveo/ui-kit/issues/4881)
- chore(deps): update dependency eslint-plugin-react to v7.37.4 j:kit-282 (#4880) ([66fbe56](https://github.com/coveo/ui-kit/commits/66fbe56)), closes [#4880](https://github.com/coveo/ui-kit/issues/4880)

## 2.4.1

- fix(deps): update all dependencies j:kit-282 (#4847) ([e42499f](https://github.com/coveo/ui-kit/commits/e42499f)), closes [#4847](https://github.com/coveo/ui-kit/issues/4847)

## 2.4.0

- chore(deps): update dependency eslint-plugin-react to v7.37.3 j:kit-282 (#4819) ([b51ea24](https://github.com/coveo/ui-kit/commits/b51ea24)), closes [#4819](https://github.com/coveo/ui-kit/issues/4819)
- fix(deps): update all dependencies j:kit-282 (major) (#4754) ([0a3e0d5](https://github.com/coveo/ui-kit/commits/0a3e0d5)), closes [#4754](https://github.com/coveo/ui-kit/issues/4754)
- fix(deps): update typescript j:kit-282 (#4721) ([4ee6eba](https://github.com/coveo/ui-kit/commits/4ee6eba)), closes [#4721](https://github.com/coveo/ui-kit/issues/4721)
- fix(headless commerce SSR): fix react provider hydration logic (#4792) ([69efd25](https://github.com/coveo/ui-kit/commits/69efd25)), closes [#4792](https://github.com/coveo/ui-kit/issues/4792)
- fix(headless-react): fix error when using keys other than their name for WithProps controllers (#478 ([56a5d92](https://github.com/coveo/ui-kit/commits/56a5d92)), closes [#4783](https://github.com/coveo/ui-kit/issues/4783)
- fix(headless-ssr-commerce): fix client side recommendation refresh with a productId (#4793) ([454178b](https://github.com/coveo/ui-kit/commits/454178b)), closes [#4793](https://github.com/coveo/ui-kit/issues/4793)
- docs(headless commerce SSR): add parameter manager in SSR + nextjs sample (#4770) ([208e054](https://github.com/coveo/ui-kit/commits/208e054)), closes [#4770](https://github.com/coveo/ui-kit/issues/4770)
- docs(headless-react): create typedoc site & publish it as an artifact (#4747) ([3f2b6fa](https://github.com/coveo/ui-kit/commits/3f2b6fa)), closes [#4747](https://github.com/coveo/ui-kit/issues/4747)
- feat(headless SSR): improved error messaging for hook misuse (#4771) ([915daa1](https://github.com/coveo/ui-kit/commits/915daa1)), closes [#4771](https://github.com/coveo/ui-kit/issues/4771)

## 2.3.0

- feat(headless SSR): fetchStaticState should only accept solutiontype-specific controllers (#4769) ([f961cb2](https://github.com/coveo/ui-kit/commits/f961cb2)), closes [#4769](https://github.com/coveo/ui-kit/issues/4769)

## 2.2.0

- chore(deps): update all dependencies j:kit-282 (#4705) ([34921b9](https://github.com/coveo/ui-kit/commits/34921b9)), closes [#4705](https://github.com/coveo/ui-kit/issues/4705) [#8203](https://github.com/coveo/ui-kit/issues/8203)
- chore(deps): update all dependencies j:kit-282 (major) (#4748) ([cc95ed7](https://github.com/coveo/ui-kit/commits/cc95ed7)), closes [#4748](https://github.com/coveo/ui-kit/issues/4748)
- feat(headless-react): create providers with definition (#4709) ([dfba10c](https://github.com/coveo/ui-kit/commits/dfba10c)), closes [#4709](https://github.com/coveo/ui-kit/issues/4709)
- feat(headless): refresh commerce recommendations server-side (#4617) ([51708a0](https://github.com/coveo/ui-kit/commits/51708a0)), closes [#4617](https://github.com/coveo/ui-kit/issues/4617)
- feat(ssr): reorder headless react exports (#4714) ([d66d49e](https://github.com/coveo/ui-kit/commits/d66d49e)), closes [#4714](https://github.com/coveo/ui-kit/issues/4714)

## 2.1.2

- refactor(headless, headless-react): no more generic engine in ssr-commerce types (#4657) ([a60b308](https://github.com/coveo/ui-kit/commits/a60b308)), closes [#4657](https://github.com/coveo/ui-kit/issues/4657)

## 2.1.1

- chore: general improvements and refactors of headless-ssr-commerce (#4625) ([e7b8a48](https://github.com/coveo/ui-kit/commits/e7b8a48)), closes [#4625](https://github.com/coveo/ui-kit/issues/4625)
- chore(headless): rename 'controllers' to 'methods' in ssr-commerce to stay consistent with ssr (#464 ([61ff4ea](https://github.com/coveo/ui-kit/commits/61ff4ea)), closes [#4642](https://github.com/coveo/ui-kit/issues/4642)
- docs(headless commerce react samples): use react package (#4615) ([6f5ba55](https://github.com/coveo/ui-kit/commits/6f5ba55)), closes [#4615](https://github.com/coveo/ui-kit/issues/4615)
- test(headles-react): add test for ssr-commerce (#4616) ([cdedb88](https://github.com/coveo/ui-kit/commits/cdedb88)), closes [#4616](https://github.com/coveo/ui-kit/issues/4616)

## 2.1.0

- feat(headless SSR): add hooks for ssr react commerce (#4614) ([7936561](https://github.com/coveo/ui-kit/commits/7936561)), closes [#4614](https://github.com/coveo/ui-kit/issues/4614)

## 2.0.11

- [Version Bump][skip ci]: ui-kit publish ([afbd8fc](https://github.com/coveo/ui-kit/commits/afbd8fc))
- [Version Bump][skip ci]: ui-kit publish ([4e3d244](https://github.com/coveo/ui-kit/commits/4e3d244))
- chore: allow running on node 22 (#4605) ([573b7f3](https://github.com/coveo/ui-kit/commits/573b7f3)), closes [#4605](https://github.com/coveo/ui-kit/issues/4605)
- chore(headless-react): remove unused test dependencies (#4630) ([cc17db0](https://github.com/coveo/ui-kit/commits/cc17db0)), closes [#4630](https://github.com/coveo/ui-kit/issues/4630)

## 2.0.10

- [Version Bump][skip ci]: ui-kit publish ([4e3d244](https://github.com/coveo/ui-kit/commits/4e3d244))
- chore: allow running on node 22 (#4605) ([573b7f3](https://github.com/coveo/ui-kit/commits/573b7f3)), closes [#4605](https://github.com/coveo/ui-kit/issues/4605)
- chore(headless-react): remove unused test dependencies (#4630) ([cc17db0](https://github.com/coveo/ui-kit/commits/cc17db0)), closes [#4630](https://github.com/coveo/ui-kit/issues/4630)

## 2.0.9

- chore: allow running on node 22 (#4605) ([573b7f3](https://github.com/coveo/ui-kit/commits/573b7f3)), closes [#4605](https://github.com/coveo/ui-kit/issues/4605)
- chore(headless-react): remove unused test dependencies (#4630) ([cc17db0](https://github.com/coveo/ui-kit/commits/cc17db0)), closes [#4630](https://github.com/coveo/ui-kit/issues/4630)

## 2.0.8

- chore: promote the v3 branch when publishing on v3 (#4585) ([7b9144d](https://github.com/coveo/ui-kit/commits/7b9144d)), closes [#4585](https://github.com/coveo/ui-kit/issues/4585) [#4584](https://github.com/coveo/ui-kit/issues/4584)

## 2.0.4

- chore: eliminate network calls in npm test (#4453) ([c6393a9](https://github.com/coveo/ui-kit/commits/c6393a9)), closes [#4453](https://github.com/coveo/ui-kit/issues/4453)

## 2.0.1

- chore(headless,atomic): add type "module" to atomic, atomic-react and headless (#4442) ([21896c3](https://github.com/coveo/ui-kit/commits/21896c3)), closes [#4442](https://github.com/coveo/ui-kit/issues/4442) [github.com/coveo/ui-kit/pull/4449/files#diff-75f80b97846615f5b074710648b8191f74aa4f00fd1536c45bc344b284ca8e87](https://github.com/coveo/ui-kit/pull/4449/files#diff-75f80b97846615f5b074710648b8191f74aa4f00fd1536c45bc344b284ca8e87)

## 2.0.0

- chore!: update node engine definition in all exported packages (#4330) ([d6d8a1a](https://github.com/coveo/ui-kit/commits/d6d8a1a)), closes [#4330](https://github.com/coveo/ui-kit/issues/4330)
- chore(headless)!: remove headless fetch & crypto polyfills (#4358) ([583e30a](https://github.com/coveo/ui-kit/commits/583e30a)), closes [#4358](https://github.com/coveo/ui-kit/issues/4358)
- feat(headless)!: use next as default analyticsMode (#4394) ([3dd775e](https://github.com/coveo/ui-kit/commits/3dd775e)), closes [#4394](https://github.com/coveo/ui-kit/issues/4394)
- chore: update tsconfigs to match node version (#4402) ([e5bf6b8](https://github.com/coveo/ui-kit/commits/e5bf6b8)), closes [#4402](https://github.com/coveo/ui-kit/issues/4402)

### BREAKING CHANGE

- remove headless fetch & crypto polyfills (#4358)
- update node engine definition in all exported packages (#4330)
- use next as default analyticsMode (#4394)

## 1.1.0

### Features

- **headless SSR:** support navigator context in both Engine and fetch/hydrate functions ([#4231](https://github.com/coveo/ui-kit/issues/4231)) ([99bbef1](https://github.com/coveo/ui-kit/commits/99bbef1e52cde79e06b1b5f7815d2a6fba7d474b))

## 1.0.21

## 1.0.9

## 1.0.6

## 1.0.4

## 1.0.2

## 1.0.1

## 0.2.37

### Bug Fixes

- **deps:** update dependency @testing-library/react to v14 j:kit-282 ([#3777](https://github.com/coveo/ui-kit/issues/3777)) ([0f13d01](https://github.com/coveo/ui-kit/commits/0f13d016f67adc742230d99761ac32100c7671d8))
- **deps:** update dependency undici to v5.28.4 j:kit-282 ([#3776](https://github.com/coveo/ui-kit/issues/3776)) ([792d23e](https://github.com/coveo/ui-kit/commits/792d23e417a4e7c3b07608d585c12bcfa7657cfe))

## 0.2.35

## 0.2.23

## 0.2.20

## 0.2.19

## 0.2.17

### Bug Fixes

- **deps:** update all dependencies j:kit-282 ([#3576](https://github.com/coveo/ui-kit/issues/3576)) ([4887772](https://github.com/coveo/ui-kit/commits/48877723d6f8c5e5446a48296326519f009ae850))

## 0.2.15

### Bug Fixes

- **deps:** update all dependencies j:kit-282 ([#3535](https://github.com/coveo/ui-kit/issues/3535)) ([8cbc113](https://github.com/coveo/ui-kit/commits/8cbc113c323134c73ec9643260ee4580289e891b))

## 0.2.13

### Bug Fixes

- **deps:** update all dependencies j:kit-282 ([#3522](https://github.com/coveo/ui-kit/issues/3522)) ([59c3ac7](https://github.com/coveo/ui-kit/commits/59c3ac76c8a5c4d61cb2fa7cfc90fd2b901b0535))

## 0.2.12

## 0.2.11

## 0.2.10

## 0.2.8

## 0.2.6

## 0.2.3

### Bug Fixes

- **deps:** update all dependencies j:kit-282 ([#3366](https://github.com/coveo/ui-kit/issues/3366)) ([da241a8](https://github.com/coveo/ui-kit/commits/da241a81d2747c57968caf6da55778fe8db9e6d5))

## 0.2.2

### Bug Fixes

- **deps:** update all dependencies j:kit-282 ([#3347](https://github.com/coveo/ui-kit/issues/3347)) ([047b2a8](https://github.com/coveo/ui-kit/commits/047b2a8e8d82445c1fb800c5ac19428223cf4e56))

### Features

- double publish the NPM packages into GitHub packages for use by internal repositories also using the [@coveo](https://github.com/coveo) scope ([#3251](https://github.com/coveo/ui-kit/issues/3251)) ([4d413e6](https://github.com/coveo/ui-kit/commits/4d413e6bb27065b6667f4705db17b21d6112128b))

## 0.1.4

## 0.1.3

## 0.1.2

## 0.1.1

### Bug Fixes

- **headless:** fix structuredClone for locker service ([#3238](https://github.com/coveo/ui-kit/issues/3238)) ([b836e01](https://github.com/coveo/ui-kit/commits/b836e013a6a5d630dddb29fd9640fe40a211d09f))

## 0.1.0

### Features

- **headless:** wrap preprocess function that throws to prevent stopping the execution requests ([#3172](https://github.com/coveo/ui-kit/issues/3172)) ([8e50eb9](https://github.com/coveo/ui-kit/commits/8e50eb9cefca01034a499230696cfac04cdfca20))
