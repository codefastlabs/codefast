/** What runs inside a library's child process: build, check and time the scenarios the parent asked for. */
import { cpus } from "node:os";

import type { Timer } from "#measure";
import { createTimer, SAMPLING } from "#measure";
import type { ChildRequest, ChildResponse, Fingerprint, ScenarioFailure, ScenarioSamples } from "#protocol";
import { REDIRECTED_KEY, REQUEST_ARGUMENT_PREFIX } from "#protocol";
import { shuffled } from "#random";
import type { Builder, Implementations, Scenario, Timed } from "#scenario";

/**
 * Reads the parent's request from this process's arguments.
 *
 * @since 0.0.0
 */
export function readChildRequest(argv: ReadonlyArray<string>): ChildRequest {
  const argument = argv.find((value) => value.startsWith(REQUEST_ARGUMENT_PREFIX));
  if (argument === undefined) {
    throw new Error("This entry is a benchmark child: run the suite's bench script instead of running it directly");
  }
  return JSON.parse(argument.slice(REQUEST_ARGUMENT_PREFIX.length)) as ChildRequest;
}

function collectFingerprint(): Fingerprint {
  const processors = cpus();
  return {
    node: process.versions.node,
    v8: process.versions.v8,
    platform: process.platform,
    arch: process.arch,
    cpu: processors[0]?.model.trim() ?? "unknown",
    cpuCount: processors.length,
  };
}

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function collectGarbage(): void {
  if (typeof globalThis.gc === "function") {
    globalThis.gc();
  }
}

/**
 * Runs the request against one library's implementations and returns what the child reports.
 *
 * @remarks Every selected scenario is built and checked, then every one is warmed up, before any is sampled: the
 * library's shared code has seen every row's shapes by the time timing starts, so the shuffled order a row runs in
 * does not decide the state it is timed in.
 *
 * @since 0.0.0
 */
export async function runScenarios(
  scenarios: ReadonlyArray<Scenario<never>>,
  implementations: Readonly<Record<string, Builder | undefined>>,
  request: ChildRequest,
): Promise<Omit<ChildResponse, "fingerprint" | "redirected">> {
  const implemented = scenarios.filter((scenario) => implementations[scenario.id] !== undefined);
  if (request.mode === "list") {
    return { implemented: implemented.map((scenario) => scenario.id), samples: [], failures: [], digests: {} };
  }
  const only = request.only === null ? null : new Set(request.only);
  const selected = shuffled(
    implemented.filter((scenario) => only === null || only.has(scenario.id)),
    request.seed,
  );
  const failures: Array<ScenarioFailure> = [];
  const built: Array<[Scenario<never>, Timed]> = [];
  for (const scenario of selected) {
    try {
      built.push([scenario, (implementations[scenario.id] as Builder)()]);
    } catch (error) {
      failures.push({ id: scenario.id, message: `build: ${messageOf(error)}` });
    }
  }
  const samples: Array<ScenarioSamples> = [];
  const digests: Record<string, string> = {};
  const checked: Array<[Scenario<never>, Timed]> = [];
  for (const [scenario, timed] of built) {
    try {
      // Each library's output is read by the scenario declared for it; the child holds them all erased.
      const check = scenario.check as ((value: unknown) => void) | undefined;
      const digest = scenario.digest as ((value: unknown) => string) | undefined;
      const parts: Array<string> = [];
      for (let call = 0; call < (scenario.checkCalls ?? 1); call += 1) {
        const output: unknown = await timed();
        check?.(output);
        if (digest !== undefined) {
          parts.push(digest(output));
        }
      }
      if (digest !== undefined) {
        digests[scenario.id] = parts.join("\n");
      }
      checked.push([scenario, timed]);
    } catch (error) {
      failures.push({ id: scenario.id, message: `check: ${messageOf(error)}` });
    }
  }
  if (request.mode === "measure") {
    const sampling = SAMPLING[request.sampling];
    const timers: Array<[Scenario<never>, Timer]> = [];
    for (const [scenario, timed] of checked) {
      try {
        const timer = await createTimer(timed, scenario.batch);
        await timer.warm(sampling.warmupMs);
        timers.push([scenario, timer]);
      } catch (error) {
        failures.push({ id: scenario.id, message: `measure: ${messageOf(error)}` });
      }
    }
    for (const [scenario, timer] of timers) {
      collectGarbage();
      try {
        const nsPerCall = await timer.sample(sampling);
        samples.push({ id: scenario.id, opsPerSecond: Array.from(nsPerCall, (ns) => 1e9 / Math.max(ns, 1e-3)) });
      } catch (error) {
        failures.push({ id: scenario.id, message: `measure: ${messageOf(error)}` });
      }
    }
  }
  return { implemented: implemented.map((scenario) => scenario.id), samples, failures, digests };
}

/**
 * The whole body of a library's child entry: reads the parent's request, runs it, and sends the response back.
 *
 * @example
 * ```ts
 * await runChild(scenarios, { "resolve-singleton": () => { const c = setup(); return () => c.get(token); } });
 * ```
 *
 * @since 0.0.0
 */
export async function runChild<const Scenarios extends ReadonlyArray<Scenario<never>>>(
  scenarios: Scenarios,
  implementations: Implementations<Scenarios>,
): Promise<void> {
  const request = readChildRequest(process.argv);
  const result = await runScenarios(scenarios, implementations, request);
  const response: ChildResponse = {
    ...result,
    fingerprint: collectFingerprint(),
    redirected: (globalThis as Record<symbol, unknown>)[REDIRECTED_KEY] === true,
  };
  if (process.send === undefined) {
    throw new Error("A benchmark child needs an IPC channel to its parent");
  }
  // Exit once the response is out, so a handle a library leaves open cannot hold the run.
  process.send(response, () => {
    process.exit(0);
  });
}
