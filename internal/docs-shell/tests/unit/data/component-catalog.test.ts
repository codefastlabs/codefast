import {
  categoryId,
  componentCategories,
  componentCount,
  componentDemo,
  componentPageUrl,
  componentParts,
} from "#data/component-catalog";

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

describe("componentPageUrl and componentDemo", () => {
  it("puts a component's page under its category and names its first demo after it", () => {
    expect(componentPageUrl("Form", "select")).toBe("/components/form/select");
    expect(componentPageUrl("Form", "form")).toBe("/components/form/form");
    expect(componentDemo("select")).toBe("select-demo");
  });
});

describe("componentParts", () => {
  it("counts the runtime exports named as components, not types, hooks, variants or constants", () => {
    const symbols = [
      { kinds: ["function"], name: "Select" },
      { kinds: ["const"], name: "SelectGroup" },
      { kinds: ["interface"], name: "SelectTriggerProps" },
      { kinds: ["type"], name: "SelectProps" },
      { kinds: ["function"], name: "useSonner" },
      { kinds: ["const"], name: "selectVariants" },
      { kinds: ["const"], name: "REGEXP_ONLY_DIGITS" },
      { kinds: ["class"], name: "Carousel" },
    ];

    expect(componentParts(symbols)).toEqual(["Select", "SelectGroup", "Carousel"]);
  });
});
