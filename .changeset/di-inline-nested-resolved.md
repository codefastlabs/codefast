---
"@codefast/di": patch
---

A transient `toResolved` binding resolved as a dependency now compiles into its parent's plan instead of falling back to
the interpreted resolver, so deep `toResolved` graphs resolve as fast as class graphs. Errors, activation hooks and the
sync-only check behave as before.
