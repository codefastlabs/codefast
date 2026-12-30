// @vitest-environment node
import path from "node:path";

import { collectDocs } from "@internal/docs-content/collect";
import { docsMarkdown } from "@internal/docs-content/vite-plugin";

import { en } from "#messages/en";
import { packageLinks } from "#node/data-tags";
import { readPackageMetadata } from "#node/package-metadata";
import { siteContent } from "#node/site-content";
import { factsOf, latestRelease, PACKAGE_SITES, releaseIntro, requirementParts } from "#site/package-facts";
import type { PackageFacts } from "#site/package-facts";
import type { PackageId, PackageRelease } from "#site/package-ids";
import { PACKAGE_IDS } from "#site/package-ids";
import { productionOrigin } from "#site/site-origin";
import type { SiteId } from "#site/site-origin";

vi.mock(import("#node/package-metadata"), { spy: true });

const repoRoot = path.resolve(import.meta.dirname, "../../../../..");

/** Reads every page of a package's site and all that the package exports, which on a loaded CI runner can pass 5 s. */
const SITE_TIMEOUT_MS = 30_000;

/** The packages as they are, but for the releases: one of March that breaks, one of January, and none for the others. */
const RELEASES: Readonly<Partial<Record<PackageId, PackageRelease>>> = {
  di: { breaking: false, date: "2026-01-09" },
  ui: { breaking: true, date: "2026-03-04" },
};
const metadata = readPackageMetadata(repoRoot, PACKAGE_IDS);
const packages: ReadonlyArray<PackageFacts> = PACKAGE_IDS.map((id) => {
  metadata[id] = { ...metadata[id], release: RELEASES[id] ?? { breaking: false } };

  return factsOf(id, metadata[id]);
});

/** A page of a site as `llms.txt` and "Copy page" give it. */
async function textOf(site: SiteId, url: string): Promise<string> {
  const { docs } = siteContent({ fromSource: true, repoRoot, site });
  const { pages } = collectDocs(docs);
  const page = pages.find((candidate) => candidate.url === url);

  if (page === undefined) {
    throw new Error(`${site} has no page ${url}`);
  }

  // The reference of a package takes seconds to read, and no page here shows a part of it.
  return docsMarkdown(page, pages, { ...docs, apiPages: undefined });
}

beforeEach(() => {
  vi.mocked(readPackageMetadata).mockReturnValue(metadata);
});

describe("the text of the hub's home", () => {
  it("lists the releases from the newest on, each with its day and whether it breaks", async () => {
    const text = await textOf("hub", "/");
    const lineOf = (id: PackageId, rest: string): string =>
      `- [${id} ${metadata[id].version}](https://github.com/codefastlabs/codefast/blob/main/packages/${id}/CHANGELOG.md) — ${rest}\n`;

    expect(text).toContain(
      `${releaseIntro(packages, en)}\n\n${lineOf("ui", "4 Mar 2026 · Breaking")}${lineOf("di", "9 Jan 2026")}`,
    );
    expect(text).toContain(lineOf("tv", en.releases.untagged));
    expect(text).toContain(`[${en.releases.latest(en.day(latestRelease(packages)?.day ?? ""))}](#releases)`);
  });

  it("leads to a page of every package from the paths it starts from", async () => {
    // A path is a heading of level 3, and the last one ends where the next section starts.
    const [, ...paths] = (await textOf("hub", "/")).split("\n### ").map((part) => part.split("\n## ", 1).join());
    const inNone = PACKAGE_IDS.filter((id) => !paths.some((path) => path.includes(`](${productionOrigin(id)}/`)));

    expect(inNone).toEqual([]);
  });

  it("leads to a package's folder on GitHub until its site is live", async () => {
    const live = vi.spyOn(PACKAGE_SITES.tv, "live", "get").mockReturnValue(false);
    const text = await textOf("hub", "/");

    live.mockRestore();
    expect(text).toContain("[@codefast/tv](https://github.com/codefastlabs/codefast/tree/main/packages/tv)");
    expect(text).toContain("[@codefast/ui](https://ui.codefastlabs.com)");
  });
});

describe("the text of the brand page", () => {
  it("lists every file, and gives the colors of the mark and of the theme and the weights of the type", async () => {
    const text = await textOf("hub", "/brand");

    expect(text).toMatch(/^- \*\*On light\*\* · \[SVG\]\(\/brand\/mark\.svg\)$/m);
    expect(text).toMatch(
      /^- \*\*Stacked, on dark\*\* · \[SVG\]\(.+\) · \[PNG\]\(\/brand\/lockup-stacked-dark\.png\)$/m,
    );
    expect(text).toMatch(/^- \*\*Never under 16px\*\* — .+ · \[SVG, on light\]\(\/brand\/mark-small\.svg\) · /m);
    expect(text).toMatch(/^- \*\*`@codefast\/di`\*\* — One package.+ · Not: Codefast DI$/m);
    expect(text).toMatch(/^- \*\*Sky 600\*\* — .+ · `#0084d1`$/m);
    expect(text).toMatch(/^- `--primary` — .+ · Light `oklch\(.+\)` · Dark `oklch\(.+\)`$/m);
    expect(text).toMatch(/^\*\*Inter Variable\*\* — Regular 400, Medium 500, Semibold 600$/m);
  });
});

describe("the text of a package's home", () => {
  it(
    "says what the package needs, which palettes it has and what else it exports",
    {
      timeout: SITE_TIMEOUT_MS,
    },
    async () => {
      const ui = packages.find(({ id }) => id === "ui");
      const text = await textOf("ui", "/");

      expect(text).toContain(`\n${requirementParts(ui, packages, en).join(" · ")}\n`);
      expect(text).toContain(`\nPalette: ${ui?.palettes.map(({ id }) => id).join(", ") ?? ""}\n`);
      expect(text).toMatch(/^- \*\*\d+ hooks\*\* — `usePagination`, .+ more\.$/m);
      expect(text).toMatch(/^- \*\*\d+ variant functions\*\* — .+`buttonVariants\(\)`.+`cn\(\)`\.$/m);
      expect(text).toContain('@import "@codefast/ui/css/themes/sky.css";');
    },
  );
});

describe("packageLinks", () => {
  function addressOf(name: string, language: "en" | "vi"): string | undefined {
    return packageLinks({ language, repoRoot }).find((link) => link.name === `@codefast/${name}`)?.url;
  }

  it("leads to a package in the reader's language where its site has it, and in English where it does not", () => {
    expect(addressOf("di", "vi")).toBe("https://di.codefastlabs.com/vi/llms.txt");
    expect(addressOf("di", "en")).toBe("https://di.codefastlabs.com/llms.txt");
    expect(addressOf("ui", "vi")).toBe("https://ui.codefastlabs.com/llms.txt");
  });
});
