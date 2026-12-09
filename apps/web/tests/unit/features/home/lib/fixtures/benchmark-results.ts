/** A `results.json` as the suite's `bench --save` writes it, cut to two competitors and one scenario. */
export const BENCHMARK_RESULTS = {
  schema: 1,
  title: "@codefast/di vs inversify · ditox",
  createdAt: "2026-12-09T12:31:05.989Z",
  rounds: 7,
  seed: 1947183426,
  quick: false,
  fingerprint: {
    node: "26.1.0",
    v8: "14.6.202.34-node.19",
    platform: "darwin",
    arch: "arm64",
    cpu: "Apple M3 Max",
    cpuCount: 14,
  },
  libraries: [
    { name: "@codefast/di", version: "0.16.0", role: "subject" },
    { name: "inversify", version: "8.3.0", role: "competitor" },
    { name: "ditox", version: "3.3.1", role: "competitor" },
  ],
  scenarios: [
    {
      id: "constant",
      group: "resolve",
      description: "A constant value",
      batch: 2000,
      cells: {
        "@codefast/di": { opsPerSecond: 48403101.02533902, spread: 0.18614721160027584 },
        inversify: { opsPerSecond: 32366649.40445365, spread: 0.07487350494074552 },
        ditox: { opsPerSecond: 57415993.2249128, spread: 0.023050155655482612 },
      },
    },
  ],
  summary: [
    {
      library: "inversify",
      compared: 27,
      wins: 22,
      losses: 5,
      geomeanRatio: 4.037327170314846,
      medianRatio: 2.8532237886947804,
    },
    { library: "ditox", compared: 19, wins: 8, losses: 11, geomeanRatio: 1.08, medianRatio: 0.84 },
  ],
  failures: [],
};
