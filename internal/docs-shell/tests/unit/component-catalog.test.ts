import { categoryId, componentCategories, componentCount } from "#component-catalog";

const categories = [
  { pages: [{ title: "Button" }, { title: "Input" }], title: "Form" },
  { pages: [{ title: "Hooks" }], title: "Building blocks" },
  { pages: [{ title: "Dialog" }], title: "Overlay" },
];

describe("componentCategories and componentCount", () => {
  it("keeps the component categories and counts their pages, leaving out the building blocks", () => {
    expect(componentCategories(categories).map((category) => category.title)).toEqual(["Form", "Overlay"]);
    expect(componentCount(categories)).toBe(3);
  });
});

describe("categoryId", () => {
  it("makes a category title a path segment", () => {
    expect(categoryId("Form")).toBe("form");
    expect(categoryId("Building blocks")).toBe("building-blocks");
  });
});
