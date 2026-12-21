import type { NavFolder } from "@internal/docs-content/manifest";
import type { ManifestPage } from "@internal/docs-content/manifest";

import { sectionGroups } from "#tags/section-index";

function page(url: string, title: string, apis?: ReadonlyArray<string>): ManifestPage {
  return {
    apis,
    demos: [],
    description: `${title} summary`,
    section: [],
    slug: url.slice(1),
    sourcePath: url.slice(1),
    title,
    url,
  };
}

const FOLDER: NavFolder = {
  children: [
    { title: "Loose", type: "page", url: "/guides/loose" },
    {
      children: [{ title: "First", type: "page", url: "/guides/tutorials/first" }],
      description: "Start here.",
      name: "tutorials",
      title: "Tutorials",
      type: "folder",
    },
    {
      children: [{ title: "Unknown", type: "page", url: "/guides/how-to/unknown" }],
      name: "how-to",
      title: "How-to guides",
      type: "folder",
    },
  ],
  name: "guides",
  title: "Guides",
  type: "folder",
  url: "/guides",
};

describe("sectionGroups", () => {
  it("lists loose pages first, then one group per subfolder from each page's front matter", () => {
    const groups = sectionGroups(FOLDER, [
      page("/guides/loose", "Loose"),
      page("/guides/tutorials/first", "First", ["token"]),
    ]);

    // The loose pages show no heading, so the group carries the section's title as its accessible name.
    expect(
      groups.map((group) =>
        group.title === undefined ? [group.id, "label", group.label] : [group.id, group.title, group.description],
      ),
    ).toEqual([
      ["guides-pages", "label", "Guides"],
      ["tutorials", "Tutorials", "Start here."],
      ["how-to", "How-to guides", undefined],
    ]);
    expect(groups[1]?.items).toEqual([
      {
        chips: ["token"],
        summary: "First summary",
        summaryText: "First summary",
        title: "First",
        url: "/guides/tutorials/first",
      },
    ]);
    // A page the manifest does not know is left out rather than shown without a summary.
    expect(groups[2]?.items).toEqual([]);
  });

  it("has no loose group when the section holds only folders", () => {
    const folder: NavFolder = { ...FOLDER, children: FOLDER.children.slice(1) };

    expect(sectionGroups(folder, []).map((group) => group.id)).toEqual(["tutorials", "how-to"]);
  });
});
