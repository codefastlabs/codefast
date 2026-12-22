import path from "node:path";

import { describe, expect, it } from "vitest";

import { createMemoryFilesystem } from "#core/filesystem/memory";

const root = path.resolve("/repo");
const at = (relativePath: string): string => path.join(root, relativePath);

function project(): ReturnType<typeof createMemoryFilesystem> {
  return createMemoryFilesystem({
    [at("package.json")]: "{}",
    [at("src/index.ts")]: "index",
    [at("src/core/a.ts")]: "a",
  });
}

describe("createMemoryFilesystem", () => {
  it("reads a file, and a path that is missing fails with ENOENT", async () => {
    const { fs } = project();

    expect(fs.readFileSync(at("src/index.ts"), "utf8")).toBe("index");
    await expect(fs.readFile(at("src/index.ts"), "utf8")).resolves.toBe("index");
    expect(() => fs.readFileSync(at("missing.ts"), "utf8")).toThrow(expect.objectContaining({ code: "ENOENT" }));
    expect(() => fs.statSync(at("missing.ts"))).toThrow(expect.objectContaining({ code: "ENOENT" }));
    await expect(fs.unlink(at("missing.ts"))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("holds a directory while a file sits below it", async () => {
    const { fs } = project();

    expect(fs.existsSync(at("src/core"))).toBe(true);
    expect(fs.statSync(at("src/core")).isDirectory()).toBe(true);
    expect(fs.statSync(at("src/index.ts")).isFile()).toBe(true);
    // A name that only starts like a directory is not one.
    expect(fs.existsSync(at("sr"))).toBe(false);

    await fs.unlink(at("src/core/a.ts"));

    expect(fs.existsSync(at("src/core"))).toBe(false);
  });

  it("lists a directory's own entries, and everything below it when recursive", async () => {
    const { fs } = project();
    const describeEntries = async (recursive: boolean): Promise<Array<string>> =>
      (await fs.readdirEntries(root, { recursive }))
        .map((entry) => {
          const relativePath = path.relative(root, path.join(entry.parentPath, entry.name));
          return `${entry.isDirectory() ? "dir" : "file"} ${relativePath.split(path.sep).join("/")}`;
        })
        .toSorted();

    expect(fs.readdirSync(root).toSorted()).toEqual(["package.json", "src"]);
    expect(await describeEntries(false)).toEqual(["dir src", "file package.json"]);
    expect(await describeEntries(true)).toEqual([
      "dir src",
      "dir src/core",
      "file package.json",
      "file src/core/a.ts",
      "file src/index.ts",
    ]);
  });

  it("matches a glob against paths relative to its cwd", () => {
    const { fs } = project();

    expect(fs.globSync("**/*.ts", { cwd: at("src") }).toSorted()).toEqual(["core/a.ts", "index.ts"]);
    expect(fs.globSync("*.ts", { cwd: at("src") })).toEqual(["index.ts"]);
  });

  it("keeps writes and renames in memory", async () => {
    const { fs, read } = project();

    fs.writeFileSync(at("new.ts"), "sync", "utf8");
    await fs.writeFile(at("src/index.ts"), "changed", "utf8");
    await fs.rename(at("new.ts"), at("src/new.ts"));

    expect(read(at("src/index.ts"))).toBe("changed");
    expect(read(at("src/new.ts"))).toBe("sync");
    expect(read(at("new.ts"))).toBeUndefined();
  });
});
