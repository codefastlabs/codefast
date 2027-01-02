import { defineConfig } from "oxfmt";

import { ignorePatterns } from "#oxc.shared";

export default defineConfig({
  // ── Layout ─────────────────────────────────────────────────────────────────────────────────────────────────────────
  // endOfLine + insertFinalNewline live in .editorconfig (the single source —
  // oxfmt reads it), so only the non-default printWidth is set here.
  printWidth: 120,

  // ── Code organization ──────────────────────────────────────────────────────────────────────────────────────────────
  // Deterministic import order (perfectionist-compatible algorithm). The repo
  // uses Node subpath imports ("#") and "@/" aliases as internal modules.
  sortImports: {
    internalPattern: ["#", "@/", "~/"],
  },
  // Stable key order across all workspace package.json files (scripts keep
  // their hand-curated order).
  sortPackageJson: true,
  // Same algorithm as prettier-plugin-tailwindcss: the one class order the repo keeps.
  sortTailwindcss: {
    stylesheet: "apps/ui/src/styles.css",
    functions: ["cn", "cva", "cx", "tv"],
  },

  // ── Prose wrapping ─────────────────────────────────────────────────────────────────────────────────────────────────
  // Markdown and MDX only — proseWrap also governs YAML, where it would reflow a workflow's
  // folded block scalars. CHANGELOG.md is exempt: `changeset version` rewrites it in a
  // bot commit that runs no git hooks, so a prose rule there fails the release PR's gate.
  overrides: [
    {
      files: ["**/*.md", "**/*.mdx"],
      excludeFiles: ["**/CHANGELOG.md"],
      options: { proseWrap: "always" },
    },
    // Configs a docs page shows for a reader to copy: written as JSON, without the trailing commas JSONC allows, and
    // narrow enough for a code block beside text.
    {
      files: ["packages/*/docs/demos/*.jsonc"],
      options: { printWidth: 80, trailingComma: "none" },
    },
    // Shown beside the hero's text, where a longer line would scroll.
    {
      files: ["packages/di/docs/demos/checkout*.ts"],
      options: { printWidth: 80 },
    },
  ],

  // ── Ignored paths (shared with oxlint — see oxc.shared.ts) ─────────────────────────────────────────────────────────
  ignorePatterns,
});
