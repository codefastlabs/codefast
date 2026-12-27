// @vitest-environment node
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { docsContent } from "@internal/docs-content/vite-plugin";
import { createServer } from "vite";
import type { Plugin, ViteDevServer } from "vite";

import { contentWords } from "#node/content-words";
import { docsPrerender } from "#node/prerender";
import { docsSiteOutput } from "#node/site-output";

/** Answers every address with a page, as Nitro does in a site's dev server. */
const ANSWERS_EVERYTHING: Plugin = {
  name: "answers-everything",
  configureServer(server) {
    server.middlewares.use((_request, response) => {
      response.setHeader("content-type", "text/html");
      response.end("<p>A page</p>");
    });
  },
};

describe("docsSiteOutput in dev", () => {
  let root = "";
  let server: ViteDevServer;

  async function get(address: string) {
    const response = await fetch(new URL(address, server.resolvedUrls?.local[0]));

    return { body: await response.text(), status: response.status, type: response.headers.get("content-type") };
  }

  beforeAll(async () => {
    root = mkdtempSync(path.join(tmpdir(), "docs-shell-dev-"));

    const docsDir = path.join(root, "docs");

    mkdirSync(path.join(docsDir, "en"), { recursive: true });
    writeFileSync(path.join(docsDir, "en/meta.json"), JSON.stringify({ pages: ["start", "box"] }));
    writeFileSync(path.join(docsDir, "en/index.mdx"), "---\ntitle: Home\ndescription: The home page.\n---\n");
    writeFileSync(
      path.join(docsDir, "en/start.mdx"),
      "---\ntitle: Start\ndescription: Where to start.\n---\n\nHere.\n",
    );
    writeFileSync(
      path.join(docsDir, "en/box.mdx"),
      '---\ntitle: Box\ndescription: A box.\n---\n\n<Props pick="Box: label" />\n',
    );

    mkdirSync(path.join(docsDir, "vi"));
    writeFileSync(
      path.join(docsDir, "vi/start.mdx"),
      "---\ntitle: Bắt đầu\ndescription: Bắt đầu ở đâu.\n---\n\nỞ đây.\n",
    );

    const content = docsContent({
      docsDir,
      languages: { en: { words: contentWords("en") }, vi: { words: contentWords("vi") } },
      repoRoot: root,
    });
    const prerender = docsPrerender({ content: content.api, generatedPages: [] });

    server = await createServer({
      configFile: false,
      logLevel: "silent",
      plugins: [content, ANSWERS_EVERYTHING, docsSiteOutput({ content: content.api, prerender, site: "ui" })],
      root,
      server: { host: "127.0.0.1", ws: false },
    });
    await server.listen(0);
  });

  afterAll(async () => {
    await server.close();
    rmSync(root, { force: true, recursive: true });
  });

  it("answers the address of a page's Markdown, ahead of a server that answers every address", async () => {
    const type = "text/markdown; charset=utf-8";

    expect(await get("/index.md")).toEqual({ body: "# Home\n\nThe home page.\n", status: 200, type });
    expect(await get("/start.md?from=menu")).toEqual({
      body: "# Start\n\nWhere to start.\n\nHere.\n",
      status: 200,
      type,
    });
  });

  it("answers with a translation under the prefix of its language", async () => {
    expect(await get("/vi/start.md")).toMatchObject({ body: "# Bắt đầu\n\nBắt đầu ở đâu.\n\nỞ đây.\n", status: 200 });
  });

  it("leaves every other address to the site", async () => {
    const page = { body: "<p>A page</p>", status: 200, type: "text/html" };

    expect(await get("/start")).toEqual(page);
    expect(await get("/nowhere.md")).toEqual(page);
    // This page has no translation, so its Markdown is at the English address alone.
    expect(await get("/vi/index.md")).toEqual(page);
  });

  it("says which page cannot be written as Markdown", async () => {
    // The page picks props, and this site has no API reference to pick them from.
    expect(await get("/box.md")).toMatchObject({ body: expect.stringContaining("docs/en/box.mdx"), status: 500 });
  });
});
