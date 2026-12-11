/** Runs real child processes against the built `dist/`; `pnpm build` first. */
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

import { describe, expect, it } from "vitest";

import { REDIRECT_ARGUMENT_PREFIX } from "#ab-redirect";
import { runChildProcess } from "#spawn";

const fixtures = fileURLToPath(new URL("./fixtures", import.meta.url));
const redirectModule = new URL("../../dist/ab-redirect.js", import.meta.url);
const library = { name: "fixture", packageName: "fixture", entry: "child.ts" };
const request = { mode: "measure", only: null, seed: 1, sampling: "quick" } as const;

if (!existsSync(fileURLToPath(redirectModule))) {
  throw new Error("The child-process tests run the built dist/: run `pnpm --filter @internal/bench build` first");
}

describe("a child process", () => {
  it("checks and measures, then reports over IPC", async () => {
    const response = await runChildProcess(fixtures, { ...library, env: { EXPECTED_VALUE: "a" } }, request);
    expect(response.failures).toEqual([]);
    expect(response.implemented).toEqual(["value"]);
    expect(response.samples[0]?.opsPerSecond.length).toBeGreaterThan(0);
    expect(response.redirected).toBe(false);
  });

  it("runs the base build when the A/B redirect is loaded", async () => {
    const response = await runChildProcess(fixtures, { ...library, env: { EXPECTED_VALUE: "b" } }, request, {
      execArgv: ["--import", redirectModule.href],
      args: [`${REDIRECT_ARGUMENT_PREFIX}${JSON.stringify({ from: `${fixtures}/working`, to: `${fixtures}/base` })}`],
    });
    expect(response.failures).toEqual([]);
    expect(response.redirected).toBe(true);
  });

  it("rejects when the child dies without responding", async () => {
    await expect(runChildProcess(fixtures, { ...library, entry: "working/value.ts" }, request)).rejects.toThrow(
      "ended without a response",
    );
  });
});
