#!/usr/bin/env bash
# PostToolUse hook (Edit|Write): formats the modified file with oxfmt when eligible.
# Side effects: formats the edited file in place.
set -uo pipefail

input=$(cat)
file_path=$(
  HOOK_INPUT="$input" node -e '
    try {
      const data = JSON.parse(process.env.HOOK_INPUT || "{}");
      process.stdout.write(data?.tool_input?.file_path || "");
    } catch {}
  '
)
[[ -z "$file_path" || ! -f "$file_path" ]] && exit 0

root="${CLAUDE_PROJECT_DIR:-$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)}"
oxfmt_bin="$root/node_modules/.bin/oxfmt"
[[ -x "$oxfmt_bin" ]] || exit 0

case "$file_path" in
  "$root"/*) ;;
  *) exit 0 ;;
esac

case "$file_path" in
  */CHANGELOG.md|*/pnpm-lock.yaml|*/routeTree.gen.ts|*/node_modules/*|*/dist/*) exit 0 ;;
esac

case "$file_path" in
  *.ts|*.tsx|*.mts|*.cts|*.js|*.jsx|*.mjs|*.cjs|*.md|*.json|*.jsonc|*.css|*.yml|*.yaml)
    "$oxfmt_bin" --no-error-on-unmatched-pattern "$file_path" >/dev/null 2>&1 || true
    ;;
esac

exit 0
