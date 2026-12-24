/** Serves a package's API reference to a docs site build as virtual modules, one chunk per page. */

import path from "node:path";

import type { Plugin } from "vite";

import { extractPackage } from "#extract";
import { readOutline } from "#outline";
import { buildReference } from "#reference";
import type { ApiReference, Highlight } from "#reference";

/**
 * The module that exports the API overview and a loader per page; `null` on a site without a reference.
 *
 * @since 0.0.0
 */
export const API_INDEX_MODULE_ID = "virtual:docs-api/index";

const PAGE_MODULE_PREFIX = "virtual:docs-api/page/";

/**
 * Options for {@link docsApi}.
 *
 * @since 0.0.0
 */
export interface DocsApiOptions {
  /** Highlights each signature at build time, so no highlighter reaches the browser. */
  readonly highlight?: Highlight | undefined;
  /** Absolute path of the outline, usually `<package>/docs/api.json`. */
  readonly outline: string;
  /** Absolute path of the package whose `dist/` is read. */
  readonly packageDir: string;
  /** Absolute path that source locations are relative to, usually the repository root. */
  readonly repoRoot: string;
}

/**
 * Creates the Vite plugin that builds the API reference from the package's `dist/` inside the site build.
 *
 * @remarks
 * The reference is built once per build and never written to disk. Without options the plugin still serves the
 * modules, with a `null` index, so a site without an API tab compiles the same shell.
 *
 * @since 0.0.0
 */
export function docsApi(options?: DocsApiOptions): Plugin {
  let reference: Promise<ApiReference> | undefined;

  function load(): Promise<ApiReference> {
    if (options === undefined) {
      throw new Error("docs-api: no reference is configured");
    }

    if (reference === undefined) {
      const outline = readOutline(options.outline);
      const extracted = extractPackage({
        entries: outline.entries,
        packageDir: options.packageDir,
        repoRoot: options.repoRoot,
      });

      reference = buildReference(outline, extracted, options.highlight);
    }

    return reference;
  }

  return {
    name: "docs-api",
    async buildStart() {
      if (options !== undefined) {
        this.addWatchFile(options.outline);
        await load();
      }
    },
    configureServer(server) {
      if (options === undefined) {
        return;
      }

      const outline = path.resolve(options.outline);

      server.watcher.add(outline);
      server.watcher.on("change", (file) => {
        if (path.resolve(file) !== outline) {
          return;
        }

        reference = undefined;

        for (const module of server.moduleGraph.idToModuleMap.values()) {
          if (module.id?.startsWith(`\0virtual:docs-api/`)) {
            server.moduleGraph.invalidateModule(module);
          }
        }

        server.ws.send({ type: "full-reload" });
      });
    },
    async load(id) {
      if (id === `\0${API_INDEX_MODULE_ID}`) {
        if (options === undefined) {
          return "export const apiIndex = null;\nexport const apiPages = {};";
        }

        const { index, pages } = await load();
        const loaders = pages.map(
          (page) => `${jsLiteral(page.slug)}: () => import(${jsLiteral(`${PAGE_MODULE_PREFIX}${page.slug}`)})`,
        );

        return `export const apiIndex = ${jsLiteral(index)};\nexport const apiPages = {${loaders.join(",")}};`;
      }

      if (id.startsWith(`\0${PAGE_MODULE_PREFIX}`)) {
        const slug = id.slice(PAGE_MODULE_PREFIX.length + 1);
        const page = (await load()).pages.find((candidate) => candidate.slug === slug);

        if (page === undefined) {
          throw new Error(`docs-api: no API page "${slug}"`);
        }

        return `export default ${jsLiteral(page)};`;
      }

      return undefined;
    },
    resolveId(id) {
      return id === API_INDEX_MODULE_ID || id.startsWith(PAGE_MODULE_PREFIX) ? `\0${id}` : undefined;
    },
  };
}

const UNSAFE_IN_SCRIPT: Readonly<Record<string, string>> = {
  "<": "\\u003C",
  ">": "\\u003E",
  "\u2028": "\\u2028",
  "\u2029": "\\u2029",
};

/**
 * A value as a JavaScript literal for generated module code, with `<`, `>` and the line separators escaped, so no
 * comment or signature text can close a surrounding tag or break the statement.
 */
function jsLiteral(value: unknown): string {
  return JSON.stringify(value).replaceAll(/[<>\u2028\u2029]/g, (character) => UNSAFE_IN_SCRIPT[character] ?? character);
}
