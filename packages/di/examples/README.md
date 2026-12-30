# @codefast/di — Examples

A progressive set of runnable examples covering the features of `@codefast/di`. Each example is a `main.ts` you can run
with `tsx`, opening with one line on what it teaches; examples 20 to 22 also carry a README, because their layout or
their rules are the lesson.

In `packages/di`, with nothing installed or built:

```sh
npx tsx -C source examples/01-basic-tokens/main.ts
```

Run every example in sequence with a per-example PASS/FAIL summary, once `pnpm install` has run:

```sh
pnpm run examples
```

The examples share a small tiered console helper (`examples/support/log.ts`) — `banner` → `section` → `step`, plus the
leaf markers `item`, `ok`, `fail`, and `caughtError` — so their scaffolding output reads consistently while each keeps
its own domain logging. An example that reads the time or mints ids injects `ClockToken` and `IdSourceToken` from
`examples/support/clock.ts` and `examples/support/ids.ts`, bound to a simulated clock and a seeded id source, so every
run prints the same output ([decision](../DECISIONS.md#examples-are-deterministic)).

## Prerequisites

```json
// tsconfig.json — standard decorators, NO experimentalDecorators
{
  "compilerOptions": {
    "target": "ES2025",
    "lib": ["ES2025"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "types": ["node"]
  }
}
```

`target` and `lib` stay at `ES2025`, the edition Node 24 and the browser floor ship, so a newer builtin is a type error,
and TypeScript still lowers the decorators, which no runtime parses yet. `types: ["node"]` loads the Node globals the
examples use, along with the `ESNext.Disposable` lib that `@codefast/di`'s declarations need.

## Examples

| #   | Example                                                                              | What it teaches                                                                              |
| --- | ------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| 01  | [01-basic-tokens](./01-basic-tokens/main.ts)                                         | `token()`, `toConstantValue`, `toDynamic`, `singleton`, `transient`, `resolveOptional`       |
| 02  | [02-decorators](./02-decorators/main.ts)                                             | `@injectable`, `inject()`, `injectOptional()`, `.to()`, `.toSelf()`                          |
| 03  | [03-scopes-and-child-containers](./03-scopes-and-child-containers/main.ts)           | `singleton` / `transient` / `scoped` lifetimes, `createChild()`                              |
| 04  | [04-modules](./04-modules/main.ts)                                                   | `Module.create()`, `builder.import()`, diamond deduplication, `load` / `unload`              |
| 05  | [05-async-lifecycle](./05-async-lifecycle/main.ts)                                   | `toDynamicAsync`, `onActivation`, `onDeactivation`, `AsyncModule`, `await using`             |
| 06  | [06-constraints-multi-binding](./06-constraints-multi-binding/main.ts)               | `whenNamed`, `whenTagged`, `whenParentIs`, `resolveAll`                                      |
| 07  | [07-real-world-web-app](./07-real-world-web-app/main.ts)                             | A web app: async modules, a scoped container per request, a middleware pipeline              |
| 08  | [08-advanced-bindings](./08-advanced-bindings/main.ts)                               | `toResolved`, `toAlias`, `BindingIdentifier`, `rebind()`, plain tokens in `@injectable`      |
| 09  | [09-error-handling](./09-error-handling/main.ts)                                     | The error types and their `code`, how to catch each, and the fix where there is one          |
| 10  | [10-plugin-architecture](./10-plugin-architecture/main.ts)                           | A plugin platform: async modules loaded and unloaded at runtime, named slots                 |
| 11  | [11-multi-tenant](./11-multi-tenant/main.ts)                                         | A child container per tenant, feature flags, per-plan rate limiting                          |
| 12  | [12-production-microservice](./12-production-microservice/main.ts)                   | A microservice lifecycle: config, connection pools, health checks, graceful shutdown         |
| 13  | [13-ecommerce-platform](./13-ecommerce-platform/main.ts)                             | A multi-context e-commerce backend using most features together                              |
| 14  | [14-auto-register](./14-auto-register/main.ts)                                       | `createAutoRegisterRegistry(name)`, the `autoRegister` option, a registry loaded as a module |
| 15  | [15-inspection-graph](./15-inspection-graph/main.ts)                                 | `inspect`, `lookupBindings`, `generateDependencyGraph`, DOT / Cytoscape adapters             |
| 16  | [16-testing-patterns](./16-testing-patterns/main.ts)                                 | Fresh containers, `rebind()` stubs, child-container overrides, `validate`                    |
| 17  | [17-extended-constraints](./17-extended-constraints/main.ts)                         | The advanced constraints: `whenAnyAncestorIs`, `whenParentNamed`, `whenParentTaggedAll`, …   |
| 18  | [18-ambient-container](./18-ambient-container/main.ts)                               | `@inject()` accessor injection, `getActiveContainer()`, `runWithContainer()`                 |
| 19  | [19-custom-metadata-reader](./19-custom-metadata-reader/main.ts)                     | `MetadataReader`, `MetadataReaderToken` — wiring classes that carry no decorators            |
| 20  | [20-explicit-architecture](./20-explicit-architecture/README.md)                     | A multi-file Ports & Adapters app; `@injectable` wiring with a framework-free domain         |
| 21  | [21-explicit-architecture-ecommerce](./21-explicit-architecture-ecommerce/README.md) | A larger multi-context Ports & Adapters app; HTTP + CLI, config-selected adapters            |
| 22  | [22-per-request-scope](./22-per-request-scope/README.md)                             | The per-request scope guide: `createChild()` + `await using`, its rules, TanStack Start      |

## Learning Path

**Start here** → `01` → `02` → `03` → `04` → `05`

These five examples build a complete mental model: tokens, class injection, scopes, modules, and async lifecycle.
Everything else builds on top of them.

**Then pick by need:**

- Selecting between multiple implementations → `06`, `17`
- Structuring a real application → `07`, `10`, `11`, `12`, `13`
- Scoping services to one HTTP request, in any framework → `22`
- Keeping the DI container out of your domain (Explicit / Hexagonal Architecture) → `20` (one context), `21`
  (multi-context, larger)
- Advanced binding strategies → `08`
- Error diagnosis → `09`
- Reducing boilerplate → `14`
- Debugging / architecture review → `15`
- Writing tests → `16`
- Injecting into properties, or into objects a framework constructs → `18`
- Wiring classes you cannot decorate → `19`

## License

Released under the [MIT License](../LICENSE).
