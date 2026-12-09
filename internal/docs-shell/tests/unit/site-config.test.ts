import { isTabCurrent, siteHref } from "#site-config";

describe("isTabCurrent", () => {
  it("matches the home tab on the home page only", () => {
    const home = { label: "Overview", url: "/" };

    expect(isTabCurrent(home, "/")).toBe(true);
    expect(isTabCurrent(home, "/guides")).toBe(false);
  });

  it("matches a section and everything under it, not a sibling that shares its prefix", () => {
    const guides = { label: "Guides", section: "/guides", url: "/guides/how-to/first" };

    expect(isTabCurrent(guides, "/guides")).toBe(true);
    expect(isTabCurrent(guides, "/guides/how-to/other")).toBe(true);
    expect(isTabCurrent(guides, "/guidelines")).toBe(false);
  });
});

describe("siteHref", () => {
  it("links a live site and sends a planned one to its package on GitHub", () => {
    expect(siteHref("ui")).toBe("https://ui.codefastlabs.com");
    expect(siteHref("tv")).toBe("https://github.com/codefastlabs/codefast/tree/main/packages/tv");
  });
});
