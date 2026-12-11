import { readdirSync } from "node:fs";
import path from "node:path";

import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import type { JSX } from "react";
import { Suspense } from "react";

import { Specimen } from "#tags/specimen";
import { renderInSite } from "#tests/unit/support/site";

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
