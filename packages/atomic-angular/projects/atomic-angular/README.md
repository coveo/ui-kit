# @coveo/atomic-angular

Angular components that wrap the [Atomic](https://docs.coveo.com/en/atomic/latest/) web components, for building modern UIs interfacing with the Coveo platform.

[![npm version](https://img.shields.io/npm/v/@coveo/atomic-angular)](https://www.npmjs.com/package/@coveo/atomic-angular)

## Install

```sh
npm install @coveo/atomic-angular @coveo/atomic @coveo/headless
```

`@coveo/atomic-angular` ships ES modules only and requires Node.js 24.11 or a later 24.x release. For the supported Angular versions, see the package's `peerDependencies`. Install `@coveo/atomic` at the version `@coveo/atomic-angular` depends on: its theme is listed in `angular.json` below.

## Usage

Import `AtomicAngularModule` in the module that uses Atomic components:

```ts
import {NgModule} from '@angular/core';
import {BrowserModule} from '@angular/platform-browser';
import {AtomicAngularModule} from '@coveo/atomic-angular';
import {AppComponent} from './app.component';

@NgModule({
  declarations: [AppComponent],
  imports: [BrowserModule, AtomicAngularModule],
  bootstrap: [AppComponent],
})
export class AppModule {}
```

Then add `<atomic-search-interface>` to the component's template and initialize it once the view exists:

```ts
import {AfterViewInit, Component} from '@angular/core';

@Component({
  selector: 'app-root',
  standalone: false,
  template: `
    <atomic-search-interface>
      <atomic-search-box></atomic-search-box>
      <atomic-result-list></atomic-result-list>
    </atomic-search-interface>
  `,
})
export class AppComponent implements AfterViewInit {
  async ngAfterViewInit() {
    const searchInterface = document.querySelector('atomic-search-interface');
    await searchInterface?.initialize({
      accessToken: '<ACCESS_TOKEN>',
      organizationId: '<ORGANIZATION_ID>',
    });
    searchInterface?.executeFirstSearch();
  }
}
```

Atomic Angular loads its languages and icons at runtime. Copy them into your app, keeping the `assets` and `lang` folder names, and list them, with the default theme, in `angular.json`:

```sh
cp -r node_modules/@coveo/atomic-angular/assets src/assets
cp -r node_modules/@coveo/atomic-angular/lang src/lang
```

```json
"options": {
  "assets": ["src/assets", "src/lang"],
  "styles": ["node_modules/@coveo/atomic/dist/themes/coveo.css", "src/styles.css"]
}
```

## Bundlers

Build Atomic Angular apps with [Nx's Angular Rspack builder](https://www.npmjs.com/package/@nx/angular-rspack), which needs Angular 20 or later and doesn't need an Nx workspace (see [`createConfig`](https://nx.dev/docs/kb/create-config)). Angular CLI's default builder uses esbuild: an app built with it that imports a value from `@coveo/atomic`, such as `initializeBindings` in a custom component, loads and registers nearly every Atomic component, whether or not your templates use it, about 1.3 MB more JavaScript on a small page. Don't switch to Angular's deprecated webpack-based `browser` builder instead.

## Documentation

- [Atomic documentation](https://docs.coveo.com/en/atomic/latest/)
- [Upgrade from v3 to v4](https://github.com/coveo/ui-kit/blob/main/packages/atomic/upgrade-from-v3-to-v4.md)
- [Samples](https://github.com/coveo/ui-kit/tree/main/samples/atomic/search-commerce-angular)

## Contributing

See the [contributing guide](https://github.com/coveo/ui-kit/blob/main/CONTRIBUTING.md).

## License

Apache-2.0
