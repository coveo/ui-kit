# coveo.analytics

The Coveo analytics JavaScript client (coveo.analytics.js, or `coveoua`), which logs Coveo Usage Analytics events, such as searches, clicks and commerce events, from the browser, Node.js or React Native.

[![npm version](https://img.shields.io/npm/v/coveo.analytics)](https://www.npmjs.com/package/coveo.analytics)

## Install

```sh
npm install coveo.analytics
```

`coveo.analytics` ships ES modules only and requires Node.js 24.11 or a later 24.x release. Coveo's UI libraries (Headless, Atomic and Quantic) already log their own events, so you only need this package to log events from a UI that doesn't use them.

## Usage

```ts
import {CoveoAnalyticsClient} from 'coveo.analytics';

const client = new CoveoAnalyticsClient({token: '<API_KEY>'});

await client.sendCustomEvent({
  eventType: 'navigation',
  eventValue: 'open-help-center',
  language: 'en',
});
```

The API key needs the **Push** privilege on the [Analytics Data domain](https://docs.coveo.com/en/1707/). To load the library with a `<script>` snippet and log events through the global `coveoua` function instead, see the [usage guide](https://github.com/coveo/ui-kit/blob/main/packages/coveo-analytics/docs/usage.md).

The package is compiled to ECMAScript 2024, so it runs in the browsers of the [Coveo browser support policy](https://docs.coveo.com/en/oc2f2377/): current versions of Chrome, Firefox, Safari and Edge. Internet Explorer 11 isn't supported.

## Entry points

| Entry point                    | For                                      |
| ------------------------------ | ---------------------------------------- |
| `coveo.analytics`              | The analytics clients                    |
| `coveo.analytics/react-native` | React Native apps, with your own storage |
| `coveo.analytics/headless`     | Used by Coveo Headless                   |

## Using React Native

React Native has no cookies or browser storage, so pass your own storage, such as [AsyncStorage](https://github.com/react-native-async-storage/async-storage), to the `ReactNativeRuntime` of `coveo.analytics/react-native`, and install a `crypto.getRandomValues` polyfill. The [usage guide](https://github.com/coveo/ui-kit/blob/main/packages/coveo-analytics/docs/usage.md#using-react-native) shows both.

## Documentation

- [Usage guide](https://github.com/coveo/ui-kit/blob/main/packages/coveo-analytics/docs/usage.md): browser snippet, `coveoua` actions and plugins, commerce events, cross-domain client IDs, storage and React Native
- [Usage Analytics events](https://docs.coveo.com/en/2949/)
- [Upgrade from v3 to v4](https://github.com/coveo/ui-kit/blob/main/docs/upgrade-from-v3-to-v4.md)

## Contributing

See the [coveo.analytics contributing guide](https://github.com/coveo/ui-kit/blob/main/packages/coveo-analytics/CONTRIBUTING.md).

## License

MIT
