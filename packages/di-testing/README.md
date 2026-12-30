# @codefast/di-testing

Auto-mocking for [`@codefast/di`](../di): unit-test a class with every collaborator mocked, or keep the ones you choose
real.

[![npm version](https://img.shields.io/npm/v/@codefast/di-testing)](https://www.npmjs.com/package/@codefast/di-testing)
[![license](https://img.shields.io/npm/l/@codefast/di-testing)](./LICENSE)

**Documentation:** [di-testing.codefastlabs.com](https://di-testing.codefastlabs.com) —
[your first test bed](https://di-testing.codefastlabs.com/guides/tutorials/first-test-bed),
[guides](https://di-testing.codefastlabs.com/guides) and the [API reference](https://di-testing.codefastlabs.com/api).

To test an `@injectable` class by itself, you need a stand-in for everything it takes. A test bed reads that list from
the class and builds the mocks, so a test names only what it is about.

- **Built as in production.** The class comes out of a real container, so accessor injection, `@postConstruct` and
  `@preDestroy` run.
- **Your own spies.** You pass a function that makes a spy, such as `() => vi.fn()`. Every mock is made with it and has
  its type, so your matchers work on each. Without a test framework, there is a spy built in.
- **Real where it counts.** A sociable bed keeps the classes you expose as they are, and mocks the rest.
- **A typo fails.** A test that mocks what the class does not take stops when the bed is built, and says so.

## Installation

```bash
pnpm add -D @codefast/di-testing
# npm install -D @codefast/di-testing
```

It goes with [`@codefast/di`](../di), which is a peer, and needs Node.js 24.15 or later and TypeScript 7 or later. Tests
need the same [setup for decorators](https://di.codefastlabs.com/guides/how-to/set-up-decorators) as the code that they
test.

## Quick start

`OrderProcessor` takes three services: it looks up a user, charges them and sends an email. This test sets the answer of
the first and checks the second. The third is mocked without a word.

```ts
import { createTestBed } from "@codefast/di-testing";
import { expect, it, vi } from "vitest";

// The suite's entry point on Vitest spies.
const TestBed = createTestBed({ mockFactory: () => vi.fn() });

it("charges then emails a confirmation", () => {
  const { unit, mocks } = TestBed.solitary(OrderProcessor)
    .mock(UserServiceToken)
    .stub((fn) => ({
      findUser: fn().mockReturnValue({ id: "u1", email: "alice@example.com" }),
    }))
    .compile();

  unit.placeOrder("u1", 42);

  expect(mocks.get(PaymentGatewayToken).charge).toHaveBeenCalledWith("u1", 42);
});
```

[Your first test bed](https://di-testing.codefastlabs.com/guides/tutorials/first-test-bed) has the class as well, and
goes through the test line by line.

## Guides

- [Supply a dependency yourself](https://di-testing.codefastlabs.com/guides/how-to/supply-a-dependency-yourself): a
  value, a list or nothing
- [Keep collaborators real](https://di-testing.codefastlabs.com/guides/how-to/keep-collaborators-real) to test a class
  together with the ones it is made of
- [Replace a binding in a test](https://di.codefastlabs.com/guides/how-to/replace-a-binding-in-a-test), when you want
  your real wiring with one thing changed

A coding agent can start from [`llms.txt`](https://di-testing.codefastlabs.com/llms.txt), which lists every guide as
Markdown.

## Versions

While the package is on `0.x`, breaking changes ship as minor versions. The default caret range stays inside the minor
you install, so none arrives unasked; read the [changelog](./CHANGELOG.md) before you move to the next.

## Behind the package

- [Decisions](./DECISIONS.md): why the package exists, and the choices that shape it
- [Contributing](../../CONTRIBUTING.md): how to set up the repository, test and propose a change

## License

[MIT](./LICENSE)
