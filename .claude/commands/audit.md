---
description: Run the read-only auditor subagent to check changes or a package against DECISIONS.md, spec/, and audits
argument-hint: "[scope]"
disable-model-invocation: true
---

Invoke the `auditor` subagent (`.claude/agents/auditor.md`) in read-only mode on **$ARGUMENTS** (if empty, audit the
current uncommitted changes and `git diff main...HEAD`).

Do not edit files during `/audit`. When `auditor` finishes:

1. Present its **PASS** / **FAIL** verdict and findings grouped by **blocking**, **should-fix**, and **note**.
2. List the exact verification commands it ran and anything left unverified.
3. Propose the fix order if any **blocking** or **should-fix** items remain.
