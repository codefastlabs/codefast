import { defaultServerConditions } from "vite";
import { defineConfig } from "vitest/config";

/**
 * DI testing: Node + standard decorators.
 *
 * The test beds instantiate decorated `@injectable` classes, which Vite lowers. Test taxonomy:
 *   tests/unit/**   — isolated unit tests
 *   tests/types/**  — static type-inference tests (vitest expectTypeOf)
 */
export default defineConfig({
  // Vitest 4 resolves test modules through the SSR pipeline; gate `#` on the
  // `source` condition so tests (and `@codefast/di`) run against `src`, not `dist`.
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
    globals: true,
    include: ["tests/{unit,integration,e2e,types}/**/*.test.ts"],
    pool: "threads",
  },
});
