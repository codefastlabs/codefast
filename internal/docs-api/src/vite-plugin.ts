/** Serves a package's API reference to a docs site build as virtual modules, one chunk per page. */

import path from "node:path";

import type { Plugin } from "vite";

import { extractPackage } from "#extract";
import type { ApiPage } from "#model";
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
  /** Whether to read the API from `src/` and follow its edits, for a dev server; the built `dist/` is read otherwise. */
  readonly fromSource?: boolean | undefined;
  /** Highlights each signature at build time, so no highlighter reaches the browser. */
  readonly highlight?: Highlight | undefined;
  /** Absolute path of the outline, usually `<package>/docs/api.json`. */
  readonly outline: string;
  /** Absolute path of the documented package. */
  readonly packageDir: string;
  /** Absolute path that source locations are relative to, usually the repository root. */
  readonly repoRoot: string;
}

/**
 * The plugin {@link docsApi} creates; its `api` hands the reference to the other plugins of the build.
 *
 * @since 0.0.0
 */
export interface DocsApiPlugin extends Plugin {
  readonly api: {
    /** Every page of the reference the plugin serves, read once; none on a site without a reference. */
    readonly pages: () => Promise<ReadonlyArray<ApiPage>>;
  };
}

/**
 * Creates the Vite plugin that builds the API reference from the package's declarations inside the site build.
 *
 * @remarks
 * The reference is built once per build and never written to disk. Without options the plugin still serves the
 * modules, with a `null` index, so a site without an API tab compiles the same shell. With `fromSource`, an edit under
 * `src/` has the next page load read the API again; it never reloads the browser, so the edit's own hot update stands.
 *
 * @since 0.0.0
 */
export function docsApi(options?: DocsApiOptions): DocsApiPlugin {
  let reference: Promise<ApiReference> | undefined;

  function load(): Promise<ApiReference> {
    if (options === undefined) {
      throw new Error("docs-api: no reference is configured");
    }

    if (reference === undefined) {
      const outline = readOutline(options.outline);
      const extracted = extractPackage({
        entries: outline.entries,
        fromSource: options.fromSource,
        packageDir: options.packageDir,
        repoRoot: options.repoRoot,
        subpaths: outline.subpaths,
      });

      reference = buildReference(outline, extracted, options.highlight);
    }

    return reference;
  }

  return {
    name: "docs-api",
    api: {
      pages: async () => (options === undefined ? [] : (await load()).pages),
    },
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

      if (options.fromSource === true) {
        server.watcher.add(path.join(options.packageDir, "src"));
      }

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
    hotUpdate({ file, modules }) {
      if (options?.fromSource !== true || !isInside(path.join(options.packageDir, "src"), file)) {
        return undefined;
      }

      reference = undefined;

      const { moduleGraph, name } = this.environment;
      const own = [...moduleGraph.idToModuleMap.values()].filter((module) =>
        module.id?.startsWith("\0virtual:docs-api/"),
      );

      // The browser keeps the reference it has until its next page load; a server environment renders with the new one.
      if (name === "client") {
        for (const module of own) {
          moduleGraph.invalidateModule(module);
        }

        return undefined;
      }

      return [...modules, ...own];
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

function isInside(directory: string, file: string): boolean {
  const relative = path.relative(directory, file);

  return relative !== "" && !relative.startsWith("..") && !path.isAbsolute(relative);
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
