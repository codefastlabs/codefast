/**
 * The prose rules of the docs audit — no history, no performance figures, no section numbers — and the directive that
 * keeps one line past them.
 */

import {
  maskCode,
  maskHtmlComments,
  maskMdxComments,
  maskMdxQuotations,
  maskQuotations,
} from "#audit/docs/domain/markdown-mask";
import type { Detection } from "#audit/domain/types";

/**
 * The comment that keeps one line past the prose rules, with the reason it has to stay: an HTML comment in markdown, an
 * expression comment in MDX, which has no other kind.
 *
 * @remarks It covers its own line and the line below it, and must carry a reason after the colon; one that covers
 * nothing is reported, so a kept line cannot outlive its cause.
 *
 * @since 0.17.0
 */
export const DOCS_DIRECTIVE = "codefast-allow-docs";

/**
 * The phrases that narrate history in a living doc, as case-insensitive regular expressions.
 *
 * @remarks Each is unambiguous on its own: `no longer` and `previously` also state behaviour, so neither is here.
 *
 * @since 0.17.0
 */
export const DEFAULT_HISTORY_PATTERNS: ReadonlyArray<string> = [
  String.raw`\(since removed\)`,
  String.raw`\bearlier revision\b`,
  String.raw`\b(?:was|were) renamed\b`,
  String.raw`\bused to be\b`,
  String.raw`\bformerly\b`,
  String.raw`\bat the time of writing\b`,
  String.raw`\bas of 20\d\d-\d\d(?:-\d\d)?\b`,
  String.raw`\bon 20\d\d-\d\d-\d\d\b`,
  String.raw`\b(?:last updated|updated|dated)\s*:?\s*20\d\d-\d\d(?:-\d\d)?\b`,
];

/**
 * What the prose rules read a file with: whether it may narrate history, the phrases that do, and whether it is MDX.
 *
 * @since 0.17.0
 */
export interface ProseRuleOptions {
  readonly checksHistory: boolean;
  readonly historyPatterns: ReadonlyArray<string>;
  readonly isMdx?: boolean | undefined;
}

const HISTORY_REASON = "narrates history — a living doc states what is; git and the PR keep what was";
const FIGURE_REASON =
  "a performance figure — name the benchmark that measures it, and let a run of it report the figure";
const SECTION_REASON = "a section number — link the heading instead, which the links audit keeps resolving";

// A duration in nanoseconds or microseconds, or a cost per operation.
const DURATION = /(?<![\w.])\d[\d.,]*\s?(?:ns|µs|μs)(?![\w-])|\bns\/op\b/gu;
// A decimal ratio, or a whole one that names a speed; an image's width-by-height is neither.
const RATIO =
  /(?<![\w.×])(?:\d+\.\d+[×x](?!\s*\d)|\d+(?:\.\d+)?[×x]\s*(?:faster|slower|quicker|smaller|larger|speed-?up|throughput)\b)/gu;
// A percentage that names a speed or a size, or a fractional duration in milliseconds.
const PERCENT_OR_MS =
  /(?<![\w.])\d+(?:\.\d+)?\s?%\s*(?:faster|slower|quicker|smaller|larger|fewer|less|more)\b|(?<![\w.])\d+\.\d+\s?ms\b/gu;
// A `§` before a number: a section of a doc, unless the line cites law.
const SECTION = /§\s?\d[\d.]*/gu;
// A statute number, a subsection or range after it, or a named law after it.
const STATUTE_AFTER =
  /^§\s?(?:\d{3,}|\d[\d.]*(?:[-–]\d|\(\w{1,3}\))|\d[\d.]*\s+(?!MUST|SHOULD|SHALL|MAY|NOT|REQUIRED|RECOMMENDED|OPTIONAL)[A-Z]{3,}\b)/u;
// A jurisdiction, a law, an article or a year before it; a word that opens a sentence or a reference is none of them.
const STATUTE_BEFORE =
  /(?:\b(?!(?:See|In|Per|Under|Spec|Specs|This|That|The|These|Those|At|From|To|And|Or|By|For|With|Also|Its|Our|Each|Every|Section|Sections|Item|Step|Part|Chapter|Doc|Docs)\b)[A-Z][a-z]+\.?|\bArt\.?\s*\d+|\bArticle\s*\d+|\b(?:EDPB|GDPR|LGPD|CCPA|CPRA|BDSG|TDDDG|PIPEDA|PDPL|UK|EU|US)|\bU\.S\.C\.|\bC\.F\.R\.|\b(?:19|20)\d\d)\s*$/u;

interface Directive {
  readonly line: number;
  readonly raw: string;
  readonly reason: string;
  isUsed: boolean;
}

function citesLaw(line: string, index: number): boolean {
  return (
    STATUTE_AFTER.test(line.slice(index, index + 40)) || STATUTE_BEFORE.test(line.slice(Math.max(0, index - 24), index))
  );
}

// A phrase wraps wherever the paragraph does, so each space in a pattern matches any run of white space.
function historyMatcherOf(source: string): RegExp {
  return new RegExp(source.replaceAll(" ", String.raw`\s+`), "giu");
}

function historyByLine(
  quotedMasked: string,
  historyMatchers: ReadonlyArray<RegExp>,
): Map<number, Array<{ readonly raw: string; readonly reason: string }>> {
  // UTF-16 offsets, the unit a match's index counts in.
  const lineStarts = [0];
  for (let index = quotedMasked.indexOf("\n"); index !== -1; index = quotedMasked.indexOf("\n", index + 1)) {
    lineStarts.push(index + 1);
  }
  const byLine = new Map<number, Array<{ readonly raw: string; readonly reason: string }>>();
  for (const matcher of historyMatchers) {
    for (const match of quotedMasked.matchAll(matcher)) {
      const lineNumber = lineStarts.findLastIndex((start) => start <= match.index) + 1;
      const raw = match[0].replaceAll(/\s+/gu, " ");
      byLine.set(lineNumber, [...(byLine.get(lineNumber) ?? []), { raw, reason: HISTORY_REASON }]);
    }
  }
  return byLine;
}

function figuresAndSectionsOnLine(line: string): Array<{ readonly raw: string; readonly reason: string }> {
  const found: Array<{ readonly raw: string; readonly reason: string }> = [];
  for (const match of line.matchAll(DURATION)) {
    found.push({ raw: match[0], reason: FIGURE_REASON });
  }
  for (const match of [...line.matchAll(RATIO), ...line.matchAll(PERCENT_OR_MS)]) {
    found.push({ raw: match[0], reason: FIGURE_REASON });
  }
  const sections = [...line.matchAll(SECTION)];
  // One citation of law makes the line's other `§` signs read as law too.
  if (!sections.some((match) => citesLaw(line, match.index))) {
    found.push(...sections.map((match) => ({ raw: match[0].replace(/\.$/, ""), reason: SECTION_REASON })));
  }
  return found;
}

const HTML_DIRECTIVE = new RegExp(String.raw`<!--\s*${DOCS_DIRECTIVE}(?![\w-])(.*?)-->`, "g");
const MDX_DIRECTIVE = new RegExp(String.raw`\{\s*/\*\s*${DOCS_DIRECTIVE}(?![\w-])(.*?)\*/\s*\}`, "g");

function parseDirectives(codeMasked: string, pattern: RegExp): Array<Directive> {
  const directives: Array<Directive> = [];
  for (const [index, line] of codeMasked.split("\n").entries()) {
    for (const match of line.matchAll(pattern)) {
      const reason = /^\s*:\s*(\S.*?)\s*$/.exec(match[1] ?? "")?.[1] ?? "";
      directives.push({ line: index + 1, raw: match[0], reason, isUsed: false });
    }
  }
  return directives;
}

/**
 * Scans one markdown text for history, performance figures and section numbers in its prose, and for directives that
 * keep nothing or give no reason.
 *
 * @remarks Fenced code, code spans and comments are not prose, and a phrase in quotation marks is named rather
 * than used, so none of them is read.
 *
 * @since 0.17.0
 */
export function detectProseFindings(text: string, options: ProseRuleOptions): Array<Detection> {
  const codeMasked = maskCode(text);
  const isMdx = options.isMdx ?? false;
  const directives = parseDirectives(codeMasked, isMdx ? MDX_DIRECTIVE : HTML_DIRECTIVE);
  const proseLines = (isMdx ? maskMdxComments(codeMasked) : maskHtmlComments(codeMasked)).split("\n");
  const quotationMask = isMdx ? maskMdxQuotations : maskQuotations;
  const history = options.checksHistory
    ? historyByLine(quotationMask(proseLines.join("\n")), options.historyPatterns.map(historyMatcherOf))
    : new Map<number, Array<{ readonly raw: string; readonly reason: string }>>();

  const detections: Array<Detection> = [];
  for (const [index, line] of proseLines.entries()) {
    const lineNumber = index + 1;
    const found = [...(history.get(lineNumber) ?? []), ...figuresAndSectionsOnLine(line)];
    if (found.length === 0) {
      continue;
    }
    const directive = directives.find(
      (candidate) => candidate.reason !== "" && (candidate.line === lineNumber || candidate.line === lineNumber - 1),
    );
    if (directive !== undefined) {
      directive.isUsed = true;
      continue;
    }
    detections.push(...found.map(({ raw, reason }) => ({ line: lineNumber, raw, reason })));
  }
  for (const directive of directives) {
    if (directive.reason === "") {
      detections.push({
        line: directive.line,
        raw: directive.raw,
        reason: `a ${DOCS_DIRECTIVE} directive states why after a colon`,
      });
    } else if (!directive.isUsed) {
      detections.push({
        line: directive.line,
        raw: directive.raw,
        reason: `this ${DOCS_DIRECTIVE} directive keeps no line — remove it`,
      });
    }
  }
  return detections.toSorted((left, right) => left.line - right.line);
}
