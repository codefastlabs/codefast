import { readFileSync } from "node:fs";
import path from "node:path";

import { en } from "#messages/en";
import { peerFloor } from "#site/package-facts";
import type { PackageId } from "#site/package-ids";
import { PACKAGE_IDS } from "#site/package-ids";
import {
  PACKAGE_ENTRIES,
  SITES,
  allPackageFacts,
  packageSite,
  searchLabel,
  siteHref,
  sitePageUrl,
  tabCurrent,
  translatedUrl,
} from "#site/site-config";

vi.mock("virtual:docs-shell/languages", () => ({ languages: { di: ["vi"], hub: ["vi"] } }));

const REPO_ROOT = path.resolve(import.meta.dirname, "../../../../..");

function packageJson(id: string): { description: string; version: string } {
  return JSON.parse(readFileSync(path.join(REPO_ROOT, "packages", id, "package.json"), "utf8")) as {
    description: string;
    version: string;
  };
}

describe("allPackageFacts", () => {
  it("marks as running in a browser exactly the packages SUPPORT.md puts under the browser floor", () => {
    const support = readFileSync(path.join(REPO_ROOT, "SUPPORT.md"), "utf8");
    const covered = /^That covers (.+?)\. These/ms.exec(support)?.[1] ?? "";
    const named = [...covered.matchAll(/`@codefast\/([a-z-]+)`/g)].map((match) => match[1]);

    expect(
      allPackageFacts()
        .filter((facts) => facts.runsInBrowser)
        .map((facts) => facts.id)
        .toSorted((a, b) => a.localeCompare(b)),
    ).toEqual(named.toSorted((a = "", b = "") => a.localeCompare(b)));
  });

  it("puts the TypeScript floor of the packages where SUPPORT.md states it", () => {
    const support = readFileSync(path.join(REPO_ROOT, "SUPPORT.md"), "utf8");

    expect(peerFloor(allPackageFacts(), "typescript")).toBe(
      /support \*\*TypeScript (\S+) or later\*\*/.exec(support)?.[1],
    );
  });
});

describe("tabCurrent", () => {
  it("marks the home tab on the home page only", () => {
    const home = { id: "overview", url: "/" } as const;

    expect(tabCurrent(home, "/")).toBe("page");
    expect(tabCurrent(home, "/guides")).toBeUndefined();
  });

  it("calls a tab the page only where it opens it, and current in the rest of its section", () => {
    const guides = { id: "guides", url: "/guides" } as const;

    expect(tabCurrent(guides, "/guides")).toBe("page");
    expect(tabCurrent(guides, "/guides/how-to/first")).toBe("true");
    expect(tabCurrent(guides, "/guidelines")).toBeUndefined();
  });
});

describe("packageSite", () => {
  // Read from each package's folder, so a renamed file or folder would take its tab or its link away unseen.
  const PARTS: Readonly<Record<PackageId, { readonly records: string; readonly tabs: string }>> = {
    cli: { records: "README.md DECISIONS.md ARCHITECTURE.md CHANGELOG.md", tabs: "guides commands api" },
    di: { records: "README.md DECISIONS.md ARCHITECTURE.md spec/ CHANGELOG.md", tabs: "guides examples api" },
    "di-testing": { records: "README.md DECISIONS.md CHANGELOG.md", tabs: "guides api" },
    theme: { records: "README.md DECISIONS.md CHANGELOG.md", tabs: "guides api" },
    tracking: { records: "README.md DECISIONS.md ARCHITECTURE.md spec/ CHANGELOG.md", tabs: "guides api" },
    tv: { records: "README.md DECISIONS.md ARCHITECTURE.md CHANGELOG.md", tabs: "guides api" },
    "typescript-config": { records: "README.md DECISIONS.md CHANGELOG.md", tabs: "guides presets" },
    ui: { records: "README.md DECISIONS.md CHANGELOG.md", tabs: "guides components api" },
  };

  it.each(PACKAGE_IDS)("gives %s the tabs and the records of its folder", (id) => {
    const { records, tabs } = PARTS[id];

    expect(packageSite(id)).toEqual({
      contentPath: `packages/${id}/docs`,
      githubFiles: records.split(" ").map((name) => `packages/${id}/${name}`),
      id,
      ref: "main",
      tabs: [{ id: "overview", url: "/" }, ...tabs.split(" ").map((section) => ({ id: section, url: `/${section}` }))],
      version: packageJson(id).version,
    });
  });

  it("points at the commit a deploy is built from", () => {
    vi.stubEnv("VITE_RELEASE_REF", "3ce52507d");
    onTestFinished(() => {
      vi.unstubAllEnvs();
    });

    expect(packageSite("ui").ref).toBe("3ce52507d");
  });
});

describe("siteHref", () => {
  it("links each package's live site", () => {
    expect(siteHref("ui", "en")).toBe("https://ui.codefastlabs.com");
    expect(siteHref("typescript-config", "en")).toBe("https://typescript-config.codefastlabs.com");
  });

  it("opens a site in the reader's language where the site has it, and in English where it does not", () => {
    expect(siteHref("di", "vi")).toBe("https://di.codefastlabs.com/vi");
    expect(siteHref("hub", "vi")).toBe("https://codefastlabs.com/vi");
    expect(siteHref("ui", "vi")).toBe("https://ui.codefastlabs.com");
    expect(siteHref("di", "en")).toBe("https://di.codefastlabs.com");
  });
});

describe("sitePageUrl", () => {
  it("names a page of another site in the reader's language where that site has it", () => {
    expect(sitePageUrl("hub", "/privacy", "vi")).toBe("https://codefastlabs.com/vi/privacy");
    expect(sitePageUrl("hub", "/privacy", "en")).toBe("https://codefastlabs.com/privacy");
    expect(sitePageUrl("ui", "/guides", "vi")).toBe("https://ui.codefastlabs.com/guides");
  });
});

describe("translatedUrl", () => {
  it("opens the page an address names in the reader's language where that site has it", () => {
    expect(translatedUrl("https://di.codefastlabs.com/guides", "vi")).toBe("https://di.codefastlabs.com/vi/guides");
    expect(translatedUrl("https://di.codefastlabs.com/guides", "en")).toBe("https://di.codefastlabs.com/guides");
    expect(translatedUrl("https://ui.codefastlabs.com/guides", "vi")).toBe("https://ui.codefastlabs.com/guides");
    expect(translatedUrl("https://codefastlabs.com", "vi")).toBe("https://codefastlabs.com/vi");
  });

  it("tells di from di-testing, and refuses an address that is on none of the sites", () => {
    expect(translatedUrl("https://di-testing.codefastlabs.com/guides", "vi")).toBe(
      "https://di-testing.codefastlabs.com/guides",
    );
    expect(() => translatedUrl("https://react.dev/learn", "en")).toThrow('"https://react.dev/learn" is on none of');
  });
});

describe("PACKAGE_ENTRIES", () => {
  it("lists every package by short name with its monogram, in the switcher's order", () => {
    expect(PACKAGE_ENTRIES.map((entry) => [entry.name, entry.monogram])).toEqual([
      ["ui", "ui"],
      ["tv", "tv"],
      ["theme", "th"],
      ["di", "di"],
      ["di-testing", "dt"],
      ["tracking", "tr"],
      ["cli", ">_"],
      ["typescript-config", "ts"],
    ]);
  });

  it("takes each description and version verbatim from the package's own package.json", () => {
    for (const entry of PACKAGE_ENTRIES) {
      const json = packageJson(entry.name);

      expect(entry.description).toBe(json.description);
      expect(entry.version).toBe(json.version);
    }
  });
});

describe("SITES", () => {
  // The deploy workflow has a list of its own, and a site it leaves out never deploys, with no error anywhere.
  it("calls live exactly the sites the deploy workflow lists, each at the same address", () => {
    const { sites } = JSON.parse(readFileSync(path.join(REPO_ROOT, ".github/sites.json"), "utf8")) as {
      readonly sites: Readonly<Record<string, { readonly url: string }>>;
    };
    const live = SITES.filter((site) => site.live);

    expect(Object.fromEntries(live.map(({ id, url }) => [id, url]))).toEqual(
      Object.fromEntries(Object.entries(sites).map(([id, { url }]) => [id, url])),
    );
  });
});

describe("searchLabel", () => {
  it("names the site's own docs on a package site, components on ui and every package on the hub", () => {
    expect(searchLabel("di", en)).toBe("Search di docs");
    expect(searchLabel("ui", en)).toBe("Search components");
    expect(searchLabel("hub", en)).toBe("Search every package");
  });
});
