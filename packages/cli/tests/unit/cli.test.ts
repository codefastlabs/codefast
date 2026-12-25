import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { runCli } from "#cli";
import { paint, refuseColor } from "#core/style";

let previousExitCode: typeof process.exitCode;

beforeEach(() => {
  previousExitCode = process.exitCode;
  process.exitCode = undefined;
  // Commander writes help and usage errors straight to the process streams.
  vi.spyOn(process.stdout, "write").mockImplementation(() => true);
  vi.spyOn(process.stderr, "write").mockImplementation(() => true);
});

afterEach(() => {
  process.exitCode = previousExitCode;
  refuseColor(false);
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("runCli", () => {
  it("resolves 0 for --help, --version, and no command at all", async () => {
    expect(await runCli(["node", "codefast", "--help"])).toBe(0);
    expect(await runCli(["node", "codefast", "--version"])).toBe(0);
    expect(await runCli(["node", "codefast"])).toBe(0);
  });

  it("resolves 2 for an unknown command and an unknown option", async () => {
    expect(await runCli(["node", "codefast", "definitely-not-a-command"])).toBe(2);
    process.exitCode = undefined;
    expect(await runCli(["node", "codefast", "audit:links", "--definitely-not-an-option"])).toBe(2);
  });

  it("refuses color for the run --no-color starts", async () => {
    vi.stubEnv("FORCE_COLOR", "1");

    await runCli(["node", "codefast", "--no-color", "audit:links"], {
      cwd: "/fixture",
      files: { "/fixture/package.json": '{"name":"fixture","version":"1.0.0"}' },
    });

    expect(paint("red", "x")).toBe("x");
  });
});

describe("runCli options", () => {
  it("runs over in-memory files from the given directory, timed by the given clock", async () => {
    const written: Array<string> = [];
    vi.spyOn(process.stdout, "write").mockImplementation((chunk) => {
      written.push(String(chunk));
      return true;
    });

    const code = await runCli(["node", "codefast", "audit:links", "--json"], {
      clock: () => 0,
      cwd: "/fixture",
      files: {
        "/fixture/package.json": '{"name":"fixture","version":"1.0.0"}',
        "/fixture/README.md": "See [the guide](./guide.md).\n",
      },
    });

    expect(code).toBe(1);
    expect(JSON.parse(written.join(""))).toMatchObject({
      command: "audit:links",
      elapsedSeconds: 0,
      ok: false,
      rootDir: "/fixture",
      result: { findings: [{ file: "README.md", line: 1, text: "./guide.md" }] },
    });
  });

  it("shows a value option's placeholder in its help", async () => {
    const written: Array<string> = [];
    vi.spyOn(process.stdout, "write").mockImplementation((chunk) => {
      written.push(String(chunk));
      return true;
    });

    await runCli(["node", "codefast", "audit:docs", "--help"]);

    expect(written.join("")).toContain("--base <ref>");
  });
});
