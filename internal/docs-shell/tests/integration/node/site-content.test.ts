// @vitest-environment node
import path from "node:path";

import { checkDocs } from "@internal/docs-content/check";

import { siteContent } from "#node/site-content";
import { PACKAGE_IDS } from "#package-ids";

const repoRoot = path.resolve(import.meta.dirname, "../../../../..");

/** Reads the API reference of the package from its source, which on a loaded CI runner can pass the 5 s default. */
const CHECK_TIMEOUT_MS = 60_000;

describe("siteContent", () => {
  it.each(["hub", ...PACKAGE_IDS] as const)(
    "gives the pages of %s all that they need to compile",
    { timeout: CHECK_TIMEOUT_MS },
    async (site) => {
      const { docs } = siteContent({ fromSource: true, gallery: site === "ui", repoRoot, site });

      await expect(checkDocs(docs)).resolves.toEqual([]);
    },
  );
});
