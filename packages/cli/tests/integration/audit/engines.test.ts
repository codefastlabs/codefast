import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { inspectEngines } from "#audit/engines/run";
import { nodeFilesystem } from "#core/filesystem/node";
import type { Workspace } from "#core/workspace/workspace";
import { loadWorkspace } from "#core/workspace/workspace";

let rootDir: string;

beforeEach(() => {
  rootDir = realpathSync(mkdtempSync(path.join(tmpdir(), "codefast-audit-engines-")));
  write("pnpm-workspace.yaml", "packages:\n  - packages/*\n");
  writeJson("package.json", { name: "root", private: true });
});

afterEach(() => {
  rmSync(rootDir, { recursive: true, force: true });
});

function write(relativePath: string, content: string): void {
  const filePath = path.join(rootDir, relativePath);
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, content);
}

function writeJson(relativePath: string, value: unknown): void {
  write(relativePath, JSON.stringify(value));
}

function writePackage(directory: string, manifest: Record<string, unknown>): void {
  writeJson(`packages/${directory}/package.json`, manifest);
}

// The env document pnpm writes ahead of the dependency lockfile to pin pnpm itself.
const envDocument =
  "---\nlockfileVersion: '9.0'\n\nimporters:\n\n  .:\n    packageManagerDependencies:\n      pnpm:\n        specifier: 12.14.0\n        version: 12.14.0\n\n---\n";

// A lockfile whose importers resolve `@types/node` to the given version per package directory.
function writeLockfile(typesVersions: Record<string, string>, prefix = ""): void {
  const importers = Object.entries(typesVersions)
    .map(
      ([directory, version]) =>
        `  packages/${directory}:\n    devDependencies:\n      '@types/node':\n        specifier: catalog:node24\n        version: ${version}\n`,
    )
    .join("\n");
  write("pnpm-lock.yaml", `${prefix}lockfileVersion: '9.0'\n\nimporters:\n\n${importers}`);
}

async function audit(targetPath = rootDir): Promise<ReturnType<typeof inspectEngines>> {
  return inspectEngines(nodeFilesystem, await workspaceAt(rootDir), targetPath);
}

describe("audit:engines", () => {
  it("lists every floor and passes when each holds", async () => {
    writePackage("core", { name: "@x/core", private: true, engines: { node: ">=22.12.0" } });
    writePackage("app", {
      name: "@x/app",
      engines: { node: ">=24.0.0" },
      dependencies: { "@x/core": "workspace:*" },
    });
    writeLockfile({ core: "22.12.0", app: "24.0.15" });

    expect(await audit()).toEqual({
      floors: [
        { packageName: "@x/app", directory: "packages/app", floor: "24.0.0" },
        { packageName: "@x/core", directory: "packages/core", floor: "22.12.0" },
      ],
      violations: [],
      checked: 2,
    });
  });

  it("lets a package sit below the workspace root's own floor", async () => {
    writeJson("package.json", { name: "root", private: true, engines: { node: ">=24.0.0" } });
    writePackage("lib", { name: "@x/lib", engines: { node: ">=22.12.0" } });

    expect((await audit()).violations).toEqual([]);
  });

  it("holds every published package to the highest published floor, but not a private one", async () => {
    writePackage("core", { name: "@x/core", engines: { node: ">=24.15.0" } });
    writePackage("lib", { name: "@x/lib", engines: { node: ">=24.0.0" } });
    writePackage("bench", { name: "@x/bench", private: true, engines: { node: ">=22.12.0" } });

    expect((await audit()).violations).toEqual([
      { kind: "divergent-floor", packageName: "@x/lib", floor: "24.0.0", sharedFloor: "24.15.0" },
    ]);
  });

  it("flags a published package with no floor, but not a private one", async () => {
    writePackage("lib", { name: "@x/lib" });
    writePackage("site", { name: "@x/site", private: true });

    expect((await audit()).violations).toEqual([{ kind: "missing-floor", packageName: "@x/lib" }]);
  });

  it("flags a floor not written as >=X.Y.Z", async () => {
    writePackage("lib", { name: "@x/lib", engines: { node: "^24.0.0" } });

    expect((await audit()).violations).toEqual([{ kind: "unparsable-floor", packageName: "@x/lib", range: "^24.0.0" }]);
  });

  it("reads a private package's N.x as its runtime line, held to .node-version's major and listed as no floor", async () => {
    write(".node-version", "26.8.2\n");
    writePackage("site", { name: "@x/site", private: true, engines: { node: "26.x" } });
    writePackage("old", { name: "@x/old", private: true, engines: { node: "24.x" } });
    writePackage("lib", { name: "@x/lib", engines: { node: "26.x" } });
    writeLockfile({ site: "24.13.6" });

    expect(await audit()).toEqual({
      floors: [],
      violations: [
        { kind: "unparsable-floor", packageName: "@x/lib", range: "26.x" },
        { kind: "pin-off-node-version", packageName: "@x/old", pin: "24.x", nodeVersion: "26.8.2" },
      ],
      checked: 3,
    });
  });

  it("flags a floor below a workspace dependency's, peers included", async () => {
    writePackage("core", { name: "@x/core", engines: { node: ">=24.0.0" } });
    writePackage("testing", {
      name: "@x/testing",
      private: true,
      engines: { node: ">=22.12.0" },
      peerDependencies: { "@x/core": ">=0.1.0" },
    });

    expect((await audit()).violations).toEqual([
      {
        kind: "outside-dependency-engines",
        packageName: "@x/testing",
        floor: "22.12.0",
        dependency: "@x/core",
        field: "peerDependencies",
        range: ">=24.0.0",
        uncovered: ">=22.12.0 <24.0.0",
      },
    ]);
  });

  it("holds the floor to an installed dev dependency's engines, since CI runs its tests there", async () => {
    writePackage("lib", { name: "@x/lib", engines: { node: ">=22.0.0" }, devDependencies: { vitest: "^5.0.0" } });
    writeJson("packages/lib/node_modules/vitest/package.json", {
      name: "vitest",
      engines: { node: "^22.12.0 || ^24.0.0 || >=26.0.0" },
    });

    expect((await audit()).violations).toEqual([
      {
        kind: "outside-dependency-engines",
        packageName: "@x/lib",
        floor: "22.0.0",
        dependency: "vitest",
        field: "devDependencies",
        range: "^22.12.0 || ^24.0.0 || >=26.0.0",
        uncovered: ">=22.0.0 <22.12.0",
      },
    ]);
  });

  it("flags a runtime dependency whose engines leave a gap above the floor", async () => {
    write(".node-version", "26.8.2\n");
    writePackage("lib", { name: "@x/lib", engines: { node: ">=22.18.0" }, dependencies: { "@babel/core": "^8.0.0" } });
    writeJson("packages/lib/node_modules/@babel/core/package.json", { engines: { node: "^22.18.0 || >=24.11.0" } });

    expect((await audit()).violations).toEqual([
      {
        kind: "outside-dependency-engines",
        packageName: "@x/lib",
        floor: "22.18.0",
        dependency: "@babel/core",
        field: "dependencies",
        range: "^22.18.0 || >=24.11.0",
        uncovered: ">=24.0.0 <24.11.0",
      },
    ]);
  });

  it("judges a runtime dependency on every line without a newest release to place the short-lived ones", async () => {
    writePackage("lib", { name: "@x/lib", engines: { node: ">=22.18.0" }, peerDependencies: { react: "*" } });
    writeJson("packages/lib/node_modules/react/package.json", { engines: { node: "^22.18.0 || >=24.0.0" } });

    expect((await audit()).violations).toEqual([
      {
        kind: "outside-dependency-engines",
        packageName: "@x/lib",
        floor: "22.18.0",
        dependency: "react",
        field: "peerDependencies",
        range: "^22.18.0 || >=24.0.0",
        uncovered: ">=23.0.0 <24.0.0",
      },
    ]);
  });

  it("holds a dev dependency to the floor and the newest release only, since CI tests on those", async () => {
    write(".node-version", "v26.8.2\n");
    writePackage("lib", {
      name: "@x/lib",
      engines: { node: ">=22.18.0" },
      devDependencies: { "@babel/core": "^8.0.0", vitest: "^5.0.0" },
    });
    writeJson("packages/lib/node_modules/@babel/core/package.json", { engines: { node: "^22.18.0 || >=24.11.0" } });
    writeJson("packages/lib/node_modules/vitest/package.json", { engines: { node: "^22.12.0 || ^24.0.0" } });

    expect((await audit()).violations).toEqual([
      {
        kind: "outside-dependency-engines",
        packageName: "@x/lib",
        floor: "22.18.0",
        dependency: "vitest",
        field: "devDependencies",
        range: "^22.12.0 || ^24.0.0",
        uncovered: ">=26.0.0",
      },
    ]);
  });

  it("passes a floor every dependency's engines admit, and skips a range no parser reads", async () => {
    writePackage("lib", {
      name: "@x/lib",
      engines: { node: ">=22.12.0" },
      dependencies: { "@scope/old": "^1.0.0", missing: "^1.0.0" },
      devDependencies: { vitest: "^5.0.0" },
    });
    writeJson("packages/lib/node_modules/vitest/package.json", { engines: { node: "^22.12.0 || >=24.0.0" } });
    writeJson("packages/lib/node_modules/@scope/old/package.json", { engines: { node: "node >= 0.8" } });

    expect((await audit()).violations).toEqual([]);
  });

  it("flags @types/node resolved newer than the floor, and passes an older minor", async () => {
    writePackage("lib", { name: "@x/lib", engines: { node: ">=22.12.0" } });
    writePackage("harness", { name: "@x/harness", private: true, engines: { node: ">=22.18.0" } });
    writeLockfile({ lib: "22.13.0", harness: "22.12.0" });

    expect((await audit()).violations).toEqual([
      { kind: "types-off-floor", packageName: "@x/lib", floor: "22.12.0", typesVersion: "22.13.0" },
    ]);
  });

  it("reads @types/node from the dependency lockfile behind pnpm's env document", async () => {
    writePackage("lib", { name: "@x/lib", engines: { node: ">=22.12.0" } });
    writeLockfile({ lib: "22.13.0" }, envDocument);

    expect((await audit()).violations).toEqual([
      { kind: "types-off-floor", packageName: "@x/lib", floor: "22.12.0", typesVersion: "22.13.0" },
    ]);
  });

  it("checks only the packages a narrower target reaches", async () => {
    writePackage("core", { name: "@x/core", engines: { node: ">=24.0.0" } });
    writePackage("lib", { name: "@x/lib", dependencies: { "@x/core": "workspace:*" } });
    writePackage("app", {
      name: "@x/app",
      private: true,
      engines: { node: ">=22.12.0" },
      dependencies: { "@x/core": "workspace:*" },
    });

    const result = await audit(path.join(rootDir, "packages/app/src"));

    expect(result.checked).toBe(1);
    expect(result.violations).toEqual([
      {
        kind: "outside-dependency-engines",
        packageName: "@x/app",
        floor: "22.12.0",
        dependency: "@x/core",
        field: "dependencies",
        range: ">=24.0.0",
        uncovered: ">=22.12.0 <24.0.0",
      },
    ]);
  });

  it("holds the root floor to every dependency any package installs, grouped by range", async () => {
    write(".node-version", "26.8.2\n");
    writeJson("package.json", {
      name: "root",
      private: true,
      engines: { node: ">=24.0.0" },
      devDependencies: { turbo: "^3.0.0" },
    });
    writeJson("node_modules/turbo/package.json", { engines: { node: ">=24.0.0" } });
    writePackage("ui", { name: "@x/ui", private: true, devDependencies: { jsdom: "^29.0.0" } });
    writePackage("theme", { name: "@x/theme", engines: { node: ">=22.22.2" }, devDependencies: { jsdom: "^29.0.0" } });
    writePackage("di", {
      name: "@x/di",
      private: true,
      engines: { node: ">=22.18.0" },
      devDependencies: { "@babel/core": "^8.0.0" },
    });
    for (const directory of ["ui", "theme"]) {
      writeJson(`packages/${directory}/node_modules/jsdom/package.json`, {
        engines: { node: "^22.22.2 || ^24.15.0 || >=26.0.0" },
      });
    }
    writeJson("packages/di/node_modules/@babel/core/package.json", { engines: { node: "^22.18.0 || >=24.11.0" } });

    const result = await audit();

    expect(result.floors.map((entry) => entry.packageName)).toEqual(["@x/di", "@x/theme"]);
    expect(result.violations).toEqual([
      {
        kind: "root-outside-dependency-engines",
        packageName: "root",
        floor: "24.0.0",
        dependency: "@babel/core",
        range: "^22.18.0 || >=24.11.0",
        dependents: ["@x/di"],
        uncovered: ">=24.0.0 <24.11.0",
      },
      {
        kind: "root-outside-dependency-engines",
        packageName: "root",
        floor: "24.0.0",
        dependency: "jsdom",
        range: "^22.22.2 || ^24.15.0 || >=26.0.0",
        dependents: ["@x/theme", "@x/ui"],
        uncovered: ">=24.0.0 <24.15.0",
      },
    ]);
  });

  it("judges the root floor against the root's own dependencies and workspace packages", async () => {
    writeJson("package.json", {
      name: "root",
      private: true,
      engines: { node: ">=24.0.0" },
      devDependencies: { oxlint: "^2.0.0" },
    });
    writeJson("node_modules/oxlint/package.json", { engines: { node: "^24.4.0" } });
    writePackage("core", { name: "@x/core", engines: { node: ">=24.15.0" } });
    writePackage("app", { name: "@x/app", private: true, dependencies: { "@x/core": "workspace:*" } });

    expect((await audit()).violations).toEqual([
      {
        kind: "root-outside-dependency-engines",
        packageName: "root",
        floor: "24.0.0",
        dependency: "oxlint",
        range: "^24.4.0",
        dependents: ["root"],
        uncovered: ">=24.0.0 <24.4.0 || >=25.0.0",
      },
      {
        kind: "root-outside-dependency-engines",
        packageName: "root",
        floor: "24.0.0",
        dependency: "@x/core",
        range: ">=24.15.0",
        dependents: ["@x/app"],
        uncovered: ">=24.0.0 <24.15.0",
      },
    ]);
  });

  it("leaves the root floor unjudged on short-lived lines, without one, and for a narrower target", async () => {
    write(".node-version", "26.8.2\n");
    writePackage("lib", { name: "@x/lib", private: true, devDependencies: { vitest: "^5.0.0" } });
    writeJson("packages/lib/node_modules/vitest/package.json", { engines: { node: "^24.15.0 || >=26.0.0" } });

    expect((await audit()).violations).toEqual([]);

    writeJson("package.json", { name: "root", private: true, engines: { node: ">=24.15.0" } });
    expect((await audit()).violations).toEqual([]);

    writeJson("package.json", { name: "root", private: true, engines: { node: ">=24.0.0" } });
    expect((await audit(path.join(rootDir, "packages/lib"))).violations).toEqual([]);
    expect((await audit()).violations).toHaveLength(1);
  });

  it("refuses a workspace whose manifest does not parse, naming the file", async () => {
    write("packages/lib/package.json", "{ not json");

    const workspace = await loadWorkspace(nodeFilesystem, rootDir);

    expect(!workspace.ok && workspace.error).toMatchObject({ code: "INFRA_FAILURE" });
    expect(!workspace.ok && workspace.error.message).toContain(path.join("packages", "lib", "package.json"));
  });
});

async function workspaceAt(directory: string): Promise<Workspace> {
  const workspace = await loadWorkspace(nodeFilesystem, directory);
  if (!workspace.ok) {
    throw new Error(workspace.error.message);
  }
  return workspace.value;
}
