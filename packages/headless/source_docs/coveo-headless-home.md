---
title: Home
slug: index
---

# Use the Headless library

> [!TIP]
> Unless you need full control over the appearance of your page, Headless is most likely not for you.
> Rather, to quickly assemble a feature-rich search interface, consider using Coveo Atomic, our prebuilt, modern component library.

_Coveo Headless_ is a library for developing Coveo-powered UI components.
It works as a middle layer for applications, opening a line of communication between the UI elements and the [Coveo Platform](https://docs.coveo.com/en/186/).

For example, the [Coveo Atomic](https://docs.coveo.com/en/atomic/latest/) library relies on Headless to handle interactions between the application state and Coveo. Platform.

> [!NOTE]
> For server-side rendering, with or without React, use the [`@coveo/headless-ssr`](https://www.npmjs.com/package/@coveo/headless-ssr) package.
> It replaces `@coveo/headless-react`, which is retired in v4.

At its core, Headless consists of an _engine_ whose main property is its _state_ (that is, a [Redux store](https://redux.js.org/api/store)).
The engine’s state depends on a set of _features_ (that is, [reducers](https://redux.js.org/basics/reducers)).
To interact with these features, Headless provides a collection of _controllers_.

For example, to implement a search box UI component, you would use the Headless search box controller.
This exposes various methods, such as `updateText`, `submit`, and `showSuggestion`.

Under the hood, Headless relies on different Coveo APIs depending on your solution:

- For sending analytics data, Headless uses the Coveo Event API.
- For non-commerce solutions, Headless interacts with the Coveo Platform using the Coveo Search API.

  For Coveo for Commerce solutions, Headless interacts with the Coveo Platform using the Coveo Commerce API.
  For more details, see the documentation on the [commerce engine](https://docs.coveo.com/en/o52e9091/).

![Diagram showing where Headless fits with Atomic and the APIs](https://docs.coveo.com/en/assets/images/headless/headless.svg)

## When Should I Use Headless?

The Headless library wraps the complexity of the Coveo APIs without sacrificing flexibility.
It’s usable with any web development framework and it manages the state of your search page for you.
Rather than prebuilt UI components, it provides an extendable set of reducers and controllers that allow you to connect your own search UI components to the Coveo APIs.

If you want to use Coveo to power your own UI component library, then you should definitely consider using Headless.
It’s the easiest and least error-prone approach to developing and maintaining your Coveo-powered UI component library.

To see Headless in action, check out the [Headless React sample](https://github.com/coveo/ui-kit/tree/main/samples/headless/search-react), a simple search page built with Headless and React.

## Where Do I Start?

If you're new to Headless, check out the [Getting Started](./getting-started/getting-started-search.html) guides to install the library and verify a minimal setup for your use case.

To create a starter Headless project, use the [`npm create @coveo/ui`](https://docs.coveo.com/en/q8qh2338/) command line tool.

Once you're up and running, see the [Usage](./usage/index.html) section to learn about engines, controllers, and state management.

To create a starter Angular, React, or Vue.js project with a Coveo Headless-powered search page, check out the [Coveo CLI](https://github.com/coveo/cli#readme).
