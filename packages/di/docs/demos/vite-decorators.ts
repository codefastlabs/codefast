import babel, { defineRolldownBabelPreset } from "@rolldown/plugin-babel";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [
    babel({
      presets: [
        defineRolldownBabelPreset({
          preset: () => ({ plugins: [["@babel/plugin-proposal-decorators", { version: "2023-11" }]] }),
          // Babel then skips every file that cannot hold a decorator.
          rolldown: { filter: { code: "@" } },
        }),
      ],
    }),
  ],
});
