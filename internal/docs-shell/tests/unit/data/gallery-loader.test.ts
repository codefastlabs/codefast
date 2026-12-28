import { isNotFound } from "@tanstack/react-router";

import { galleryModel, loadGallery, loadGalleryCategory, matchesEntry } from "#data/gallery-loader";

const { CATEGORIES, loaded, page } = vi.hoisted(() => {
  const page = (title: string, description = `${title}.`, exports: Array<string> = [title]) => ({
    description,
    exports,
    leading: exports,
    slug: title.toLowerCase(),
    title,
  });

  const CATEGORIES = [
    {
      pages: ["Select", "Button", "Input", "Checkbox", "Field", "Switch", "Slider"].map((title) => page(title)),
      title: "Form",
    },
    { pages: [page("Dialog", "A modal window.", ["Dialog", "DialogContent"])], title: "Overlay" },
    { pages: [page("Hooks")], title: "Building blocks" },
  ];

  return { CATEGORIES, loaded: [] as Array<string>, page };
});

vi.mock("virtual:docs-api/index", () => ({
  apiIndex: { categories: CATEGORIES, packageName: "@codefast/ui", version: "1.0.0" },
  apiPages: {},
}));

// Every load is recorded: the cache behind `demoModule` would start one once and answer the next call itself.
vi.mock("#data/page-loader", () => ({
  demoModule: (name: string) => ({
    load: () => {
      loaded.push(name);

      return Promise.resolve();
    },
  }),
}));

beforeEach(() => {
  loaded.length = 0;
});

describe("galleryModel", () => {
  it("puts every component first, under no name, then each component category with its count and pages, and the entries A to Z", () => {
    const model = galleryModel(CATEGORIES);

    expect(model.categories.map(({ count, name, url }) => ({ count, name, url }))).toEqual([
      { count: 8, name: undefined, url: "/components" },
      { count: 7, name: "Form", url: "/components/form" },
      { count: 1, name: "Overlay", url: "/components/overlay" },
    ]);
    // In outline order, as the pager walks them, not A to Z.
    expect(model.categories[1]?.pages.slice(0, 2)).toEqual([
      { title: "Select", url: "/components/form/select" },
      { title: "Button", url: "/components/form/button" },
    ]);
    expect(model.entries.map((entry) => entry.title).slice(0, 3)).toEqual(["Button", "Checkbox", "Dialog"]);
  });
});

describe("matchesEntry", () => {
  const dialog = { ...page("Dialog", "A modal window.", ["Dialog", "DialogContent"]), category: "Overlay" };

  it("matches the name, the description or an export, by its words and case and marks aside", () => {
    expect(matchesEntry(dialog, "dia")).toBe(true);
    expect(matchesEntry(dialog, "MODAL")).toBe(true);
    expect(matchesEntry(dialog, "dialogcontent")).toBe(true);
    expect(matchesEntry(dialog, "content-dialog")).toBe(true);
    expect(matchesEntry(dialog, "  ")).toBe(true);
    expect(matchesEntry(dialog, "slider")).toBe(false);
    expect(matchesEntry({ ...dialog, title: "Hộp thoại" }, "hop thoai")).toBe(true);
  });
});

describe("loadGallery", () => {
  it("loads the demos of the first six cards of all, A to Z", async () => {
    await loadGallery();

    expect(loaded).toEqual(["button-demo", "checkbox-demo", "dialog-demo", "field-demo", "input-demo", "select-demo"]);
  });
});

describe("loadGalleryCategory", () => {
  it("names the category and loads the demos of its first cards alone", async () => {
    await expect(loadGalleryCategory("overlay")).resolves.toEqual({ id: "overlay", name: "Overlay" });
    expect(loaded).toEqual(["dialog-demo"]);
  });

  it.each(["building-blocks", "nope", ""])("answers 404 for %j, which is no category of components", async (id) => {
    await expect(loadGalleryCategory(id)).rejects.toSatisfy(isNotFound);
    expect(loaded).toEqual([]);
  });
});
