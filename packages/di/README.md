# @codefast/di

Type-safe, zero-dependency dependency injection for TypeScript, on standard decorators. No `reflect-metadata`, no
`experimentalDecorators`.

[![npm version](https://img.shields.io/npm/v/@codefast/di)](https://www.npmjs.com/package/@codefast/di)
[![license](https://img.shields.io/npm/l/@codefast/di)](./LICENSE)

**Documentation:** [di.codefastlabs.com](https://di.codefastlabs.com) —
[your first container](https://di.codefastlabs.com/guides/tutorials/first-container),
[guides](https://di.codefastlabs.com/guides), [runnable examples](https://di.codefastlabs.com/examples) and the
[API reference](https://di.codefastlabs.com/api).

You say once how each service is built. Then you ask the container for one by a typed key, and it comes back with
everything it needs.

- **The compiler checks the wiring.** `resolve` returns the type that the key stands for. A class whose list of
  dependencies does not fit its constructor does not compile.
- **A service lives as long as you say:** as long as the app, one request or one use. `validate` checks every singleton
  before anything is built, and finds a missing binding, a cycle, and a singleton that needs a service meant for one
  request.
- **You can ask it why.** `explain` says which binding a request gets and by which rule, and the whole graph can be
  drawn with Mermaid, Graphviz or React Flow.
- **Decorators are optional.** An app can be wired without one, for a build that cannot lower them or a class that is
  not yours.

While a few objects do the job, plain `new` is simpler. The container earns its keep as the number of services grows.

## Installation

```bash
pnpm add @codefast/di
# npm install @codefast/di
```

The package is ES modules only. It runs on Node.js 24.15 or later and in [current browsers](../../SUPPORT.md#browsers),
and needs TypeScript 7 or later. Current versions of Vite, Vitest, tsx and Bun turn standard decorators into plain code
by themselves, and [other tools need a setting](https://di.codefastlabs.com/guides/how-to/set-up-decorators).

## Quick start

```ts
import { Container, injectable, token } from "@codefast/di";

interface Logger {
  info(message: string): void;
}

const LoggerToken = token<Logger>("shop:Logger");

@injectable([LoggerToken])
class CheckoutService {
  constructor(private readonly logger: Logger) {}

  complete(orderId: string): void {
    this.logger.info(`Order ${orderId} completed`);
  }
}

const container = Container.create();
container.bind(LoggerToken).toConstantValue({ info: console.log });
container.bind(CheckoutService).toSelf();

container.resolve(CheckoutService).complete("ORD-1001");
```

It prints `Order ORD-1001 completed`. An interface leaves nothing behind at runtime, so `token` gives it a key; a class
is its own.

## Guides

- [Set up decorators in your build](https://di.codefastlabs.com/guides/how-to/set-up-decorators), or
  [wire without them](https://di.codefastlabs.com/guides/how-to/wire-without-decorators)
- [Choose a scope](https://di.codefastlabs.com/guides/explanation/choosing-a-scope) for each service, and
  [open one for each request](https://di.codefastlabs.com/guides/how-to/open-a-request-scope)
- [Open and close a connection](https://di.codefastlabs.com/guides/how-to/open-and-close-a-connection) with the app
- [Choose between implementations](https://di.codefastlabs.com/guides/how-to/choose-between-implementations) of one
  interface
- [Split bindings into modules](https://di.codefastlabs.com/guides/how-to/split-bindings-into-modules) as the app grows
- [Replace a binding in a test](https://di.codefastlabs.com/guides/how-to/replace-a-binding-in-a-test), or mock
  everything around one class with [`@codefast/di-testing`](../di-testing)
- [Find out why a resolve failed](https://di.codefastlabs.com/guides/how-to/find-out-why-a-resolve-failed)
- [Migrate from InversifyJS](https://di.codefastlabs.com/guides/how-to/migrate-from-inversifyjs)

A coding agent can start from [`llms.txt`](https://di.codefastlabs.com/llms.txt), which lists every guide and example as
Markdown.

## Versions

While the package is on `0.x`, breaking changes ship as minor versions. The default caret range stays inside the minor
you install, so none arrives unasked; read the [changelog](./CHANGELOG.md) before you move to the next.

Import from `@codefast/di` itself. A deeper path, such as `@codefast/di/core/token`, follows the source and can move in
any release.

## Behind the package

- [Specification](./spec/README.md): what callers can rely on, one document for each part of the API
- [Decisions](./DECISIONS.md): why the package exists, and why its API looks like this
- [Architecture](./ARCHITECTURE.md): how it is built inside
- [Benchmarks](../../benchmarks/di/README.md): the same work on this container and on others
- [Contributing](./CONTRIBUTING.md): what a change to the package takes

## License

[MIT](./LICENSE)
