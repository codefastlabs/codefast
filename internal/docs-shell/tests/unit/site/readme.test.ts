/**
 * The README of each package, which npm and GitHub show to someone who has yet to open its site.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { generatedPaths } from "#node/site-sources";
import type { PackageId } from "#site/package-ids";
import { PACKAGE_IDS } from "#site/package-ids";
import { packageFacts } from "#site/site-config";
import { productionOrigin } from "#site/site-origin";

const PACKAGES_DIR = path.resolve(import.meta.dirname, "../../../../../packages");

/** The packages whose README is down to one example. The others still show code of their own. */
const WITH_ONE_EXAMPLE = ["di", "di-testing", "cli", "typescript-config"] as const satisfies ReadonlyArray<PackageId>;

function read(id: PackageId, file: string): string {
  return readFileSync(path.join(PACKAGES_DIR, id, file), "utf8");
}

/** The words of a line of Markdown, without its links and code marks. */
function wordsOf(markdown: string): string {
  return markdown
    .replaceAll(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replaceAll("`", "")
    .replaceAll(/\s+/g, " ");
}

/** Whether the site of a package has a page at `address`, or the list of its pages for agents. */
function hasPage(id: PackageId, address: string): boolean {
  const docs = path.join(PACKAGES_DIR, id, "docs");

  return (
    ["/", "/llms.txt", ...generatedPaths(docs)].includes(address) ||
    [`${address}.mdx`, `${address}/index.mdx`].some((file) => existsSync(path.join(docs, "en", file)))
  );
}

describe.each(PACKAGE_IDS)("the README of %s", (id) => {
  const readme = read(id, "README.md");
  const [opening = ""] = readme.split("\n## ");

  it("opens with what npm says of the package", () => {
    const [, sentence = ""] = opening.split("\n\n");

    expect(wordsOf(sentence)).toMatch(new RegExp(`^${RegExp.escape(packageFacts(id).description)}\\b`));
  });

  it("leads to the package's site before its first section, as npm does beside it", () => {
    const { homepage } = JSON.parse(read(id, "package.json")) as { homepage?: string };

    expect(opening).toContain(`](${productionOrigin(id)})`);
    expect(homepage).toBe(productionOrigin(id));
  });

  it("installs what the site says to install", () => {
    expect(readme).toContain(`\n${packageFacts(id).install}\n`);
  });

  it("links only to pages that the sites have", () => {
    const dead = PACKAGE_IDS.flatMap((site) =>
      [...readme.matchAll(new RegExp(`${RegExp.escape(productionOrigin(site))}([^\\s)#]*)`, "g"))]
        .map(([, address = ""]) => (address === "" ? "/" : address))
        .filter((address) => !hasPage(site, address))
        .map((address) => `${productionOrigin(site)}${address}`),
    );

    expect(dead).toEqual([]);
  });
});

describe.each(WITH_ONE_EXAMPLE)("the example in the README of %s", (id) => {
  it("is the code of a demo, which the type check compiles", () => {
    const demos = readdirSync(path.join(PACKAGES_DIR, id, "docs/demos")).map((file) => read(id, `docs/demos/${file}`));
    const parts = [...read(id, "README.md").matchAll(/^```(?!bash)\w+\n(.*?)^```$/gms)].flatMap(([, code = ""]) =>
      code.trim().split(/\n{2,}/),
    );

    expect(parts).not.toEqual([]);
    expect(parts.filter((part) => !demos.some((demo) => demo.includes(part)))).toEqual([]);
  });
});
