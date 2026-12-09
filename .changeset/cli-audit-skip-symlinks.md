---
"@codefast/cli": patch
---

Audits and `since:stamp` no longer follow symlinks, so skills pnpm links from `node_modules` into `.claude/skills/` are
not judged as repository files.
