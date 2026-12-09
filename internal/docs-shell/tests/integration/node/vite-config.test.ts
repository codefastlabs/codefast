// @vitest-environment node
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const packageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const repoRoot = path.resolve(packageDir, "../..");

// The apps' scripts load the config this way: Node itself, the `source` condition, no bundler in between.
const PROBE = `
const { docsSiteConfig } = await import("@internal/docs-shell/node/vite-config");
const config = docsSiteConfig({ command: "serve", docsDir: process.argv[1], repoRoot: process.argv[2] });
const names = config.plugins.flat(Infinity).flatMap((plugin) => (plugin && plugin.name ? [plugin.name] : []));
console.log(JSON.stringify({ names, url: import.meta.resolve("@internal/docs-shell/node/vite-config") }));
`;

describe("docsSiteConfig", () => {
  it("loads under plain Node from source, with the plugins the shell's virtual modules need", () => {
    const result = spawnSync(
      process.execPath,
      [
        "--conditions=source",
        "--input-type=module",
        "--eval",
        PROBE,
        path.join(repoRoot, "packages/di/docs"),
        repoRoot,
      ],
      { cwd: packageDir, encoding: "utf8" },
    );

    expect(result.stderr).not.toMatch(/Error/);
    expect(result.status).toBe(0);

    const { names, url } = JSON.parse(result.stdout) as { names: Array<string>; url: string };

    expect(url).toBe(`file://${path.join(packageDir, "src/node/vite-config.ts")}`);
    expect(names).toEqual(expect.arrayContaining(["docs-api", "docs-content:manifest", "docs-shell-package-metadata"]));
  });
});
