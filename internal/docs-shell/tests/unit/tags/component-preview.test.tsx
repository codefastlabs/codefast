import type { Appearance } from "@codefast/theme";
import { AppearanceProvider, useAppearance } from "@codefast/theme";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { JSX, ReactElement } from "react";
import { useEffect, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

import { demoModule } from "#data/page-loader";
import { ComponentPreview, LEAD_PREVIEW_ID, LeadDemoContext } from "#tags/component-preview";

function CounterDemo(): JSX.Element {
  const [count, setCount] = useState(0);

  return (
    <button
      type="button"
      onClick={() => {
        setCount((value) => value + 1);
      }}
    >
      Clicked {count}
    </button>
  );
}

vi.mock("virtual:docs-content/pages", () => ({
  demos: { "counter-demo": () => Promise.resolve({ default: CounterDemo }) },
  manifest: { pages: [], tree: [] },
  pages: {},
}));

const observers: Array<IntersectionObserverCallback> = [];

class ManualIntersectionObserver {
  constructor(callback: IntersectionObserverCallback) {
    observers.push(callback);
  }

  disconnect(): void {}
  observe(): void {}
  takeRecords(): Array<IntersectionObserverEntry> {
    return [];
  }
  unobserve(): void {}
}

function scrollIntoView(): void {
  for (const callback of observers.splice(0)) {
    callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);
  }
}

let setAppearance: ((value: Appearance) => Promise<void>) | undefined;

function AppearanceHandle(): null {
  const { setAppearance: set } = useAppearance();

  useEffect(() => {
    setAppearance = set;
  }, [set]);

  return null;
}

function Page(): JSX.Element {
  return (
    <AppearanceProvider>
      <AppearanceHandle />
      <ComponentPreview code="" name="counter-demo" />
    </AppearanceProvider>
  );
}

async function serverRenderThenHydrate(prefersDark: boolean): Promise<ReadonlyArray<unknown>> {
  await demoModule("counter-demo").load();

  // `<Hydrate>` takes its server branch where `window` is undefined, as during prerendering.
  vi.stubGlobal("window", undefined);
  const html = renderToString(<Page />);
  vi.unstubAllGlobals();
  stubBrowserGlobals(prefersDark);

  const container = document.createElement("div");
  const recoverableErrors: Array<unknown> = [];

  container.innerHTML = html;
  document.body.append(container);

  await act(async () => {
    hydrateRoot(container, <Page />, {
      onRecoverableError: (error) => {
        recoverableErrors.push(error);
      },
    });
  });

  return recoverableErrors;
}

/** Draws previews in a browser, which each wait for the module of their demo. */
async function draw(previews: ReactElement): Promise<void> {
  await act(async () => {
    render(previews);
  });
}

function stubBrowserGlobals(prefersDark = false): void {
  vi.stubGlobal("IntersectionObserver", ManualIntersectionObserver);
  vi.stubGlobal(
    "matchMedia",
    (query: string): Pick<MediaQueryList, "addEventListener" | "matches" | "media" | "removeEventListener"> => ({
      addEventListener: () => {},
      matches: prefersDark,
      media: query,
      removeEventListener: () => {},
    }),
  );
}

beforeEach(() => {
  stubBrowserGlobals();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  observers.length = 0;
  document.body.innerHTML = "";
  localStorage.clear();
});

describe("ComponentPreview", () => {
  // The server renders the default color scheme (dark), so a visitor who prefers light is the case that once dropped it.
  it.each([
    ["light", false],
    ["dark", true],
  ])(
    "keeps its demo's server HTML until it scrolls into view, for a visitor who prefers %s",
    async (_scheme, prefersDark) => {
      const errors = await serverRenderThenHydrate(prefersDark);

      fireEvent.click(screen.getByRole("button", { name: "Clicked 0" }));
      expect(screen.getByRole("button", { name: "Clicked 0" })).toBeTruthy();

      await act(async () => {
        scrollIntoView();
      });
      await act(async () => {
        await setAppearance?.("dark");
      });
      fireEvent.click(screen.getByRole("button", { name: "Clicked 0" }));

      expect(screen.getByRole("button", { name: "Clicked 1" })).toBeTruthy();
      expect(errors).toEqual([]);
    },
  );

  it("gives the page's lead demo a heading its outline can link, and leaves every other preview alone", async () => {
    await draw(
      <LeadDemoContext value="counter-demo">
        <ComponentPreview code="" name="counter-demo" />
      </LeadDemoContext>,
    );

    expect(screen.getByRole("heading", { level: 2, name: "Preview" }).parentElement?.id).toBe(LEAD_PREVIEW_ID);

    cleanup();
    await draw(
      <LeadDemoContext value="another-demo">
        <ComponentPreview code="" name="counter-demo" />
      </LeadDemoContext>,
    );

    expect(screen.queryByRole("heading", { name: "Preview" })).toBeNull();
  });

  // jsdom lays nothing out, so this holds the classes the width comes from.
  it("gives its demo the box's whole width, centred unless it aligns to the start", async () => {
    await draw(
      <>
        <ComponentPreview code="" name="counter-demo" />
        <ComponentPreview align="start" code="" name="counter-demo" />
      </>,
    );

    const [centred, fromStart] = screen.getAllByRole("tabpanel").map((panel) => [...panel.classList]);

    expect(centred).toEqual(expect.arrayContaining(["*:grid", "*:w-full", "*:justify-items-center"]));
    expect(fromStart).toEqual(expect.arrayContaining(["*:grid", "*:w-full", "*:justify-items-start"]));
  });

  it("names its tab list after the heading it sits under, so two previews on a page differ", async () => {
    await draw(
      <>
        <ComponentPreview code="" name="counter-demo" />
        <ComponentPreview code="" heading="Invalid" name="counter-demo" />
      </>,
    );

    expect(screen.getAllByRole("tablist").map((list) => list.getAttribute("aria-label"))).toEqual([
      "Demo views",
      "Invalid demo views",
    ]);
  });

  it("gives its tabs the tap area of a phone control", async () => {
    await draw(<ComponentPreview code="" name="counter-demo" />);

    expect(screen.getAllByRole("tab").map((tab) => tab.classList.contains("hit-area"))).toEqual([true, true]);
  });

  it("points a framed demo's frame at the demo page, and names it after the heading", () => {
    render(<ComponentPreview code="" frame="md" heading="Submenu" name="counter-demo" />);

    const frame = screen.getByTitle("Submenu demo");

    expect(frame.getAttribute("src")).toBe("/demo-frame?name=counter-demo");
    expect(frame.getAttribute("loading")).toBe("lazy");
    expect(screen.queryByRole("button", { name: "Clicked 0" })).toBeNull();
  });
});
