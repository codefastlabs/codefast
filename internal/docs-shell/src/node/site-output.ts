import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { buildLlmsTxt } from "@internal/docs-content/markdown";
import { languagePath, markdownPath, SOURCE_LANGUAGE } from "@internal/docs-content/paths";
import type { DocsContentPlugin } from "@internal/docs-content/vite-plugin";
import type { Plugin } from "vite";

import { appIconPng, faviconIco, linkPreviewPng } from "#node/brand-pictures";
import { escapeXml } from "#node/escape-xml";
import type { DocsPrerender } from "#node/prerender";
import { writeSearchIndexes } from "#node/search-indexes";
import { LINK_PREVIEW } from "#site/brand";
import type { SiteId } from "#site/site-origin";
import { resolveSiteOrigin } from "#site/site-origin";

/**
 * Options for {@link writeSiteOutput}.
 *
 * @since 0.0.1
 */
export interface SiteOutputOptions {
  /** The site's pages and their Markdown, as `docsContent` hands them out. */
  readonly content: DocsContentPlugin["api"];
  /** The folder the prerendered pages are in: the client environment's `build.outDir`. */
  readonly outputDir: string;
  /** The URL path of every page in the language it is written in, for the sitemap and the search indexes. */
  readonly paths: ReadonlyArray<string>;
  readonly site: SiteId;
  /** The site's origin, for `llms.txt`, the sitemap and `robots.txt`. */
  readonly siteUrl: string;
}

/**
 * What {@link writeSiteOutput} wrote.
 *
 * @since 0.0.1
 */
export interface SiteOutputReport {
  readonly markdownFiles: number;
  readonly searchRecords: number;
}

/** Every page a site has a file of: the English ones, then the translations into each other language. */
function writtenPages(content: DocsContentPlugin["api"]): ReturnType<DocsContentPlugin["api"]["pages"]> {
  return [SOURCE_LANGUAGE, ...content.languages].flatMap((language) =>
    content.pages(language).filter((page) => page.language === language),
  );
}

/**
 * Writes beside the prerendered pages what Start cannot: `.md` twins, an `llms.txt` and a link preview per language, the
 * icons that are no SVG, the sitemap, `robots.txt` and a search index per language, which reads the pages' HTML.
 *
 * @since 0.0.1
 */
export async function writeSiteOutput(options: SiteOutputOptions): Promise<SiteOutputReport> {
  const { content, outputDir } = options;
  const siteUrl = options.siteUrl.replace(/\/$/, "");
  const written = writtenPages(content);
  const write = (address: string, content: Buffer | string): void => {
    const file = path.join(outputDir, address);

    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, content);
  };

  for (const page of written) {
    write(markdownPath(page.slug, page.language), await content.markdown(page));
  }

  for (const language of [SOURCE_LANGUAGE, ...content.languages]) {
    const pages = content.pages(language);
    const home = pages.find((page) => page.slug === "");

    if (!home) {
      throw new Error("docs-shell: the site's docs have no index.mdx");
    }

    const { description, title } = home.frontmatter;

    write(
      languagePath(language, "/llms.txt"),
      buildLlmsTxt({ description, pages, siteUrl, title, words: content.words(language) }),
    );
    write(languagePath(language, LINK_PREVIEW.path), linkPreviewPng({ site: options.site, title }));
  }

  const urls = options.paths.map(
    (url) => `  <url><loc>${escapeXml(`${siteUrl}${url === "/" ? "" : url}`)}</loc></url>`,
  );

  write(
    "/sitemap.xml",
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
  );

  write("/favicon.ico", faviconIco());
  write("/apple-touch-icon.png", appIconPng(180));
  write("/robots.txt", `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`);

  return {
    markdownFiles: written.length,
    searchRecords: await writeSearchIndexes({ content, outputDir, paths: options.paths }),
  };
}

/**
 * Options for {@link docsSiteOutput}.
 *
 * @since 0.0.1
 */
export interface DocsSiteOutputOptions {
  /** The site's pages and their Markdown, as `docsContent` hands them out. */
  readonly content: DocsContentPlugin["api"];
  /** The plan Start prerendered from, whose pages must all have been written. */
  readonly prerender: DocsPrerender;
  readonly site: SiteId;
}

/**
 * Serves what a docs site has beside its pages. A build, once Start has prerendered, fails unless every planned page was
 * written, then writes {@link writeSiteOutput}'s files into the same folder. A dev server writes no file; it answers the
 * address of a page's Markdown with the same text.
 *
 * @remarks
 * - The build runs in `buildApp` after Start's own post-build hook, which is where prerendering happens: both are
 *   `enforce: "post"` and `order: "post"`, and this plugin comes later in the list.
 * - The folder is the client environment's `build.outDir`, the one Start writes pages to and Nitro's preset chose, so it
 *   follows the preset instead of naming `.vercel/output/static`.
 * - The origin is {@link resolveSiteOrigin} over Vite's env, the same value the pages' links between sites use.
 *
 * @since 0.0.1
 */
export function docsSiteOutput(options: DocsSiteOutputOptions): Plugin {
  const { content, prerender, site } = options;

  return {
    buildApp: {
      async handler(builder) {
        const client = builder.environments["client"];

        if (client === undefined) {
          throw new Error('docs-shell: Vite has no "client" environment; is tanstackStart() loaded?');
        }

        const unrendered = prerender.unrendered();

        if (unrendered.length > 0) {
          throw new Error(`docs-shell: these pages were not prerendered:\n  ${unrendered.join("\n  ")}`);
        }

        const outputDir = path.resolve(client.config.root, client.config.build.outDir);
        const siteUrl = resolveSiteOrigin(site, builder.config.env);
        const report = await writeSiteOutput({ content, outputDir, paths: prerender.paths, site, siteUrl });

        builder.config.logger.info(
          `docs-shell: ${String(prerender.startOptions.pages.length)} pages prerendered, ${String(report.markdownFiles)} Markdown files, ${String(report.searchRecords)} pages indexed for ${siteUrl}`,
        );
      },
      order: "post",
    },
    configureServer: {
      handler(server) {
        server.middlewares.use((request, response, next) => {
          const pathname = request.url?.split("?", 1)[0];
          const page = writtenPages(content).find(({ language, slug }) => markdownPath(slug, language) === pathname);

          if (page === undefined) {
            next();

            return;
          }

          content.markdown(page).then((markdown) => {
            response.setHeader("content-type", "text/markdown; charset=utf-8");
            response.end(markdown);
          }, next);
        });
      },
      // Ahead of Nitro, which answers every address of the dev server.
      order: "pre",
    },
    enforce: "post",
    name: "docs-shell:site-output",
  };
}
