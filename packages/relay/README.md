# @coveo/relay

A compact library for emitting Event Protocol analytics events to Coveo. This data powers reports and trains Coveo Machine Learning models.

[![npm version](https://img.shields.io/npm/v/@coveo/relay)](https://www.npmjs.com/package/@coveo/relay)

## Install

```sh
npm install @coveo/relay
```

`@coveo/relay` ships ES modules only and requires Node.js 24.11 or a later 24.x release.

## Usage

```ts
import {createRelay} from '@coveo/relay';

const relay = createRelay({
  url: '<EVENT_API_URL>',
  token: '<ACCESS_TOKEN>',
  trackingId: '<TRACKING_ID>',
});

relay.emit('itemView', {
  itemMetadata: {
    uniqueFieldName: 'permanentid',
    uniqueFieldValue: '<ITEM_ID>',
    title: 'Item title',
    url: 'https://example.com/item',
  },
});
```

## Documentation

- [Relay documentation](https://docs.coveo.com/en/relay/latest/)
- [Event Protocol reference](https://docs.coveo.com/en/n9da0377/)
- [Upgrade from v3 to v4](https://github.com/coveo/ui-kit/blob/main/docs/upgrade-from-v3-to-v4.md)

## Contributing

See the [contributing guide](https://github.com/coveo/ui-kit/blob/main/CONTRIBUTING.md).

## License

Apache-2.0
