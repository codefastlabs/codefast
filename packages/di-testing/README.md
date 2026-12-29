# @codefast/di-testing

Auto-mocking for [`@codefast/di`](../di): unit-test a class with every collaborator mocked, or keep the ones you choose
real.

[![npm version](https://img.shields.io/npm/v/@codefast/di-testing)](https://www.npmjs.com/package/@codefast/di-testing)
[![license](https://img.shields.io/npm/l/@codefast/di-testing)](./LICENSE)

**Documentation:** [di-testing.codefastlabs.com](https://di-testing.codefastlabs.com) —
[your first test bed](https://di-testing.codefastlabs.com/guides/tutorials/first-test-bed),
[guides](https://di-testing.codefastlabs.com/guides) and the [API reference](https://di-testing.codefastlabs.com/api).

The unit is built through a real container, so `@postConstruct`, accessor injection and `@preDestroy` run exactly as in
production, while every mock comes from the spy backend your suite already uses ([why](./DECISIONS.md#charter)).

## Installation

```bash
pnpm add -D @codefast/di-testing
# npm install -D @codefast/di-testing
# yarn add -D @codefast/di-testing
```

The peer dependencies and the Node.js floor are declared in [`package.json`](./package.json) (`peerDependencies`,
`engines.node`); the TypeScript floor is in the [support policy](../../SUPPORT.md#typescript). The test code needs the
same TypeScript setup as [`@codefast/di`](../di/README.md#toolchain). While the package is on `0.x`, breaking changes
ship as minor versions. The default caret range stays inside the minor you install, so none arrives unasked; read the
[changelog](./CHANGELOG.md) before you move to the next.

## Quick start

```ts
import { injectable, token } from "@codefast/di";
import { createTestBed } from "@codefast/di-testing";
import { expect, it, vi } from "vitest";

// The suite's entry point on Vitest spies, so matchers and mockReturnValue work on every mock.
const TestBed = createTestBed({ mockFactory: () => vi.fn() });

interface UserService {
  findUser(id: string): { id: string; email: string };
}
interface PaymentGateway {
  charge(userId: string, amount: number): void;
}
interface EmailService {
  send(to: string, body: string): void;
}

const UserServiceToken = token<UserService>("app:UserService");
const PaymentGatewayToken = token<PaymentGateway>("app:PaymentGateway");
const EmailServiceToken = token<EmailService>("app:EmailService");

@injectable([UserServiceToken, PaymentGatewayToken, EmailServiceToken])
class OrderProcessor {
  constructor(
    private readonly users: UserService,
    private readonly payments: PaymentGateway,
    private readonly email: EmailService,
  ) {}

  placeOrder(userId: string, amount: number): string {
    const user = this.users.findUser(userId);
    this.payments.charge(userId, amount);
    this.email.send(user.email, `Order confirmed — ${amount}`);
    return `ord-${userId}`;
  }
}

it("charges then emails a confirmation", () => {
  const { unit, mocks } = TestBed.solitary(OrderProcessor)
    .mock(UserServiceToken)
    .stub((fn) => ({ findUser: fn().mockReturnValue({ id: "u1", email: "alice@example.com" }) }))
    .compile();

  unit.placeOrder("u1", 42);

  expect(mocks.get(PaymentGatewayToken).charge).toHaveBeenCalledWith("u1", 42);
  expect(mocks.get(EmailServiceToken).send).toHaveBeenCalledWith("alice@example.com", "Order confirmed — 42");
});
```

The zero-dependency default is the `TestBed` export itself. Assert against the built-in spy's `.mock.calls` and stub
with `.mockReturnValue()`:

```ts
import assert from "node:assert/strict";

import { TestBed } from "@codefast/di-testing";

const { unit, mocks } = TestBed.solitary(OrderProcessor).compile();
unit.placeOrder("u1", 42);
assert.deepEqual(mocks.get(PaymentGatewayToken).charge.mock.calls[0], ["u1", 42]);
```

## Entry points

A suite states its mock backend once ([why](./DECISIONS.md#a-suite-states-its-mock-backend-once)).
`createTestBed(options)` returns the entry point every bed in the suite begins from — typically created in one shared
test-support module:

```ts
import { createTestBed } from "@codefast/di-testing";
import { vi } from "vitest";

export const TestBed = createTestBed({ mockFactory: () => vi.fn() });
```

- `mockFactory: () => spy` — required: the spy backend each auto-mock is built from. Its return type is the entry
  point's backend and types every bed it begins, so with `() => vi.fn()` a mock carries Vitest's own mock surface. Pass
  `defaultMockFactory` for the built-in spy.
- `metadataReader?: MetadataReader` — the reader dependencies are discovered through. Defaults to di's reader.

The `TestBed` export is `createTestBed({ mockFactory: defaultMockFactory })`: the built-in spy, no framework needed.

## Solitary beds

`TestBed.solitary(target)` begins a bed for `target` and auto-mocks every dependency it declares with the entry point's
backend. Nothing is instantiated until you call `compile()`.

The builder records overrides, then compiles:

- `.mock(token).stub((fn) => stub)` — bind a partial stub built from the active spy factory; unlisted members stay
  auto-mocked. `fn()` is typed as whatever the backend produces, so `fn().mockReturnValue(...)` (jest-shaped) or
  `fn().returns(...)` (Sinon) type-check against the factory you chose.
- `.mock(token).using(value)` — bind a fixed value. The value is **sealed**: `mocks.get` refuses it
  ([why](./DECISIONS.md#a-value-the-test-supplies-is-sealed)).
- `.mock(token).absent()` — leave the dependency unbound: an `injectOptional()` slot resolves `undefined`, an
  `injectAll()` slot `[]`. On a required dependency this is an `OverrideMismatchError`.
- `.mock(token).usingAll([a, b])` — supply the elements of an unconstrained `injectAll()` slot, in order. Sealed like
  `.using`.
- `.mock(token, { name })` / `.mock(token, { tag })` — target one slot of a token that is injected several ways; the
  slotless form covers every slot without a more specific override. Registering the same target twice replaces the
  earlier override.
- `.compile()` — instantiate the unit synchronously, running accessor injection and `@postConstruct`.
- `.compileAsync()` — the same for a unit whose `@postConstruct` is asynchronous.

`.mock(...)` accepts a token or a class, matching how the unit declares the dependency.

## Sociable beds

A sociable bed keeps chosen collaborators real while everything else stays mocked — a unit test over a small real
subtree, not an integration test. `TestBed.sociable(target)` mocks with the entry point's backend like `solitary` and
returns only `.expose()`, because a sociable bed with nothing exposed is a solitary bed.

```ts
import { injectable, token } from "@codefast/di";
import { createTestBed } from "@codefast/di-testing";
import { expect, it, vi } from "vitest";

// The suite's entry point on Vitest spies, so matchers and mockReturnValue work on every mock.
const TestBed = createTestBed({ mockFactory: () => vi.fn() });

interface TaxPolicy {
  rateFor(currency: string): number;
}

const TaxPolicyToken = token<TaxPolicy>("app:TaxPolicy");

@injectable([TaxPolicyToken])
class PricingService {
  constructor(private readonly tax: TaxPolicy) {}

  total(amount: number, currency: string): number {
    return amount * (1 + this.tax.rateFor(currency));
  }
}

@injectable([PricingService])
class CheckoutService {
  constructor(private readonly pricing: PricingService) {}

  checkout(amount: number, currency: string): number {
    return this.pricing.total(amount, currency);
  }
}

it("prices through the real PricingService over a mocked tax boundary", () => {
  const bed = TestBed.sociable(CheckoutService)
    .expose(PricingService)
    .mock(TaxPolicyToken)
    .stub((fn) => ({ rateFor: fn().mockReturnValue(0.1) }))
    .compile();

  expect(bed.unit.checkout(100, "USD")).toBe(110);
  expect(bed.exposed(PricingService)).toBeInstanceOf(PricingService);
});
```

- **Exposure follows class identity.** A class-keyed dependency — of the unit or of another exposed class — stays real
  when exposed, and its own dependencies follow the same rules recursively.
- **Tokens are the boundary.** A `Token`-keyed dependency is always mocked, in both modes
  ([why](./DECISIONS.md#tokens-are-the-boundary-classes-can-be-exposed)).
- Exposed collaborators are singletons resolved through the container, so their `@postConstruct` runs at compile and
  `@preDestroy` on dispose. `bed.exposed(Class)` returns the instance the unit was built with; `mocks.get(Class)`
  refuses it with a `SealedDependencyError` because it carries no mock surface.
- Exposing the unit itself, or a class the unit never reaches through exposed collaborators, is an `ExposureError` at
  compile.

## Behaviour notes

- A class whose constructor takes no parameters is testable without `@injectable`; a parameterful constructor with no
  metadata is a `NotInjectableError`.
- An `injectOptional()` dependency is auto-mocked like any other — it resolves to the mock, not to the `undefined` an
  unbound optional would give in production. Use `.mock(token).absent()` to exercise the absent branch.
- An `injectAll()` dependency receives a one-element array holding the token's mock; use `.mock(token).usingAll([...])`
  to supply several elements.
- Named or tagged parameters of one token share the token's mock unless a slot-targeted `.mock(token, { name })` gives
  that slot its own; either way `mocks.get(token, { name })` addresses the slot directly.
- A `.mock(...)` that names a token or slot the unit does not declare is an `UndeclaredDependencyError` at compile, so a
  typo fails instead of binding an unused constant.
- A failed compile disposes the container it was building, so no lifecycle state leaks between tests.

## Result

`compile()` returns a `UnitTestBed` (a sociable bed returns a `SociableUnitTestBed`, which adds `exposed`):

- `unit` — the real class under test.
- `mocks.get(token, options?)` — the `Mocked<T>` bound for a dependency, or for one slot of it. Only auto-mocks and
  `.stub` stubs come back; sealed values and exposed classes throw `SealedDependencyError`.
- `resetMocks()` — clear the call history and configured behaviour of every auto-mock and stub the bed created.
- `disposeAsync()` — run the unit's `@preDestroy` hooks and dispose the container.

The bed implements `AsyncDisposable`, so `await using bed = TestBed.solitary(X).compile()` disposes it at the end of the
block.

The lower-level pieces — the auto-mock and spy builders the beds use, and their types — are exported from the root entry
too; [`src/index.ts`](./src/index.ts) lists them.

## Errors

Every error extends `TestingError` and carries a stable `code`. `TestingError` mirrors di's `DiError` shape without
extending it ([why](./DECISIONS.md#testingerror-mirrors-dierror-without-extending-it)).

| Error                       | Code                    | Raised when                                                                                         |
| --------------------------- | ----------------------- | --------------------------------------------------------------------------------------------------- |
| `MissingMockFactoryError`   | `MISSING_MOCK_FACTORY`  | `createTestBed()` was called without a `mockFactory`                                                |
| `NotInjectableError`        | `NOT_INJECTABLE`        | A scanned class takes constructor parameters but is not `@injectable`                               |
| `UndeclaredDependencyError` | `UNDECLARED_DEPENDENCY` | A `.mock(...)` or `mocks.get(...)` named a token or slot the unit does not use                      |
| `SealedDependencyError`     | `SEALED_DEPENDENCY`     | `mocks.get(...)` asked for a `.using()`/`.absent()`/`.usingAll()` value or an exposed class         |
| `OverrideMismatchError`     | `OVERRIDE_MISMATCH`     | `.absent()` on a required dependency, or `.usingAll()` with no unconstrained `injectAll()` slot     |
| `ExposureError`             | `EXPOSURE`              | An exposed class is the unit, is unreachable, or `bed.exposed()` names a class that was not exposed |

## Documentation

- [di-testing.codefastlabs.com](https://di-testing.codefastlabs.com) — guides and the API reference.
- [`@codefast/di`](../di/README.md) — the container this package builds on, including its specification under `spec/`.
- [`DECISIONS.md`](./DECISIONS.md) — why the package exists and the choices that shape it.
- [`CHANGELOG.md`](./CHANGELOG.md) — release history.

## Contributing

The package is developed in the [codefast monorepo](https://github.com/codefastlabs/codefast); the repo-wide
[contributing guide](../../CONTRIBUTING.md) covers setup, the test taxonomy, and the release flow.

## License

Released under the [MIT License](./LICENSE).
