import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { BenchmarkSection } from "#features/home/components/benchmark-section";
import type { LedgerFacts } from "#features/home/lib/benchmark-ledger-facts";
import { EMPTY_LEDGER_FACTS } from "#features/home/lib/benchmark-ledger-facts";

vi.mock("#features/tracking/lib/tracking", () => ({ track: vi.fn() }));

afterEach(() => {
  cleanup();
});

const ledger: LedgerFacts = {
  libraries: [
    { name: "@codefast/di", version: "0.8.1" },
    { name: "inversify", version: "8.2.3" },
    { name: "awilix", version: "13.0.5" },
    { name: "tsyringe", version: "4.10.0" },
  ],
  environment: "Node 26.1.0 / V8 14.6, Apple M3 Max × 14, darwin/arm64",
  lastFullRemeasure: "2026-09-06",
  aggregateProfile: "7 rounds · default profile · one subprocess per library per round",
  aggregates: [
    { competitor: "inversify", compared: 46, wins: 45, losses: 0, median: 2.33, geomean: 2.84 },
    { competitor: "Awilix 13", compared: 8, wins: 8, losses: 0, median: 3.22, geomean: 3.77 },
    { competitor: "tsyringe 4", compared: 8, wins: 7, losses: 1, median: 6, geomean: 4.89 },
  ],
};

describe("BenchmarkSection", () => {
  it("names @codefast/di as the subject: its record on top, every row against a competitor, ratios as speed-ups", () => {
    render(<BenchmarkSection ledger={ledger} />);

    expect(screen.getByText("60 wins · 1 loss")).toBeInTheDocument();
    expect(screen.getByText(/across 62 head-to-head rows/)).toBeInTheDocument();
    expect(screen.getByRole("columnheader", { name: "@codefast/di faster by" })).toBeInTheDocument();
    expect(screen.getAllByRole("rowheader").map((header) => header.textContent)).toEqual([
      "vs inversify 8.2.3",
      "vs awilix 13.0.5",
      "vs tsyringe 4.10.0",
    ]);
    expect(screen.getByText("6.00×")).toBeInTheDocument();
    expect(screen.getByText(/The one loss stays published/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "per-row tables" })).toHaveAttribute(
      "href",
      expect.stringMatching(/benchmarks\/di\/RESULTS\.md#scenarios$/),
    );
  });

  it("pluralises the losses, dashes a missing ratio and keeps the last full re-measure in the footer", () => {
    render(
      <BenchmarkSection
        ledger={{
          ...ledger,
          aggregates: [{ competitor: "inversify", compared: 43, wins: 40, losses: 3, median: null, geomean: 1.4 }],
        }}
      />,
    );

    expect(screen.getByText("40 wins · 3 losses")).toBeInTheDocument();
    expect(screen.getByText("—")).toBeInTheDocument();
    expect(screen.getByText(/The 3 losses stay published/)).toBeInTheDocument();
    expect(screen.getByText("September 6, 2026")).toBeInTheDocument();
  });

  it("names the competitors the ledger lists in its lead", () => {
    render(<BenchmarkSection ledger={ledger} />);

    expect(
      screen.getByText(/through @codefast\/di and inversify, awilix, and tsyringe, every library interleaved/),
    ).toHaveTextContent(/The scoreboard here is lifted from that ledger/);
  });

  it("keeps to what it knows when the ledger reads as empty: no scoreboard, no claim about losses, the links", () => {
    render(<BenchmarkSection ledger={EMPTY_LEDGER_FACTS} />);

    expect(
      screen.getByText(/through @codefast\/di and the libraries it is measured against, every library interleaved/),
    ).not.toHaveTextContent(/scoreboard/);
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(screen.queryByText(/No comparable row lost/)).not.toBeInTheDocument();
    expect(screen.queryByText(/last full re-measure/)).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Read the ledger" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Run it yourself" })).toBeInTheDocument();
  });
});
