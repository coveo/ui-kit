# @coveo/atomic-angular

Angular components that wrap the [Atomic](https://docs.coveo.com/en/atomic/latest/) web components, for building modern UIs interfacing with the Coveo platform.

[![npm version](https://img.shields.io/npm/v/@coveo/atomic-angular)](https://www.npmjs.com/package/@coveo/atomic-angular)

## Install

To start a new app, scaffold an Angular template, `atomic-search-angular` or `atomic-commerce-angular`:

```sh
npm create @coveo/ui@latest my-app -- --template atomic-search-angular
```

To add Atomic Angular to an existing app:

```sh
npm install @coveo/atomic-angular @coveo/atomic @coveo/headless
```

`@coveo/atomic-angular` ships ES modules only and requires Node.js 24.11 or a later 24.x release. For the supported Angular versions, see the package's `peerDependencies`. Install `@coveo/atomic` at the version `@coveo/atomic-angular` depends on, since you reference its theme, and `@coveo/headless`, a peer dependency that `@coveo/atomic-angular` doesn't re-export.

## Usage

Import `AtomicAngularModule` in each component that uses Atomic components, then initialize the interface once the view exists:

```ts
import {type AfterViewInit, Component, viewChild} from '@angular/core';
import {AtomicAngularModule, AtomicSearchInterface} from '@coveo/atomic-angular';
import {buildSearchEngine, getSampleSearchEngineConfiguration} from '@coveo/headless';

const engine = buildSearchEngine({
  configuration: getSampleSearchEngineConfiguration(),
});

@Component({
  selector: 'app-search-page',
  imports: [AtomicAngularModule],
  template: `
    <atomic-search-interface>
      <atomic-search-box></atomic-search-box>
      <atomic-result-list></atomic-result-list>
    </atomic-search-interface>
  `,
})
export class SearchPage implements AfterViewInit {
  private readonly searchInterface = viewChild.required(AtomicSearchInterface);

  async ngAfterViewInit() {
    await this.searchInterface().initializeWithSearchEngine(engine);
    await this.searchInterface().executeFirstSearch();
  }
}
```

Atomic Angular works in zoneless apps: store values from callbacks Angular doesn't run, such as Headless subscriptions, in signals.

Atomic Angular loads its languages and icons at runtime. Serve them from your app, keeping the `assets` and `lang` folder names, and add the default theme, in `angular.json`:

```json
"options": {
  "assets": [
    {"glob": "**/*", "input": "public"},
    {"glob": "**/*", "input": "node_modules/@coveo/atomic-angular/assets", "output": "assets"},
    {"glob": "**/*", "input": "node_modules/@coveo/atomic-angular/lang", "output": "lang"}
  ],
  "styles": ["node_modules/@coveo/atomic/dist/themes/coveo.css", "src/styles.css"]
}
```

For NgModule apps, inputs and events, change detection and result templates, see the [Atomic Angular usage notes](https://github.com/coveo/ui-kit/blob/main/packages/atomic-angular/docs/usage.md).

## Bundlers

Build Atomic Angular apps with [Nx's Angular Rspack builder](https://www.npmjs.com/package/@nx/angular-rspack), which needs Angular 20 or later and doesn't need an Nx workspace (see [`createConfig`](https://nx.dev/docs/kb/create-config)). Angular CLI's default builder uses esbuild: an app built with it that imports a value from `@coveo/atomic`, such as `initializeBindings` in a custom component, loads and registers nearly every Atomic component, whether or not your templates use it, about 1.3 MB more JavaScript on a small page. Don't switch to Angular's deprecated webpack-based `browser` builder instead.

## Documentation

- [Atomic documentation](https://docs.coveo.com/en/atomic/latest/)
- [Atomic Angular usage notes](https://github.com/coveo/ui-kit/blob/main/packages/atomic-angular/docs/usage.md): NgModule apps, inputs and events, zoneless apps, result templates and bundlers
- [Upgrade from v3 to v4](https://github.com/coveo/ui-kit/blob/main/packages/atomic/upgrade-from-v3-to-v4.md)
- [Samples](https://github.com/coveo/ui-kit/tree/main/samples/atomic/search-commerce-angular)

## Contributing

See the [contributing guide](https://github.com/coveo/ui-kit/blob/main/CONTRIBUTING.md).

## License

Apache-2.0
