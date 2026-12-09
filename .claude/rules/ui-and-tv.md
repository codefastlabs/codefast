---
paths:
  - "packages/ui/**"
  - "packages/tv/**"
  - "packages/theme/**"
---

# UI, Theme, and Tailwind Variants

- For `@codefast/ui`: read [packages/ui/CLAUDE.md](../../packages/ui/CLAUDE.md) and
  [packages/ui/DECISIONS.md](../../packages/ui/DECISIONS.md). Verify props and logical Tailwind directions with
  `pnpm cli:audit:props` and `pnpm cli:audit:tailwind-rtl`.
- For `@codefast/tv`: read [packages/tv/DECISIONS.md](../../packages/tv/DECISIONS.md) and
  [packages/tv/ARCHITECTURE.md](../../packages/tv/ARCHITECTURE.md) before changing class-merging or variant hot paths.
  Measure performance changes with `pnpm --filter @benchmark/tailwind-variants bench ab <ids> --base <ref>` and verify
  parity with its `bench check`.
- For `@codefast/theme`: read [packages/theme/DECISIONS.md](../../packages/theme/DECISIONS.md).
- After adding, moving or renaming a module under `src/`, run `pnpm build:packages && pnpm cli:exports:generate` (except
  `@codefast/tv`, which preserves hand-kept exports in [codefast.config.js](../../codefast.config.js)).
