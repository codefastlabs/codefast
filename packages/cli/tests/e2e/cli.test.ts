import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const binPath = path.join(packageRoot, "dist", "bin.js");
const packageVersion = (
  JSON.parse(
    execFileSync("node", ["-p", "JSON.stringify(require('./package.json'))"], { cwd: packageRoot, encoding: "utf8" }),
  ) as { version: string }
).version;

// Every test spawns the built binary, which a cold CI runner starts far slower than the unit-test timeout allows.
vi.setConfig({ testTimeout: 30_000 });

interface CliRun {
  status: number;
  stdout: string;
  stderr: string;
}

function runBin(args: Array<string>, cwd: string = packageRoot): CliRun {
  const result = spawnSync("node", [binPath, ...args], { cwd, encoding: "utf8" });
  return { status: result.status ?? -1, stdout: result.stdout, stderr: result.stderr };
}

// The e2e tier drives the built binary; build it once if a prior turbo/build step has not.
beforeAll(() => {
  if (!existsSync(binPath)) {
    execFileSync("pnpm", ["build"], { cwd: packageRoot, stdio: "ignore" });
  }
}, 180_000);

describe("codefast binary", () => {
  it("prints its package version for --version", () => {
    const run = runBin(["--version"]);
    expect(run.status).toBe(0);
    expect(run.stdout.trim()).toBe(packageVersion);
  });

  it("lists its commands for --help", () => {
    const run = runBin(["--help"]);
    expect(run.status).toBe(0);
    expect(run.stdout).toContain("Developer CLI for a pnpm workspace or a single TypeScript package");
    for (const command of ["audit", "audit:links", "exports:generate", "publish:prepare", "since:stamp"]) {
      expect(run.stdout).toContain(command);
    }
  });

  it("exits 2 on an unknown command", () => {
    const run = runBin(["definitely-not-a-command"]);
    expect(run.status).toBe(2);
    expect(run.stderr).toContain("unknown command");
  });

  it("lists its commands and exits 0 when run with no command", () => {
    const run = runBin([]);
    expect(run.status).toBe(0);
    expect(run.stdout).toContain("exports:generate");
  });

  it("exits 2 on an unknown option", () => {
    expect(runBin(["audit:links", "--definitely-not-an-option"]).status).toBe(2);
  });
});

describe("a full audit run", () => {
  it("runs every audit, reports each one failing, and exits 1 for findings", () => {
    const soloDir = mkdtempSync(path.join(tmpdir(), "codefast-cli-e2e-"));
    try {
      writeFileSync(path.join(soloDir, "package.json"), JSON.stringify({ name: "solo", private: true }));
      writeFileSync(path.join(soloDir, "README.md"), "# Solo\n\n[gone](./missing.md)\n");
      const run = runBin(["audit", "--json"], soloDir);
      const summary = JSON.parse(run.stdout) as {
        ok: boolean;
        result: { audits: Array<{ name: string; status: string }> };
      };
      expect(run.status).toBe(1);
      expect(summary.ok).toBe(false);
      expect(summary.result.audits).toHaveLength(12);
      expect(summary.result.audits.find((audit) => audit.name === "links")?.status).toBe("findings");
      expect(summary.result.audits.find((audit) => audit.name === "tailwind-rtl")?.status).toBe("clean");
    } finally {
      rmSync(soloDir, { recursive: true, force: true });
    }
  });

  it("delivers a --json document larger than one pipe buffer whole", () => {
    const soloDir = mkdtempSync(path.join(tmpdir(), "codefast-cli-e2e-"));
    try {
      writeFileSync(path.join(soloDir, "package.json"), JSON.stringify({ name: "solo", private: true }));
      const links = Array.from({ length: 3000 }, (_, index) => `[gone](./missing-${index}.md)`);
      writeFileSync(path.join(soloDir, "README.md"), `# Solo\n\n${links.join("\n")}\n`);
      const run = runBin(["audit:links", soloDir, "--json"], soloDir);
      expect(run.stdout.length).toBeGreaterThan(65_536);
      expect(() => JSON.parse(run.stdout) as unknown).not.toThrow();
    } finally {
      rmSync(soloDir, { recursive: true, force: true });
    }
  });
});

// A temporary workspace, never this repository: Turbo replays a green run after another package has changed, and CI runs
// `exports:generate --check` over the repository itself.
describe("a workspace of packages", () => {
  let workspaceDir: string;

  function write(relativePath: string, content: string): void {
    const filePath = path.join(workspaceDir, relativePath);
    mkdirSync(path.dirname(filePath), { recursive: true });
    writeFileSync(filePath, content);
  }

  function writeModule(packageName: string, moduleName: string): void {
    write(`packages/${packageName}/src/${moduleName}.ts`, "export const a = 1;\n");
    write(`packages/${packageName}/dist/${moduleName}.js`, "export const a = 1;\n");
    write(`packages/${packageName}/dist/${moduleName}.d.ts`, "export declare const a: number;\n");
  }

  beforeEach(() => {
    workspaceDir = mkdtempSync(path.join(tmpdir(), "codefast-cli-e2e-"));
    write("pnpm-workspace.yaml", "packages:\n  - packages/*\n");
    for (const name of ["kit", "tools"]) {
      write(`packages/${name}/package.json`, JSON.stringify({ name: `@acme/${name}`, type: "module" }));
      writeModule(name, "index");
    }
  });

  afterEach(() => {
    rmSync(workspaceDir, { recursive: true, force: true });
  });

  it("exports:generate writes every package's exports, which --check then finds current", () => {
    expect(runBin(["exports:generate"], workspaceDir).status).toBe(0);
    const run = runBin(["exports:generate", "--check", "--json"], workspaceDir);
    expect(run.status).toBe(0);
    expect(JSON.parse(run.stdout)).toMatchObject({
      ok: true,
      command: "exports:generate",
      result: {
        packages: [
          { name: "@acme/kit", status: "unchanged" },
          { name: "@acme/tools", status: "unchanged" },
        ],
      },
    });
  });

  it("exports:generate --check exits 1 for a package that gained a module, writing nothing", () => {
    runBin(["exports:generate"], workspaceDir);
    writeModule("tools", "extra");
    const manifestPath = path.join(workspaceDir, "packages/tools/package.json");
    const before = readFileSync(manifestPath, "utf8");
    const run = runBin(["exports:generate", "--check", "--json"], workspaceDir);
    expect(run.status).toBe(1);
    expect(JSON.parse(run.stdout)).toMatchObject({
      ok: false,
      result: {
        packages: [
          { name: "@acme/kit", status: "unchanged" },
          { name: "@acme/tools", status: "changed" },
        ],
      },
    });
    expect(readFileSync(manifestPath, "utf8")).toBe(before);
  });

  it("an audit of a clean source tree exits 0", () => {
    const rules = [{ module: "zod", ban: ["named:z"], message: "import Zod as a namespace" }];
    write("codefast.config.json", JSON.stringify({ audit: { imports: { rules } } }));
    const run = runBin(["audit:imports", "packages/kit/src", "--json"], workspaceDir);
    expect(run.status).toBe(0);
    expect(JSON.parse(run.stdout)).toMatchObject({ ok: true, result: { findings: [], scannedFiles: 1 } });
  });

  it("an audit exits 2 when its target does not exist, apart from the 1 its findings record", () => {
    const run = runBin(["audit:links", "packages/missing"], workspaceDir);
    expect(run.status).toBe(2);
    expect(run.stderr).toContain("[NOT_FOUND]");
  });
});

describe("single-package mode", () => {
  it("resolves a lone package.json (no ancestor pnpm-workspace.yaml) as the whole workspace", () => {
    const soloDir = mkdtempSync(path.join(tmpdir(), "codefast-cli-e2e-"));
    try {
      writeFileSync(path.join(soloDir, "package.json"), JSON.stringify({ name: "solo", version: "0.0.0" }));
      const run = runBin(["exports:generate", "--dry-run", "--json"], soloDir);
      expect(run.status).toBe(0);
      const summary = JSON.parse(run.stdout) as { ok: boolean; result: { packages: Array<{ directory: string }> } };
      expect(summary.ok).toBe(true);
      expect(summary.result.packages).toEqual([expect.objectContaining({ directory: "." })]);
    } finally {
      rmSync(soloDir, { recursive: true, force: true });
    }
  });
});
