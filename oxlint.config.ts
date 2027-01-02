import { defineConfig } from "oxlint";

import { ignorePatterns } from "#oxc.shared";

const defaultReactImport = {
  name: "react",
  importNames: ["default"],
  message: 'Import React members by name: import { useState } / import type { ComponentProps } from "react".',
};

export default defineConfig({
  env: {
    builtin: true,
  },

  // ── Plugins & categories ───────────────────────────────────────────────────────────────────────────────────────────
  // Built-in plugins relevant to this monorepo: TypeScript libraries (di,
  // tv, cli), React 19 UI packages (ui, theme),
  // the TanStack Start sites (apps/*), and vitest test suites.
  plugins: ["import", "jsx-a11y", "node", "oxc", "promise", "react", "typescript", "unicorn", "vitest"],
  // Correctness only (oxlint's recommended default scope) — broader categories
  // (suspicious, pedantic) are too noisy for this codebase under denyWarnings.
  categories: {
    correctness: "error",
  },

  // ── Linter behavior ────────────────────────────────────────────────────────────────────────────────────────────────
  options: {
    // Warnings fail CI — policy lives here instead of only in CLI flags.
    denyWarnings: true,
    // Stale `oxlint-disable` / `eslint-disable` comments rot fast; flag them.
    reportUnusedDisableDirectives: "warn",
    // Type-aware rules via oxlint-tsgolint (no-floating-promises, …).
    typeAware: true,
  },

  // ── Project-wide rules (beyond category defaults) ──────────────────────────────────────────────────────────────────
  rules: {
    // React hooks contracts.
    "react/rules-of-hooks": "error",
    "react/exhaustive-deps": "warn",

    // House style: generic array syntax (Array<T>), separate `import type`.
    "typescript/array-type": ["error", { default: "generic" }],
    "typescript/consistent-type-imports": ["error", { prefer: "type-imports", fixStyle: "separate-type-imports" }],
    // Forbid inline `type` specifiers (`import { a, type B }`) — a top-level `import type` must be its own statement.
    "import/consistent-type-specifier-style": ["error", "prefer-top-level"],
    "typescript/no-explicit-any": "warn",

    // House style: React members are imported by name — never a namespace or default
    // `React` import. The implicit `React.*` UMD global is caught by `codefast audit:imports`.
    "no-restricted-imports": [
      "error",
      {
        paths: [defaultReactImport],
      },
    ],

    // Type-aware promise safety (requires `typeAware: true`).
    "typescript/no-floating-promises": "error",
    "typescript/no-misused-promises": "error",
    // An assertion the checker already agrees with asserts nothing, and hides the one that matters.
    "typescript/no-unnecessary-type-assertion": "error",
    // `void expr` is the house idiom for a deliberate read — keeping a type-test binding used, firing a
    // proxy getter, giving each benchmark closure its own body — so it is not limited to discarding a call.
    "typescript/no-meaningless-void-operator": "off",

    // Module graph hygiene.
    "import/no-cycle": "error",
    "import/no-self-import": "error",

    // Safari takes the role from a list that shows no bullets, and only the attribute gives it back.
    "jsx-a11y/no-redundant-roles": ["error", { ol: ["list"], ul: ["list"] }],

    // Always-braced control flow.
    curly: ["error", "all"],
  },

  // ── Scoped exceptions ──────────────────────────────────────────────────────────────────────────────────────────────
  overrides: [
    {
      // The home of di shows this file for its constructor, so no method reads what that takes.
      files: ["packages/di/docs/demos/checkout-service.ts"],
      rules: {
        "no-unused-private-class-members": "off",
      },
    },
    {
      // di-testing's site demos are test code its pages show, so they read as tests do.
      files: ["**/*.test.{ts,tsx,mts,cts,js,jsx,mjs,cjs}", "packages/di-testing/docs/demos/*.ts"],
      rules: {
        // Type-level tests assert via expectTypeOf/assertType from expect-type.
        "vitest/expect-expect": ["warn", { assertFunctionNames: ["expect", "expectTypeOf", "assertType"] }],
        // Inference from implementations is enough; explicit vi.fn<...>() everywhere is noisy.
        "vitest/require-mock-type-parameters": "off",
      },
    },
    {
      // UI primitives and docs components use intentional ARIA roles
      // (role="group", role="progressbar", role="status", role="list") that have
      // no semantic-equivalent HTML tag in these contexts — e.g. role="progressbar"
      // on <svg>, role="group" on layout divs, role="status" live regions. A site
      // demo passes such a role to a component, and people copy the demo as it is.
      files: ["packages/ui/src/**/*.{ts,tsx}", "packages/ui/{docs/demos,tests}/**/*.tsx"],
      rules: {
        "jsx-a11y/prefer-tag-over-role": "off",
      },
    },
    {
      // The rule asks a component for the attributes the component itself sets, as `ProgressCircle` does for a meter
      // (https://github.com/oxc-project/oxc/issues/27450).
      files: ["packages/ui/{docs/demos,tests}/**/*.tsx"],
      rules: {
        "jsx-a11y/role-has-required-aria-props": "off",
      },
    },
    {
      // A docs site renders only the pages of its `docs/` folder, which `docsSiteConfig` compiles; README, DECISIONS and
      // the other records stay on GitHub. An override replaces the rule's options, so the ban on a default React import is
      // stated again.
      files: ["apps/*/**/*.{ts,tsx}"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            paths: [defaultReactImport],
            patterns: [
              {
                group: ["*.md", "*.mdx", "*.md?*", "*.mdx?*"],
                message: "A docs site's pages come only from its docs/ folder; link any other Markdown on GitHub.",
              },
            ],
          },
        ],
      },
    },
    {
      // The router marks a link as the current page on every page under the one it opens, unless the link matches
      // exactly. `SiteLink` does, so the shell draws each of its links with it. The ban on a default React import is
      // stated again, as above.
      files: ["internal/docs-shell/src/**/*.{ts,tsx}"],
      excludeFiles: ["internal/docs-shell/src/parts/site-link.tsx"],
      rules: {
        "no-restricted-imports": [
          "error",
          {
            paths: [
              defaultReactImport,
              {
                name: "@tanstack/react-router",
                importNames: ["Link"],
                message: "Use SiteLink from #components/site-link: it is the current page only on the page it opens.",
              },
            ],
          },
        ],
      },
    },
    {
      // Hot-path preallocation: `new Array(n)` is intentional in these
      // benchmark-backed packages; `Array.from({ length: n })` is slower.
      files: ["packages/{di,tv}/src/**/*.ts"],
      rules: {
        "unicorn/no-new-array": "off",
      },
    },
  ],

  // ── Plugin settings ────────────────────────────────────────────────────────────────────────────────────────────────
  settings: {
    react: {
      version: "19.2",
    },
  },

  // ── Ignored paths (shared with oxfmt — see oxc.shared.ts) ──────────────────────────────────────────────────────────
  ignorePatterns,
});
