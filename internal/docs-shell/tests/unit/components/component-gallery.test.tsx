import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";

import {
  CategoryNav,
  ComponentGallery,
  galleryModel,
  matchesEntry,
  thumbnailScale,
} from "#components/component-gallery";
import { renderInSite } from "#tests/unit/support/site";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    className,
    to,
    "aria-current": current,
  }: {
    readonly "aria-current"?: "page" | undefined;
    readonly children: ReactNode;
    readonly className: string;
    readonly to: string;
  }) => (
    <a aria-current={current} className={className} href={to}>
      {children}
    </a>
  ),
}));

const { CATEGORIES, page } = vi.hoisted(() => {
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

  return { CATEGORIES, page };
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

describe("galleryModel", () => {
  it("puts All first, then each component category with its count, and the entries A to Z", () => {
    const model = galleryModel(CATEGORIES);

    expect(model.categories).toEqual([
      { count: 8, name: "All", url: "/components" },
      { count: 7, name: "Form", url: "/components/form" },
      { count: 1, name: "Overlay", url: "/components/overlay" },
    ]);
    expect(model.entries.map((entry) => entry.title).slice(0, 3)).toEqual(["Button", "Checkbox", "Dialog"]);
  });
});

describe("matchesEntry", () => {
  const dialog = { ...page("Dialog", "A modal window.", ["Dialog", "DialogContent"]), category: "Overlay" };

  it("matches the name, the description or an export, case ignored", () => {
    expect(matchesEntry(dialog, "dia")).toBe(true);
    expect(matchesEntry(dialog, "MODAL")).toBe(true);
    expect(matchesEntry(dialog, "dialogcontent")).toBe(true);
    expect(matchesEntry(dialog, "  ")).toBe(true);
    expect(matchesEntry(dialog, "slider")).toBe(false);
  });
});

describe("ComponentGallery", () => {
  it("shows a category's first six cards, then all of them", () => {
    renderInSite(<ComponentGallery category="form" />);

    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Form");
    expect(screen.getAllByRole("listitem")).toHaveLength(6);
    expect(screen.getByText("Showing 6 of 7 in Form.")).toBeDefined();

    fireEvent.click(screen.getByRole("button", { name: "Show all 7" }));

    expect(screen.getAllByRole("listitem")).toHaveLength(7);
    expect(document.activeElement?.textContent).toContain("Switch");
    expect(screen.getAllByRole("link", { current: "page" }).map((link) => link.textContent)).toContain("Form7");
  });

  it("keeps the category rail outside the main landmark", () => {
    renderInSite(<ComponentGallery category="form" />);

    const main = screen.getByRole("main");

    expect(main.getAttribute("id")).toBe("main");
    expect(within(main).getByRole("heading", { level: 1 }).textContent).toBe("Form");
    expect(within(main).queryByRole("navigation")).toBeNull();
    expect(screen.getByRole("navigation", { name: "Categories" })).toBeDefined();
  });

  it("opens each card on the component's page, under its category", () => {
    renderInSite(<ComponentGallery category="overlay" />);

    expect(screen.getByRole("link", { name: "Dialog" }).getAttribute("href")).toBe("/components/overlay/dialog");
  });

  it("draws each card's demo as an inert thumbnail beside the link, hidden from assistive technology", () => {
    renderInSite(<ComponentGallery category="overlay" />);

    const card = screen.getByRole("listitem");
    const thumbnail = card.querySelector("[data-demo]");

    expect(thumbnail?.getAttribute("data-demo")).toBe("dialog-demo");
    expect(thumbnail?.hasAttribute("inert")).toBe(true);
    expect(thumbnail?.getAttribute("aria-hidden")).toBe("true");
    expect(thumbnail?.contains(screen.getByRole("link", { name: "Dialog" }))).toBe(false);
  });

  it("offers to clear the filter or search every page when nothing matches", () => {
    renderInSite(<ComponentGallery />);

    fireEvent.change(screen.getByLabelText("Filter components"), { target: { value: "sliderr" } });

    expect(screen.getByRole("status").textContent).toContain("No component matches “sliderr”");

    fireEvent.click(screen.getByRole("button", { name: "Clear filter" }));

    expect(document.activeElement).toBe(screen.getByLabelText("Filter components"));
    expect(screen.getAllByRole("listitem")).toHaveLength(6);
  });
});

describe("thumbnailScale", () => {
  it("keeps a demo that fits a little under its size, and shrinks one that does not until all of it fits", () => {
    expect(thumbnailScale({ height: 100, width: 200 }, { height: 152, width: 300 })).toBe(0.9);
    expect(thumbnailScale({ height: 304, width: 200 }, { height: 152, width: 300 })).toBe(0.5);
    expect(thumbnailScale({ height: 100, width: 600 }, { height: 152, width: 300 })).toBe(0.5);
    expect(thumbnailScale({ height: 0, width: 0 }, { height: 152, width: 300 })).toBe(0.9);
  });
});

describe("CategoryNav", () => {
  it("marks the category as current, not as the page, on a page inside it", () => {
    const { categories } = galleryModel(CATEGORIES);
    const form = categories.find((category) => category.name === "Form");

    renderInSite(form === undefined ? null : <CategoryNav categories={categories} current={form} rail />);

    const link = screen.getAllByRole("link").find((candidate) => candidate.textContent?.startsWith("Form"));

    expect(link?.getAttribute("aria-current")).toBe("true");
  });
});
