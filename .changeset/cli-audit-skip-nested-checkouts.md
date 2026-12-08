---
"@codefast/cli": patch
---

Audits no longer descend into nested checkouts, such as git worktrees under the repository, whose files belong to
another working tree.
