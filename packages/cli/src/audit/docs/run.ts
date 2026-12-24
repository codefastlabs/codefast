import process from "node:process";

import { readDerivedDocGrowth } from "#audit/docs/base-diff";
import { totalGrowth } from "#audit/docs/domain/doc-growth";
import {
  claudeMdCap,
  isDecisionRecord,
  isPendingChangeset,
  isProposal,
  isSpecDoc,
  isUnauditedDoc,
  mayNarrateHistory,
} from "#audit/docs/domain/doc-zones";
import { DEFAULT_HISTORY_PATTERNS, detectProseFindings } from "#audit/docs/domain/prose-rules";
import {
  detectChangesetLength,
  detectDecisionStatuses,
  detectLineCap,
  detectProposalStatus,
  detectSpecRationale,
} from "#audit/docs/domain/structure-rules";
import { fileScan, findingsIn } from "#audit/domain/findings";
import type { AuditContext, AuditScan, Detection } from "#audit/domain/types";
import type { DocsAuditSection } from "#core/config/schema";
import { AppError, messageFrom } from "#core/errors";
import { relativePosixPath } from "#core/path";
import type { Finding } from "#core/report";
import type { Result } from "#core/result";
import { err, ok } from "#core/result";
import { isMdxFile, walkMarkdownFiles } from "#core/workspace/markdown-walk";

/**
 * The environment variable that approves derived docs growing past the budget.
 *
 * @since 0.17.0
 */
export const GROWTH_APPROVAL_VARIABLE = "CODEFAST_DOCS_GROWTH_APPROVED";

interface DocsRules {
  readonly rootClaudeMdMaxLines: number;
  readonly nestedClaudeMdMaxLines: number;
  readonly historyPatterns: ReadonlyArray<string>;
  readonly growthBudgetLines: number;
}

function rulesFrom(section: false | DocsAuditSection | undefined): DocsRules {
  const configured = section === false ? undefined : section;
  return {
    rootClaudeMdMaxLines: configured?.rootClaudeMdMaxLines ?? 150,
    nestedClaudeMdMaxLines: configured?.nestedClaudeMdMaxLines ?? 40,
    historyPatterns: configured?.historyPatterns ?? DEFAULT_HISTORY_PATTERNS,
    growthBudgetLines: configured?.growthBudgetLines ?? 40,
  };
}

function detectInDoc(file: string, text: string, rules: DocsRules): Array<Detection> {
  const cap = claudeMdCap(file, {
    rootMaxLines: rules.rootClaudeMdMaxLines,
    nestedMaxLines: rules.nestedClaudeMdMaxLines,
  });
  return [
    ...(cap === undefined ? [] : detectLineCap(text, cap)),
    ...detectProseFindings(text, {
      checksHistory: !mayNarrateHistory(file),
      historyPatterns: rules.historyPatterns,
      isMdx: isMdxFile(file),
    }),
    ...(isSpecDoc(file) ? detectSpecRationale(text) : []),
    ...(isDecisionRecord(file) ? detectDecisionStatuses(text) : []),
    ...(isProposal(file) ? detectProposalStatus(text) : []),
    ...(isPendingChangeset(file) ? detectChangesetLength(text) : []),
  ];
}

function growthFindings(context: AuditContext, base: string, rules: DocsRules): Result<Array<Finding>, AppError> {
  if (process.env[GROWTH_APPROVAL_VARIABLE] === "1") {
    return ok([]);
  }
  const growth = readDerivedDocGrowth(context.fs, {
    rootDir: context.workspace.rootDir,
    base,
    pathspec: context.target.relativePath,
  });
  if (!growth.ok) {
    return growth;
  }
  const { netLines, largest } = totalGrowth(growth.value);
  if (netLines <= rules.growthBudgetLines || largest === undefined) {
    return ok([]);
  }
  return ok([
    {
      file: largest.file,
      line: 1,
      text: `+${netLines} lines of derived docs since ${base}`,
      message:
        `over the ${rules.growthBudgetLines}-line growth budget (this file +${largest.netLines}) — link instead of ` +
        `restating, or approve the growth with ${GROWTH_APPROVAL_VARIABLE}=1`,
    },
  ]);
}

/**
 * Scans the target's markdown for what the docs rules forbid, and with `--base` measures how much the derived docs grew.
 *
 * @since 0.17.0
 */
export function runDocsAudit(context: AuditContext): Result<AuditScan, AppError> {
  const { fs, workspace, target } = context;
  const rules = rulesFrom(workspace.config.audit?.docs);
  try {
    const files = walkMarkdownFiles(target.path, fs)
      .map((absolutePath) => ({ absolutePath, file: relativePosixPath(workspace.rootDir, absolutePath) }))
      .filter(({ file }) => !isUnauditedDoc(file));
    const findings = files.flatMap(({ absolutePath, file }) =>
      findingsIn(file, detectInDoc(file, fs.readFileSync(absolutePath, "utf8"), rules)),
    );
    const base = context.options.base;
    if (base !== undefined) {
      const growth = growthFindings(context, base, rules);
      if (!growth.ok) {
        return growth;
      }
      findings.push(...growth.value);
    }
    return ok(fileScan(findings, files.length));
  } catch (caughtError: unknown) {
    return err(new AppError("INFRA_FAILURE", messageFrom(caughtError), caughtError));
  }
}
