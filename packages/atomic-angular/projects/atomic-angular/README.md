# AtomicAngular

This library was generated with [Angular CLI](https://github.com/angular/angular-cli) version 13.1.0.

## Bundlers

We recommend building Atomic Angular apps with [Nx's Angular Rspack builder](https://www.npmjs.com/package/@nx/angular-rspack) (`@nx/angular-rspack`). Its current version requires Angular 20 or later, and you need Atomic Angular 3.11.36 or later. Nx still labels it [experimental](https://nx.dev/docs/technologies/angular/angular-rspack/introduction).

The builder doesn't need an Nx workspace: it reads an `rspack.config` file that calls [`createConfig`](https://nx.dev/docs/kb/create-config) with the options of your `angular.json` build target, and `rspack build` runs it. Nx's [conversion generator](https://nx.dev/docs/kb/migrate-from-webpack) only converts apps that use Angular's webpack-based builder.

Angular CLI's default builder (`@angular/build:application`) uses esbuild, which bundles Atomic components that your templates don't use: about 0.7 MB more JavaScript on a small page. On Angular 18 or 19, keep that builder until you upgrade Angular.

Starting with Atomic v4, an app built with Angular CLI's default builder that imports a value from `@coveo/atomic`, such as `initializeBindings` in a custom component, loads and registers nearly every Atomic component, whether or not your templates use it. If you keep that builder, import only types from `@coveo/atomic`.

Don't switch to Angular's webpack-based `browser` builder (`@angular-devkit/build-angular:browser`) instead: Angular CLI deprecates it.

## Code scaffolding

Run `ng generate component component-name --project atomic-angular` to generate a new component. You can also use `ng generate directive|pipe|service|class|guard|interface|enum|module --project atomic-angular`.

> Note: Don't forget to add `--project atomic-angular` or else it will be added to the default project in your `angular.json` file.

## Build

Run `ng build atomic-angular` to build the project. The build artifacts will be stored in the `dist/` directory.

## Publishing

After building your library with `ng build atomic-angular`, go to the dist folder `cd dist/atomic-angular` and run `npm publish`.

## Running unit tests

Run `ng test atomic-angular` to execute the unit tests via [Karma](https://karma-runner.github.io).

## Further help

To get more help on the Angular CLI use `ng help` or go check out the [Angular CLI Overview and Command Reference](https://angular.io/cli) page.
