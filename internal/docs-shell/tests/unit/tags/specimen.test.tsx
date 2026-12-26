import { readdirSync } from "node:fs";
import path from "node:path";

import type { DemoComponentProps } from "@internal/docs-content/manifest";
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import type { JSX } from "react";
import { Suspense } from "react";

import { paletteGridStyle, Specimen } from "#tags/specimen";
import { renderInSite } from "#tests/unit/support/site";

function SpecimenDemo({ version }: DemoComponentProps): JSX.Element {
  return (
    <button className="bg-primary" title={version} type="button">
      Save
    </button>
  );
}

vi.mock("virtual:docs-content/pages", () => ({
  demos: { specimen: () => Promise.resolve({ default: SpecimenDemo }) },
  manifest: { pages: [], tree: [] },
  pages: {},
}));

const THEMES = readdirSync(path.resolve(import.meta.dirname, "../../../../../packages/ui/src/css/themes"))
  .filter((file) => file.endsWith(".css"))
  .map((file) => file.replace(/\.css$/, ""));

afterEach(() => {
  cleanup();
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

  it("re-colors the whole page with the chosen palette's tokens, and lets go of it on leaving", async () => {
    await renderSpecimen();

    fireEvent.click(screen.getByRole("radio", { name: "red" }));

    expect(screen.getByRole("heading", { level: 2 }).textContent).toBe("Components, in red");
    expect(document.body.style.getPropertyValue("--specimen-primary")).not.toBe("");
    expect(document.body.className).toContain("[--primary:var(--specimen-primary)]");

    cleanup();

    expect(document.body.style.getPropertyValue("--specimen-primary")).toBe("");
    expect(document.body.className).not.toContain("--specimen-primary");
  });

  it("hands the demo the version of the site's package", async () => {
    await renderSpecimen();

    expect(screen.getByRole("button", { name: "Save" }).title).toBe("1.2.3");
  });

  it("switches the demo's reading direction", async () => {
    await renderSpecimen();

    fireEvent.click(screen.getByRole("radio", { name: "RTL" }));

    expect(document.querySelector("[data-specimen]")?.getAttribute("dir")).toBe("rtl");
  });
});

describe("paletteGridStyle", () => {
  it("lays the palettes in two rows, and in four on a phone", () => {
    expect(paletteGridStyle(22)).toEqual({ "--palette-cols": 11, "--palette-cols-sm": 6 });
    expect(paletteGridStyle(7)).toEqual({ "--palette-cols": 4, "--palette-cols-sm": 2 });
    expect(paletteGridStyle(1)).toEqual({ "--palette-cols": 1, "--palette-cols-sm": 1 });
  });
});
