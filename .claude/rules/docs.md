---
paths:
  - "**/*.md"
  - "**/*.mdx"
  - ".changeset/**"
---

# Writing docs

A package's docs follow its lineage: why it exists, what was decided, what it promises, how it is built, the evidence,
how to use it, what changed. Each layer derives from the one above it and never restates it.

| Zone      | Files                                                               | Written by                                              |
| --------- | ------------------------------------------------------------------- | ------------------------------------------------------- |
| Source    | `DECISIONS.md` (charter, then decisions), `spec/`, `proposals/`     | Anyone, in the change that alters it; the owner reviews |
| Derived   | `README.md`, `ARCHITECTURE.md`, `CONTRIBUTING.md`, examples, agents | Agents may edit, in the change that alters the subject  |
| Site      | `packages/<pkg>/docs/<language>/` — home, tutorials, how-to, why    | Agents may edit, in the change that alters the subject  |
| Generated | `CHANGELOG.md`, any list a command can produce                      | A command, never by hand                                |
| Research  | `docs/research/*.md`                                                | The `researcher` agent; the owner acts on the verdict   |
| Scratch   | PR description, commit body                                         | Anyone; never rendered, never cited                     |

- The docs sites take authored pages only from `packages/<pkg>/docs/`, and generated data (API reference, captured
  output) only through the generator that owns it; they show no benchmark results. `README.md`, `CHANGELOG.md`,
  `DECISIONS.md`, `ARCHITECTURE.md` and `spec/` stay on GitHub, and a site or `docs/` page links to them there, never
  copies them.
- A package's `README.md` is what a reader sees before its site: what the package is, the site, what it gives, how to
  install it, one example, the guides by task, its versions and records. A fact goes on a page of the site, and the
  README links to it ([decision](../../internal/docs-shell/DECISIONS.md#a-readme-leads-to-its-site)).
- One fact, one home: link to it, never restate it. A finding from a session goes in the PR, not a doc — unless it
  answers an adoption question, which is a [research note](#research-notes).
- No history in a living doc (`used to`, `no longer`, `previously`, dated notes) — git keeps it.
- No performance figures in any doc — name the benchmark that measures it; no hand-kept counts, versions or file lists —
  name the command.
- A spec states behaviour and links its _why_ to a `DECISIONS.md` heading; a spec change names its decision.
- A decision is never edited once settled; a new one supersedes it. An unbuilt goal is a proposal with a status; its
  plan and progress live in a GitHub issue with a sub-issue per step, which the proposal links, never in a file.
- Call a rule enforced only when a named command fails on it. `pnpm cli:audit:docs` checks the mechanical part, and
  `pnpm cli:audit:links` verifies every relative path and `#anchor`.
- Caps: root [CLAUDE.md](../../CLAUDE.md) 150 lines, a nested `CLAUDE.md` 40, a changeset 60 words (150 for a breaking
  change).
- Cite a section by linking its heading, never a number or a hand-written anchor.
- When code changes public behaviour, symbols or commands, grep `README.md`, `ARCHITECTURE.md`, `CLAUDE.md` and
  `.claude/` for stale names or links and update them in the same commit.

## Research notes

A research note answers one "should we adopt X?" question — a library, a tool, a platform or API behaviour — so the
answer outlives the session. It recommends; a decision it prompts is recorded in `DECISIONS.md`.

- Before the first H2, a `**Status:** Adopt | Don't adopt | Wait (reviewed YYYY-MM-DD)` line and the reasons in a few
  bullets. Write the date as `reviewed`: `as of`, `on` or `updated` before it fails `pnpm cli:audit:docs`.
- Tag every claim with where it comes from: `[docs]`, `[source]` (code read), `[measured]` (a command you name) or
  `[inference]`.
- A `## Sources` section lists each URL or path read with the version, tag or commit it was read at.
- A `## Revisit when` section names the release, issue or condition that would change the verdict.
- When the verdict or a finding changes, rewrite the Status and body in place and update the date; never append a
  correction — git keeps what was.
- Its versions and figures are the evidence behind the dated verdict, so the no-figures rule gives way here; keep a
  figure past the audit with `<!-- codefast-allow-docs: <source> -->`.
