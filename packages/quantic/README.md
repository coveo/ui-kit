# @coveo/quantic

A Salesforce Lightning Web Component (LWC) library for building modern UIs interfacing with the Coveo platform.

[![npm version](https://img.shields.io/npm/v/@coveo/quantic)](https://www.npmjs.com/package/@coveo/quantic)

## Install

Install Quantic in your Salesforce organization as an unlocked package: see [Install Quantic](https://docs.coveo.com/en/quantic/latest/usage/#install-quantic). The npm package holds the same source, for deploying Quantic from source with the Salesforce CLI (`sf project deploy start`).

## Usage

Add Quantic components to your own Lightning web components:

```html
<template>
  <c-quantic-search-interface engine-id="my-engine">
    <c-quantic-search-box engine-id="my-engine"></c-quantic-search-box>
    <c-quantic-result-list engine-id="my-engine"></c-quantic-result-list>
  </c-quantic-search-interface>
</template>
```

## Documentation

- [Quantic documentation](https://docs.coveo.com/en/quantic/latest/)
- [Upgrade from v3 to v4](https://github.com/coveo/ui-kit/blob/main/docs/upgrade-from-v3-to-v4.md)

## Contributing

See the [Quantic contributing guide](https://github.com/coveo/ui-kit/blob/main/packages/quantic/CONTRIBUTING.md).

## License

Apache-2.0
