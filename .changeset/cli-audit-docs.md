---
"@codefast/cli": minor
---

New `codefast audit:docs` checks Markdown for history narration, performance figures, `§` section numbers, spec
rationale callouts, decisions without a `**Status:**`, oversized `CLAUDE.md` files and changesets. `--base <ref>` fails
when derived docs grow past `audit.docs.growthBudgetLines`. It runs in `codefast audit`; set `audit.docs: false` to opt
out.
