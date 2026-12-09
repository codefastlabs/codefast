<!--
Prose and tables are welcome — the headings below are a floor, not a form.
Delete any section that does not apply.
-->

## Summary

What this changes and why. Lead with the reason if it is not obvious from the diff.

## Verification

What you ran, not just what you changed.

```bash
pnpm verify
```

<!--
Changed a public API surface? Also verify a consumer's PRODUCTION build — client
import-protection and prerendering only surface there:
  pnpm build:packages && pnpm --filter @apps/web build
-->

## Performance — delete unless a hot path changed

Figures, the spread of their rounds, and the command that produced them, measured as the
[harness README](../internal/bench/README.md#how-a-figure-is-made) describes; a ratio inside its own spread is noise. If
an earlier claim in this PR turned out wrong, retract it here rather than editing it out.

```bash
pnpm --filter @benchmark/di bench ab <ids> --base main
```

## Checklist

- [ ] Changeset added (`pnpm release`) if a consumer can observe the change — `minor` for a breaking change while the
      package is on 0.x; a `major` is a deliberate 1.0 for that one package, so ask first
- [ ] Tests live under exactly one of `tests/{unit,integration,e2e,types}/**`, mirroring the `src/` path
- [ ] `pnpm cli:audit` and `pnpm cli:exports:generate --check` pass
- [ ] New or changed public API follows the [naming rules](../.claude/rules/tsdoc-and-api.md#api-naming)
