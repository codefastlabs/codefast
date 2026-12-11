---
paths:
  - "packages/di/**"
  - "packages/di-testing/**"
---

# Dependency Injection (`@codefast/di`, `@codefast/di-testing`)

- Read [packages/di/CLAUDE.md](../../packages/di/CLAUDE.md) and check
  [packages/di/DECISIONS.md](../../packages/di/DECISIONS.md) (including its Charter, Non-goals, and Superseded
  decisions) and [packages/di/spec/README.md](../../packages/di/spec/README.md) before proposing API or behavioural
  changes.
- Read [packages/di/ARCHITECTURE.md](../../packages/di/ARCHITECTURE.md) before editing `src/resolution/`, and update it
  in the same change when a shape or invariant moves; follow
  [packages/di/CONTRIBUTING.md](../../packages/di/CONTRIBUTING.md).
- Keep imports flowing down the declared layers in [codefast.config.js](../../codefast.config.js) →
  `pnpm cli:audit:layers`.
- Verify type-level changes with both `pnpm --filter @codefast/di test:type` and a build check against consumers
  (`pnpm build:packages && pnpm check-types`), and measure hot-path edits with
  `pnpm --filter @benchmark/di bench ab [<ids>] --base <ref>`.
- For `@codefast/di-testing`, check [packages/di-testing/DECISIONS.md](../../packages/di-testing/DECISIONS.md).
