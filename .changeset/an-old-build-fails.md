---
"@codefast/cli": minor
---

`exports:generate` fails when `dist/` has a module without a file in `src/`, and no longer writes a `source` condition
that leads nowhere.

- **Breaking:** a package whose `dist/` keeps modules of an older build now fails. Delete `dist/` and build again. Where
  the files of `dist/` do not match those of `src/`, set `source` to `false` for the package.
