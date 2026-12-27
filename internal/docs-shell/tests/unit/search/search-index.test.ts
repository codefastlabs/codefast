import { fold, searchIndexPath, translatedTitleKey } from "#search/search-index";

describe("searchIndexPath", () => {
  it("keeps the English index where it was and puts another language's under it", () => {
    expect(searchIndexPath("en")).toBe("/pagefind/");
    expect(searchIndexPath("vi")).toBe("/pagefind/vi/");
  });
});

describe("translatedTitleKey", () => {
  it("names the language of the title", () => {
    expect(translatedTitleKey("vi")).toBe("title_vi");
  });
});

describe("fold", () => {
  it("drops the case and the marks of a letter, whichever way the marks are written", () => {
    expect(fold("Hướng dẫn")).toBe("huong dan");
    expect(fold("Hướng dẫn".normalize("NFD"))).toBe("huong dan");
    expect(fold("Café")).toBe("cafe");
  });

  it("reads a đ as the d readers type for it", () => {
    expect(fold("Đường dẫn")).toBe("duong dan");
    expect(fold("ĐƯỜNG")).toBe(fold("đường"));
  });

  it("leaves the signs of a name alone", () => {
    expect(fold("@codefast/di-testing")).toBe("@codefast/di-testing");
  });
});
