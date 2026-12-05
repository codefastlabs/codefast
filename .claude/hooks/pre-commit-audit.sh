#!/usr/bin/env bash
# PreToolUse hook (Bash): runs @codefast/cli audits and exports check before `git commit`.
# Side effects: none (read-only checks against the existing packages/cli/dist; it never rebuilds the CLI).
set -uo pipefail

input=$(cat)
cmd=$(
  HOOK_INPUT="$input" node -e '
    try {
      const data = JSON.parse(process.env.HOOK_INPUT || "{}");
      process.stdout.write(data?.tool_input?.command || "");
    } catch {}
  '
)
[[ -z "$cmd" ]] && exit 0

# Detect whether the shell command runs `git ... commit` in any segment, and whether it also stages files
# (`git add` in another segment, or `git commit -a`), so the changeset reminder sees what will be committed.
detected=$(
  HOOK_CMD="$cmd" node -e '
    const cmd = process.env.HOOK_CMD || "";
    const segments = cmd.split(/&&|\|\||[;|\n()]/);
    let commit = false;
    let stagesWorktree = false;
    for (const seg of segments) {
      const tokens = seg.trim().split(/\s+/).filter(Boolean);
      if (tokens[0] !== "git") continue;
      let i = 1;
      while (i < tokens.length && tokens[i].startsWith("-")) {
        if (tokens[i] === "-C" || tokens[i] === "-c") i++;
        i++;
      }
      if (tokens[i] === "add") stagesWorktree = true;
      if (tokens[i] === "commit") {
        commit = true;
        if (tokens.slice(i + 1).some((t) => t === "--all" || /^-[A-Za-z]*a[A-Za-z]*$/.test(t))) stagesWorktree = true;
      }
    }
    process.stdout.write(`${commit ? 1 : 0}${stagesWorktree ? 1 : 0}`);
  '
)
has_commit="${detected:0:1}"
stages_worktree="${detected:1:1}"
[[ "$has_commit" == "1" ]] || exit 0

root="${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
cli_bin="$root/packages/cli/dist/bin.js"

if [[ ! -f "$cli_bin" ]]; then
  echo "codefast CLI dist is missing ($cli_bin). Run \`pnpm build:packages\` before committing." >&2
  exit 2
fi

if ! audit_out=$(cd "$root" && node "$cli_bin" audit 2>&1); then
  echo "pre-commit-audit: \`codefast audit\` failed — fix findings before committing:" >&2
  echo "$audit_out" >&2
  exit 2
fi

if ! exports_out=$(cd "$root" && node "$cli_bin" exports:generate --check 2>&1); then
  echo "pre-commit-audit: \`codefast exports:generate --check\` failed — run \`pnpm build:packages && pnpm cli:exports:generate\`:" >&2
  echo "$exports_out" >&2
  exit 2
fi

# Non-blocking reminder when package source files are committed without a changeset. The hook runs before the
# command, so a `git add` or `git commit -a` in it has not staged anything yet: count working-tree changes too.
staged=$(git -C "$root" diff --cached --name-only 2>/dev/null || true)
if [[ "$stages_worktree" == "1" ]]; then
  staged+=$'\n'$(git -C "$root" diff --name-only 2>/dev/null || true)
  staged+=$'\n'$(git -C "$root" ls-files --others --exclude-standard 2>/dev/null || true)
fi
if grep -qE '^packages/[^/]+/src/' <<< "$staged" && ! grep -qE '^\.changeset/[^/]+\.md$' <<< "$staged"; then
  node -e '
    const msg = "Reminder: the commit touches `packages/*/src/` without a `.changeset/*.md` file. Per `.claude/skills/release/SKILL.md`, add a changeset if the change affects published behaviour or public API (internal-only refactors/tests/docs need none).";
    process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "PreToolUse", additionalContext: msg } }));
  '
fi

exit 0
