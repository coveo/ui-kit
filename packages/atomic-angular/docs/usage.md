# Atomic Angular usage notes

These notes complement the [Atomic documentation](https://docs.coveo.com/en/atomic/latest/) for Angular apps. Most of what the Atomic documentation says also applies to Atomic Angular; these notes cover what is specific to Angular.

## Start from a template

To start a new app, scaffold one of the Angular templates:

```sh
npm create @coveo/ui@latest my-app -- --template atomic-search-angular
```

Use `atomic-commerce-angular` for a commerce app. With npm, put `--` before the options; pnpm and yarn don't need it. The templates are standalone, zoneless Angular apps built with Angular CLI's default builder, and exist for Atomic Angular 4.0.0 and later. To scaffold a given version, pass the `@coveo/atomic-angular` version to `--template-version`. For every option, see the [`@coveo/create-ui` README](https://github.com/coveo/ui-kit/blob/main/packages/create-ui/README.md).

## Standalone and NgModule apps

`AtomicAngularModule` declares an Angular component for every public Atomic element. In a standalone component, Angular's default, add it to the component's `imports`:

```ts
import {Component} from '@angular/core';
import {AtomicAngularModule} from '@coveo/atomic-angular';

@Component({
  selector: 'app-search-page',
  imports: [AtomicAngularModule],
  templateUrl: './search-page.html',
})
export class SearchPage {}
```

In an NgModule app, add it to the `imports` of each module that declares components using Atomic elements:

```ts
import {NgModule} from '@angular/core';
import {BrowserModule} from '@angular/platform-browser';
import {AtomicAngularModule} from '@coveo/atomic-angular';
import {AppComponent} from './app.component';
import {SearchPageComponent} from './search-page.component';

@NgModule({
  declarations: [AppComponent, SearchPageComponent],
  imports: [BrowserModule, AtomicAngularModule],
  bootstrap: [AppComponent],
})
export class AppModule {}
```

Components declared in an NgModule set `standalone: false`.

## Initialize the interface

Get the interface component with a view query, and initialize it once the view exists, for example in `ngAfterViewInit` or an `afterNextRender` callback:

```ts
import {type AfterViewInit, Component, viewChild} from '@angular/core';
import {AtomicAngularModule, AtomicSearchInterface} from '@coveo/atomic-angular';
import {buildSearchEngine} from '@coveo/headless';

const engine = buildSearchEngine({
  configuration: {
    organizationId: '<ORGANIZATION_ID>',
    accessToken: '<ACCESS_TOKEN>',
  },
});

@Component({
  selector: 'app-search-page',
  imports: [AtomicAngularModule],
  templateUrl: './search-page.html',
})
export class SearchPage implements AfterViewInit {
  private readonly searchInterface = viewChild.required(AtomicSearchInterface);

  async ngAfterViewInit() {
    await this.searchInterface().initializeWithSearchEngine(engine);
    await this.searchInterface().executeFirstSearch();
  }
}
```

```html
<!-- search-page.html -->
<atomic-search-interface>
  <atomic-search-layout>
    <atomic-layout-section section="search">
      <atomic-search-box></atomic-search-box>
    </atomic-layout-section>
    <atomic-layout-section section="main">
      <atomic-layout-section section="status">
        <atomic-query-summary></atomic-query-summary>
      </atomic-layout-section>
      <atomic-layout-section section="results">
        <atomic-result-list></atomic-result-list>
      </atomic-layout-section>
    </atomic-layout-section>
  </atomic-search-layout>
</atomic-search-interface>
```

If you don't need your own engine, call `initialize({organizationId, accessToken})` instead of `initializeWithSearchEngine`. For commerce, use `AtomicCommerceInterface` with an engine from `@coveo/headless/commerce`, and call `initializeWithEngine` and `executeFirstRequest`.

Import Headless functions and types, such as `buildSearchEngine` or `Result`, from `@coveo/headless`: `@coveo/atomic-angular` doesn't re-export them.

## Inputs, methods and events

Each wrapper component exposes the Atomic element's methods as component methods, and every property that has an HTML attribute as an Angular input. Bind inputs like any Angular input, signals included. Arrays and objects reach the element as they are:

```html
<atomic-facet
  field="source"
  [label]="facetLabel()"
  [allowedValues]="['Docs', 'Blog']"
></atomic-facet>
```

A few properties have no attribute, so the wrapper has no input for them and a template binding to them doesn't compile. The interfaces' `engine` and `i18n` are set by the initialization methods. To set another one, such as `conditions` on `atomic-result-template` or `atomic-product-template`, query the element with `read: ElementRef` and assign the property before you initialize the interface:

```ts
import {type AfterViewInit, Component, ElementRef, viewChild} from '@angular/core';
import {AtomicAngularModule, AtomicSearchInterface} from '@coveo/atomic-angular';
import type {ResultTemplateCondition} from '@coveo/headless';
import {engine} from './engine';

@Component({
  selector: 'app-search-page',
  imports: [AtomicAngularModule],
  template: `
    <atomic-search-interface>
      <atomic-result-list>
        <atomic-result-template #videoTemplate>
          <template><!-- ... --></template>
        </atomic-result-template>
      </atomic-result-list>
    </atomic-search-interface>
  `,
})
export class SearchPage implements AfterViewInit {
  private readonly searchInterface = viewChild.required(AtomicSearchInterface);
  private readonly videoTemplate = viewChild.required('videoTemplate', {read: ElementRef});

  async ngAfterViewInit() {
    const template: {conditions: ResultTemplateCondition[]} = this.videoTemplate().nativeElement;
    template.conditions = [(result) => result.raw['filetype'] === 'YouTubeVideo'];
    await this.searchInterface().initializeWithSearchEngine(engine);
    await this.searchInterface().executeFirstSearch();
  }
}
```

Each component's reference documentation lists its properties and attributes.

To build your own component on top of Atomic elements, declare Angular inputs and bind them in its template:

```ts
import {Component, input} from '@angular/core';
import {AtomicAngularModule} from '@coveo/atomic-angular';

@Component({
  selector: 'app-field-label',
  imports: [AtomicAngularModule],
  template: `<atomic-text [value]="label()"></atomic-text>`,
})
export class FieldLabel {
  readonly label = input('');
}
```

Listen to an Atomic event with a template event binding on the event name from the component's reference documentation:

```html
<atomic-search-layout
  (atomic-layout-breakpoint-change)="onBreakpointChange($event)"
></atomic-search-layout>
```

Each wrapper component also exposes its events as observables, under the event name:

```ts
private readonly searchLayout = viewChild.required(AtomicSearchLayout);
private readonly destroyRef = inject(DestroyRef);
protected readonly breakpoint = signal('');

ngAfterViewInit() {
  const breakpointChanges = this.searchLayout()['atomic-layout-breakpoint-change'];
  breakpointChanges
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe((event) => this.breakpoint.set(event.detail.breakpoint));
}
```

`takeUntilDestroyed` comes from `@angular/core/rxjs-interop`; it unsubscribes when the component is destroyed.

## Zoneless apps and change detection

Atomic Angular works in zoneless apps, the default since Angular 21, with no extra configuration, and in apps that still use zone.js.

Without zone.js, and in components that use `OnPush` change detection, Angular doesn't refresh the view when code it doesn't run updates a plain class field. That code includes Headless controller subscriptions, `addEventListener` callbacks and subscriptions to the wrapper components' event observables. Store such values in [signals](https://angular.dev/guide/signals), or call `ChangeDetectorRef.markForCheck()`:

```ts
import {type AfterViewInit, Component, DestroyRef, inject, signal, viewChild} from '@angular/core';
import {AtomicAngularModule, AtomicSearchInterface} from '@coveo/atomic-angular';
import {buildQuerySummary} from '@coveo/headless';
import {engine} from './engine';

@Component({
  selector: 'app-search-page',
  imports: [AtomicAngularModule],
  template: `
    <p>{{ total() }} results</p>
    <atomic-search-interface><!-- ... --></atomic-search-interface>
  `,
})
export class SearchPage implements AfterViewInit {
  private readonly searchInterface = viewChild.required(AtomicSearchInterface);
  private readonly destroyRef = inject(DestroyRef);
  protected readonly total = signal(0);

  async ngAfterViewInit() {
    const querySummary = buildQuerySummary(engine);
    const unsubscribe = querySummary.subscribe(() => this.total.set(querySummary.state.total));
    this.destroyRef.onDestroy(unsubscribe);

    await this.searchInterface().initializeWithSearchEngine(engine);
    await this.searchInterface().executeFirstSearch();
  }
}
```

`subscribe` returns a function that removes the listener: call it when the component is destroyed. Template event bindings already mark the view for check. See [Angular without ZoneJS](https://angular.dev/guide/zoneless).

## Result templates and the initial render

Don't render template components, such as `atomic-result-template`, in your root component's initial view: its own template and the components it renders directly. In that view, Angular connects each element to the document before it appends the element's children, so `atomic-result-template` looks for its `<template>` child before it exists, fails with `The "atomic-result-template" component must contain a "template" element as a child.`, and no results render.

Render the search page in a view that Angular builds before inserting it, such as a routed component or a component inside an `@if` block.

## Languages, icons and theme

Atomic loads its translations and SVG icons at runtime, so they aren't part of your bundle. Without them, labels show as placeholder keys and icons are missing. `@coveo/atomic-angular` ships them in its `assets` and `lang` folders. Serve them with the `assets` option in `angular.json`:

```json
"assets": [
  {"glob": "**/*", "input": "public"},
  {"glob": "**/*", "input": "node_modules/@coveo/atomic-angular/assets", "output": "assets"},
  {"glob": "**/*", "input": "node_modules/@coveo/atomic-angular/lang", "output": "lang"}
]
```

By default, Atomic looks for them in `./lang` and `./assets`, relative to the document's base URL. If you serve them elsewhere, set the `language-assets-path` and `icon-assets-path` attributes on the interface component.

The default Coveo theme is optional. Add it to the `styles` option in `angular.json`, or set [theme variables](https://docs.coveo.com/en/atomic/latest/usage/themes-and-visual-customization/) in your global stylesheet instead, or in addition:

```json
"styles": ["node_modules/@coveo/atomic/dist/themes/coveo.css", "src/styles.css"]
```

## Atomic elements without an Angular component

Each wrapper component registers its own Atomic element, and the elements it renders. Any other Atomic tag isn't registered unless something else registers it: one inserted through `innerHTML`, one created with `document.createElement`, or one that a template accepts only because of `CUSTOM_ELEMENTS_SCHEMA`, such as `atomic-insight-tabs`, which has no Angular component. While an interface initializes, it waits for every Atomic tag inside it, so one unregistered tag leaves the page without results. Import the tag's entry point, for example in the component that inserts the markup:

```ts
import '@coveo/atomic/components/atomic-text';
```

Then check a production build: a development server, `ng serve` or Nx's, registers nearly every Atomic element, so a missing import may not show there.

## pnpm and other strict package managers

`@coveo/atomic-angular` depends on an exact version of `@coveo/atomic`. If your package manager doesn't hoist dependencies, as with pnpm, and you reference `@coveo/atomic` files or entry points yourself, such as the theme or the entry points above, add `@coveo/atomic` as a direct dependency at that same version, so only one copy is installed. To find it:

```sh
npm view @coveo/atomic-angular@<version> dependencies
```

## Bundlers

We recommend building Atomic Angular apps with [Nx's Angular Rspack builder](https://www.npmjs.com/package/@nx/angular-rspack) (`@nx/angular-rspack`). Nx still labels it [experimental and not yet production ready](https://nx.dev/docs/technologies/angular/angular-rspack/introduction).

The builder doesn't need an Nx workspace: it reads an `rspack.config` file that calls [`createConfig`](https://nx.dev/docs/kb/create-config) with the options of your `angular.json` build target, and `rspack build` runs it. Nx's [conversion generator](https://nx.dev/docs/kb/migrate-from-webpack) only converts apps that use Angular's webpack-based builder.

Angular CLI's default builder (`@angular/build:application`) uses esbuild. It bundles only the Atomic components your templates use, unless your app imports a value from `@coveo/atomic`, such as `initializeBindings` in a custom component. Then the app loads and registers nearly every Atomic component, whether or not your templates use it: about 1.3 MB more JavaScript on a small page. Move such an app to Nx's Angular Rspack builder. Type-only imports from `@coveo/atomic` don't have this effect.

Don't switch to Angular's webpack-based `browser` builder (`@angular-devkit/build-angular:browser`) instead: Angular CLI deprecates it.
