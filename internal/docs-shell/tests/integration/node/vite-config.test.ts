// @vitest-environment node
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { PluginOption, UserConfig } from "vite";

import { docsSiteConfig } from "#node/vite-config";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../../../..");
const docsDir = path.join(repoRoot, "packages/di/docs");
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

interface ServerStub {
  readonly change: (file: string) => void;
  readonly restarts: () => number;
  readonly watched: ReadonlyArray<string>;
}

/** Runs the config's last plugin's `configureServer` against a stub that records what it watches and restarts. */
async function configureStub(config: UserConfig): Promise<ServerStub> {
  const restart = config.plugins?.at(-1);
  const watched: Array<string> = [];
  const listeners: Array<(file: string) => void> = [];
  let restarts = 0;

  if (restart && typeof restart === "object" && "configureServer" in restart) {
    const configureServer = restart.configureServer;
    const handler = typeof configureServer === "function" ? configureServer : configureServer?.handler;
    const server = {
      config: { logger: { info: () => undefined } },
      restart: async () => {
        restarts += 1;
      },
      watcher: {
        add: (files: ReadonlyArray<string>) => watched.push(...files),
        on: (_event: string, listener: (file: string) => void) => listeners.push(listener),
      },
    };

    // The hook reads only the logger, `restart` and the watcher off its server.
    await handler?.call({} as never, server as never);
  }

  return {
    change: (file) => {
      for (const listener of listeners) {
        listener(file);
      }
    },
    restarts: () => restarts,
    watched,
  };
}

describe("docsSiteConfig", () => {
  it("runs the factory from source in dev and restarts when what it ran changes", async () => {
    const config = await docsSiteConfig({ command: "serve", docsDir, repoRoot });

    expect(await pluginNames(config.plugins)).toEqual(expect.arrayContaining(["docs-api", "docs-shell:config-source"]));

    const server = await configureStub(config);

    expect(server.watched).toEqual(
      expect.arrayContaining([factorySource, path.join(repoRoot, "internal/docs-api/src/vite-plugin.ts")]),
    );

    server.change(path.join(repoRoot, "packages/di/docs/index.mdx"));
    expect(server.restarts()).toBe(0);

    server.change(factorySource);
    expect(server.restarts()).toBe(1);
  });

  it("imports the factory directly in a build, without the restart plugin", async () => {
    const config = await docsSiteConfig({ command: "build", docsDir, repoRoot });
    const names = await pluginNames(config.plugins);

    expect(names).toContain("docs-api");
    expect(names).not.toContain("docs-shell:config-source");
    expect(config.resolve?.conditions).not.toContain("source");
  });
});
