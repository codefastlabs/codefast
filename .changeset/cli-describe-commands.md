---
"@codefast/cli": minor
---

`describeCommands()` returns every command as plain data — its name, group, description, target, flags and options, and
its config key — from the list the CLI registers. `runCli` takes `files`, `cwd` and `clock`, so a run can read in-memory
files and report a fixed elapsed time. A value option's usage names its value: `audit:docs --base <ref>`.
