---
name: commit
description:
  Commit a finished step of work (Conventional Commits) and run the full checks once, before the push. Use whenever
  asked to commit, and before the first push of a branch.
---

# Commit a step

A pull request is squashed into one commit on `main`, whose message is its title and description. The commits of a
branch are steps for whoever follows the work; sorting changes into neat groups after the fact is time that nobody sees.

## Commit

1. `git status --short` and the diff. Work out what each change does, not only which files it is in.
2. One commit for one finished step, its tests, docs and generated files with it. What has nothing to do with the issue
   goes on a branch of its own, not into a second commit here.
3. A change under `packages/*/src/` that a consumer can observe has a `.changeset/*.md`; the `release` skill says how it
   is written.
4. Stage the files by name, never with `git add -A` or `git add .`: another session may be working in the same folder.
5. `type(scope): what changes`, in English, lowercase and in the imperative. `type` is one of `feat`, `fix`, `refactor`,
   `test`, `docs`, `chore`, `perf`, `build`, `ci` and `style`; `scope` is the package or app, left out when there are
   many. `git log --oneline -20` shows the tone.

The commit hook formats and lints what is staged. Run the tests of what you changed yourself.

## Before the push

Once for a branch, and again only for what later commits touch:

```bash
pnpm build:packages
pnpm check
pnpm cli:audit
pnpm cli:exports:generate --check
```

`pnpm check` and `pnpm cli:audit` can run side by side after the build. When one fails, mend the cause and run that one
again. Push nothing while one fails.

## Report

The commits by hash and subject, and any file left out with the reason.
