# @coveo/shopify

Utilities to integrate Shopify storefronts with the Coveo commerce engine, including Shopify Web Pixels tracking.

[![npm version](https://img.shields.io/npm/v/@coveo/shopify)](https://www.npmjs.com/package/@coveo/shopify)

## Install

```sh
npm install @coveo/shopify
```

`@coveo/shopify` ships ES modules only and requires Node.js 24.11 or a later 24.x release.

## Usage

Fetch the configuration from the Coveo app proxy, then build a commerce engine that emits the events Shopify Web Pixels need:

```ts
import {buildShopifyCommerceEngine, fetchAppProxyConfig} from '@coveo/shopify/headless/commerce';

const config = await fetchAppProxyConfig({marketId: '<MARKET_ID>'});

const engine = buildShopifyCommerceEngine({
  commerceEngineOptions: {
    configuration: {
      accessToken: config.accessToken,
      organizationId: config.organizationId,
      environment: config.environment,
      analytics: {enabled: true, trackingId: config.trackingId},
      context: {country: 'US', currency: 'USD', language: 'en', view: {url: location.href}},
    },
  },
});
```

On pages without a commerce engine, call `init(config)` from `@coveo/shopify/utilities` so that Web Pixels keep tracking.

## Documentation

- [API reference](https://github.com/coveo/ui-kit/blob/main/packages/shopify/docs/api.md): `init`, `fetchAppProxyConfig`, `buildShopifyCommerceEngine` and a Liquid example
- [Headless commerce documentation](https://docs.coveo.com/en/headless/latest/)
- [Upgrade from v3 to v4](https://github.com/coveo/ui-kit/blob/main/docs/upgrade-from-v3-to-v4.md)

## Contributing

See the [contributing guide](https://github.com/coveo/ui-kit/blob/main/CONTRIBUTING.md).

## License

Apache-2.0
