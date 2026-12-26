import { SERVER_ONLY_SUBPATHS } from "@codefast/tracking/tooling/import-protection";
import { docsContent } from "@internal/docs-content/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { nitro } from "nitro/vite";
import type { UserConfig } from "vite";
import { defaultClientConditions } from "vite";

import { docsCommands } from "#node/commands";
import { legacyRedirects } from "#node/legacy-redirects";
import { packageMetadata } from "#node/package-metadata";
import { docsPrerender } from "#node/prerender";
import { docsPresets } from "#node/presets";
import { siteContent } from "#node/site-content";
import { docsSiteOutput } from "#node/site-output";
import { SLASH_REDIRECT } from "#node/slash-redirect";
import { PACKAGE_IDS } from "#package-ids";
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
 * - The site's pages, and all they may name, come from {@link siteContent}, which no site can change.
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
  const { api, docs } = siteContent({
    fromSource: isDev,
    gallery: options.gallery,
    repoRoot: options.repoRoot,
    site: options.site,
  });
  const { docsDir, facts } = docs;
  const prerender = docsPrerender({ docsDir, facts, gallery: options.gallery });

  return {
    plugins: [
      tailwindcss(),
      docsContent(docs),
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
        apiPages: docs.apiPages,
        docsDir,
        facts,
        installPackages: docs.installPackages,
        prerender,
        reference: docs.reference,
        site: options.site,
      }),
    ],
    resolve: {
      conditions: isDev ? ["source", ...defaultClientConditions] : [...defaultClientConditions],
      dedupe: ["react", "react-dom"],
    },
  };
}
