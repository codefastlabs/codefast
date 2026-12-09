// @vitest-environment node
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { PluginOption } from "vite";

import { docsSiteConfig } from "#node/vite-config";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../..");
const factorySource = path.join(repoRoot, "internal/docs-shell/src/node/vite-config-factory.ts");

async function pluginNames(plugins: ReadonlyArray<PluginOption> | undefined): Promise<Array<string>> {
  const names: Array<string> = [];

  for (const option of plugins ?? []) {
    const plugin = await option;

    if (Array.isArray(plugin)) {
      names.push(...(await pluginNames(plugin)));
    } else if (plugin && typeof plugin === "object" && "name" in plugin) {
      names.push(plugin.name);
    }
  }

  return names;
}

describe("docsSiteConfig", () => {
  it("runs the factory from source in dev and restarts when what it ran changes", async () => {
    const config = await docsSiteConfig({
      command: "serve",
      docsDir: path.join(repoRoot, "packages/di/docs"),
      repoRoot,
    });
    const names = await pluginNames(config.plugins);

    expect(names).toEqual(expect.arrayContaining(["docs-api", "docs-shell:config-source"]));

    const restart = config.plugins?.at(-1);
    const watched: Array<string> = [];

    if (restart && typeof restart === "object" && "configureServer" in restart) {
      const configureServer = restart.configureServer;
      const handler = typeof configureServer === "function" ? configureServer : configureServer?.handler;

      // The hook reads only the watcher off its server, so a stub records what it watches.
      await handler?.call(
        {} as never,
        {
          watcher: {
            add: (files: ReadonlyArray<string>) => watched.push(...files),
            on: () => undefined,
          },
        } as never,
      );
    }

    expect(watched).toEqual(
      expect.arrayContaining([factorySource, path.join(repoRoot, "internal/docs-api/src/vite-plugin.ts")]),
    );
  });
});
