# @coveo/atomic-hosted-page

A web component, `<atomic-hosted-ui>`, that injects a Coveo hosted search page in the DOM, using the [Search Interfaces API](https://platform.cloud.coveo.com/docs?urls.primaryName=Search%20Interface%20Service#/).

[![npm version](https://img.shields.io/npm/v/@coveo/atomic-hosted-page)](https://www.npmjs.com/package/@coveo/atomic-hosted-page)

## Install

```sh
npm install @coveo/atomic-hosted-page
```

`@coveo/atomic-hosted-page` ships ES modules only and requires Node.js 24.11 or a later 24.x release. You can also load it from the CDN:

```html
<script
  type="module"
  src="https://static.cloud.coveo.com/atomic-hosted-page/v2/atomic-hosted-page/atomic-hosted-page.esm.js"
></script>
```

## Usage

```html
<atomic-hosted-ui hosted-type="builder"></atomic-hosted-ui>
```

```ts
import '@coveo/atomic-hosted-page';

const hostedUI = document.querySelector('atomic-hosted-ui')!;
await hostedUI.initialize({
  pageId: '<HOSTED_PAGE_ID>',
  organizationId: '<ORGANIZATION_ID>',
  accessToken: '<ACCESS_TOKEN>',
});
```

`hosted-type` is `code` (the default) for a custom code page, `builder` for a page made with the search page builder, or `trial` for a trial page. `initialize()` also takes an optional `environment` (`prod`, the default, or `hipaa`, `stg` or `dev`), the environment of the Coveo organization.

## Documentation

- [Atomic documentation](https://docs.coveo.com/en/atomic/latest/)
- [Upgrade from v3 to v4](https://github.com/coveo/ui-kit/blob/main/docs/upgrade-from-v3-to-v4.md)
- [Samples](https://github.com/coveo/ui-kit/tree/main/samples/atomic)

## Contributing

See the [contributing guide](https://github.com/coveo/ui-kit/blob/main/CONTRIBUTING.md).

## License

Apache-2.0
