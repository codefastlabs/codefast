import { readdirSync } from "node:fs";
import path from "node:path";

import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { JSX, ReactNode } from "react";
import { Suspense } from "react";

import type { SiteConfig } from "#site-config";
import { ApiCategories } from "#tags/api-categories";
import { BuildingBlocks } from "#tags/building-blocks";
import { Setup } from "#tags/setup";
import { Specimen } from "#tags/specimen";
import { TestSite, createMemoryConsentStorage, createTestRuntime } from "#tests/unit/support/site";

vi.mock("@tanstack/react-router", () => ({
  Link: ({
    children,
    className,
    hash,
    to,
  }: {
    readonly children: ReactNode;
    readonly className: string;
    readonly hash?: string;
    readonly to: string;
  }) => (
    <a className={className} href={hash === undefined ? to : `${to}#${hash}`}>
      {children}
    </a>
  ),
}));

vi.mock("virtual:docs-api/index", () => ({
  apiIndex: {
    categories: [
      {
        pages: [
          { slug: "button", title: "Button" },
          { slug: "input", title: "Input" },
        ],
        title: "Form",
      },
      { pages: [{ slug: "dialog", title: "Dialog" }], title: "Overlay" },
      { pages: [{ slug: "hooks", title: "Hooks" }], title: "Building blocks" },
    ],
  },
  apiPages: {},
}));

function SpecimenDemo(): JSX.Element {
  return (
    <button className="bg-primary" type="button">
      Save
    </button>
  );
}

vi.mock("virtual:docs-content/pages", () => ({
  demos: { specimen: () => Promise.resolve({ default: SpecimenDemo }) },
  manifest: { pages: [], tree: [] },
  pages: {},
}));

const UI_SITE: SiteConfig = {
  contentPath: "packages/ui/docs",
  githubFiles: [],
  id: "ui",
  ref: "main",
  tabs: [
    { label: "Overview", url: "/" },
    { label: "API", section: "/api", url: "/api" },
  ],
  version: "1.2.3",
};

const THEMES = readdirSync(path.resolve(import.meta.dirname, "../../../../../packages/ui/src/css/themes"))
  .filter((file) => file.endsWith(".css"))
  .map((file) => file.replace(/\.css$/, ""));

function renderInSite(children: ReactNode, config: SiteConfig = UI_SITE): void {
  render(
    <TestSite config={config} consent={createTestRuntime(createMemoryConsentStorage())}>
      {children}
    </TestSite>,
  );
}

afterEach(() => {
  cleanup();
});

describe("Setup", () => {
  it("imports Tailwind, a theme the package ships and the preset, then a component", () => {
    renderInSite(<Setup />);

    const steps = screen.getAllByRole("listitem").map((step) => step.textContent);

    expect(steps[0]).toContain('@import "@codefast/ui/css/themes/sky.css";');
    expect(steps[0]).toContain('@import "@codefast/ui/css/preset.css";');
    expect(steps[1]).toContain('import { Button } from "@codefast/ui/button";');
  });

  it("renders nothing for a site whose package ships no themes", () => {
    renderInSite(<Setup />, { ...UI_SITE, id: "di" });

    expect(screen.queryByRole("list")).toBeNull();
  });
});

describe("BuildingBlocks", () => {
  it("counts and names the hooks, variants and primitives the package exports", () => {
    renderInSite(<BuildingBlocks />);

    const titles = screen.getAllByRole("heading", { level: 3 }).map((heading) => heading.textContent);

    expect(titles).toHaveLength(3);
    expect(titles[0]).toMatch(/^\d+ hooks$/);
    expect(titles[1]).toMatch(/^\d+ variant functions$/);
    expect(titles[2]).toMatch(/^\d+ primitives$/);
    expect(screen.getByText("buttonVariants()")).toBeDefined();
  });

  it("links its API group from the section header, only on a site with an API tab", () => {
    const HeaderEnd = BuildingBlocks.headerEnd;

    renderInSite(HeaderEnd === undefined ? null : <HeaderEnd />);
    expect(screen.getByRole("link").getAttribute("href")).toBe("/api#building-blocks");

    cleanup();
    renderInSite(HeaderEnd === undefined ? null : <HeaderEnd />, { ...UI_SITE, tabs: [] });
    expect(screen.queryByRole("link")).toBeNull();
  });

  it("renders nothing for a package with no building blocks", () => {
    renderInSite(<BuildingBlocks />, { ...UI_SITE, id: "theme" });

    expect(screen.queryByRole("heading")).toBeNull();
  });
});

describe("ApiCategories", () => {
  it("draws a card per component category, leaving out the building blocks", () => {
    renderInSite(<ApiCategories />);

    const links = screen.getAllByRole("link");

    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/api#form", "/api#overlay"]);
    expect(links[0]?.textContent).toBe("Form2Button and Input");
    expect(screen.getByText(/3 pages in 2 categories/)).toBeDefined();
  });

  it("renders nothing on a site without an API tab", () => {
    renderInSite(<ApiCategories />, { ...UI_SITE, tabs: [] });

    expect(screen.queryByRole("list")).toBeNull();
  });
});

describe("Specimen", () => {
  async function renderSpecimen(): Promise<void> {
    await act(async () => {
      renderInSite(
        <Suspense fallback={null}>
          <Specimen name="specimen" />
        </Suspense>,
      );
    });
    await screen.findByText("Save");
  }

  it("offers every palette the package ships and opens in sky", async () => {
    await renderSpecimen();

    const palette = screen.getByRole("group", { name: "Palette" });
    const radios = [...palette.querySelectorAll<HTMLInputElement>("input[type=radio]")];

    expect(radios.map((radio) => radio.value)).toEqual(THEMES.toSorted());
    expect(radios.find((radio) => radio.checked)?.value).toBe("sky");
    expect(screen.getByText(new RegExp(`with its ${String(THEMES.length)} palettes`))).toBeDefined();
  });

  it("re-colors the demo with the chosen palette's tokens", async () => {
    await renderSpecimen();

    fireEvent.click(screen.getByRole("radio", { name: "red" }));

    const frame = document.querySelector<HTMLElement>("[data-specimen]");

    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Components, in red");
    expect(frame?.style.getPropertyValue("--specimen-primary")).not.toBe("");
  });

  it("switches the demo's reading direction", async () => {
    await renderSpecimen();

    fireEvent.click(screen.getByRole("radio", { name: "RTL" }));

    expect(document.querySelector("[data-specimen]")?.getAttribute("dir")).toBe("rtl");
  });
});
