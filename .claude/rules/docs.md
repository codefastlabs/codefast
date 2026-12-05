---
paths:
  - "**/*.md"
  - ".changeset/**"
---

# Writing docs

A package's docs follow its lineage: why it exists, what was decided, what it promises, how it is built, the evidence,
how to use it, what changed. Each layer derives from the one above it and never restates it.

| Zone      | Files                                                               | Written by                                              |
| --------- | ------------------------------------------------------------------- | ------------------------------------------------------- |
| Source    | `DECISIONS.md` (charter, then decisions), `spec/`, `proposals/`     | The owner; an agent drafts only when asked that session |
| Derived   | `README.md`, `ARCHITECTURE.md`, `CONTRIBUTING.md`, examples, agents | Agents may edit, in the change that alters the subject  |
| Generated | `CHANGELOG.md`, `RESULTS.md`, any list a command can produce        | A command, never by hand                                |
| Scratch   | PR description, commit body                                         | Anyone; never rendered, never cited                     |

- One fact, one home: link to it, never restate it. A finding from a session goes in the PR, not a doc.
- No history in a living doc (`used to`, `no longer`, `previously`, dated notes) — git keeps it.
- No figures outside a benchmark's `RESULTS.md`; no hand-kept counts, versions or file lists — name the command.
- A spec states behaviour and links its _why_ to a `DECISIONS.md` heading; a spec change names its decision.
- A decision is never edited once settled; a new one supersedes it. An unbuilt goal is a proposal with a status.
- Call a rule enforced only when a named command fails on it. `pnpm cli:audit:docs` checks the mechanical part, and
  `pnpm cli:audit:links` verifies every relative path and `#anchor`.
- Caps: root [CLAUDE.md](../../CLAUDE.md) 150 lines, a nested `CLAUDE.md` 40, a changeset 60 words (150 for a breaking
  change).
- Cite a section by linking its heading, never a number or a hand-written anchor.
- When code changes public behaviour, symbols or commands, grep `README.md`, `ARCHITECTURE.md`, `CLAUDE.md` and
  `.claude/` for stale names or links and update them in the same commit.
