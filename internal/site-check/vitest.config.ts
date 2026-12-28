import { defineConfig } from "vitest/config";

/**
 * site-check: opens built sites in Chrome; tests live under `tests/{unit,integration,e2e}`.
 */
export default defineConfig({
  test: {
    coverage: {
      // The browser runs `in-page`, where Node's coverage does not reach.
      exclude: ["src/in-page/**", "**/*.d.ts"],
      include: ["src/**/*.ts"],
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      reportsDirectory: "./coverage",
    },
    environment: "node",
    fsModuleCache: true,
    globals: true,
    include: ["tests/{unit,integration,e2e,types}/**/*.test.ts"],
    pool: "threads",
  },
});
