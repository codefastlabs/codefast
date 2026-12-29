import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import type { ComponentProps } from "react";

import { ComponentGallery } from "#pages/component-gallery";
import { renderInSite } from "#tests/unit/support/site";

const { CATEGORIES } = vi.hoisted(() => {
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

  return { CATEGORIES };
});

vi.mock("virtual:docs-content/pages", () => ({
  demos: Object.fromEntries(
    CATEGORIES.flatMap((category) => category.pages).map((entry) => [
      `${entry.slug}-demo`,
      () => Promise.resolve({ default: () => <button type="button">{entry.title} demo</button> }),
    ]),
  ),
  manifest: { pages: [], tree: [] },
  pages: {},
}));

vi.mock("virtual:docs-api/index", () => ({
  apiIndex: { categories: CATEGORIES, packageName: "@codefast/ui", version: "1.0.0" },
  apiPages: {},
}));

// A thumbnail hydrates once it scrolls into view; jsdom has no layout, so nothing ever does here.
beforeEach(() => {
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      disconnect(): void {}
      observe(): void {}
      unobserve(): void {}
    },
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** Opens the gallery, whose thumbnails each wait for the module of their demo. */
async function openGallery(category?: ComponentProps<typeof ComponentGallery>["category"]): Promise<void> {
  await act(async () => {
    renderInSite(<ComponentGallery category={category} />);
  });
}

/** Presses a button that draws more thumbnails. */
async function press(name: string): Promise<void> {
  await act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });
}

describe("ComponentGallery", () => {
  it("shows a category's first six cards, then all of them", async () => {
    await openGallery("form");

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Form");
    expect(screen.getAllByRole("listitem")).toHaveLength(6);
    expect(screen.getByText("Showing 6 of 7 in Form.")).toBeDefined();

    await press("Show all 7");

    expect(screen.getAllByRole("listitem")).toHaveLength(7);
    expect(document.activeElement?.textContent).toContain("Switch");
    expect(screen.getAllByRole("link", { current: "page" }).map((link) => link.textContent)).toContain("Form7");
  });

  it("lists categories only in its rail, never their components", async () => {
    await openGallery("form");

    const rail = screen.getByRole("navigation", { name: "Categories" });

    expect(
      within(rail)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["All8", "Form7", "Overlay1"]);
  });

  it("keeps the category rail outside the main landmark", async () => {
    await openGallery("form");

    const main = screen.getByRole("main");

    expect(main.getAttribute("id")).toBe("main");
    expect(within(main).getByRole("heading", { level: 1 }).textContent).toBe("Form");
    expect(within(main).queryByRole("navigation")).toBeNull();
    expect(screen.getByRole("navigation", { name: "Categories" })).toBeDefined();
  });

  it("opens each card on the component's page, under its category", async () => {
    await openGallery("overlay");

    expect(screen.getByRole("link", { name: "Dialog" }).getAttribute("href")).toBe("/components/overlay/dialog");
  });

  it("draws each card's demo as an inert thumbnail beside the link, hidden from assistive technology", async () => {
    await openGallery("overlay");

    const card = screen.getByRole("listitem");
    const thumbnail = card.querySelector("[data-demo]");

    expect(thumbnail?.getAttribute("data-demo")).toBe("dialog-demo");
    expect(thumbnail?.hasAttribute("inert")).toBe(true);
    expect(thumbnail?.getAttribute("aria-hidden")).toBe("true");
    expect(thumbnail?.contains(screen.getByRole("link", { name: "Dialog" }))).toBe(false);
  });

  it("offers to clear the filter or search every page when nothing matches", async () => {
    await openGallery();

    fireEvent.change(screen.getByLabelText("Filter components"), { target: { value: "sliderr" } });

    expect(screen.getByRole("status").textContent).toContain("No component matches “sliderr”");

    await press("Clear filter");

    expect(document.activeElement).toBe(screen.getByLabelText("Filter components"));
    expect(screen.getAllByRole("listitem")).toHaveLength(6);
  });
});
