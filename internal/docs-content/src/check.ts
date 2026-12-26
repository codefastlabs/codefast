/** Holds a package's pages to what a site's build asks of them, without building the site. */

import { readFileSync } from "node:fs";
import path from "node:path";

import { unified } from "unified";
import { VFile } from "vfile";

import { collectDocs, DEMOS_FOLDER } from "#collect";
import { pagePlugins } from "#page-plugins";
import { parseSource } from "#parse-page";
import { docsMarkdown } from "#vite-plugin";
import type { DocsContentOptions } from "#vite-plugin";

/**
 * What is wrong with the pages that `docsContent` would compile with the same options, a line per page: a tag, link,
 * demo, example or region that does not exist. Once every page is right, each is written as Markdown too, which needs
 * the API reference: a prop it lacks, or an export its outline leaves out, is a line of its own.
 *
 * @remarks
 * Every page goes through the plugins of its compile. The HTML and its highlighting are left out: they take most of the
 * time, and no page that passes the plugins can get them wrong.
 *
 * @throws Error when a page's frontmatter or a folder's `meta.json` is invalid, as the build does.
 *
 * @since 0.0.1
 */
export async function checkDocs(options: DocsContentOptions): Promise<Array<string>> {
  const { docsDir, examplesDir, facts = {}, generatedPages = [], repoRoot } = options;
  const { demoNames, pages } = collectDocs({ docsDir, facts });
  const processor = unified().use(
    pagePlugins({
      demoNames,
      demosDir: path.join(docsDir, DEMOS_FOLDER),
      displayRoot: repoRoot,
      examplesDir,
      facts,
      pageUrls: new Set([...pages.map((page) => page.url), ...generatedPages]),
    }),
  );
  const problems: Array<string> = [];

  for (const { file } of pages) {
    const source = new VFile({ path: file, value: readFileSync(file, "utf8") });

    try {
      await processor.run(parseSource(source), source);
    } catch (error) {
      problems.push(problemOn(file, error));
    }
  }

  if (problems.length === 0) {
    try {
      for (const page of pages) {
        await docsMarkdown(page, pages, options);
      }
    } catch (error) {
      problems.push(messageOf(error));
    }
  }

  return problems;
}

/** The message of an error met on a page, with the page in front; most plugins give the place on it too. */
function problemOn(file: string, error: unknown): string {
  const message = messageOf(error);

  return message.startsWith(file) ? message : `${file}: ${message}`;
}

function messageOf(error: unknown): string {
  return String(error).replace(/^Error: /, "");
}
