---
description:
  Run the independent design-reviewer to accept a canvas design (gate 1) or a site change against its boards (gate 2)
argument-hint: "design|site <canvas link> [boards, canvas page, PR or branch]"
disable-model-invocation: true
---

Invoke the `design-reviewer` subagent (`.claude/agents/design-reviewer.md`) on **$ARGUMENTS**:

- `design`: gate 1, accept the named boards or canvas page.
- `site`: gate 2, accept the named PR or branch (default: `git diff main...HEAD`) against the boards it follows.

If the canvas link is missing, ask the user for it before you invoke the agent. Pass the agent only the gate, the link
and the scope. Do not pass your own reading, the designer's intent, or the implementer's reasons. The review is
independent only if the agent forms its own view.

Do not edit files, the canvas or `DECISIONS.md` during `/design-review`. When the agent finishes:

1. Present its **ACCEPT** / **REJECT** verdict and its findings grouped by **blocking**, **needs the owner** and
   **note**.
2. List what it verified (viewports, interactions, commands) and what it left unverified.
3. For each **needs the owner** item, ask the owner to choose: change the board, or change the code. Never record a
   deviation in `DECISIONS.md` without the owner's yes.
