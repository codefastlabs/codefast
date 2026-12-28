import type { ManifestPage } from "@internal/docs-content/manifest";
import {
  createMemoryHistory,
  createRootRoute,
  createRootRouteWithContext,
  createRoute,
  createRouter,
  Link,
  Outlet,
  RouterContextProvider,
  RouterProvider,
} from "@tanstack/react-router";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import type { JSX, ReactNode } from "react";
import { Suspense, useState } from "react";
import type { Root } from "react-dom/client";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";

/**
 * The scripts of the site, by name: how often each was asked for, which do not come, and what those on their way wait
 * for.
 */
const { asked, held, missing, PAGES } = vi.hoisted(() => {
  const page = (slug: string, title: string, url: string, demos: ReadonlyArray<string> = []): ManifestPage => ({
    demos,
    description: `About ${title}.`,
    section: ["Section"],
    slug,
    sourcePath: `en${url === "/" ? "/index" : url}`,
    title,
    url,
  });

  return {
    asked: new Map<string, number>(),
    held: new Map<string, Promise<void>>(),
    missing: new Set<string>(),
    PAGES: {
      button: page("button", "Button", "/components/form/button"),
      first: page("first", "First guide", "/guides/first"),
      index: page("index", "Home", "/", ["press"]),
      second: page("second", "Second guide", "/guides/second"),
    },
  };
});

function scriptOf<Module>(name: string, module: () => Module | Promise<Module>): () => Promise<Module> {
  return async () => {
    asked.set(name, (asked.get(name) ?? 0) + 1);
    await held.get(name);

    if (missing.has(name)) {
      throw new TypeError("Failed to fetch");
    }

    return module();
  };
}

/** A button that counts its presses, so a press tells whether React runs the part of the page it is in. */
function Press({ name = "Page" }: { readonly name?: string }): JSX.Element {
  const [presses, setPresses] = useState(0);

  return (
    <button
      type="button"
      onClick={() => {
        setPresses((count) => count + 1);
      }}
    >
      {name}: {presses}
    </button>
  );
}

vi.mock("#frame/page-actions", () => ({ PageActions: () => null }));
vi.mock("#routes/request-address", () => ({ requestAddress: () => "https://ui.test/" }));

vi.mock("virtual:docs-content/pages", () => ({
  demos: { press: scriptOf("press", () => ({ default: () => <Press name="Demo" /> })) },
  manifest: { headings: {}, pages: Object.values(PAGES), tree: [] },
  pages: {
    ...Object.fromEntries(
      Object.values(PAGES).map(({ slug }) => [slug, scriptOf(slug, () => ({ default: () => <Press />, toc: [] }))]),
    ),
    index: scriptOf("index", async () => {
      const { Demo } = await import("#tags/demo");

      return {
        default: () => (
          <>
            <Press />
            <Demo name="press" />
          </>
        ),
        toc: [],
      };
    }),
  },
}));

vi.mock("virtual:docs-api/index", () => ({
  apiIndex: { categories: [], packageName: "@codefast/ui", version: "1.0.0" },
  apiPages: {
    button: scriptOf("api/button", () => ({
      default: { category: "Form", description: "The button.", symbols: [], title: "Button" },
    })),
  },
}));

/** Finds everything in view, so each demo starts at once. */
class EagerIntersectionObserver {
  readonly #report: IntersectionObserverCallback;

  constructor(report: IntersectionObserverCallback) {
    this.#report = report;
  }

  disconnect(): void {}
  observe(target: Element): void {
    this.#report([{ isIntersecting: true, target } as IntersectionObserverEntry], this as never);
  }
  unobserve(): void {}
}

/** The modules of the site. The server and a browser each load their own, so one may hold a script the other lacks. */
async function loadSite() {
  vi.resetModules();

  const [support, { loadDocsPage, ENGLISH_DOCS }, { apiPageModule }, home, docs, component, api, routes, loaders] =
    await Promise.all([
      import("#tests/unit/support/site"),
      import("#data/page-loader"),
      import("#data/api-loader"),
      import("#pages/home-page"),
      import("#pages/docs-page"),
      import("#pages/component-page"),
      import("#pages/api-page"),
      import("#routes/router-options"),
      import("#routes/page-route"),
    ]);
  const router = createRouter({
    history: createMemoryHistory({ initialEntries: ["/"] }),
    routeTree: createRootRoute(),
  });
  const consent = support.createTestRuntime(support.createMemoryConsentStorage());

  function Site({ children }: { readonly children: ReactNode }): JSX.Element {
    return (
      <support.TestSite config={support.UI_SITE} consent={consent}>
        {children}
      </support.TestSite>
    );
  }

  const KINDS = {
    "a component's page": () => <component.ComponentPage page={{ ...PAGES.button }} />,
    "a guide": () => <docs.DocsPage page={{ ...PAGES.first }} />,
    "a home": () => <home.HomePage page={{ ...PAGES.index }} />,
    "a page of its own": () => <home.StandalonePage page={{ ...PAGES.second }} />,
    "an API page": () => <api.ApiPageView slug="button" />,
  };

  return {
    /**
     * The site with a page open, as the router draws it: the page is a new object each time, in the `Suspense` of the
     * router's outlet.
     */
    draw: (kind: keyof typeof KINDS): JSX.Element => (
      <RouterContextProvider router={router}>
        <Site>
          <Press name="Header" />
          <Suspense fallback={null}>{KINDS[kind]()}</Suspense>
        </Site>
      </RouterContextProvider>
    ),
    loadPage: loaders.loadPage,
    loadAll: async () => {
      await Promise.all([
        apiPageModule("button").load(),
        ...Object.values(PAGES).map((page) => loadDocsPage(page, ENGLISH_DOCS)),
      ]);
    },
    routerOptions: routes.docsRouterOptions,
    Site,
    DocsPage: docs.DocsPage,
  };
}

type LoadedSite = Awaited<ReturnType<typeof loadSite>>;
type Kind = Parameters<LoadedSite["draw"]>[0];

let server: LoadedSite;

beforeAll(async () => {
  server = await loadSite();
  await server.loadAll();
});

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.stubGlobal("IntersectionObserver", EagerIntersectionObserver);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.body.innerHTML = "";
  asked.clear();
  held.clear();
  missing.clear();
});

/** Opens a page the server drew in a browser that has none of its scripts yet, but for `missing` ones they come. */
async function open(kind: Kind) {
  vi.stubGlobal("window", undefined);
  const html = renderToString(server.draw(kind));
  vi.unstubAllGlobals();
  vi.stubGlobal("IntersectionObserver", EagerIntersectionObserver);

  const container = document.createElement("div");

  container.innerHTML = html;
  document.body.append(container);

  const main = screen.getByRole("main");
  const drawn = main.innerHTML;
  const browser = await loadSite();
  const recovered = vi.fn();
  const root = await act(async (): Promise<Root> =>
    hydrateRoot(container, browser.draw(kind), { onRecoverableError: recovered }),
  );

  return { browser, drawn, main, recovered, root };
}

/** Presses every button of the page once, and reads them: a press counts only where React runs that part of the page. */
function pressAll(): ReadonlyArray<string | null> {
  const buttons = screen.getAllByRole("button", { name: /: \d/ });

  for (const button of buttons) {
    fireEvent.click(button);
  }

  return buttons.map((button) => button.textContent);
}

describe("a page whose script does not come", () => {
  it.each([
    ["a home", "index"],
    ["a guide", "first"],
    ["a page of its own", "second"],
    ["a component's page", "button"],
    ["an API page", "api/button"],
  ] as const)("keeps what the server drew of %s, also when the router draws it again", async (kind, script) => {
    missing.add(script);
    const { browser, drawn, main, recovered, root } = await open(kind);

    await act(async () => {
      root.render(browser.draw(kind));
    });

    expect(main.isConnected).toBe(true);
    expect(main.innerHTML).toBe(drawn);
    expect(recovered).not.toHaveBeenCalled();
  });

  it("leaves what is around it at work", async () => {
    missing.add("first");
    await open("a guide");

    expect(pressAll()).toEqual(["Header: 1", "Page: 0"]);
  });

  it("is asked for a few times, then no more", async () => {
    missing.add("first");
    await open("a guide");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(3_600_000);
    });

    expect(asked.get("first")).toBe(4);
  });

  it("comes alive as it stands once the script comes", async () => {
    missing.add("first");
    const { recovered } = await open("a guide");
    const button = screen.getByRole("button", { name: "Page: 0" });

    missing.clear();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });

    expect(pressAll()).toEqual(["Header: 1", "Page: 1"]);
    expect(button.isConnected).toBe(true);
    expect(recovered).not.toHaveBeenCalled();
  });
});

describe("a demo whose script does not come", () => {
  it("stays as the server drew it in a page at work, and comes alive once the script comes", async () => {
    missing.add("press");
    const { recovered } = await open("a home");
    const demo = screen.getByRole("button", { name: "Demo: 0" });

    expect(pressAll()).toEqual(["Header: 1", "Page: 1", "Demo: 0"]);

    missing.clear();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1000);
    });

    expect(pressAll()).toEqual(["Header: 2", "Page: 2", "Demo: 1"]);
    expect(demo.isConnected).toBe(true);
    expect(recovered).not.toHaveBeenCalled();
  });
});

/** Opens the first guide as a document leaves it: on the screen, with its loader not run and its script not asked for. */
async function visit() {
  const { DocsPage, loadPage, routerOptions, Site } = await loadSite();
  const { context, ...options } = await routerOptions();
  const root = createRootRouteWithContext<typeof context>()({
    component: () => (
      <Site>
        <Link to="/guides/second">Next</Link>
        <Outlet />
      </Site>
    ),
  });
  let isDocument = true;
  const guide = createRoute({
    component: function Guide() {
      return <DocsPage page={guide.useLoaderData().page} />;
    },
    getParentRoute: () => root,
    loader: (given) => {
      if (isDocument) {
        isDocument = false;

        return { page: PAGES.first };
      }

      return loadPage(given);
    },
    path: "$",
  });
  const router = createRouter({
    ...options,
    context,
    history: createMemoryHistory({ initialEntries: ["/guides/first"] }),
    routeTree: root.addChildren([guide]),
  });
  const reload = vi.fn();

  vi.stubGlobal("location", { reload });
  // jsdom has no layout to scroll, which the router does at each page.
  vi.stubGlobal("scrollTo", () => {});
  await act(async () => {
    render(<RouterProvider router={router} />);
  });

  return { reload, router };
}

/** Lets what a press started run to its end; `ms` more go by, as for a pointer that rests on a link. */
async function settle(start: () => void, ms = 0): Promise<void> {
  await act(async () => {
    start();
    await vi.advanceTimersByTimeAsync(ms);
  });
}

const titles = (): ReadonlyArray<string | null> =>
  screen.queryAllByRole("heading", { level: 1 }).map((heading) => heading.textContent);

describe("a followed link whose script does not come", () => {
  it("opens the document of its page, which needs no script", async () => {
    const { reload, router } = await visit();

    missing.add("second");
    await settle(() => fireEvent.click(screen.getByRole("link", { name: "Next" })));

    expect(router.state.location.pathname).toBe("/guides/second");
    expect(reload).toHaveBeenCalledTimes(1);
    expect(titles()).toEqual([]);
  });

  it("says so in the site's frame while the visitor is offline, and offers to load the page again", async () => {
    const { reload } = await visit();

    vi.spyOn(navigator, "onLine", "get").mockReturnValue(false);
    missing.add("second");
    await settle(() => fireEvent.click(screen.getByRole("link", { name: "Next" })));

    expect(titles()).toEqual(["This page did not open"]);
    expect(screen.getByRole("link", { name: "Next" })).toBeDefined();
    expect(reload).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Reload the page" }));
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it("is asked for again at the press when it failed under the pointer", async () => {
    const { reload } = await visit();
    const link = screen.getByRole("link", { name: "Next" });

    missing.add("second");
    await settle(() => fireEvent.mouseEnter(link), 100);
    expect(asked.get("second")).toBe(1);

    missing.clear();
    await settle(() => fireEvent.click(link));

    expect(asked.get("second")).toBe(2);
    expect(titles()).toEqual(["Second guide"]);
    expect(reload).not.toHaveBeenCalled();
  });

  it("leaves the open page on the screen until it comes, also on the way back", async () => {
    missing.add("first");
    const { router } = await visit();
    const first = Promise.withResolvers<void>();

    await settle(() => fireEvent.click(screen.getByRole("link", { name: "Next" })));
    expect(titles()).toEqual(["Second guide"]);

    missing.clear();
    held.set("first", first.promise);
    await settle(() => router.history.back(), 900);
    expect(titles()).toEqual(["Second guide"]);

    await settle(first.resolve);
    expect(titles()).toEqual(["First guide"]);
  });
});
