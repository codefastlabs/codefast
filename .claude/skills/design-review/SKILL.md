---
name: design-review
description:
  Run the independent design-reviewer to accept a canvas design (gate 1) or a site change against its boards (gate 2).
  Says what to check first, when the pull request opens, what the reviewer is told and what follows its verdict. Use
  before a board counts as approved, and as soon as the code of a change to a part, a page type or a home is done.
argument-hint: "design|site <canvas link> [boards, canvas page, PR or branch]"
---

# Have a design or a site change accepted

Invoke the `design-reviewer` subagent (`.claude/agents/design-reviewer.md`) on **$ARGUMENTS**:

- `design`: gate 1, accept the named boards or canvas page.
- `site`: gate 2, accept the named PR or branch (default: `git diff main...HEAD`), against its boards where it builds
  something new.

If the canvas link is missing, ask the user for it before you invoke the agent.

For `site`, the scope names the sites to open, worked out from the diff: a change under `apps/<site>` opens that site; a
change under `internal/docs-shell` or `internal/docs-content` opens every site whose pages render a changed part (when
unsure, every site in `internal/docs-shell/src/site/site-config.ts`, hub included). The implementer, in this order:

1. Runs the [site-check](../site-check/SKILL.md) skill on the pages the change touches and fixes what it finds. Tries
   the behaviour the change adds once in Chrome, and with the [other-browsers](../other-browsers/SKILL.md) skill when it
   is something that a press, a key, a touch or the clipboard does. Reads the name of each control and menu the change
   adds from the accessibility tree and compares it with the board's. The rest is the review's to measure.
2. Pushes the branch and opens the pull request, so CI runs while the reviewer reads. That is never slower than the
   other order, since a fix from the review waits for CI in both.
3. Starts the review. The pull request merges once the review accepts it, its should-fix items are settled and every
   check on its last commit is green.

For `design`, first run the [canvas-check](../canvas-check/SKILL.md) skill on every board in scope: its checks, a proof
for each decision the boards answer, and every changed control tried by hand. A board that fails goes back to its fix,
not to review.

Pass the agent only the gate, the link, the scope and, on a re-review, the issue or pull request that holds the earlier
verdict. A re-review's scope is the boards or pages with a blocking item and those its fix changed, not the whole canvas
page or site. Do not pass your own reading, the check output, the designer's intent, or the implementer's reasons. The
review is independent only if the agent forms its own view.

Run the agent in the background. While it reviews, go on with approved work that does not depend on the verdict, in a
separate worktree: the checkout under review keeps its files, its `dist/` and its servers as they are until the verdict.

Do not edit what is under review, the canvas or `DECISIONS.md` during `/design-review`. When the agent finishes:

1. Present its **ACCEPT** / **REJECT** verdict and its findings grouped by **blocking**, **should-fix**, **needs the
   owner** and **note**.
2. List what it verified (viewports, interactions, commands) and what it left unverified.
3. Resolve each **needs the owner** item from
   [The canvas designs what the sites lack](../../../internal/docs-shell/DECISIONS.md#the-canvas-designs-what-the-sites-lack)
   and the other decisions; ask the owner only when none settles it. No entry records a difference from a board.
4. Say what comes next, under
   [The design review blocks only on serious faults](../../../internal/docs-shell/DECISIONS.md#the-design-review-blocks-only-on-serious-faults):
   - **ACCEPT:** list the should-fix items in the issue or pull request. They and the owner's items are settled before
     the work is built or merged, with no further review.
   - **REJECT, first review:** fix the blocking and should-fix items, then run one re-review.
   - **REJECT, re-review:** fix what still blocks and record a proof of each fix (the canvas-check result, or the page
     opened at the width and theme that failed). Do not run a third review.
