#!/usr/bin/env node
import path from "node:path";
import { parseArgs } from "node:util";

import { postbuild } from "#node/postbuild";

const { values } = parseArgs({
  options: {
    docs: { type: "string" },
    output: { type: "string" },
    "site-url": { type: "string" },
  },
});

if (values.docs === undefined || values.output === undefined || values["site-url"] === undefined) {
  console.error("Usage: docs-shell-postbuild --docs <dir> --output <static dir> --site-url <origin>");
  process.exit(2);
}

try {
  const report = await postbuild({
    docsDir: path.resolve(values.docs),
    outputDir: path.resolve(values.output),
    siteUrl: values["site-url"],
  });

  console.log(
    `docs-shell-postbuild: ${String(report.pages)} pages checked, ${String(report.markdownFiles)} Markdown files, ${String(report.searchRecords)} pages indexed`,
  );
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
