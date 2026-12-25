import { execFileSync } from "node:child_process";
import path from "node:path";

const PACKAGE_DIR = path.resolve(import.meta.dirname, "../../..");

/** Imports the config factory under plain Node, as a site's `dev` script does, and prints every file Node resolved. */
const LOAD_CONFIG = `
  import { registerHooks } from "node:module";
  const files = new Set();
  registerHooks({
    resolve(specifier, context, nextResolve) {
      const resolved = nextResolve(specifier, context);
      files.add(resolved.url);
      return resolved;
    },
  });
  const { docsSiteConfig } = await import("@internal/docs-shell/node/vite-config");
  console.log(JSON.stringify({ files: [...files], loaded: typeof docsSiteConfig }));
`;

describe("the site config in dev", () => {
  it("loads from src/ under the source condition, with no workspace package read from dist/", () => {
    const output = execFileSync(
      process.execPath,
      ["--conditions=source", "--input-type=module", "--eval", LOAD_CONFIG],
      { cwd: PACKAGE_DIR, encoding: "utf8" },
    );
    const { files, loaded } = JSON.parse(output) as { files: Array<string>; loaded: string };
    const workspace = files.filter((file) => /\/(?:internal|packages)\/[^/]+\/(?:dist|src)\//.test(file));

    expect(loaded).toBe("function");
    expect(workspace).toContainEqual(expect.stringMatching(/\/internal\/docs-content\/src\/vite-plugin\.ts$/));
    expect(workspace.filter((file) => file.includes("/dist/"))).toEqual([]);
  });
});
