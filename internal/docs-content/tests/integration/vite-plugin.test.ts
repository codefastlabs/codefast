import { writeFileSync } from "node:fs";
import path from "node:path";

import { build, createServer } from "vite";
import type { Rolldown } from "vite";

import type { DocsFixture } from "#tests/support/docs-fixture";
import { BUTTON_DEMO, meta, page, writeDocsFixture } from "#tests/support/docs-fixture";
import { docsContent } from "#vite-plugin";

const SYMBOL = {
  comment: { examples: [], params: [], see: [], summary: [], throws: [] },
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

/** Builds an SSR bundle whose entry re-exports the pages module, the way a site's routes import it. */
async function buildSite(files: Readonly<Record<string, string>>): Promise<Array<Rolldown.OutputChunk>> {
  fixture = writeDocsFixture(files);

  const entry = path.join(fixture.root, "entry.ts");

  writeFileSync(entry, 'export { demos, manifest, pages } from "virtual:docs-content/pages";\n');

  const result = await build({
    build: {
      rolldownOptions: { external: [/^react(?:\/|$)/] },
      ssr: entry,
      write: false,
    },
    configFile: false,
    logLevel: "silent",
    plugins: docsContent({ docsDir: fixture.docsDir, repoRoot: fixture.root }),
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
      "guides/first.mdx": page("First", '<ComponentSource name="button-demo" />'),
      "guides/meta.json": meta(["first"], "Guides"),
      "index.mdx": page("Home"),
      "meta.json": meta(["guides"]),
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

  it("bundles only the demos a page runs, so a file shown as code may import what no browser can load", async () => {
    const chunks = await buildSite({
      "demos/button-demo.tsx": BUTTON_DEMO,
      "demos/server.ts": 'import "a-package-only-a-server-has";\n',
      "index.mdx": page("Home", '<ComponentPreview name="button-demo" />\n\n<ComponentSource name="server" />'),
      "meta.json": meta(["other"]),
      "other.mdx": page("Other"),
    });
    const modules = chunks.flatMap((chunk) => chunk.moduleIds.map((id) => path.basename(id)));

    expect(modules).toContain("button-demo.tsx");
    expect(modules).not.toContain("server.ts");
  });

  it("writes the twins from the API reference, and again after an edit outside docs/", async () => {
    let description = "Before the edit.";

    fixture = writeDocsFixture({
      "../src/box.ts": "export const box = 1;\n",
      "components/box.mdx": page("Box", '<Props pick="Box: label" />'),
      "index.mdx": page("Home"),
      "meta.json": meta(["components"]),
      "components/meta.json": meta(["box"], "Components"),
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
    const server = await createServer({
      configFile: false,
      logLevel: "silent",
      plugins: docsContent({ apiPages, docsDir, repoRoot: root }),
      root,
      server: { middlewareMode: true, ws: false },
    });

    try {
      const twins = async () =>
        (await server.environments.ssr.transformRequest("virtual:docs-content/markdown"))?.code ?? "";

      expect(await twins()).toContain("Before the edit.");

      description = "After the edit.";
      writeFileSync(path.join(root, "src/box.ts"), "export const box = 2;\n");

      await vi.waitFor(async () => expect(await twins()).toContain("After the edit."), { interval: 50, timeout: 5000 });
    } finally {
      await server.close();
    }
  });

  it("runs the guard before demo sources are read, so a missing demo fails with the guard's message", async () => {
    await expect(
      buildSite({
        "a.mdx": page("A", '<ComponentPreview name="nope-demo" />'),
        "meta.json": meta(["a"]),
      }),
    ).rejects.toThrow(/matches no demo file/);
  });
});
