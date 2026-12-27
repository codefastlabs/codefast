import { collectDocs } from "#collect";
import type { DocsFacts } from "#facts";
import type { DocsFixture } from "#tests/support/docs-fixture";
import { meta, page, writeDocsFixture } from "#tests/support/docs-fixture";
import { ENGLISH } from "#tests/support/words";

let fixture: DocsFixture | undefined;

function collect(files: Readonly<Record<string, string>>, facts?: DocsFacts): ReturnType<typeof collectDocs> {
  fixture = writeDocsFixture(files);

  return collectDocs({ docsDir: fixture.docsDir, languages: { en: { facts, words: ENGLISH } } });
}

afterEach(() => {
  fixture?.remove();
  fixture = undefined;
});

describe("collectDocs", () => {
  it("lists the home page first, then pages in meta.json order, and the demo names", () => {
    const collection = collect({
      "demos/button-demo.tsx": "",
      "guides/meta.json": meta(["second", "first"], "Guides"),
      "guides/first.mdx": page("First"),
      "guides/second.mdx": page("Second"),
      "index.mdx": page("Home"),
      "meta.json": meta(["guides"]),
    });

    expect(collection.pages.map((entry) => entry.url)).toEqual(["/", "/guides/second", "/guides/first"]);
    expect([...collection.demoNames]).toEqual(["button-demo"]);
  });

  it("builds the nav tree from each folder's meta.json, and gives a page the titles of the folders above it", () => {
    const { pages, tree } = collect({
      "components/form/meta.json": meta(["select"], "Form"),
      "components/form/select.mdx": page("Select"),
      "components/meta.json": meta(["form"], "Components"),
      "guides/first.mdx": page("First"),
      "guides/index.mdx": page("Guides"),
      "guides/meta.json": JSON.stringify({ description: "Where to start.", pages: ["first"], title: "Guides" }),
      "index.mdx": page("Home"),
      "meta.json": meta(["guides", "components"]),
    });

    expect(tree).toEqual([
      {
        children: [{ title: "First", type: "page", url: "/guides/first" }],
        description: "Where to start.",
        name: "guides",
        title: "Guides",
        type: "folder",
        url: "/guides",
      },
      {
        children: [
          {
            children: [{ title: "Select", type: "page", url: "/components/form/select" }],
            name: "form",
            title: "Form",
            type: "folder",
          },
        ],
        name: "components",
        title: "Components",
        type: "folder",
      },
    ]);
    expect(pages.find((entry) => entry.url === "/components/form/select")?.section).toEqual(["Components", "Form"]);
  });

  it("fills the facts that a page's title and description name", () => {
    const files = { "index.mdx": page("The {{components}} components"), "meta.json": meta(["a"]), "a.mdx": page("A") };

    expect(collect(files, { components: "68" }).pages[0]?.frontmatter).toEqual({
      description: "About The 68 components.",
      title: "The 68 components",
    });
  });

  it("keeps the code spans of a description in the lead, and the description itself plain", () => {
    const { frontmatter } =
      collect({
        "index.mdx": '---\ntitle: Home\ndescription: "Run `track()` once."\n---\n',
        "guides/a.mdx": page("A"),
        "guides/meta.json": meta(["a"], "Guides"),
        "meta.json": meta(["guides"]),
      }).pages[0] ?? {};

    expect(frontmatter).toMatchObject({ description: "Run track() once.", lead: "Run `track()` once." });
  });

  it("lists the first demo of each component a page's Related links, so its cards load with the page", () => {
    const collection = collect({
      "index.mdx": page("Home", "<Related>\n\n- [Input](/components/form/input), for text.\n\n</Related>"),
      "guides/a.mdx": page("A"),
      "guides/meta.json": meta(["a"], "Guides"),
      "meta.json": meta(["guides"]),
    });

    expect(collection.pages[0]?.demos).toEqual(["input-demo"]);
  });

  it("names a demo by a component or a module file, never a declaration file", () => {
    const collection = collect({
      "demos/button-demo.tsx": "",
      "demos/button.ts": "",
      "demos/env.d.ts": "",
      "guides/a.mdx": page("A"),
      "guides/meta.json": meta(["a"], "Guides"),
      "index.mdx": page("Home"),
      "meta.json": meta(["guides"]),
    });

    expect([...collection.demoNames].toSorted()).toEqual(["button", "button-demo"]);
  });

  it("loads with a page only the demos it renders, not the files it shows the code of", () => {
    const collection = collect({
      "demos/button-demo.tsx": "",
      "demos/button.ts": "",
      "demos/card-demo.tsx": "",
      "index.mdx": page(
        "Home",
        '<ComponentSource name="button" />\n\n<Demo name="card-demo" source="button" />\n\n<ComponentPreview name="button-demo" />',
      ),
      "guides/a.mdx": page("A"),
      "guides/meta.json": meta(["a"], "Guides"),
      "meta.json": meta(["guides"]),
    });

    expect(collection.pages[0]?.demos).toEqual(["card-demo", "button-demo"]);
  });

  it("gives a section index one TOC entry per group, after the headings above it", () => {
    const collection = collect({
      "examples/basics/a.mdx": page("A"),
      "examples/basics/meta.json": meta(["a"], "Basics"),
      "examples/index.mdx": page("Examples", "## Before\n\n<SectionIndex />"),
      "examples/lifecycle/b.mdx": page("B"),
      "examples/lifecycle/meta.json": meta(["b"], "Lifecycle"),
      "examples/loose.mdx": page("Loose"),
      "examples/meta.json": meta(["loose", "lifecycle", "basics"], "Examples"),
      "meta.json": meta(["examples"]),
    });

    expect(collection.pages.find((entry) => entry.url === "/examples")?.toc).toEqual([
      { depth: 2, id: "before", title: "Before" },
      { depth: 2, id: "lifecycle", title: "Lifecycle" },
      { depth: 2, id: "basics", title: "Basics" },
    ]);
  });

  it("adds no group entries for a SectionIndex outside a section's index page", () => {
    const collection = collect({
      "examples/basics/a.mdx": page("A"),
      "examples/basics/meta.json": meta(["a"], "Basics"),
      "examples/index.mdx": page("Examples"),
      "examples/meta.json": meta(["overview", "basics"], "Examples"),
      "examples/overview.mdx": page("Overview", "## Before\n\n<SectionIndex />"),
      "meta.json": meta(["examples"]),
    });

    expect(collection.pages.find((entry) => entry.url === "/examples/overview")?.toc).toEqual([
      { depth: 2, id: "before", title: "Before" },
    ]);
  });

  it.each([
    [
      "a folder without meta.json",
      { "guides/first.mdx": page("First"), "meta.json": meta(["guides"]) },
      /has a meta\.json/,
    ],
    [
      "a page left out of pages",
      { "a.mdx": page("A"), "extra.mdx": page("Extra"), "meta.json": meta(["a"]) },
      /page "extra\.mdx" is not listed/,
    ],
    [
      "a folder left out of pages",
      {
        "a.mdx": page("A"),
        "guides/a.mdx": page("A"),
        "guides/meta.json": meta(["a"], "Guides"),
        "meta.json": meta(["a"]),
      },
      /folder "guides" is not listed/,
    ],
    ["a name with no page or folder", { "meta.json": meta(["missing"]) }, /"missing" names no page or folder/],
    [
      "index listed in pages",
      { "index.mdx": page("Home"), "meta.json": meta(["index"]) },
      /"index" is the folder's own page/,
    ],
    [
      "a folder meta.json without a title",
      { "guides/a.mdx": page("A"), "guides/meta.json": meta(["a"]), "meta.json": meta(["guides"]) },
      /a folder's meta\.json has a "title"/,
    ],
    ["an invalid meta.json", { "meta.json": JSON.stringify({ pages: "nope" }) }, /meta\.json:/],
    [
      "frontmatter that fails its schema",
      { "a.mdx": "---\ntitle: A\n---\n\nBody.\n", "meta.json": meta(["a"]) },
      /Frontmatter/,
    ],
    [
      "frontmatter that names a fact the site does not compute",
      { "a.mdx": page("A"), "index.mdx": page('"{{components}} components"'), "meta.json": meta(["a"]) },
      /No fact "components"/,
    ],
  ])("rejects %s", (_case, files, message) => {
    expect(() => collect(files)).toThrow(message);
  });
});
