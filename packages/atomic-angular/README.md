# Atomic Angular workspace

The Angular workspace that builds and publishes [`@coveo/atomic-angular`](./projects/atomic-angular/README.md). It isn't published itself.

- [`projects/atomic-angular/README.md`](./projects/atomic-angular/README.md): the package README, published to npm.
- [`docs/usage.md`](./docs/usage.md): usage notes for Angular apps, linked from the package README.

## Build

```sh
pnpm exec turbo run build --filter=@coveo/atomic-angular
```

`gen:lit` (`scripts/build-lit.mjs`) generates one Angular component per Atomic element, and `AtomicAngularModule`, from the Atomic custom elements manifest into `projects/atomic-angular/src/lib/generated`. `build:bundles` builds the package with ng-packagr, and `build:assets` copies Atomic's languages and icons into it.

The [Angular sample](https://github.com/coveo/ui-kit/tree/main/samples/atomic/search-commerce-angular) uses the built package.
