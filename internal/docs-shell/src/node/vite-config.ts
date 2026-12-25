import { SERVER_ONLY_SUBPATHS } from "@codefast/tracking/tooling/import-protection";
import { docsApi } from "@internal/docs-api/vite-plugin";
import { docsContent, highlightCode } from "@internal/docs-content/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import type { UserConfig } from "vite";
import { defaultClientConditions } from "vite";

import { commandPaths, docsCommands } from "#node/commands";
import { legacyRedirects } from "#node/legacy-redirects";
import { packageMetadata, readPackagePeers } from "#node/package-metadata";
import { docsPrerender } from "#node/prerender";
import { docsPresets, presetPaths } from "#node/presets";
import { docsSiteOutput } from "#node/site-output";
import { apiPaths, componentPageProblems, galleryPaths, siteDocsDir, siteFacts, siteSources } from "#node/site-sources";
import { SLASH_REDIRECT } from "#node/slash-redirect";
import { installPackages } from "#package-facts";
import { PACKAGE_IDS } from "#package-ids";
import { PRESET_REFERENCE_TITLE, PRESETS_PATH } from "#preset-paths";
import type { SiteId } from "#site-origin";

/**
 * Options for {@link docsSiteConfig}.
 *
 * @since 0.0.1
 */
export interface DocsSiteConfigOptions {
  /** `serve` in dev, `build` otherwise: the `command` Vite passes to a config function. */
  readonly command: "build" | "serve";
  /** Whether the site serves a component gallery under `/components`, built from its API outline. */
  readonly gallery?: boolean | undefined;
  /** Absolute path of the repository root, which shown file paths are relative to. */
  readonly repoRoot: string;
  /** The site being built, whose origin the sitemap, `robots.txt` and `llms.txt` name. */
  readonly site: SiteId;
}

/**
 * The Vite config every docs site builds with: Tailwind, the docs compiler, the API reference, TanStack Start
 * prerendering every page, Nitro for Vercel, React, and the files written beside the prerendered pages.
 *
 * @remarks
 * - The site's pages come from the folder {@link siteDocsDir} gives, which no site can change.
 * - A package with `docs/api.json` gets an API tab built from its `dist/`, one with `examples/` may show them, and one
 *   with `docs/commands.json` gets a Commands tab with its captured runs, and one with `docs/presets.json` a Presets
 *   tab.
 * - In dev the client and Nitro add the `source` condition, so `@codefast/*` and the shell resolve to `src` for HMR, and
 *   the API tab is read from `src/` too.
 * - `/pagefind/**` answers any origin: every site merges every other site's index from the browser.
 * - The hub answers the URLs codefastlabs.com served before it with {@link legacyRedirects}.
 * - A page has one address, without a slash at its end: {@link SLASH_REDIRECT}.
 * - `react` and `react-dom` are traced into the function: CJS-only shims keep a runtime `require("react")`.
 *
 * @since 0.0.1
 */
export function docsSiteConfig(options: DocsSiteConfigOptions): UserConfig {
  const isDev = options.command === "serve";
  const docsDir = siteDocsDir(options.repoRoot, options.site);

  if (options.gallery === true) {
    const problems = componentPageProblems(docsDir);

    if (problems.length > 0) {
      throw new Error(`The component pages are out of step with the API outline:\n- ${problems.join("\n- ")}`);
    }
  }

  const sources = siteSources(docsDir);
  // The counts a page may name as `{{components}}` or `{{palettes}}`, filled in at compile.
  const facts = siteFacts(docsDir);
  const prerender = docsPrerender({ docsDir, facts, gallery: options.gallery });
  const peers = readPackagePeers(options.repoRoot, PACKAGE_IDS);
  // The `.md` twins install a package as its `<InstallCommand>` does on the page.
  const installs = (packageName: string, dev: boolean): Array<string> =>
    installPackages(packageName, peers.get(packageName) ?? [], dev);

  const presets = presetPaths(docsDir);
  const reference = presets.length === 0 ? undefined : { href: PRESETS_PATH, title: PRESET_REFERENCE_TITLE };

  const api = docsApi(
    sources.apiOutline === undefined
      ? undefined
      : {
          fromSource: isDev,
          highlight: highlightCode,
          outline: sources.apiOutline,
          packageDir: sources.packageDir,
          repoRoot: options.repoRoot,
        },
  );

  return {
    plugins: [
      tailwindcss(),
      docsContent({
        apiPages: api.api.pages,
        docsDir,
        examplesDir: sources.examplesDir,
        facts,
        // The API and gallery pages are built from the outline, so a page may link them like its own.
        generatedPages: [
          ...apiPaths(docsDir),
          ...commandPaths(docsDir),
          ...presets,
          ...(options.gallery === true ? galleryPaths(docsDir) : []),
        ],
        installPackages: installs,
        reference,
        repoRoot: options.repoRoot,
      }),
      api,
      docsCommands({ docsDir }),
      docsPresets({ docsDir }),
      packageMetadata({ ids: PACKAGE_IDS, repoRoot: options.repoRoot }),
      tanstackStart({
        importProtection: { client: { specifiers: [...SERVER_ONLY_SUBPATHS] } },
        ...prerender.startOptions,
      }),
      nitro({
        exportConditions: isDev ? ["source", "module"] : ["module"],
        preset: process.env["NITRO_PRESET"] ?? "vercel",
        routeRules: {
          "/pagefind/**": { headers: { "access-control-allow-origin": "*" } },
          ...(options.site === "hub" ? legacyRedirects(options.repoRoot) : {}),
        },
        traceDeps: ["react", "react-dom"],
        vercel: {
          // Nitro puts a site's own routes before the ones it writes.
          config: { routes: [SLASH_REDIRECT], version: 3 },
          immutableStaticFiles: true,
        },
      }),
      viteReact(),
      docsSiteOutput({
        apiPages: api.api.pages,
        docsDir,
        facts,
        installPackages: installs,
        prerender,
        reference,
        site: options.site,
      }),
    ],
    resolve: {
      conditions: isDev ? ["source", ...defaultClientConditions] : [...defaultClientConditions],
      dedupe: ["react", "react-dom"],
    },
  };
}
