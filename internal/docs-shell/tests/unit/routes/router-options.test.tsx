import type { DocsManifest } from "@internal/docs-content/manifest";
import {
  createMemoryHistory,
  createRootRoute,
  createRouter,
  Link,
  RouterContextProvider,
} from "@tanstack/react-router";
import { cleanup, render, screen } from "@testing-library/react";
import type { JSX } from "react";

import { useDocs } from "#data/docs-context";
import { useMessages } from "#messages/context";
import { docsRouterOptions } from "#routes/router-options";

const { address, vietnamese } = vi.hoisted(() => {
  const manifest: DocsManifest = {
    headings: {},
    pages: [],
    tree: [{ title: "Hướng dẫn", type: "page", url: "/guides" }],
  };

  // Counted by hand, since the pages of a language are loaded once for the whole file and a mock forgets between tests.
  const vietnamese = {
    fails: false,
    load: () => {
      vietnamese.loads += 1;

      return vietnamese.fails
        ? Promise.reject(new TypeError("Failed to fetch"))
        : Promise.resolve({ manifest, pages: {} });
    },
    loads: 0,
  };

  return { address: { open: "" }, vietnamese };
});

vi.mock("#routes/request-address", () => ({ requestAddress: () => `https://di.test${address.open}` }));
vi.mock("virtual:docs-content/translations", () => ({ translations: { vi: vietnamese.load } }));

/** What a page reads of its language, with a link to another page and one to the home. */
function Probe(): JSX.Element {
  const { language } = useMessages();
  const { manifest } = useDocs();

  return (
    <>
      <p>{language}</p>
      <p>{manifest.tree.map(({ title }) => title).join()}</p>
      <Link to="/guides?a=1#top">Guides</Link>
      <Link to="/">Home</Link>
    </>
  );
}

async function open(at: string) {
  address.open = at;

  const options = await docsRouterOptions();
  const router = createRouter({
    ...options,
    history: createMemoryHistory({ initialEntries: [at] }),
    routeTree: createRootRoute(),
  });
  const Wrap = options.Wrap ?? (({ children }) => <>{children}</>);

  render(
    <RouterContextProvider router={router}>
      <Wrap>
        <Probe />
      </Wrap>
    </RouterContextProvider>,
  );

  return {
    hrefs: screen.getAllByRole("link").map((link) => link.getAttribute("href")),
    path: router.latestLocation.pathname,
    router,
    words: screen.getAllByRole("paragraph").map((element) => element.textContent),
  };
}

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  document.head.innerHTML = "";
});

describe("docsRouterOptions", () => {
  it("leaves an English address and its links as they are, and loads no other language", async () => {
    const { hrefs, path, router, words } = await open("/guides/vi");

    expect(path).toBe("/guides/vi");
    expect(hrefs).toEqual(["/guides?a=1#top", "/"]);
    expect(words).toEqual(["en", ""]);
    expect(router.options.rewrite).toBeUndefined();
    expect(vietnamese.loads).toBe(0);
  });

  it("reads another language off the address and puts it on every link, the home's with no slash at its end", async () => {
    const { hrefs, path, words } = await open("/vi/guides/first");

    expect(path).toBe("/guides/first");
    expect(hrefs).toEqual(["/vi/guides?a=1#top", "/vi"]);
    expect(words).toEqual(["vi", "Hướng dẫn"]);
  });

  it("opens the home of another language, and loads its pages once for every request", async () => {
    expect((await open("/vi")).path).toBe("/");
    cleanup();
    expect((await open("/vi?a=1")).path).toBe("/");
    expect(vietnamese.loads).toBe(1);
  });

  it("reads a language the site does not ship as a path of the site", async () => {
    const { hrefs, path } = await open("/ja/guides");

    expect(path).toBe("/ja/guides");
    expect(hrefs).toEqual(["/guides?a=1#top", "/"]);
  });
});

describe("docsRouterOptions while a script is missing", () => {
  /** Names a script for the page, as the server does in the head of its HTML. */
  function nameScript(code: string): void {
    const link = document.createElement("link");

    link.rel = "modulepreload";
    link.href = `data:text/javascript,${encodeURIComponent(code)}`;
    document.head.append(link);
  }

  /** Asks for the options with no script loaded yet, and tells once they are there. */
  async function askForOptions(at: string) {
    vi.resetModules();
    address.open = at;

    const { docsRouterOptions: options } = await import("#routes/router-options");
    const ready = vi.fn();

    options().then(ready, ready);

    return ready;
  }

  beforeEach(() => {
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  it("leaves the page to the server's HTML until each script the server named has come", async () => {
    const script = Promise.withResolvers<void>();

    vi.stubGlobal("lateScript", script.promise);
    nameScript("export {};");
    nameScript("await globalThis.lateScript;");
    const ready = await askForOptions("/guides");

    await new Promise((resolve) => {
      setTimeout(resolve, 50);
    });
    expect(ready).not.toHaveBeenCalled();

    script.resolve();
    await vi.waitFor(() => {
      expect(ready).toHaveBeenCalledTimes(1);
    });
  });

  it("asks for the pages and the words of a language again where they do not come", async () => {
    vi.useFakeTimers();
    vietnamese.fails = true;
    vietnamese.loads = 0;
    const ready = await askForOptions("/vi/guides");

    await vi.advanceTimersByTimeAsync(999);
    expect(ready).not.toHaveBeenCalled();
    expect(vietnamese.loads).toBe(1);

    vietnamese.fails = false;
    await vi.advanceTimersByTimeAsync(1);
    expect(ready.mock.calls).toEqual([[expect.objectContaining({ context: expect.anything() })]]);
    expect(vietnamese.loads).toBe(2);
  });
});
