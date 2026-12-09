import { defaultServerConditions } from "vite";
import { defineConfig } from "vitest/config";

/**
 * docs-content: build-time Node package (MDX compiler, Vite plugin); tests live under `tests/{unit,integration,e2e,types}`.
 */
export default defineConfig({
  // Tests resolve through the SSR pipeline; gate `#` on `source`
  // so tests run against `src`, not the built `dist`.
  ssr: {
    resolve: {
      conditions: ["source", ...defaultServerConditions],
    },
  },
  test: {
    coverage: {
      exclude: ["src/**/*.test.?(c|m)[jt]s?(x)", "**/*.d.ts"],
      include: ["src/**/*.ts"],
      provider: "v8",
      reporter: ["text", "html", "lcov"],
      reportsDirectory: "./coverage",
    },
    environment: "node",
    fsModuleCache: true,
    globals: true,
    include: ["tests/{unit,integration,e2e,types}/**/*.test.ts"],
    // Tests mock modules and stub the environment per file.
    isolate: true,
    passWithNoTests: true,
    pool: "threads",
  },
});
