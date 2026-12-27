import { languagePath, markdownPath, splitAddress } from "#paths";

describe("languagePath", () => {
  it("puts a language before the path, and leaves an English one as it is", () => {
    const paths = ["/", "/guides/first", "/guides/first#install", "/#start", "/?from=menu"];

    expect(paths.map((path) => languagePath("en", path))).toEqual(paths);
    expect(paths.map((path) => languagePath("vi", path))).toEqual([
      "/vi",
      "/vi/guides/first",
      "/vi/guides/first#install",
      "/vi#start",
      "/vi?from=menu",
    ]);
  });
});

describe("markdownPath", () => {
  it("names the home page's Markdown, and puts that of a translation under its language", () => {
    expect(["", "guides/first"].map((slug) => markdownPath(slug))).toEqual(["/index.md", "/guides/first.md"]);
    expect(["", "guides/first"].map((slug) => markdownPath(slug, "vi"))).toEqual([
      "/vi/index.md",
      "/vi/guides/first.md",
    ]);
  });
});

describe("splitAddress", () => {
  it("tells the language of an address from its path, which is the same in every language", () => {
    const split = (address: string) => splitAddress(address, ["vi"]);

    expect(split("/")).toEqual({ language: "en", path: "/" });
    expect(split("/guides/first")).toEqual({ language: "en", path: "/guides/first" });
    expect(split("/vi")).toEqual({ language: "vi", path: "/" });
    expect(split("/vi/")).toEqual({ language: "vi", path: "/" });
    expect(split("/vi/guides/first")).toEqual({ language: "vi", path: "/guides/first" });
  });

  it("takes for a language only a whole segment that names one the site ships", () => {
    expect(splitAddress("/view", ["vi"])).toEqual({ language: "en", path: "/view" });
    expect(splitAddress("/vi/guides", [])).toEqual({ language: "en", path: "/vi/guides" });
  });
});
