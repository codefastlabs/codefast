// #region config
// Optional — every command works with no config.
import type { CodefastConfig } from "@codefast/cli";

export default {
  exports: {
    "@acme/ui": { strip: "./components/" },
    "@apps/*": false,
  },
  since: { "@apps/*": false },
  audit: {
    imports: {
      rules: [{ module: "react", ban: ["namespace", "default"], message: "Import React by name" }],
    },
    props: false,
  },
  // Runs after any command wrote files, with their absolute paths.
  afterWrite: ({ command, files }) => {
    console.log(`${command} wrote ${String(files.length)} files`);
  },
} satisfies CodefastConfig;
// #endregion
