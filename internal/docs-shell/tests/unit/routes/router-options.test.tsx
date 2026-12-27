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
    load: () => {
      vietnamese.loads += 1;

      return Promise.resolve({ manifest, pages: {} });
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
