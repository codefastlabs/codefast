import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const PACKAGE_DIR = path.resolve(import.meta.dirname, "../..");

/** Every `import` or `export … from` statement in a module, with whether it is type-only and what it names. */
const STATEMENT = /^(import|export)\s+(type\s+)?[^;]*?\sfrom\s+"([^"]+)";/gms;

function resolveRelative(from: string, specifier: string): string {
  const base = path.resolve(path.dirname(from), specifier);
  const file = [base, `${base}.ts`, `${base}.tsx`, path.join(base, "index.ts")].find(
    (candidate) => existsSync(candidate) && statSync(candidate).isFile(),
  );

  if (file === undefined) {
    throw new Error(`${path.relative(PACKAGE_DIR, from)}: cannot resolve ${specifier}`);
  }

  return file;
}

/**
 * The `#` value imports reachable from `entry` through relative imports, which Vite bundles into the config.
 */
function valueSubpathImports(entry: string): Array<string> {
  const seen = new Set<string>();
  const found: Array<string> = [];
  const queue = [entry];

  for (let file = queue.shift(); file !== undefined; file = queue.shift()) {
    if (seen.has(file)) {
      continue;
    }

    seen.add(file);

    for (const [, , typeOnly, specifier = ""] of readFileSync(file, "utf8").matchAll(STATEMENT)) {
      if (specifier.startsWith(".")) {
        queue.push(resolveRelative(file, specifier));
      } else if (specifier.startsWith("#") && typeOnly === undefined) {
        found.push(`${path.relative(PACKAGE_DIR, file)} → ${specifier}`);
      }
    }
  }

  return found;
}

describe("vitest.config.ts", () => {
  it("loads without this package's dist/: nothing it bundles imports a value through #", () => {
    // Node runs the bundled config without the `source` condition, so a `#` value import there resolves to dist/ and
    // fails whenever dist/ is missing or being rebuilt by a dependent's build. Type imports are erased first.
    expect(valueSubpathImports(path.join(PACKAGE_DIR, "vitest.config.ts"))).toEqual([]);
  });
});
