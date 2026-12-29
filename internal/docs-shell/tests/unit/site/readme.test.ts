/**
 * The READMEs that npm and GitHub show to someone who has yet to open a site: one for each package, and one that lists
 * them all.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { generatedPaths } from "#node/site-sources";
import type { PackageId } from "#site/package-ids";
import { PACKAGE_IDS } from "#site/package-ids";
import { packageFacts } from "#site/site-config";
import { productionOrigin } from "#site/site-origin";

const ROOT = path.resolve(import.meta.dirname, "../../../../..");
const PACKAGES_DIR = path.join(ROOT, "packages");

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

  it("comes with the sponsor page that the button of the repository opens, for npm to show", () => {
    const [, account = ""] =
      /^github: (\S+)$/m.exec(readFileSync(path.join(ROOT, ".github/FUNDING.yml"), "utf8")) ?? [];
    const { funding } = JSON.parse(read(id, "package.json")) as { funding?: string };

    expect(funding).toBe(`https://github.com/sponsors/${account}`);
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

  it("shows the code of a demo, which the type check compiles", () => {
    const demos = readdirSync(path.join(PACKAGES_DIR, id, "docs/demos")).map((file) => read(id, `docs/demos/${file}`));
    const parts = [...readme.matchAll(/^```(?!bash)\w+\n(.*?)^```$/gms)].flatMap(([, code = ""]) =>
      code.trim().split(/\n{2,}/),
    );

    expect(parts).not.toEqual([]);
    expect(parts.filter((part) => !demos.some((demo) => demo.includes(part)))).toEqual([]);
  });
});

describe("the README of the repository", () => {
  const readme = readFileSync(path.join(ROOT, "README.md"), "utf8");

  it.each(PACKAGE_IDS)("leads to %s and its site, in the words of npm", (id) => {
    const row = readme.split("\n").find((line) => line.startsWith(`| [\`@codefast/${id}\`](packages/${id}) `)) ?? "";

    expect(row).toContain(`](${productionOrigin(id)})`);
    expect(wordsOf(row)).toContain(packageFacts(id).description);
  });
});
