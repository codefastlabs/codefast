import type { Appearance } from "@codefast/theme";
import { AppearanceProvider, useAppearance } from "@codefast/theme";
import { Hydrate } from "@tanstack/react-start";
import { visible } from "@tanstack/react-start/hydration";
import { act, fireEvent, screen } from "@testing-library/react";
import type { JSX } from "react";
import { useEffect, useState } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

import { demoModule } from "#page-loader";
import { ComponentPreview } from "#tags/component-preview";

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

type Lane = "deferred" | "preview";

function Page({ lane }: { readonly lane: Lane }): JSX.Element {
  return (
    <AppearanceProvider>
      <AppearanceHandle />
      {lane === "preview" ? (
        <ComponentPreview code="" name="counter-demo" />
      ) : (
        <Hydrate split={false} when={visible()}>
          <CounterDemo />
        </Hydrate>
      )}
    </AppearanceProvider>
  );
}

async function serverRenderThenHydrate(lane: Lane): Promise<ReadonlyArray<unknown>> {
  await demoModule("counter-demo");

  // `<Hydrate>` takes its server branch where `window` is undefined, as during prerendering.
  vi.stubGlobal("window", undefined);
  const html = renderToString(<Page lane={lane} />);
  vi.unstubAllGlobals();
  stubBrowserGlobals();

  const container = document.createElement("div");
  const recoverableErrors: Array<unknown> = [];

  container.innerHTML = html;
  document.body.append(container);

  await act(async () => {
    hydrateRoot(container, <Page lane={lane} />, {
      onRecoverableError: (error) => {
        recoverableErrors.push(error);
      },
    });
  });

  return recoverableErrors;
}

function stubBrowserGlobals(): void {
  vi.stubGlobal("IntersectionObserver", ManualIntersectionObserver);
  vi.stubGlobal(
    "matchMedia",
    (query: string): Pick<MediaQueryList, "addEventListener" | "matches" | "media" | "removeEventListener"> => ({
      addEventListener: () => {},
      matches: false,
      media: query,
      removeEventListener: () => {},
    }),
  );
}

beforeEach(stubBrowserGlobals);

afterEach(() => {
  vi.unstubAllGlobals();
  observers.length = 0;
  document.body.innerHTML = "";
  localStorage.clear();
});

describe("ComponentPreview", () => {
  it("hydrates its demo with the page under the appearance provider, keeping the server HTML", async () => {
    const errors = await serverRenderThenHydrate("preview");

    await act(async () => {
      await setAppearance?.("dark");
    });
    fireEvent.click(screen.getByRole("button", { name: "Clicked 0" }));

    expect(screen.getByRole("button", { name: "Clicked 1" })).toBeTruthy();
    expect(errors).toEqual([]);
  });
});

// Tripwire for the decision "Demos hydrate with the page": when this starts failing, `<Hydrate>` keeps its server HTML
// under the appearance provider and deferred demos can be reconsidered.
describe("<Hydrate> under the appearance provider", () => {
  it("drops a deferred demo's server HTML once the provider settles the color scheme after hydration", async () => {
    const errors = await serverRenderThenHydrate("deferred");

    expect(screen.queryByRole("button", { name: "Clicked 0" })).toBeNull();

    await act(async () => {
      scrollIntoView();
    });

    expect(screen.getByRole("button", { name: "Clicked 0" })).toBeTruthy();
    expect(errors).toEqual([]);
  });
});
