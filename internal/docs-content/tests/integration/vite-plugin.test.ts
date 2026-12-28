import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

import { build, createServer } from "vite";
import type { Rolldown } from "vite";

import { NO_COMMENT } from "#tests/support/api";
import type { DocsFixture } from "#tests/support/docs-fixture";
import { BUTTON_DEMO, meta, page, writeDocsFixture } from "#tests/support/docs-fixture";
import { ENGLISH, IN_BOTH, IN_ENGLISH, VIETNAMESE } from "#tests/support/words";
import { docsContent, highlightCode } from "#vite-plugin";
import type { DocsContentOptions } from "#vite-plugin";

const SYMBOL = {
  comment: NO_COMMENT,
  declaredIn: "dist/box.d.ts",
  importPath: "@fixture/box",
  kinds: ["function" as const],
  signature: "",
};

let fixture: DocsFixture | undefined;

afterEach(() => {
  fixture?.remove();
  fixture = undefined;
});

/** Builds an SSR bundle whose entry re-exports the modules of the pages, the way a site's routes import them. */
async function buildSite(
  files: Readonly<Record<string, string>>,
  options: Partial<DocsContentOptions> = {},
): Promise<Array<Rolldown.OutputChunk>> {
  fixture = writeDocsFixture(files);

  const entry = path.join(fixture.root, "entry.ts");

  writeFileSync(
    entry,
    [
      'export { demos, manifest, pages } from "virtual:docs-content/pages";',
      'export { translations } from "virtual:docs-content/translations";',
      "",
    ].join("\n"),
  );

  const result = await build({
    build: {
      rolldownOptions: { external: [/^react(?:\/|$)/] },
      ssr: entry,
      write: false,
    },
    configFile: false,
    logLevel: "silent",
    plugins: [docsContent({ docsDir: fixture.docsDir, languages: IN_ENGLISH, repoRoot: fixture.root, ...options })],
    root: fixture.root,
  });
  const outputs = Array.isArray(result) ? result : [result];

  return outputs.flatMap((output) =>
    "output" in output ? output.output.filter((item): item is Rolldown.OutputChunk => item.type === "chunk") : [],
  );
}

/**
 * A real Vite build with MDX and Shiki; on a loaded CI runner it can pass the 5 s default.
 */
const BUILD_TIMEOUT_MS = 30_000;

describe("docsContent", { timeout: BUILD_TIMEOUT_MS }, () => {
  it("compiles each page to its own chunk behind import(), with demo sources highlighted at build time", async () => {
    const chunks = await buildSite({
      "demos/button-demo.tsx": BUTTON_DEMO,
      "en/guides/first.mdx": page("First", '<ComponentSource name="button-demo" />'),
      "en/guides/meta.json": meta(["first"], "Guides"),
      "en/index.mdx": page("Home"),
      "en/meta.json": meta(["guides"]),
    });
    const entry = chunks.find((chunk) => chunk.isEntry);
    const pageChunks = chunks.filter((chunk) => chunk.facadeModuleId?.endsWith(".mdx") === true);

    expect(entry?.dynamicImports).toHaveLength(2);
    expect(pageChunks.map((chunk) => path.basename(chunk.facadeModuleId ?? "")).toSorted()).toEqual([
      "first.mdx",
      "index.mdx",
    ]);

    const first = pageChunks.find((chunk) => chunk.facadeModuleId?.endsWith("first.mdx") === true);

    expect(first?.code).toContain("--shiki-dark");
    expect(first?.code).toContain("docs/demos/button-demo.tsx");
  });

  it("keeps the pages of another language out of the English chunks, and the English ones out of its own", async () => {
    const chunks = await buildSite(
      {
        "en/guides/first.mdx": page("First"),
        "en/guides/meta.json": meta(["first"], "Guides"),
        "en/index.mdx": page("Home"),
        "en/meta.json": meta(["guides"]),
        "vi/guides/meta.json": JSON.stringify({ title: "Hướng dẫn" }),
        "vi/index.mdx": page("Trang chủ"),
      },
      { languages: IN_BOTH },
    );
    const translation = chunks.find((chunk) => chunk.code.includes('"Hướng dẫn"'));
    const files = (names: ReadonlyArray<string> = []) =>
      chunks
        .filter((chunk) => names.includes(chunk.fileName) && chunk.facadeModuleId?.endsWith(".mdx") === true)
        .map((chunk) => path.relative(fixture?.docsDir ?? "", chunk.facadeModuleId ?? ""))
        .toSorted();

    expect(translation?.isEntry).toBe(false);
    expect(files(chunks.find((chunk) => chunk.isEntry)?.dynamicImports)).toEqual([
      "en/guides/first.mdx",
      "en/index.mdx",
    ]);
    expect(files(translation?.dynamicImports)).toEqual(["vi/index.mdx"]);
  });

  it("bundles only the demos a page runs, so a file shown as code may import what no browser can load", async () => {
    const chunks = await buildSite({
      "demos/button-demo.tsx": BUTTON_DEMO,
      "demos/server.ts": 'import "a-package-only-a-server-has";\n',
      "en/index.mdx": page("Home", '<ComponentPreview name="button-demo" />\n\n<ComponentSource name="server" />'),
      "en/meta.json": meta(["other"]),
      "en/other.mdx": page("Other"),
    });
    const modules = chunks.flatMap((chunk) => chunk.moduleIds.map((id) => path.basename(id)));

    expect(modules).toContain("button-demo.tsx");
    expect(modules).not.toContain("server.ts");
  });

  it("hands out its pages and their Markdown, as the docs and the API reference are now", async () => {
    let description = "Before the edit.";

    fixture = writeDocsFixture({
      "en/components/box.mdx": page("Box", '<Props pick="Box: label" />'),
      "en/components/meta.json": meta(["box"], "Components"),
      "en/index.mdx": page("Home"),
      "en/meta.json": meta(["components"]),
    });

    const { docsDir, root } = fixture;
    const apiPages = () =>
      Promise.resolve([
        {
          category: "Layout",
          description: "A box.",
          slug: "box",
          symbols: [
            { ...SYMBOL, members: [], name: "Box" },
            {
              ...SYMBOL,
              members: [
                {
                  ...NO_COMMENT,
                  kind: "property" as const,
                  name: "label",
                  optional: true,
                  readonly: false,
                  signature: "",
                  summary: [{ content: [{ kind: "text" as const, text: description }], kind: "paragraph" as const }],
                  type: "string",
                },
              ],
              name: "BoxProps",
            },
          ],
          title: "Box",
        },
      ]);
    const content = docsContent({ apiPages, docsDir, languages: IN_ENGLISH, repoRoot: root });
    const markdown = async (slug: string) => {
      const found = content.api.pages().find((candidate) => candidate.slug === slug);

      return found && (await content.api.markdown(found));
    };
    const server = await createServer({
      configFile: false,
      logLevel: "silent",
      plugins: [content],
      root,
      server: { middlewareMode: true, ws: false },
    });

    try {
      expect(await markdown("components/box")).toContain("Before the edit.");
      expect(await markdown("guide")).toBeUndefined();

      description = "After the edit.";
      writeFileSync(path.join(docsDir, "en/guide.mdx"), page("Guide"));
      writeFileSync(path.join(docsDir, "en/meta.json"), meta(["components", "guide"]));
      // What the watcher says of a new file, said here so that the test does not wait for it to be found.
      server.watcher.emit("all", "add", path.join(docsDir, "en/guide.mdx"));

      expect(await markdown("components/box")).toContain("After the edit.");
      expect(await markdown("guide")).toBe("# Guide\n\nAbout Guide.\n\nBody.\n");
    } finally {
      await server.close();
    }
  });

  it("hands out the pages of each language, and writes a translation with what the site gives its language", async () => {
    fixture = writeDocsFixture({
      "en/index.mdx": page("Home", '{{count}} pages.\n\n<PageLink href="/start" label="Start" />'),
      "en/meta.json": meta(["start"]),
      "en/start.mdx": page("Start", '<Reference description="Every one." />'),
      "vi/index.mdx": page("Trang chủ", '{{count}} trang.\n\n<PageLink href="/start" label="Bắt đầu" />'),
    });

    const { api } = docsContent({
      docsDir: fixture.docsDir,
      generatedPages: ["/presets"],
      languages: {
        en: {
          facts: { count: "two" },
          reference: { href: "/presets", title: "Preset reference" },
          words: ENGLISH,
        },
        vi: {
          facts: { count: "hai" },
          reference: { href: "/presets", title: "Tra cứu preset" },
          words: VIETNAMESE,
        },
      },
      repoRoot: fixture.root,
    });
    const written = (language?: string) => Promise.all(api.pages(language).map((entry) => api.markdown(entry)));

    expect(api.languages).toEqual(["vi"]);
    expect(await written()).toEqual([
      "# Home\n\nAbout Home.\n\ntwo pages.\n\n[Start](/start)\n",
      "# Start\n\nAbout Start.\n\n[Preset reference](/presets) — Every one.\n",
    ]);
    expect(await written("vi")).toEqual([
      "# Trang chủ\n\nAbout Trang chủ.\n\nhai trang.\n\n[Bắt đầu](/vi/start)\n",
      // The page has no translation yet, so it is the English one.
      "# Start\n\nAbout Start.\n\n[Preset reference](/presets) — Every one.\n",
    ]);
  });

  it("compiles a translation again when its English page is edited, so its outline is held to the edit", async () => {
    fixture = writeDocsFixture({
      "en/a.mdx": page("A"),
      "en/index.mdx": page("Home", "## New"),
      "en/meta.json": meta(["a"]),
      "vi/index.mdx": page("Trang chủ", "## Mới"),
    });

    const { docsDir, root } = fixture;
    const server = await createServer({
      configFile: false,
      logLevel: "silent",
      plugins: [docsContent({ docsDir, languages: IN_BOTH, repoRoot: root })],
      root,
      server: { middlewareMode: true, ws: false },
    });
    const load = async (id: string) => (await server.transformRequest(id, { ssr: true }))?.code;
    const edit = (file: string, text: string) => {
      writeFileSync(path.join(docsDir, file), text);
      server.watcher.emit("all", "change", path.join(docsDir, file));
    };

    try {
      expect(await load(path.join(docsDir, "vi/index.mdx"))).toContain('id: "new"');
      expect(await load("virtual:docs-content/translations/vi")).toContain("Trang chủ");

      edit("en/index.mdx", page("Home", "## Newer"));
      expect(await load(path.join(docsDir, "vi/index.mdx"))).toContain('id: "newer"');

      edit("vi/index.mdx", page("Trang nhà", "## Mới"));
      expect(await load("virtual:docs-content/translations/vi")).toContain("Trang nhà");

      edit("en/index.mdx", page("Home", "No heading."));
      await expect(load(path.join(docsDir, "vi/index.mdx"))).rejects.toThrow("The English page ends before");
    } finally {
      await server.close();
    }
  });

  it("compiles a page again when any file of its example is edited, added or removed, in a subfolder too", async () => {
    fixture = writeDocsFixture({
      "en/index.mdx": page("Home", '<Example name="01-shop" />'),
      "en/meta.json": meta(["other"]),
      "en/other.mdx": page("Other"),
    });

    const { docsDir, root } = fixture;
    const examplesDir = path.join(root, "examples");
    const write = (file: string, text: string) => {
      mkdirSync(path.dirname(path.join(examplesDir, file)), { recursive: true });
      writeFileSync(path.join(examplesDir, file), text);
    };

    write("01-shop/main.ts", 'import "./domain/money";\n');
    write("01-shop/output.txt", "paid\n");
    write("01-shop/domain/money.ts", "export const price = 1;\n");

    const server = await createServer({
      configFile: false,
      logLevel: "silent",
      plugins: [docsContent({ docsDir, examplesDir, languages: IN_ENGLISH, repoRoot: root })],
      root,
      server: { middlewareMode: true, ws: false },
    });
    const compiled = async () => {
      const result = await server.transformRequest(path.join(docsDir, "en/index.mdx"), { ssr: true });

      return result?.code;
    };

    try {
      expect(await compiled()).toContain("price = 1;");

      write("01-shop/domain/money.ts", "export const price = 2;\n");
      server.watcher.emit("all", "change", path.join(examplesDir, "01-shop/domain/money.ts"));
      expect(await compiled()).toContain("price = 2;");

      write("01-shop/domain/tax.ts", "export const rate = 3;\n");
      server.watcher.emit("all", "add", path.join(examplesDir, "01-shop/domain/tax.ts"));
      expect(await compiled()).toContain("rate = 3;");

      rmSync(path.join(examplesDir, "01-shop/domain/tax.ts"));
      server.watcher.emit("all", "unlink", path.join(examplesDir, "01-shop/domain/tax.ts"));
      expect(await compiled()).not.toContain("rate = 3;");
    } finally {
      await server.close();
    }
  });

  it("runs the guard before demo sources are read, so a missing demo fails with the guard's message", async () => {
    await expect(
      buildSite({
        "en/a.mdx": page("A", '<ComponentPreview name="nope-demo" />'),
        "en/meta.json": meta(["a"]),
      }),
    ).rejects.toThrow(/matches no demo file/);
  });
});

describe("highlightCode", () => {
  it("gives a snippet's lines alone, with both color schemes and no box of its own", async () => {
    const html = await highlightCode("const a = 1;\nconst b = 2;", "ts");

    expect(html.split("\n").map((line) => line.startsWith('<span class="line">'))).toEqual([true, true]);
    expect(html).toContain("--shiki-dark");
    // Shiki's own `<pre>` would be a second Tab stop, without a name.
    expect(html).not.toMatch(/<pre|<code|tabindex/);
  });
});
