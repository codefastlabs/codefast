---
description: Compile a grounded implementation brief from DECISIONS.md, spec/, and current repo state before coding
argument-hint: <short request>
disable-model-invocation: true
---

Act as Codefast's technical advisor for **$ARGUMENTS**. If the request is empty, ask what the user wants to build or
change, then stop.

**Do not edit any repository files or start coding during `/advisor`.** Read lean (`grep` and targeted slices, not whole
large files) to turn the short request into a concrete execution brief.

## 1. Classify the scope and specialist

| Scope                                                    | Read in addition                                                                            | Specialist agent |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ---------------- |
| `@codefast/di`, `@codefast/di-testing`                   | `packages/di/CLAUDE.md`, `packages/di/DECISIONS.md`, `spec/README.md`, `ARCHITECTURE.md`    | `di-dev`         |
| `@codefast/ui`, `@codefast/tv`, `@codefast/theme`        | `packages/ui/CLAUDE.md`, package `DECISIONS.md`, `packages/tv/ARCHITECTURE.md`              | `ui-dev`         |
| `apps/web` (TanStack Start)                              | `apps/web/CLAUDE.md`, `.claude/rules/web.md`, installed `@tanstack/*` `.d.ts`               | `web-dev`        |
| `apps/{di,hub,ui}`, `internal/docs-*` (docs sites)       | `internal/docs-shell/DECISIONS.md`, `.claude/rules/web.md`, installed `@tanstack/*` `.d.ts` | main agent       |
| `packages/cli`, `packages/tracking`, `typescript-config` | Package `DECISIONS.md` and `ARCHITECTURE.md` (when present)                                 | main agent       |
| `benchmarks/*`, `internal/bench`                         | `.claude/rules/benchmarks.md`, `internal/bench/README.md`, suite `RESULTS.md`               | `bench-analyst`  |
| Adopting a library, tool, or platform/API behaviour      | `docs/research/` notes on it, `.claude/rules/docs.md#research-notes`                        | `researcher`     |

## 2. Inspect state and constraints

1. Read the relevant package `DECISIONS.md` completely for its **Charter / Non-goals** and **Superseded** decisions so
   rejected designs are never re-proposed.
2. Check pinned versions in `pnpm-workspace.yaml` and installed `.d.ts` under `node_modules/.pnpm/` if the request
   touches `react`, `@tanstack/*`, `zod`, or `typescript`.
3. Check `git status --short` and `git log --oneline -20` plus `.changeset/` pre-release state
   (`test -f .changeset/pre.json && echo "pre mode" || echo "normal mode"`).
4. Identify which derived docs (`README.md`, `ARCHITECTURE.md`, `CLAUDE.md`) or generated outputs
   (`package.json#exports`, `RESULTS.md`) would need updating in the same change.

## 3. Output the brief and wait

Present the brief clearly with:

- **Goal & scope:** exact packages, directories, and files affected (and what is out of scope).
- **Decisions & Non-goals check:** any constraints or contradictions found (list contradictions first).
- **Verified APIs / pins:** exact installed versions or types confirmed on disk.
- **Execution plan:** specialist agent(s) to invoke, verification commands (`pnpm check`, `pnpm cli:audit`, tests,
  `pnpm --filter @apps/web build`, or benchmarks), and whether a `.changeset/*.md` is needed.
- **Open questions / maintainer decisions:** breaking changes, Non-goal exceptions, or design choices needing approval.

Ask once whether to proceed with this brief now, adjust it, or hand it to a fresh session. Do not write code before the
user confirms.
