# CLAUDE.md — `@codefast/di`

Rules for working in this package; the repo-wide ones are in the root `CLAUDE.md`.

## Where things are decided

- [`spec/`](spec/README.md) is the behavioural contract callers rely on: public API, semantics, errors.
- [`ARCHITECTURE.md`](ARCHITECTURE.md) is the internal shape and the invariants each hot path depends on — read it
  before changing anything under `src/resolution/`, and update it in the same change when a shape or invariant moves.
- [`DECISIONS.md`](DECISIONS.md) holds the charter and every settled choice; [`CONTRIBUTING.md`](CONTRIBUTING.md) the
  per-change checklist.

## Source layout

- `src/` groups by layer: a directory names a family of two or more modules, a lone module sits flat, and no file
  repeats its directory's name.
- Value imports point down the layer order declared under `audit.layers` in `codefast.config.js` →
  `pnpm cli:audit:layers`. Tests mirror the same paths (`tests/unit/resolution/…`).
- The sync and async pipelines share one engine class: `#` private fields cannot span files, and both touch the same
  private state per hop.
- `package.json#exports` is generated from `dist/`: after adding, moving or renaming a module, build, then run
  `pnpm cli:exports:generate`.

## Performance

- A hot-path refactor is not free until measured: `pnpm --filter @benchmark/di bench ab [<ids>] --base <ref>` alternates
  the two builds per round and judges each row; claim only its `faster` or `slower` verdicts, and measure cold paths
  (the `boot` rows) too.
- The method is in [`internal/bench/README.md`](../../internal/bench/README.md); results live only in the generated
  [`benchmarks/di/RESULTS.md`](../../benchmarks/di/RESULTS.md) — never in a source comment or `ARCHITECTURE.md`.

## Naming

- Display names follow `<namespace>:<Name>`; the library's own live under `di:` → `pnpm cli:audit:di-display-names`.
