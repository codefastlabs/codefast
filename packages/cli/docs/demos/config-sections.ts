/**
 * The sections of a config that the guides explain, one at a time.
 */
import { defineConfig } from "@codefast/cli";

export default defineConfig({
  // #region exports
  exports: {
    "@acme/ui": {
      // `dist/components/button.js` is imported as `@acme/ui/button`.
      strip: "./components/",
      exclude: ["./internal/*"],
      exports: { "./css/*": "./src/css/*" },
    },
    "@apps/*": false,
  },
  // #endregion
  audit: {
    // #region layers
    layers: {
      packages: {
        // From the bottom up: each layer may import from those before it.
        "@acme/shop": { layers: [["core", "errors.ts"], ["engine"], ["index.ts"]] },
      },
    },
    // #endregion
    // #region imports
    imports: {
      rules: [
        {
          module: "react",
          ban: ["namespace", "default"],
          message: "Import React by name",
        },
      ],
    },
    // #endregion
  },
});
