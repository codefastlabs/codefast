// @vitest-environment node
import path from "node:path";

import { checkDocs } from "@internal/docs-content/check";
import { collectDocs } from "@internal/docs-content/collect";
import { docsMarkdown } from "@internal/docs-content/vite-plugin";

import { en } from "#messages/en";
import { siteContent } from "#node/site-content";
import { CONSENT_MAX_AGE_DAYS } from "#privacy/preferences";
import { EXAMPLE_ITEMS, listedItems, STORED_ITEMS } from "#privacy/privacy-facts";
import { PACKAGE_IDS } from "#site/package-ids";
import { allPackageFacts } from "#site/site-config";
import { productionOrigin } from "#site/site-origin";

const repoRoot = path.resolve(import.meta.dirname, "../../../../..");

/** Reads the API reference of the package from its source, which on a loaded CI runner can pass the 5 s default. */
const CHECK_TIMEOUT_MS = 60_000;

describe("siteContent", () => {
  it.each(["hub", ...PACKAGE_IDS] as const)(
    "gives the pages of %s all that they need to compile",
    { timeout: CHECK_TIMEOUT_MS },
    async (site) => {
      const { docs } = siteContent({ fromSource: true, repoRoot, site });

      await expect(checkDocs(docs)).resolves.toEqual([]);
    },
  );

  it("leads to the packages from the hub alone", () => {
    const packagesOf = (site: "di" | "hub") =>
      siteContent({ fromSource: true, repoRoot, site })
        .docs.languages.en.packages?.()
        .map(({ url }) => url);

    expect(packagesOf("hub")).toEqual(PACKAGE_IDS.map((id) => `${productionOrigin(id)}/llms.txt`));
    expect(packagesOf("di")).toBeUndefined();
  });

  it("names each package and its release in the Markdown of the hub home", async () => {
    const { docs } = siteContent({ fromSource: true, repoRoot, site: "hub" });
    const { pages } = collectDocs(docs);
    const home = pages.find(({ url }) => url === "/");

    if (home === undefined) {
      throw new Error("The hub has no home page");
    }

    const markdown = await docsMarkdown(home, pages, docs);

    for (const { description, id, install, version } of allPackageFacts()) {
      expect(markdown).toContain(`[@codefast/${id}](${productionOrigin(id)}) — ${description}`);
      expect(markdown).toContain(`\`${install}\``);
      expect(markdown).toContain(`[${id} ${version}](`);
    }
  });

  it("fills the privacy page from what the sites store, so a new cookie needs no edit to the page", async () => {
    const { docs } = siteContent({ fromSource: true, repoRoot, site: "hub" });
    const { pages } = collectDocs(docs);
    const page = pages.find(({ url }) => url === "/privacy");

    if (page === undefined) {
      throw new Error("The hub has no privacy page");
    }

    // One space between words, since a line of the file and a column of the table are as wide as they need to be.
    const markdown = (await docsMarkdown(page, pages, docs)).replaceAll(/\s+/g, " ").toLowerCase();
    const cookies = STORED_ITEMS.filter(({ where }) => where === "cookie").length;
    const items = listedItems(en);
    const { countWord } = en;

    expect(markdown).toContain(`${countWord(cookies)} cookies on`);
    expect(markdown).toContain(`${countWord(STORED_ITEMS.length - cookies)} keys in your browser's storage`);
    expect(markdown).toContain(`the last ${countWord(EXAMPLE_ITEMS.length)} rows are set by examples`);
    expect(markdown).toContain(`after ${CONSENT_MAX_AGE_DAYS} days you are asked again`);
    expect(markdown).toContain(`opt-in: **${en.storedItems.optInRegions.toLowerCase()}**`);
    expect(markdown.match(/\| `[\w-]+` \|/g)).toHaveLength(items.length);

    for (const { lasts, name, purpose, where } of items) {
      expect(markdown).toContain(`| \`${name}\` | ${where} | ${lasts} | ${purpose} |`.toLowerCase());
    }
  });
});
