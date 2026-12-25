import { createMemoryHistory, createRootRoute, createRouter, RouterContextProvider } from "@tanstack/react-router";
import { cleanup, render, screen, within } from "@testing-library/react";

import { galleryModel } from "#components/component-gallery";
import { ComponentNav } from "#components/component-nav";

const page = (title: string) => ({
  description: `${title}.`,
  exports: [title],
  leading: [title],
  slug: title.toLowerCase(),
  title,
});

const { categories } = galleryModel([
  { pages: ["Select", "Button", "Input"].map(page), title: "Form" },
  { pages: [page("Dialog")], title: "Overlay" },
]);

function renderAt(url: string, name: string): void {
  const router = createRouter({
    history: createMemoryHistory({ initialEntries: [url] }),
    routeTree: createRootRoute(),
  });

  render(
    <RouterContextProvider router={router}>
      <ComponentNav categories={categories} current={categories.find((category) => category.name === name)} />
    </RouterContextProvider>,
  );
}

afterEach(() => {
  cleanup();
});

describe("ComponentNav", () => {
  it("opens the page's own category into its components, in the order it is given", () => {
    renderAt("/components/form/button", "Form");

    const links = within(screen.getByRole("list", { name: "Form" })).getAllByRole("link");

    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["Select", "/components/form/select"],
      ["Button", "/components/form/button"],
      ["Input", "/components/form/input"],
    ]);
  });

  it("marks the page as the page, and its category only as current", () => {
    renderAt("/components/form/button", "Form");

    expect(screen.getAllByRole("link", { current: "page" }).map((link) => link.textContent)).toEqual(["Button"]);
    expect(screen.getAllByRole("link", { current: true }).map((link) => link.textContent)).toEqual(["Form3"]);
  });

  it("keeps the other categories closed, each a link to its gallery page", () => {
    renderAt("/components/form/button", "Form");

    expect(screen.queryByRole("link", { name: "Dialog" })).toBeNull();
    expect(screen.getByRole("link", { name: /^Overlay/ }).getAttribute("href")).toBe("/components/overlay");
    expect(screen.getByRole("link", { name: /^All/ }).getAttribute("href")).toBe("/components");
  });
});
