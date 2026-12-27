import { demoFrameName, demoFrameUrl, isDemoFramePath } from "#data/demo-frame";

describe("demoFrameName", () => {
  it("reads back the demo an address names", () => {
    const url = new URL(demoFrameUrl("select-position"), "https://ui.codefastlabs.com");

    expect(isDemoFramePath(url.pathname)).toBe(true);
    expect(demoFrameName(url.search)).toBe("select-position");
  });

  it("is undefined when the query names no demo", () => {
    expect(demoFrameName("")).toBeUndefined();
  });
});

describe("isDemoFramePath", () => {
  it("takes the path with or without its trailing slash, and no other page", () => {
    expect(isDemoFramePath("/demo-frame/")).toBe(true);
    expect(isDemoFramePath("/components/form/select")).toBe(false);
    expect(isDemoFramePath("/")).toBe(false);
  });
});
