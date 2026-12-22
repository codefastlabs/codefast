import path from "node:path";
import { fileURLToPath } from "node:url";

import { docsSiteConfig } from "@internal/docs-shell/node/vite-config";
import { defineConfig } from "vite";

const appDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig(({ command }) =>
  docsSiteConfig({
    command,
    docsDir: path.resolve(appDir, "../../packages/typescript-config/docs"),
    repoRoot: path.resolve(appDir, "../.."),
    site: "typescript-config",
  }),
);
