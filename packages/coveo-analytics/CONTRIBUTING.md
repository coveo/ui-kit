# Contributing

Pull requests are welcome. For major changes, please open an issue first to discuss what you would like to change.

## Guidelines

- Make sure your changes are fully tested (when applicable).
- We tend to avoid comments in our code base, we strongly prefer good naming and code structure.
- Avoid pushing similar changes in different commits if it's within the same feature, because we want the changelogs to be clear and simple. To avoid that, there are at least 2 options:
  1. Squash the commits into one when merging (you need to edit the final commit message though)
  1. Amend the previous commit when making related changes (`git commit --amend --no-edit`)

## Developer information

Information for contributors or Coveo developers developing or integrating coveoua.

### Setup

```bash
git clone
npm install
npm run build
```

### Running and observing the code

Run `pnpm run start` and open your browser on http://localhost:9001.

The dev server also serves this package's `public` directory, which is not checked in. To test out your changes, create a `public/index.html`, add `coveoua` function calls to it, and check the payload in the `Developer Console` section of your browser.

### Running tests

1. From the command line through `pnpm run test`.
2. Debugging in VSCode: start a JavaScript Debug Terminal and run `pnpm run test:watch` (Vitest watch mode), then set breakpoints as needed.
