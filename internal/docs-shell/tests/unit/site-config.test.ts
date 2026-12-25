import { readFileSync } from "node:fs";
import path from "node:path";

import { PACKAGE_ENTRIES, allPackageFacts, installCommand, searchLabel, siteHref, tabCurrent } from "#site-config";

const REPO_ROOT = path.resolve(import.meta.dirname, "../../../..");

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
});

describe("tabCurrent", () => {
  it("marks the home tab on the home page only", () => {
    const home = { label: "Overview", url: "/" };

    expect(tabCurrent(home, "/")).toBe("page");
    expect(tabCurrent(home, "/guides")).toBeUndefined();
  });

  it("calls a tab the page only where it opens it, and current in the rest of its section", () => {
    const guides = { label: "Guides", section: "/guides", url: "/guides/how-to/first" };

    expect(tabCurrent(guides, "/guides/how-to/first")).toBe("page");
    expect(tabCurrent(guides, "/guides")).toBe("true");
    expect(tabCurrent(guides, "/guides/how-to/other")).toBe("true");
    expect(tabCurrent(guides, "/guidelines")).toBeUndefined();
  });

  it("takes a tab's own address as its section when it names none", () => {
    const brand = { label: "Brand", url: "/brand" };

    expect(tabCurrent(brand, "/brand")).toBe("page");
    expect(tabCurrent(brand, "/brand/logo")).toBe("true");
  });
});

describe("siteHref", () => {
  it("links each package's live site", () => {
    expect(siteHref("ui")).toBe("https://ui.codefastlabs.com");
    expect(siteHref("typescript-config")).toBe("https://typescript-config.codefastlabs.com");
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

describe("searchLabel", () => {
  it("names the site's own docs on a package site, components on ui and every package on the hub", () => {
    expect(searchLabel("di")).toBe("Search di docs");
    expect(searchLabel("ui")).toBe("Search components");
    expect(searchLabel("hub")).toBe("Search every package");
  });
});

describe("installCommand", () => {
  const peers = [
    { name: "@codefast/theme", optional: false, range: "*" },
    { name: "react", optional: false, range: ">=19.0.0" },
    { name: "@types/react", optional: true, range: ">=19.0.0" },
    { name: "typescript", optional: true, range: ">=7.0.0" },
  ];

  it("adds the required peers a project does not already have", () => {
    expect(installCommand("ui", { peers }, false)).toBe("pnpm add @codefast/ui @codefast/theme");
  });

  it("installs a dev dependency alone", () => {
    expect(installCommand("cli", { peers }, true)).toBe("pnpm add -D @codefast/cli");
  });
});
