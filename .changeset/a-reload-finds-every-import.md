---
"@codefast/di": patch
---

Loading a module again while its last holder is on its way out no longer finds it without what it imports.

- It happened when a module it imports called `import()` after its own setup had ended.
