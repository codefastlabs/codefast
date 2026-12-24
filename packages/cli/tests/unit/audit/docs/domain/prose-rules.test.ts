import { describe, expect, it } from "vitest";

import { DEFAULT_HISTORY_PATTERNS, detectProseFindings, DOCS_DIRECTIVE } from "#audit/docs/domain/prose-rules";

function detect(lines: ReadonlyArray<string>, checksHistory = true) {
  return detectProseFindings(lines.join("\n"), { checksHistory, historyPatterns: DEFAULT_HISTORY_PATTERNS }).map(
    ({ line, raw }) => ({ line, raw }),
  );
}

describe("detectProseFindings — history", () => {
  it("flags the unambiguous phrases and dated notes", () => {
    expect(
      detect([
        "The page (since removed) said so.",
        "An earlier revision kept a map.",
        "The option was renamed in the refactor.",
        "What used to be slow was the suite.",
        "The helper, formerly `cache`, holds it.",
        "As of 2026-01-01, eleven states agree.",
        "The cap was set on 2026-09-03.",
      ]),
    ).toStrictEqual([
      { line: 1, raw: "(since removed)" },
      { line: 2, raw: "earlier revision" },
      { line: 3, raw: "was renamed" },
      { line: 4, raw: "used to be" },
      { line: 5, raw: "formerly" },
      { line: 6, raw: "As of 2026-01-01" },
      { line: 7, raw: "on 2026-09-03" },
    ]);
  });

  it("leaves behavioural prose, code, comments and quoted examples alone", () => {
    expect(
      detect([
        "A disposed container no longer resolves.",
        "A previously-loaded module can be loaded again.",
        "The alias constraint is used to select the binding.",
        "Write `used to be` in code, never in prose.",
        '- **No history.** Never "used to be", "formerly" or “earlier revision”.',
        "<!-- an earlier revision -->",
        "```md",
        "It was renamed.",
        "```",
      ]),
    ).toStrictEqual([]);
  });

  it("flags a phrase that wraps across lines, and an updated date", () => {
    expect(detect(["The resolver used to", "be synchronous.", "_Last updated 2026-08-01._"])).toStrictEqual([
      { line: 1, raw: "used to be" },
      { line: 3, raw: "updated 2026-08-01" },
    ]);
    expect(detect(["🚀 🚀 🚀", "It was renamed."])).toStrictEqual([{ line: 2, raw: "was renamed" }]);
  });

  it("reads no history in a file that records it by design", () => {
    expect(detect(["The option was renamed."], false)).toStrictEqual([]);
  });

  it("matches the configured patterns instead of the defaults", () => {
    const found = detectProseFindings("It was renamed.\nWe changed it back then.", {
      checksHistory: true,
      historyPatterns: [String.raw`\bback then\b`],
    });

    expect(found.map(({ line, raw }) => ({ line, raw }))).toStrictEqual([{ line: 2, raw: "back then" }]);
  });
});

describe("detectProseFindings — figures", () => {
  it("flags durations, costs per operation, and ratios", () => {
    expect(
      detect([
        "Timing an 11 ns call one at a time.",
        "A resolve takes 1.5µs and 3 μs.",
        "It reports ns/op.",
        "The control read 0.88× and then 1.02×.",
        "It is 3× faster.",
      ]),
    ).toStrictEqual([
      { line: 1, raw: "11 ns" },
      { line: 2, raw: "1.5µs" },
      { line: 2, raw: "3 μs" },
      { line: 3, raw: "ns/op" },
      { line: 4, raw: "0.88×" },
      { line: 4, raw: "1.02×" },
      { line: 5, raw: "3× faster" },
    ]);
  });

  it("flags ASCII ratios, percentages that name a speed, and fractional milliseconds", () => {
    expect(
      detect(["It takes 1.5x the memory.", "It is 2x faster and 40% smaller.", "A call costs 1.2 ms."]),
    ).toStrictEqual([
      { line: 1, raw: "1.5x" },
      { line: 2, raw: "2x faster" },
      { line: 2, raw: "40% smaller" },
      { line: 3, raw: "1.2 ms" },
    ]);
  });

  it("leaves dimensions, multipliers, words ending in ns, and code alone", () => {
    expect(
      detect([
        "The banner (2560×640) heads the README.",
        "`radius-xl` = 2×… of the base.",
        "It returns 3 tokens and 2 ns-free paths: runs, patterns.",
        "`1.4×` in code",
        "A 1920x1080 capture; the 0x1f byte; coverage reached 100%.",
      ]),
    ).toStrictEqual([]);
  });
});

describe("detectProseFindings — section numbers", () => {
  it("flags a section number of a doc", () => {
    expect(detect(["See (spec-consent §3) and [x](x.md) §5.1."])).toStrictEqual([
      { line: 1, raw: "§3" },
      { line: 1, raw: "§5.1" },
    ]);
    expect(detect(["See §4.8 for details.", "In §3 the container resolves."])).toStrictEqual([
      { line: 1, raw: "§4.8" },
      { line: 2, raw: "§3" },
    ]);
  });

  it("leaves a citation of law alone, and every sign on a line that cites one", () => {
    expect(
      detect([
        "Cal. Civ. Code § 1798.140 defines it.",
        "Brazil LGPD Art. 8 §2 and EDPB §5.1 agree.",
        "| opt-in (§25 TDDDG) | §26 recognized |",
        "Montana §30-14-2808(2) and Virginia §59.1-578.",
        "Quebec §8.1 profiling; the 2023 §15 repeal.",
      ]),
    ).toStrictEqual([]);
  });
});

describe("detectProseFindings — the directive", () => {
  it("keeps the line it sits on or the line below it", () => {
    expect(
      detect([
        `The cap was set on 2026-09-03. <!-- ${DOCS_DIRECTIVE}: the date is the decision -->`,
        `<!-- ${DOCS_DIRECTIVE}: quotes the benchmark's own label -->`,
        "It reads 0.88×.",
      ]),
    ).toStrictEqual([]);
  });

  it("reports a directive with no reason, keeping nothing, and one that keeps nothing", () => {
    const found = detectProseFindings(
      [`<!-- ${DOCS_DIRECTIVE} -->`, "It reads 0.88×.", "", `<!-- ${DOCS_DIRECTIVE}: stale -->`, "Clean prose."].join(
        "\n",
      ),
      { checksHistory: true, historyPatterns: DEFAULT_HISTORY_PATTERNS },
    );

    expect(found.map(({ line, reason }) => ({ line, reason }))).toStrictEqual([
      { line: 1, reason: `a ${DOCS_DIRECTIVE} directive states why after a colon` },
      { line: 2, reason: expect.stringContaining("performance figure") },
      { line: 4, reason: `this ${DOCS_DIRECTIVE} directive keeps no line — remove it` },
    ]);
  });

  it("reads a longer name as no directive", () => {
    expect(detect([`<!-- ${DOCS_DIRECTIVE}-extra: reason -->`, "Clean prose."])).toStrictEqual([]);
  });

  it("reads no directive shown in code", () => {
    expect(detect([`\`<!-- ${DOCS_DIRECTIVE} -->\``, "```", `<!-- ${DOCS_DIRECTIVE} -->`, "```"])).toStrictEqual([]);
  });
});

describe("detectProseFindings — MDX", () => {
  function detectInMdx(lines: ReadonlyArray<string>) {
    return detectProseFindings(lines.join("\n"), {
      checksHistory: true,
      historyPatterns: DEFAULT_HISTORY_PATTERNS,
      isMdx: true,
    }).map(({ line, raw }) => ({ line, raw }));
  }

  it("reads a tag's attributes as copy, and leaves comments, code and quoted phrases alone", () => {
    expect(
      detectInMdx([
        '<Feature title="Fast" description="What used to be slow" />',
        "{/* it used to be here */}",
        'The phrase "used to be" and `formerly` are named.',
        "It resolves in 12 ns.",
      ]),
    ).toStrictEqual([
      { line: 1, raw: "used to be" },
      { line: 4, raw: "12 ns" },
    ]);
  });

  it("keeps a line under an expression comment, and reports one that keeps nothing", () => {
    expect(
      detectInMdx([
        `{/* ${DOCS_DIRECTIVE}: the budget the page is about */}`,
        "It resolves in 12 ns.",
        "",
        `{/* ${DOCS_DIRECTIVE}: nothing below */}`,
        "Plain prose.",
      ]),
    ).toStrictEqual([{ line: 4, raw: `{/* ${DOCS_DIRECTIVE}: nothing below */}` }]);
  });
});
