# Support policy

## Node.js

Every published `@codefast/*` package declares the same Node.js floor in `engines.node`: **Node.js 24.15**. The packages
are built to work together, and an app that installs several of them runs on the highest floor any of them declares, so
a lower floor on one package would promise nothing a consumer could use. 24.15 is the first Node 24 release that every
tool the packages test with runs on (jsdom, which the component tests render in, sets it), and a floor counts only once
CI has run the full test suite on that very release.

| Line    | Role            | Status               |
| ------- | --------------- | -------------------- |
| Node 22 | Maintenance LTS | Not supported        |
| Node 24 | Maintenance LTS | Supported from 24.15 |
| Node 26 | Active LTS      | Supported            |

The floor rises for every package at once, by a `minor` of each, when code or a dependency needs a newer release or when
its line reaches [end-of-life](https://github.com/nodejs/release#release-schedule), and only ever to a release CI runs
the tests on. It is enforced mechanically rather than by convention:

- **`@types/node`** is pinned in the default catalog to the newest line that declares nothing the floor lacks (it
  publishes no 24.15 line, so that is 24.13), and an override holds every transitive `@types/node` to the same line. A
  Node API newer than the floor is then a type error. Its tilde range takes patch releases only, so the pin moves only
  when the floor does.
- **`lib` and `target`** are `ES2025` in the presets, the newest edition that both Node 24 and the
  [browser floor](#browsers) ship.
- **Node types reach only code that runs on Node.** A package that runs on Node sets `types: ["node"]` in its build
  config. Every other build loads no ambient types, so a Node global in browser or universal code fails the build.
- **Internal subpath imports** use a bare `#` prefix (`#core/token`), so a package also resolves on an older Node that
  npm, which does not enforce `engines`, installs it on — `#/`-prefixed specifiers are rejected below Node 24.14.
- **`codefast audit:engines`** (`pnpm cli:audit:engines`) holds every published package to that one floor and every
  dependency a package installs to the releases it promises.
- **CI** runs every check on the newest release (`.node-version`), and one job runs every test category of each package
  on the floor itself.
- **Deployed sites** under `apps/` pin `engines.node` to the `.node-version` line (`26.x`), which Vercel honors over the
  project setting, so a dashboard change cannot move the runtime; `codefast audit:engines` holds the pin to that line.

Development uses the latest Node for speed and tooling, and contributors need the root `engines.node`. Nothing about a
contributor's local Node version can leak into the published packages, because the floor is checked by the compiler and
by CI on that floor.

## Browsers

Code that runs in a browser supports **Chrome and Edge 136, Firefox 136, and Safari 18.4 (macOS and iOS) or later**.
That covers `@codefast/ui`, `@codefast/theme`, the client half of `@codefast/tracking`, and the universal `@codefast/tv`
and `@codefast/di`. These are the first releases that ship every ES2025 builtin: iterator helpers reached Safari in
18.4, `RegExp.escape` reached Chrome in 136, and `Intl.DurationFormat` reached Firefox in 136. As with Node, the floor
is what every current major browser ships, not what the oldest browser in use ships.

- **The DOM presets' `lib`** is `DOM`, `DOM.Iterable` and `ES2025`, so an ECMAScript builtin past the floor is a type
  error.
- **Explicit resource management stays out.** Safari ships it only from 27.3, above the floor. `ESNext.Disposable` joins
  the DOM presets once every browser on the floor ships it.
- **DOM APIs are not filtered by version.** TypeScript's `DOM` lib declares every specified API, so code that uses one
  newer than the floor detects it before use.

The floor rises with the edition. When every current major browser ships the builtins of the next ECMAScript edition,
`lib` moves to that edition and the versions above move with it.

## React

`@codefast/ui` supports **React 19.2 or later**, the first release with `useEffectEvent`, which `Sidebar` and `Command`
call. `@codefast/theme` and the React part of `@codefast/tracking` also work without `@codefast/ui`, and use nothing
newer than **React 19.0**. Each package declares its floor as its `react` peer range.

- **`@types/react` and `@types/react-dom`** are pinned in the default catalog to the line of the highest of these
  floors. A React API newer than that is then a type error, and the pin moves only when that floor does.

## TypeScript

The `@codefast/*` packages support **TypeScript 7 or later**. The floor is the compiler the repo builds and type-checks
every package with — TypeScript 7 alone emits the published `.d.ts` files — not the oldest release that happens to
accept them.

- **`@codefast/typescript-config`** declares it as its `typescript` peer range (`>=7.0.0`).
- **`@codefast/cli`** has an optional `typescript` peer from `>=7.1.0`, which only `audit:props` loads: it calls the
  compiler's API, which TypeScript 7.0 ships only as unstable.
- **The other packages** declare no `typescript` peer; this section is where they state the floor.

Explicit resource management enters the language in ES2027, so no numbered `lib` declares it yet. `@codefast/di` and
`@codefast/di-testing` name its symbols and interfaces in their declarations, so a program that uses them needs its
types. A Node program gets them from `@types/node`. A browser program adds `ESNext.Disposable` to its own `lib` only
once the browsers it targets ship explicit resource management, so no `@codefast/typescript-config` preset lists it.
Without the types, a program keeps `skipLibCheck` on, as every preset does, and calls `disposeAsync()` instead of
`await using`.

## Before 1.0

Every package is on `0.x`, where a minor version can break something. `@codefast/di` and `@codefast/ui` each go to 1.0
when everything here is true of it. No date is set. Where each point stands is in
[the issue for `di`](https://github.com/codefastlabs/codefast/issues/1824) and
[the one for `ui`](https://github.com/codefastlabs/codefast/issues/1825).

**Both packages:**

- **The API has held still.** Two minor releases in a row break nothing.
- **A real product runs on it**, outside this repository, through both of those releases.
- **What 1.0 promises is written down**, so that anyone can tell which change needs a major version. For `di` that is
  what `@codefast/di` itself exports. For `ui` it is the components, their props, the `data-slot` names and the CSS
  custom properties.

**`@codefast/di`:**

- **Decorators are settled, or left out of the promise.** The proposals for
  [decorators](https://github.com/tc39/proposal-decorators) and
  [their metadata](https://github.com/tc39/proposal-decorator-metadata) have reached Stage 3 at TC39, or 1.0 says that
  it does not cover them. The container works without them.

**`@codefast/ui`:**

- **`@codefast/tv` is on 1.0**, since types that `ui` exports come from it.
- **No component rests on a library that nobody maintains.**
- **Every component has been tried** with the keyboard and with a screen reader.

## Reporting issues

Open an issue with the environment details the bug-report template asks for — Node and package-manager versions, plus
the peers that matter for your package.
