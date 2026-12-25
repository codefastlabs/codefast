import type { ManifestPage } from "@internal/docs-content/manifest";
import { createMemoryHistory, createRootRoute, createRouter, RouterContextProvider } from "@tanstack/react-router";
import { act, cleanup, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";

import { apiPageModule } from "#api-loader";
import { ComponentPage } from "#components/component-page";
import { INSTALL_ID } from "#home-context";
import { pageModule } from "#page-loader";
import { renderInSite } from "#tests/unit/support/site";

vi.mock("#components/docs-frame", () => ({
  DocsFrame: ({ children }: { readonly children: ReactNode }) => <article>{children}</article>,
}));

vi.mock("#components/page-actions", () => ({ PageActions: () => null }));
vi.mock("#use-current-in-view", () => ({ useCurrentInView: () => () => {} }));

const { PAGES, summary } = vi.hoisted(() => {
  const page = (title: string, category: string): ManifestPage => {
    const slug = title.toLowerCase();
    const path = `components/${category.toLowerCase()}/${slug}`;

    return {
      demos: [],
      description: `${title}.`,
      lead: `${title}.`,
      section: ["Components", category],
      slug,
      sourcePath: path,
      title,
      url: `/${path}`,
    };
  };

  return {
    PAGES: [page("Select", "Form"), page("Button", "Form"), page("Dialog", "Overlay")],
    summary: (title: string) => ({
      description: `${title}.`,
      exports: [title],
      leading: [title],
      slug: title.toLowerCase(),
      title,
    }),
  };
});

vi.mock("virtual:docs-content/pages", () => ({
  demos: {},
  manifest: { pages: PAGES, tree: [] },
  pages: {
    button: async () => {
      const { Props } = await import("#tags/props");

      return {
        default: () => (
          <>
            <p>The body</p>
            <Props pick="Button: size" />
          </>
        ),
        toc: [],
      };
    },
  },
}));

vi.mock("virtual:docs-api/index", () => ({
  apiIndex: {
    categories: [
      { pages: ["Select", "Button"].map(summary), title: "Form" },
      { pages: [summary("Dialog")], title: "Overlay" },
    ],
    packageName: "@codefast/ui",
    version: "1.0.0",
  },
  apiPages: {
    button: () =>
      Promise.resolve({
        default: {
          category: "Form",
          symbols: [
            { kinds: ["function"], members: [], name: "Button" },
            {
              kinds: ["interface"],
              members: [
                {
                  name: "size",
                  optional: true,
                  summary: [{ content: [{ kind: "text", text: "How tall it is." }], kind: "paragraph" }],
                  type: '"default" | "sm"',
                },
              ],
              name: "ButtonProps",
            },
          ],
          title: "Button",
        },
      }),
  },
}));

const BUTTON = PAGES[1];

async function renderButton(): Promise<void> {
  if (BUTTON === undefined) {
    throw new Error("The Button page is missing");
  }

  const router = createRouter({
    history: createMemoryHistory({ initialEntries: [BUTTON.url] }),
    routeTree: createRootRoute(),
  });

  await Promise.all([pageModule("button"), apiPageModule("button")]);
  await act(async () => {
    renderInSite(
      <RouterContextProvider router={router}>
        <ComponentPage page={BUTTON} />
      </RouterContextProvider>,
    );
  });
}

afterEach(() => {
  cleanup();
});

describe("ComponentPage", () => {
  it("leads to the install command on the home page from its header", async () => {
    await renderButton();

    expect(screen.getByRole("link", { name: "Install and set up" }).getAttribute("href")).toBe(`/#${INSTALL_ID}`);
  });

  it("lists the components of its category beside the page, outside the main landmark", async () => {
    await renderButton();

    const navigation = screen.getByRole("navigation", { name: "Components" });
    const components = within(navigation).getByRole("list", { name: "Form" });

    expect(within(screen.getByRole("main")).queryByRole("navigation", { name: "Components" })).toBeNull();
    expect(
      within(components)
        .getAllByRole("link")
        .map((link) => link.textContent),
    ).toEqual(["Select", "Button"]);
    expect(within(navigation).getByRole("link", { current: "page" }).textContent).toBe("Button");
  });

  it("gives the page's props table the API page it loaded", async () => {
    await renderButton();

    const table = screen.getByRole("table", { name: "The props of Button most pages set, by part" });

    expect(within(table).getByText('"default" | "sm"')).toBeDefined();
    expect(within(table).getByText("How tall it is.")).toBeDefined();
  });

  it("names the page, its parts and its import path, then the pages around it", async () => {
    await renderButton();

    const main = within(screen.getByRole("main"));

    expect(main.getByRole("heading", { level: 1 }).textContent).toBe("Button");
    expect(main.getByText("1 part")).toBeDefined();
    expect(main.getByText("@codefast/ui/button")).toBeDefined();
    expect(main.getByText("The body")).toBeDefined();
    expect(main.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      `/#${INSTALL_ID}`,
      "/components/form/select",
      "/components/overlay/dialog",
    ]);
  });
});
