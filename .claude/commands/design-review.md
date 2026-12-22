---
description:
  Run the independent design-reviewer to accept a canvas design (gate 1) or a site change against its boards (gate 2)
argument-hint: "design|site <canvas link> [boards, canvas page, PR or branch]"
disable-model-invocation: true
---

Invoke the `design-reviewer` subagent (`.claude/agents/design-reviewer.md`) on **$ARGUMENTS**:

- `design`: gate 1, accept the named boards or canvas page.
- `site`: gate 2, accept the named PR or branch (default: `git diff main...HEAD`), against its boards where it builds
  something new.

If the canvas link is missing, ask the user for it before you invoke the agent.

For `site`, the scope names the sites to open, worked out from the diff: a change under `apps/<site>` opens that site; a
change under `internal/docs-shell` or `internal/docs-content` opens every site whose pages render a changed part (when
unsure, every site in `internal/docs-shell/src/site-config.ts`, hub included). Gate 2 is the browser pass: before it,
the implementer only loads each changed page once, at the URL `preview_start` returns, reads the console and tries the
behaviour it changed, and stops its dev servers; it does not measure viewports or themes the review will measure again.

For `design`, first run the [canvas-check](../skills/canvas-check/SKILL.md) skill on every board in scope: its checks, a
proof for each decision the boards answer, and every changed control tried by hand. A board that fails goes back to its
fix, not to review.

Pass the agent only the gate, the link, the scope and, on a re-review, the issue that holds the earlier verdicts. A
re-review's scope is the boards changed since the last verdict and the parts they import, not the whole canvas page. Do
not pass your own reading, the check output, the designer's intent, or the implementer's reasons. The review is
independent only if the agent forms its own view.

Do not edit files, the canvas or `DECISIONS.md` during `/design-review`. When the agent finishes:

1. Present its **ACCEPT** / **REJECT** verdict and its findings grouped by **blocking**, **needs the owner** and
   **note**.
2. List what it verified (viewports, interactions, commands) and what it left unverified.
3. Resolve each **needs the owner** item from
   [The canvas designs what the sites lack](../../internal/docs-shell/DECISIONS.md#the-canvas-designs-what-the-sites-lack)
   and the other decisions; ask the owner only when none settles it. No entry records a difference from a board.
