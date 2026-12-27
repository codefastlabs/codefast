import path from "node:path";

import react from "@vitejs/plugin-react";
import { defaultClientConditions, defaultServerConditions } from "vite";
import { defineConfig } from "vitest/config";

import { packageMetadata } from "./src/node/package-metadata";
import { PACKAGE_IDS } from "./src/site/package-ids";

/**
 * docs-shell: React + jsdom; tests live under `tests/{unit,integration,e2e,types}`.
 */
export default defineConfig({
  plugins: [
    react(),
    // The real package metadata, read from the repository's `packages/*/package.json`.
    packageMetadata({ ids: PACKAGE_IDS, repoRoot: path.resolve(import.meta.dirname, "../..") }),
    // The docs-content plugin's modules exist only in a site build; tests get empty ones to `vi.mock` over.
    {
      load: (id) =>
        id === "\0virtual:docs-content/pages"
          ? "export const demos = {}; export const manifest = { headings: {}, pages: [], tree: [] }; export const pages = {};"
          : id === "\0virtual:docs-content/translations"
            ? "export const translations = {};"
            : undefined,
      name: "docs-content-stub",
      resolveId: (id) => (id.startsWith("virtual:docs-content/") ? `\0${id}` : undefined),
    },
    // So are the docs-api plugin's; a site without an API outline serves these same empty ones.
    {
      load: (id) =>
        id.startsWith("\0virtual:docs-api/") ? "export const apiIndex = null; export const apiPages = {};" : undefined,
      name: "docs-api-stubs",
      resolveId: (id) => (id.startsWith("virtual:docs-api/") ? `\0${id}` : undefined),
    },
    // And the shell's own command reference, which a site without one serves empty too.
    {
      load: (id) =>
        id === "\0virtual:docs-shell/commands"
          ? "export const commandReference = null; export const captures = {};"
          : undefined,
      name: "docs-shell-commands-stub",
      resolveId: (id) => (id === "virtual:docs-shell/commands" ? `\0${id}` : undefined),
    },
    // And its preset reference.
    {
      load: (id) => (id === "\0virtual:docs-shell/presets" ? "export const presetReference = null;" : undefined),
      name: "docs-shell-presets-stub",
      resolveId: (id) => (id === "virtual:docs-shell/presets" ? `\0${id}` : undefined),
    },
    // And the languages of the sites: here every site is in English alone, whatever the repository holds.
    {
      load: (id) => (id === "\0virtual:docs-shell/languages" ? "export const languages = {};" : undefined),
      name: "docs-shell-languages-stub",
      resolveId: (id) => (id === "virtual:docs-shell/languages" ? `\0${id}` : undefined),
    },
  ],
  // jsdom tests resolve through the client pipeline, so `#` is gated on the
  // `source` condition here (not `ssr.resolve`) to run against `src`, not `dist`.
  // Spread Vite's defaults so `module`, `browser` and `development|production` still apply.
  resolve: {
    conditions: ["source", ...defaultClientConditions],
  },
  // Node-environment tests (the site build steps) resolve through the SSR pipeline: gate `#` on `source` there too.
  ssr: {
    resolve: {
      conditions: ["source", ...defaultServerConditions],
    },
  },
  test: {
    coverage: {
      exclude: ["src/**/*.{test,stories}.?(c|m)[jt]s?(x)", "**/*.d.ts"],
      include: ["src/**/*.{ts,tsx}"],
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      reportsDirectory: "./coverage",
    },
    environment: "jsdom",
    globals: true,
    include: ["tests/{unit,integration,e2e,types}/**/*.test.ts?(x)"],
    pool: "threads",
    setupFiles: ["./vitest.setup.ts"],
  },
});
