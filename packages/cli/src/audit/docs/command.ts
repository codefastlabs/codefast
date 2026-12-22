import { runDocsAudit } from "#audit/docs/run";
import type { Audit } from "#audit/domain/types";

/**
 * The `audit:docs` audit: the mechanical part of the repo's rules for writing docs.
 *
 * @since 0.17.0
 */
export const docsAudit: Audit = {
  name: "docs",
  configKey: "docs",
  description:
    "Report docs that narrate history, quote performance figures or section numbers, outgrow their caps, or leave a " +
    "decision without a status",
  options: {
    base: {
      value: "ref",
      help: "A git ref to measure the derived docs' net growth against, failing past the configured budget",
    },
  },
  scan: runDocsAudit,
};
