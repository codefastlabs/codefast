/**
 * The shape rules of the docs audit: line caps, spec purity, decision statuses and changeset length.
 */

import { maskCode, maskFences } from "#audit/docs/domain/markdown-mask";
import type { Detection } from "#audit/domain/types";
import { firstLineOf } from "#core/source-position";

/**
 * The most words a changeset body may hold, and the most when it carries a breaking-change note.
 *
 * @since 0.17.0
 */
export const CHANGESET_WORD_CAPS = { plain: 60, breaking: 150 } as const;

const EXEMPT_DECISION_HEADINGS: ReadonlySet<string> = new Set(["charter", "license"]);
const STATUS_LINE = /\*\*Status:\*\*/;
const H2 = /^ {0,3}## +(.+?)(?: +#+)? *$/;

function linesOf(text: string): Array<string> {
  const lines = text.split("\n");
  return lines.at(-1) === "" ? lines.slice(0, -1) : lines;
}

/**
 * Reports a `CLAUDE.md` holding more lines than its cap.
 *
 * @since 0.17.0
 */
export function detectLineCap(text: string, maxLines: number): Array<Detection> {
  const lineCount = linesOf(text).length;
  if (lineCount <= maxLines) {
    return [];
  }
  return [
    {
      line: maxLines + 1,
      raw: `${lineCount} lines`,
      reason: `over its ${maxLines}-line cap — move the detail to the doc that owns it and link there`,
    },
  ];
}

/**
 * Reports a rationale callout in a spec, whose reasons belong to a decision record.
 *
 * @since 0.17.0
 */
export function detectSpecRationale(text: string): Array<Detection> {
  return maskFences(text)
    .split("\n")
    .flatMap((line, index) =>
      /^\s*>\s*\*\*Rationale/.test(line)
        ? [
            {
              line: index + 1,
              raw: line.trim(),
              reason:
                "a rationale in a spec — state the behaviour here and link the DECISIONS.md heading that argues it",
            },
          ]
        : [],
    );
}

/**
 * Reports a decision with no `**Status:**` line before the next H2; the charter and the license are not decisions.
 *
 * @since 0.17.0
 */
export function detectDecisionStatuses(text: string): Array<Detection> {
  const original = text.split("\n");
  const lines = maskCode(text).split("\n");
  const detections: Array<Detection> = [];
  let open: { readonly line: number; readonly raw: string; hasStatus: boolean } | undefined;
  const close = (): void => {
    if (open !== undefined && !open.hasStatus) {
      detections.push({
        line: open.line,
        raw: open.raw,
        reason: "a decision states its **Status:** before the next heading",
      });
    }
  };
  for (const [index, line] of lines.entries()) {
    const heading = H2.exec(line)?.[1];
    if (heading !== undefined) {
      close();
      open = EXEMPT_DECISION_HEADINGS.has(heading.trim().toLowerCase())
        ? undefined
        : { line: index + 1, raw: original[index]?.trim() ?? "", hasStatus: false };
    } else if (open !== undefined && STATUS_LINE.test(line)) {
      open.hasStatus = true;
    }
  }
  close();
  return detections;
}

/**
 * Reports a proposal with no `**Status:**` line before its first H2.
 *
 * @since 0.17.0
 */
export function detectProposalStatus(text: string): Array<Detection> {
  const lines = maskCode(text).split("\n");
  for (const line of lines) {
    if (H2.test(line)) {
      break;
    }
    if (STATUS_LINE.test(line)) {
      return [];
    }
  }
  return [{ line: 1, raw: firstLineOf(text).trim(), reason: "a proposal states its **Status:** before its first H2" }];
}

/**
 * Reports a changeset body longer than its cap, counting the words that hold a letter or a digit.
 *
 * @since 0.17.0
 */
export function detectChangesetLength(text: string): Array<Detection> {
  const frontMatter = /^---\n[\s\S]*?\n---[ \t]*(?:\n|$)/.exec(text)?.[0] ?? "";
  const body = text.slice(frontMatter.length);
  const wordCount = body.split(/\s+/).filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
  const isBreaking = body.includes("**Breaking");
  const cap = isBreaking ? CHANGESET_WORD_CAPS.breaking : CHANGESET_WORD_CAPS.plain;
  if (wordCount <= cap) {
    return [];
  }
  return [
    {
      line: linesOf(frontMatter).length + 1,
      raw: `${wordCount} words`,
      reason:
        `over the ${cap}-word cap for a ${isBreaking ? "breaking " : ""}changeset — ` +
        "say what someone upgrading must know, and leave the rest to the PR",
    },
  ];
}
