import { readFileSync } from "node:fs";
import path from "node:path";

const PACKAGE_DIR = path.resolve(import.meta.dirname, "../..");

const { exports } = JSON.parse(readFileSync(path.join(PACKAGE_DIR, "package.json"), "utf8")) as {
  readonly exports: Readonly<Record<string, string | { readonly source: string }>>;
};

/** The modules a site's routes take a page from, with the file of each. */
const PAGES = Object.entries(exports).flatMap(([key, entry]) =>
  key.startsWith("./components/") && typeof entry === "object" ? [[key, entry.source] as const] : [],
);

/** A runtime export, by its name; a type leaves nothing behind for a bundler to cut. */
const RUNTIME_EXPORT = /^export (?:async )?(?:class|const|function|let) (\w+)/gm;

describe("the modules a route takes a page from", () => {
  it("are found", () => {
    expect(PAGES.length).toBeGreaterThan(10);
  });

  // The router splits a page off only when the route takes nothing else from its module, so data goes in a loader module.
  it.each(PAGES)("%s exports components alone", (_key, source) => {
    const names = [...readFileSync(path.join(PACKAGE_DIR, source), "utf8").matchAll(RUNTIME_EXPORT)].map(
      ([, name]) => name,
    );

    expect(names.length).toBeGreaterThan(0);
    expect(names.filter((name) => !/^[A-Z][a-z]/.test(name ?? ""))).toEqual([]);
  });
});
