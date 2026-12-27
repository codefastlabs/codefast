import { apiAnchors, apiHref } from "#data/api-anchors";

vi.mock("virtual:docs-api/index", () => ({
  apiIndex: {
    categories: [
      {
        pages: [{ description: "", exports: ["Container", "ContainerOptions"], slug: "container", title: "Container" }],
        title: "Core",
      },
      { pages: [{ description: "", exports: ["Token", "token"], slug: "tokens", title: "Tokens" }], title: "Core" },
    ],
    packageName: "@codefast/di",
    version: "1.0.0",
  },
  apiPages: {},
}));

describe("apiAnchors", () => {
  it("kebab-cases each name and numbers names that differ only in case", () => {
    expect([...apiAnchors(["ContainerOptions", "Token", "token", "DI_ERROR", "$"])]).toEqual([
      ["ContainerOptions", "container-options"],
      ["Token", "token"],
      ["token", "token-2"],
      ["DI_ERROR", "di-error"],
      ["$", "symbol"],
    ]);
  });
});

describe("apiHref", () => {
  it("points a link at the export's heading on its page, members included", () => {
    expect(apiHref("ContainerOptions")).toBe("/api/container#container-options");
    expect(apiHref("Container.resolve")).toBe("/api/container#container");
    expect(apiHref("token")).toBe("/api/tokens#token-2");
  });

  it("returns undefined for a name no page exports", () => {
    expect(apiHref("Missing")).toBeUndefined();
  });
});
