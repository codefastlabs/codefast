---
description: Run the researcher subagent on an adoption question and leave a sourced note under docs/research/
argument-hint: <library, tool, or question>
disable-model-invocation: true
---

Invoke the `researcher` subagent (`.claude/agents/researcher.md`) on **$ARGUMENTS**. If the topic is empty, ask what to
research, then stop.

Edit nothing yourself during `/research`; `researcher` writes only its note under `docs/research/`. When it finishes:

1. Present the verdict (**Adopt**, **Don't adopt**, or **Wait**), its main reasons, and the note's path.
2. List any contradictions with `DECISIONS.md` (Charter, Non-goals, Superseded) and what it left unverified.
3. Name the decisions the verdict leaves to the owner; do not change `DECISIONS.md`, `spec/`, `proposals/`, or pins.
