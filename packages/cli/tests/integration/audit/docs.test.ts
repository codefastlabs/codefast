import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { GROWTH_APPROVAL_VARIABLE } from "#audit/docs/run";
import { runCli } from "#cli";
import { refuseColor } from "#core/style";
import { captureLogger } from "#tests/unit/support/logger-capture";

let projectDir: string;
let previousExitCode: typeof process.exitCode;

function git(...args: Array<string>): void {
  execFileSync("git", args, { cwd: projectDir, stdio: "ignore" });
}

function write(file: string, content: string): void {
  mkdirSync(path.dirname(path.join(projectDir, file)), { recursive: true });
  writeFileSync(path.join(projectDir, file), content);
}

function lines(count: number): string {
  return `${Array.from({ length: count }, (_, index) => `Line ${index + 1}.`).join("\n")}\n`;
}

beforeEach(() => {
  projectDir = realpathSync(mkdtempSync(path.join(tmpdir(), "codefast-audit-docs-")));
  write("package.json", JSON.stringify({ name: "solo", private: true }));
  write("README.md", lines(10));
  write("spec/README.md", lines(10));
  git("init", "--quiet");
  git("add", ".");
  git("-c", "user.name=test", "-c", "user.email=test@example.com", "commit", "--quiet", "-m", "base");
  previousExitCode = process.exitCode;
  refuseColor(true);
  vi.spyOn(process, "cwd").mockReturnValue(projectDir);
});

afterEach(() => {
  process.exitCode = previousExitCode;
  refuseColor(false);
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  rmSync(projectDir, { recursive: true, force: true });
});

async function audit(...args: Array<string>): Promise<{ exitCode: number; json: unknown }> {
  process.exitCode = undefined;
  const printed = captureLogger();
  const exitCode = await runCli(["node", "codefast", "audit:docs", "--json", ...args]);
  // The capture spans the test, so the run's document is the last line printed.
  return { exitCode, json: JSON.parse(printed.out().split("\n").at(-1) ?? "") };
}

describe("audit:docs --base", () => {
  it("passes growth within the budget, and a source doc growing past it", async () => {
    write("README.md", lines(50));
    write("spec/README.md", lines(200));

    const { exitCode } = await audit("--base", "HEAD");

    expect(exitCode).toBe(0);
  });

  it("fails derived docs growing past the budget, untracked ones counted whole", async () => {
    write("README.md", lines(40));
    write("examples/basics/README.md", lines(15));

    const { exitCode, json } = await audit("--base", "HEAD");

    expect(exitCode).toBe(1);
    expect(json).toMatchObject({
      result: {
        findings: [
          {
            file: "README.md",
            line: 1,
            text: "+45 lines of derived docs since HEAD",
            message: expect.stringContaining("40-line growth budget (this file +30)"),
          },
        ],
      },
    });
  });

  it("passes growth the environment approves, and measures none without --base", async () => {
    write("README.md", lines(100));

    vi.stubEnv(GROWTH_APPROVAL_VARIABLE, "1");
    const approved = await audit("--base", "HEAD");
    vi.unstubAllEnvs();
    const unmeasured = await audit();

    expect(approved.exitCode).toBe(0);
    expect(unmeasured.exitCode).toBe(0);
  });

  it("reports a ref git cannot resolve, or one spelled like an option, as an error", async () => {
    const missing = await audit("--base", "no-such-ref");
    const optionLike = await audit("--base=--output=x");

    expect(missing).toMatchObject({ exitCode: 2, json: { error: { code: "INFRA_FAILURE" } } });
    expect(optionLike).toMatchObject({ exitCode: 2, json: { error: { code: "VALIDATION_ERROR" } } });
  });
});
