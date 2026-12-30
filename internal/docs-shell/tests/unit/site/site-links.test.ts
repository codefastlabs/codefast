/**
 * The links from a README or a page of one site to a page of another. The site a page is on checks the links to its own
 * pages when it compiles them, and knows nothing of the pages of the others.
 */
import { existsSync, globSync, readFileSync } from "node:fs";
import path from "node:path";

import { generatedPaths, siteDocsDir } from "#node/site-sources";
import { PACKAGE_IDS } from "#site/package-ids";
import type { SiteId } from "#site/site-origin";
import { productionOrigin } from "#site/site-origin";

const ROOT = path.resolve(import.meta.dirname, "../../../../..");
const WRITTEN = globSync(["README.md", "packages/*/README.md", "{apps,packages}/*/docs/**/*.mdx"], { cwd: ROOT });

/** What a site has beside its authored pages: its index for agents, and the pages it builds from data. */
const LISTED = new Map(
  (["hub", ...PACKAGE_IDS] as const).map((site) => [site, ["/llms.txt", ...generatedPaths(siteDocsDir(ROOT, site))]]),
);

function hasPage(site: SiteId, address: string): boolean {
  const pages = path.join(siteDocsDir(ROOT, site), "en");

  return (
    LISTED.get(site)?.includes(address) === true ||
    [`${address}.mdx`, `${address}/index.mdx`].some((file) => existsSync(path.join(pages, file)))
  );
}

it("opens a page wherever a README or a page of a site links to one of the sites", () => {
  const links = WRITTEN.flatMap((file) => {
    const text = readFileSync(path.join(ROOT, file), "utf8");

    return [...LISTED.keys()].flatMap((site) =>
      [...text.matchAll(new RegExp(`${RegExp.escape(productionOrigin(site))}([^\\s"#)]*)`, "g"))].map(
        ([url, address = ""]) => ({ address, file, site, url }),
      ),
    );
  });

  expect(links.length).toBeGreaterThan(PACKAGE_IDS.length);
  expect(
    links.filter(({ address, site }) => !hasPage(site, address)).map(({ file, url }) => `${file}: ${url}`),
  ).toEqual([]);
});
