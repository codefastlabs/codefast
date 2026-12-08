# Repo-level documents

`docs/` holds documents that cut across packages or concern the infrastructure around the repo, and so belong to no
single package. A document about one package lives in that package (its `DECISIONS.md`, `spec/`, `ARCHITECTURE.md`,
`README.md`); the root documents — [`CLAUDE.md`](../CLAUDE.md), [`CONTRIBUTING.md`](../CONTRIBUTING.md),
[`TESTING.md`](../TESTING.md), [`SUPPORT.md`](../SUPPORT.md) — stay at the root.

| File                                                 | Content                                                                        |
| ---------------------------------------------------- | ------------------------------------------------------------------------------ |
| [`github-project-board.md`](github-project-board.md) | The issue board: its model, fields, rhythm, and how to change its setup        |
| [`research/`](research/README.md)                    | Sourced adoption research: one dated verdict per library, tool or API question |
| [`proposals/`](proposals/)                           | Cross-package goals not yet built, each with a status                          |
