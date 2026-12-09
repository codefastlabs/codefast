import { act } from "@testing-library/react";
import type { JSX, ReactNode } from "react";
import { Suspense, use } from "react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

import { AppearanceProvider } from "#appearance-provider";
import { DEFAULT_COLOR_SCHEME, STORAGE_KEY } from "#constants";
import { createMockMediaQueryList, mockMatchMedia } from "#tests/unit/support/mocks";
import { useAppearance } from "#use-appearance";

/* A lazily hydrated island: the server renders its content, the client suspends on it until the island is released, so
 * React keeps the boundary dehydrated over the server HTML. */
let releaseIsland: () => void = () => {};
let island: Promise<void> | null = null;

function Island(): JSX.Element {
  if (typeof globalThis.window !== "undefined" && island !== null) {
    use(island);
  }

  return <p data-testid="island">Server HTML</p>;
}

function ColorSchemeLabel(): JSX.Element {
  const { appearance, colorScheme } = useAppearance();

  return <output data-testid="label">{`${appearance}:${colorScheme}`}</output>;
}

/* A wrapper like a lazy-hydration component's own marker element, so the boundary sits below a host node. */
function IslandFrame({ children }: { readonly children: ReactNode }): JSX.Element {
  return (
    <section data-testid="frame">
      <Suspense fallback={null}>{children}</Suspense>
    </section>
  );
}

function Page(): JSX.Element {
  return (
    <AppearanceProvider>
      <ColorSchemeLabel />
      <IslandFrame>
        <Island />
      </IslandFrame>
    </AppearanceProvider>
  );
}

function renderOnServer(): string {
  const window = globalThis.window;

  // The provider and the island take their server branch where `window` is undefined, as during prerendering.
  vi.stubGlobal("window", undefined);

  try {
    return renderToString(<Page />);
  } finally {
    vi.stubGlobal("window", window);
  }
}

async function hydrate(html: string): Promise<{ container: HTMLElement; errors: Array<unknown> }> {
  const container = document.createElement("div");
  const errors: Array<unknown> = [];

  container.innerHTML = html;
  document.body.append(container);

  await act(async () => {
    hydrateRoot(container, <Page />, {
      onRecoverableError: (error) => {
        errors.push(error);
      },
    });
  });

  return { container, errors };
}

describe("AppearanceProvider hydration", () => {
  beforeEach(() => {
    island = new Promise<void>((resolve) => {
      releaseIsland = resolve;
    });
    window.localStorage.clear();
    document.documentElement.className = "";
    // The OS prefers the scheme the server did not render.
    mockMatchMedia((query) => createMockMediaQueryList(DEFAULT_COLOR_SCHEME === "light", query));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    document.body.innerHTML = "";
    island = null;
  });

  test("keeps a dehydrated island's server HTML when the OS color scheme differs from the default", async () => {
    const { container, errors } = await hydrate(renderOnServer());

    expect(container.querySelector("[data-testid='island']")).toHaveTextContent("Server HTML");

    await act(async () => {
      releaseIsland();
      await island;
    });

    expect(container.querySelector("[data-testid='island']")).toHaveTextContent("Server HTML");
    expect(errors).toEqual([]);
  });

  test("keeps a dehydrated island's server HTML when a stored preference differs from the default", async () => {
    const stored = DEFAULT_COLOR_SCHEME === "dark" ? "light" : "dark";

    window.localStorage.setItem(STORAGE_KEY, stored);

    const { container, errors } = await hydrate(renderOnServer());

    expect(container.querySelector("[data-testid='island']")).toHaveTextContent("Server HTML");
    expect(errors).toEqual([]);
  });

  test("hydrates consumers with what the server rendered, then settles them on the visitor's color scheme", async () => {
    const html = renderOnServer();

    expect(html).toContain(`automatic:${DEFAULT_COLOR_SCHEME}`);

    const { container, errors } = await hydrate(html);
    const visitorScheme = DEFAULT_COLOR_SCHEME === "dark" ? "light" : "dark";

    expect(container.querySelector("[data-testid='label']")).toHaveTextContent(`automatic:${visitorScheme}`);
    expect(document.documentElement).toHaveClass(visitorScheme);
    expect(errors).toEqual([]);
  });
});
