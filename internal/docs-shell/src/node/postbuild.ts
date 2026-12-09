import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";

import { collectDocs, DEMOS_FOLDER } from "@internal/docs-content/collect";
import type { DocPage } from "@internal/docs-content/collect";
import { buildLlmsTxt, pageToMarkdown } from "@internal/docs-content/markdown";
import { markdownPath } from "@internal/docs-content/paths";
import * as pagefind from "pagefind";

import { apiPaths, siteSources } from "#node/site-sources";

/**
 * Options for {@link postbuild}.
 */
export interface PostbuildOptions {
  /** The site's authored docs folder. */
  readonly docsDir: string;
  /** The folder the host serves static files from, such as `.vercel/output/static`. */
  readonly outputDir: string;
  /** The site's production origin, for `llms.txt` and the sitemap. */
  readonly siteUrl: string;
}

/**
 * What {@link postbuild} wrote.
 */
export interface PostbuildReport {
  readonly markdownFiles: number;
  readonly pages: number;
  readonly searchRecords: number;
}

function htmlFileFor(outputDir: string, page: DocPage): string {
  return path.join(outputDir, page.slug, "index.html");
}

function escapeXml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/**
 * Checks that every page was prerendered, then writes what Start cannot: `.md` twins, `llms.txt`, the sitemap,
 * `robots.txt` and the Pagefind index.
 *
 * @remarks
 * The check reads the docs folder, not Start's own list, so a page Start silently skipped still fails the build. A page
 * whose HTML is not that page's own docs article (`data-page-slug` naming it) fails too: it rendered something else,
 * such as the 404 or another page.
 */
export async function postbuild(options: PostbuildOptions): Promise<PostbuildReport> {
  const { docsDir, outputDir } = options;
  const siteUrl = options.siteUrl.replace(/\/$/, "");
  const { pages } = collectDocs({ docsDir });
  const missing: Array<string> = [];

  for (const page of pages) {
    const file = htmlFileFor(outputDir, page);

    if (!existsSync(file) || !readFileSync(file, "utf8").includes(`data-page-slug="${page.slug}"`)) {
      missing.push(`${page.url} (${path.relative(process.cwd(), file)})`);
    }
  }

  const generated = apiPaths(docsDir);

  for (const url of generated) {
    const slug = url.slice(1);
    const file = path.join(outputDir, slug, "index.html");

    if (!existsSync(file) || !readFileSync(file, "utf8").includes(`data-page-slug="${slug}"`)) {
      missing.push(`${url} (${path.relative(process.cwd(), file)})`);
    }
  }

  if (missing.length > 0) {
    throw new Error(`These pages were not prerendered as docs pages:\n  ${missing.join("\n  ")}`);
  }

  const demosDir = path.join(docsDir, DEMOS_FOLDER);

  for (const page of pages) {
    const file = path.join(outputDir, markdownPath(page.slug));

    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, pageToMarkdown(page, { demosDir, examplesDir: siteSources(docsDir).examplesDir, pages }));
  }

  const home = pages.find((page) => page.slug === "");

  if (!home) {
    throw new Error(`${docsDir} has no index.mdx`);
  }

  writeFileSync(
    path.join(outputDir, "llms.txt"),
    buildLlmsTxt({ description: home.frontmatter.description, pages, siteUrl, title: home.frontmatter.title }),
  );

  const urls = [...pages.map((page) => page.url), ...generated].map(
    (url) => `  <url><loc>${escapeXml(`${siteUrl}${url === "/" ? "" : url}`)}</loc></url>`,
  );

  writeFileSync(
    path.join(outputDir, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
  );

  writeFileSync(path.join(outputDir, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`);

  const searchRecords = await writeSearchIndex(outputDir);

  return { markdownFiles: pages.length, pages: pages.length + generated.length, searchRecords };
}

async function writeSearchIndex(outputDir: string): Promise<number> {
  const { errors, index } = await pagefind.createIndex({ includeCharacters: "@/-." });

  if (!index) {
    throw new Error(`Pagefind could not start: ${errors.join("; ")}`);
  }

  try {
    const added = await index.addDirectory({ glob: "**/*.html", path: outputDir });

    if (added.errors.length > 0) {
      throw new Error(`Pagefind could not index the site: ${added.errors.join("; ")}`);
    }

    const written = await index.writeFiles({ outputPath: path.join(outputDir, "pagefind") });

    if (written.errors.length > 0) {
      throw new Error(`Pagefind could not write its index: ${written.errors.join("; ")}`);
    }

    return added.page_count;
  } finally {
    await pagefind.close();
  }
}
