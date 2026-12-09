import path from "node:path";
import { fileURLToPath } from "node:url";

import type { Plugin, UserConfig } from "vite";
import { runnerImport } from "vite";

import type * as ConfigFactory from "#node/vite-config-factory";
import type { DocsSiteConfigOptions } from "#node/vite-config-factory";

export type { DocsSiteConfigOptions } from "#node/vite-config-factory";

/** The factory's source file, two folders up from this module whether it runs from `src/node` or `dist/node`. */
const FACTORY_SOURCE = fileURLToPath(new URL("../../src/node/vite-config-factory.ts", import.meta.url));

/** Workspace packages, which the factory runs from source in dev like the site's own server code. */
const WORKSPACE_PACKAGES = [/^@codefast\//, /^@internal\//];

/**
 * Loads the Vite config every docs site builds with: a build imports `createDocsSiteConfig` from `dist/`, and dev runs
 * it from `src/`, the copy the dev server renders, through a fresh module runner, so its plugins always serve the
 * virtual modules that source imports; dev restarts when a file the factory ran changes.
 */
export async function docsSiteConfig(options: DocsSiteConfigOptions): Promise<UserConfig> {
  if (options.command === "build") {
    const { createDocsSiteConfig } = await import("#node/vite-config-factory");

    return createDocsSiteConfig(options);
  }

  const { dependencies, module } = await runnerImport<typeof ConfigFactory>(FACTORY_SOURCE, {
    environments: { inline: { resolve: { conditions: ["source"], noExternal: WORKSPACE_PACKAGES } } },
    logLevel: "warn",
  });
  const config = module.createDocsSiteConfig(options);

  return { ...config, plugins: [...(config.plugins ?? []), restartOnChange([FACTORY_SOURCE, ...dependencies])] };
}

/**
 * A dev-only plugin that restarts the server when one of `files` changes.
 */
function restartOnChange(files: ReadonlyArray<string>): Plugin {
  const watched = new Set(files.map((file) => path.resolve(file)));

  return {
    apply: "serve",
    configureServer(server) {
      server.watcher.add([...watched]);
      server.watcher.on("change", (file) => {
        if (!watched.has(path.resolve(file))) {
          return;
        }

        server.config.logger.info(`${path.relative(process.cwd(), file)} changed, restarting server...`, {
          timestamp: true,
        });
        void server.restart();
      });
    },
    name: "docs-shell:config-source",
  };
}
