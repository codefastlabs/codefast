import { SERVER_ONLY_SUBPATHS } from "@codefast/tracking/tooling/import-protection";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    tanstackStart({
      importProtection: { client: { specifiers: [...SERVER_ONLY_SUBPATHS] } },
    }),
  ],
});
