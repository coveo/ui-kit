# @coveo/auth

Functions to help authenticate with the Coveo platform.

[![npm version](https://img.shields.io/npm/v/@coveo/auth)](https://www.npmjs.com/package/@coveo/auth)

## Install

```sh
npm install @coveo/auth @coveo/headless
```

`@coveo/auth` ships ES modules only and requires Node.js 24.11 or a later 24.x release.

## Usage

Configure a [SAML authentication provider](https://docs.coveo.com/en/91/) on your organization, then use the SAML client to get an access token, for example for a Headless engine:

```ts
import {buildSamlClient} from '@coveo/auth';
import {buildSearchEngine} from '@coveo/headless';

const organizationId = '<ORGANIZATION_ID>';
const saml = buildSamlClient({organizationId, provider: '<PROVIDER_NAME>'});
const accessToken = await saml.authenticate();

const engine = buildSearchEngine({
  configuration: {
    organizationId,
    accessToken,
    renewAccessToken: saml.authenticate,
  },
});
```

## Options

`buildSamlClient` takes:

| Option           | Description                                                                                         |
| ---------------- | --------------------------------------------------------------------------------------------------- |
| `organizationId` | The ID of the Coveo organization.                                                                   |
| `provider`       | The name of the SAML authentication provider configured on the organization.                        |
| `platformOrigin` | Optional. The Coveo origin to authenticate through. Defaults to `https://platform.cloud.coveo.com`. |

## Documentation

- [Configure a SAML identity provider using the Search API](https://docs.coveo.com/en/91/)
- [Upgrade from v3 to v4](https://github.com/coveo/ui-kit/blob/main/docs/upgrade-from-v3-to-v4.md)

## Contributing

See the [contributing guide](https://github.com/coveo/ui-kit/blob/main/CONTRIBUTING.md).

## License

Apache-2.0
