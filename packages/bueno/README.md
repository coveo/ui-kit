# @coveo/bueno

A simple schema validator, used by the Coveo libraries to validate options.

[![npm version](https://img.shields.io/npm/v/@coveo/bueno)](https://www.npmjs.com/package/@coveo/bueno)

## Install

```sh
npm install @coveo/bueno
```

`@coveo/bueno` ships ES modules only and requires Node.js 24.11 or a later 24.x release.

## Usage

```ts
import {NumberValue, Schema, StringValue} from '@coveo/bueno';

const schema = new Schema({
  query: new StringValue({required: true, emptyAllowed: false}),
  numberOfResults: new NumberValue({min: 1, default: 10}),
});

schema.validate({query: 'coveo'}); // {numberOfResults: 10, query: 'coveo'}
schema.validate({query: ''}); // throws a SchemaValidationError
```

## Documentation

- [Source and value types](https://github.com/coveo/ui-kit/tree/main/packages/bueno/src)
- [Upgrade from v3 to v4](https://github.com/coveo/ui-kit/blob/main/docs/upgrade-from-v3-to-v4.md)

## Contributing

See the [contributing guide](https://github.com/coveo/ui-kit/blob/main/CONTRIBUTING.md).

## License

Apache-2.0
