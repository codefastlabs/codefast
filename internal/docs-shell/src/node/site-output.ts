import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

import { collectDocs, DEMOS_FOLDER } from "@internal/docs-content/collect";
import { buildLlmsTxt, pageToMarkdown } from "@internal/docs-content/markdown";
import type { PageToMarkdownOptions } from "@internal/docs-content/markdown";
import { markdownPath } from "@internal/docs-content/paths";
import * as pagefind from "pagefind";
import type { Plugin } from "vite";

import type { DocsPrerender } from "#node/prerender";
import { siteSources } from "#node/site-sources";
import type { SiteId } from "#site-origin";
import { resolveSiteOrigin } from "#site-origin";

/**
 * Options for {@link writeSiteOutput}.
 *
 * @since 0.0.1
 */
export interface SiteOutputOptions {
  /** The pages of the package's API reference, for the `.md` twin of a page that shows `<Props>`. */
  readonly apiPages?: PageToMarkdownOptions["apiPages"];
  /** The site's authored docs folder. */
  readonly docsDir: string;
  /** The `{{name}}` values its pages may name: the `.md` twins and `llms.txt` show them filled. */
  readonly facts?: Readonly<Record<string, string>> | undefined;
  /** What the `.md` twin of an `<InstallCommand>` installs. */
  readonly installPackages?: PageToMarkdownOptions["installPackages"];
  /** The reference the `.md` twin of a `<Reference>` links. */
  readonly reference?: PageToMarkdownOptions["reference"];
  /** The folder the prerendered pages are in: the client environment's `build.outDir`. */
  readonly outputDir: string;
  /** Every URL path the site prerendered, for the sitemap. */
  readonly paths: ReadonlyArray<string>;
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

function escapeXml(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");
}

/**
 * Writes beside the prerendered pages what Start cannot: `.md` twins, `llms.txt`, the sitemap, `robots.txt` and the
 * Pagefind index, which reads the pages' HTML.
 *
 * @since 0.0.1
 */
export async function writeSiteOutput(options: SiteOutputOptions): Promise<SiteOutputReport> {
  const { docsDir, outputDir } = options;
  const siteUrl = options.siteUrl.replace(/\/$/, "");
  const { pages } = collectDocs({ docsDir, facts: options.facts });
  const home = pages.find((page) => page.slug === "");

  if (!home) {
    throw new Error(`${docsDir} has no index.mdx`);
  }

  const demosDir = path.join(docsDir, DEMOS_FOLDER);
  const { examplesDir } = siteSources(docsDir);

  for (const page of pages) {
    const file = path.join(outputDir, markdownPath(page.slug));

    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(
      file,
      pageToMarkdown(page, {
        apiPages: options.apiPages,
        demosDir,
        examplesDir,
        facts: options.facts,
        installPackages: options.installPackages,
        pages,
        reference: options.reference,
      }),
    );
  }

  writeFileSync(
    path.join(outputDir, "llms.txt"),
    buildLlmsTxt({ description: home.frontmatter.description, pages, siteUrl, title: home.frontmatter.title }),
  );

  const urls = options.paths.map(
    (url) => `  <url><loc>${escapeXml(`${siteUrl}${url === "/" ? "" : url}`)}</loc></url>`,
  );

  writeFileSync(
    path.join(outputDir, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`,
  );

  writeFileSync(path.join(outputDir, "robots.txt"), `User-agent: *\nAllow: /\n\nSitemap: ${siteUrl}/sitemap.xml\n`);

  return { markdownFiles: pages.length, searchRecords: await writeSearchIndex(outputDir) };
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

/**
 * Options for {@link docsSiteOutput}.
 *
 * @since 0.0.1
 */
export interface DocsSiteOutputOptions {
  /** Reads the package's API reference, for the `.md` twin of a page that shows `<Props>`. */
  readonly apiPages?: (() => Promise<NonNullable<PageToMarkdownOptions["apiPages"]>>) | undefined;
  readonly docsDir: string;
  /** The `{{name}}` values its pages may name: the `.md` twins and `llms.txt` show them filled. */
  readonly facts?: Readonly<Record<string, string>> | undefined;
  /** What the `.md` twin of an `<InstallCommand>` installs. */
  readonly installPackages?: PageToMarkdownOptions["installPackages"];
  /** The reference the `.md` twin of a `<Reference>` links. */
  readonly reference?: PageToMarkdownOptions["reference"];
  /** The plan Start prerendered from, whose pages must all have been written. */
  readonly prerender: DocsPrerender;
  readonly site: SiteId;
}

/**
 * The last step of a docs site build: once Start has prerendered, fails unless every planned page was written, then
 * writes {@link writeSiteOutput}'s files into the same folder.
 *
 * @remarks
 * - It runs in `buildApp` after Start's own post-build hook, which is where prerendering happens: both are
 *   `enforce: "post"` and `order: "post"`, and this plugin comes later in the list.
 * - The folder is the client environment's `build.outDir`, the one Start writes pages to and Nitro's preset chose, so it
 *   follows the preset instead of naming `.vercel/output/static`.
 * - The origin is {@link resolveSiteOrigin} over Vite's env, the same value the pages' links between sites use.
 *
 * @since 0.0.1
 */
export function docsSiteOutput(options: DocsSiteOutputOptions): Plugin {
  return {
    apply: "build",
    buildApp: {
      async handler(builder) {
        const client = builder.environments["client"];

        if (client === undefined) {
          throw new Error('docs-shell: Vite has no "client" environment; is tanstackStart() loaded?');
        }

        const unrendered = options.prerender.unrendered();

        if (unrendered.length > 0) {
          throw new Error(`docs-shell: these pages were not prerendered:\n  ${unrendered.join("\n  ")}`);
        }

        const outputDir = path.resolve(client.config.root, client.config.build.outDir);
        const siteUrl = resolveSiteOrigin(options.site, builder.config.env);
        const report = await writeSiteOutput({
          apiPages: await options.apiPages?.(),
          docsDir: options.docsDir,
          facts: options.facts,
          installPackages: options.installPackages,
          outputDir,
          paths: options.prerender.paths,
          reference: options.reference,
          siteUrl,
        });

        builder.config.logger.info(
          `docs-shell: ${String(options.prerender.paths.length)} pages prerendered, ${String(report.markdownFiles)} Markdown files, ${String(report.searchRecords)} pages indexed for ${siteUrl}`,
        );
      },
      order: "post",
    },
    enforce: "post",
    name: "docs-shell:site-output",
  };
}
