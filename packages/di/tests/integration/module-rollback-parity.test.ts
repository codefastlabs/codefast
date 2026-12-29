/**
 * A load that fails leaves no trace. One container takes loads that fail, at any point and beside other calls, and
 * deactivation hooks that throw; its twin takes the same calls without either. Both have to answer alike.
 */
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";

import { Container } from "#container/container";
import type { Binder } from "#core/binding-builders";
import type { AsyncModule, SyncModule } from "#core/module";
import { Module } from "#core/module";
import { token } from "#core/token";
import type { BindingIdentifier } from "#core/types";

const KEYS = [token<string>("mrp:Alpha"), token<string>("mrp:Beta")];
const NAME = "primary";
// Hundreds of programs, each run on two containers: seconds here, more under a CI runner's coverage.
const PROPERTY_TIMEOUT_MS = 120_000;

interface BindStep {
  readonly key: number;
  readonly shape: "default" | "named" | "member";
}

interface SharedScript {
  readonly imports: ReadonlyArray<number>;
  readonly binds: ReadonlyArray<BindStep>;
  /** Whether its setup first imports a module that fails, and goes on without it. Only the troubled container has it. */
  readonly triesFailing: boolean;
}

type HookFault = "none" | "throws" | "rejects";

/** One of the two containers of a run. */
interface World {
  readonly container: Container;
  readonly hookFault: HookFault;
  /** Whether loads fail here. */
  readonly isTroubled: boolean;
  /** The host's own bindings in the order it made them, the ones that are gone included. */
  readonly hostIds: Array<BindingIdentifier>;
  /** How often each constant was bound and not yet torn down. */
  readonly owed: Map<string, number>;
  readonly shared: Array<SyncModule>;
}

function bindConstant(world: World, binder: Binder, { key, shape }: BindStep, label: string): BindingIdentifier {
  const { owed, hookFault } = world;
  owed.set(label, (owed.get(label) ?? 0) + 1);
  const chain = binder.bind(KEYS[key]!);
  if (shape === "named") {
    chain.whenNamed(NAME);
  } else if (shape === "member") {
    chain.many();
  }
  return chain
    .toConstantValue(label)
    .onDeactivation(() => {
      owed.set(label, owed.get(label)! - 1);
      if (hookFault === "throws") {
        throw new Error(`hook of ${label}`);
      }
      return hookFault === "rejects" ? Promise.reject(new Error(`hook of ${label}`)) : undefined;
    })
    .id();
}

function createWorld(isTroubled: boolean, hookFault: HookFault, scripts: ReadonlyArray<SharedScript>): World {
  const world: World = {
    container: Container.create(),
    hookFault,
    isTroubled,
    hostIds: [],
    owed: new Map(),
    shared: [],
  };
  for (const [index, script] of scripts.entries()) {
    const imports = importsOf(script, index).map((imported) => world.shared[imported]!);
    world.shared.push(
      Module.create(`mrp:Shared${String(index)}`, (builder) => {
        if (isTroubled && script.triesFailing) {
          try {
            builder.import(failingModule(world, script.binds, imports, `optional ${String(index)}`));
          } catch {
            // It does without.
          }
        }
        builder.import(...imports);
        for (const [position, step] of script.binds.entries()) {
          bindConstant(world, builder, step, `shared ${String(index)}.${String(position)}`);
        }
      }),
    );
  }
  return world;
}

/** Only modules listed before it, so that no two of them import each other. */
function importsOf(script: SharedScript, index: number): Array<number> {
  return [...new Set(script.imports.filter((imported) => imported < index))];
}

function failingModule(
  world: World,
  binds: ReadonlyArray<BindStep>,
  imports: ReadonlyArray<SyncModule>,
  label: string,
): SyncModule {
  return Module.create(label, (builder) => {
    for (const [position, step] of binds.entries()) {
      bindConstant(world, builder, step, `${label}.${String(position)}`);
      if (position === 0) {
        builder.import(...imports);
      }
    }
    throw new Error(`${label} failed`);
  });
}

/** Two modules only failing loads import: an async one, and a sync one both of them need. */
function createHelpers(world: World, binds: ReadonlyArray<BindStep>): Array<SyncModule | AsyncModule> {
  const plain = Module.create("mrp:PlainHelper", (builder) => {
    bindConstant(world, builder, binds[0]!, "plain helper");
  });
  const slow = Module.createAsync("mrp:SlowHelper", async (builder) => {
    bindConstant(world, builder, binds[1]!, "slow helper, before");
    builder.import(plain);
    await Promise.resolve();
    bindConstant(world, builder, binds[2]!, "slow helper, after");
  });
  return [plain, slow];
}

/** Which shared modules the calls of the host have loaded, counted as the contract counts them. */
class References {
  readonly #counts: Array<number>;
  readonly #imports: ReadonlyArray<ReadonlyArray<number>>;

  constructor(imports: ReadonlyArray<ReadonlyArray<number>>, counts = imports.map(() => 0)) {
    this.#imports = imports;
    this.#counts = counts;
  }

  has(module: number): boolean {
    return this.#counts[module]! > 0;
  }

  load(module: number): void {
    this.#counts[module]! += 1;
    if (this.#counts[module] === 1) {
      this.#imports[module]!.forEach((imported) => {
        this.load(imported);
      });
    }
  }

  unload(module: number): void {
    if (this.has(module)) {
      this.#counts[module]! -= 1;
      if (!this.has(module)) {
        this.#imports[module]!.forEach((imported) => {
          this.unload(imported);
        });
      }
    }
  }

  clear(): void {
    this.#counts.fill(0);
  }

  copy(): References {
    return new References(this.#imports, [...this.#counts]);
  }
}

/** An async load that is going to fail, stopped before its last steps. */
interface FailingLoad {
  /** The shared modules it holds. */
  readonly held: Set<number>;
  readonly fail: () => void;
  readonly outcome: Promise<"failed" | "loaded">;
  readonly bindLate: () => void;
}

function startFailingLoad(
  world: World,
  { binds, imports, after, late }: FailingScript,
  shared: ReadonlyArray<number>,
  helpers: ReadonlyArray<SyncModule | AsyncModule>,
  label: string,
): FailingLoad {
  const { promise: ended, resolve: fail } = Promise.withResolvers<void>();
  const lateBinds: Array<() => void> = [];
  const module = Module.createAsync(label, async (builder) => {
    for (const [position, step] of late.entries()) {
      lateBinds.push(() => {
        bindConstant(world, builder, step, `${label}.late.${String(position)}`);
      });
    }
    for (const [position, step] of binds.entries()) {
      bindConstant(world, builder, step, `${label}.${String(position)}`);
    }
    builder.import(...imports.map((index) => helpers[index % helpers.length]!), ...shared.map((i) => world.shared[i]!));
    await ended;
    for (const [position, step] of after.entries()) {
      bindConstant(world, builder, step, `${label}.after.${String(position)}`);
    }
    throw new Error(`${label} failed`);
  });
  const outcome = world.container.loadAsync(module).then(
    () => "loaded" as const,
    () => "failed" as const,
  );
  const bindLate = (): void => {
    lateBinds.forEach((bind) => {
      bind();
    });
  };
  return { held: new Set(shared), fail, outcome, bindLate };
}

/** Every lookup a container answers, in one value, so that a failing diff names the lookup. */
function answersOf({ container }: World): Array<unknown> {
  return KEYS.map((key) => ({
    key: key.name,
    plain: container.resolveOptional(key),
    named: container.resolveOptional(key, { name: NAME }),
    all: container.resolveAll(key),
  }));
}

/** Runs a call of the host. Where hooks fail it may throw, though it has done all it had to. */
async function call(world: World, run: () => unknown): Promise<void> {
  try {
    await run();
  } catch (error) {
    if (world.hookFault === "none") {
      throw error;
    }
  }
}

const settleMicrotasks = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

const bindStep = fc.record<BindStep>({
  key: fc.nat(KEYS.length - 1),
  shape: fc.constantFrom("default", "default", "named", "member"),
});

const SHARED = 3;
const sharedScript = fc.record<SharedScript>({
  imports: fc.array(fc.nat(SHARED - 1), { maxLength: 2 }),
  binds: fc.array(bindStep, { maxLength: 3 }),
  triesFailing: fc.boolean(),
});

interface FailingScript {
  readonly binds: ReadonlyArray<BindStep>;
  readonly imports: ReadonlyArray<number>;
  readonly after: ReadonlyArray<BindStep>;
  /** What the setup binds when its load has failed already, as one half of a `Promise.all()` would. */
  readonly late: ReadonlyArray<BindStep>;
}

const operation = fc.record({
  kind: fc.constantFrom(
    "bind",
    "bind",
    "unbind",
    "unbindById",
    "unbindAll",
    "load",
    "load",
    "unload",
    "failToLoad",
    "startToFail",
    "startToFail",
    "fail",
    "fail",
  ),
  isAsync: fc.boolean(),
  step: bindStep,
  pick: fc.nat(16),
  modules: fc.uniqueArray(fc.nat(SHARED - 1), { maxLength: 2 }),
  failing: fc.record<FailingScript>({
    binds: fc.array(bindStep, { maxLength: 3 }),
    imports: fc.array(fc.nat(3), { maxLength: 2 }),
    after: fc.array(bindStep, { maxLength: 2 }),
    late: fc.array(bindStep, { maxLength: 2 }),
  }),
});

describe("loads that fail, against a twin on which they were never made", () => {
  it(
    "leave the same bindings, modules and owed teardowns after any sequence of calls",
    async () => {
      await expect(
        fc.assert(
          fc.asyncProperty(
            fc.array(sharedScript, { minLength: SHARED, maxLength: SHARED }),
            fc.array(bindStep, { minLength: 3, maxLength: 3 }),
            fc.constantFrom<HookFault>("none", "throws", "rejects"),
            fc.array(operation, { maxLength: 24 }),
            async (scripts, helperBinds, hookFault, operations) => {
              const troubled = createWorld(true, hookFault, scripts);
              const calm = createWorld(false, "none", scripts);
              const worlds = [troubled, calm];
              const helpers = createHelpers(troubled, helperBinds);
              const references = new References(scripts.map((script, index) => importsOf(script, index)));
              const running: Array<FailingLoad> = [];

              const finish = async (load: FailingLoad): Promise<void> => {
                running.splice(running.indexOf(load), 1);
                load.fail();
                if ((await load.outcome) !== "failed") {
                  throw new Error("a setup that threw was reported as loaded");
                }
                load.bindLate();
              };
              const agree = (when: string): void => {
                expect({ when, answers: answersOf(troubled) }).toStrictEqual({ when, answers: answersOf(calm) });
              };

              for (const [index, { kind, isAsync, step, pick, modules, failing }] of operations.entries()) {
                const label = `step ${String(index)}, ${kind}`;
                const [module = 0] = modules;
                switch (kind) {
                  case "bind":
                    for (const world of worlds) {
                      world.hostIds.push(bindConstant(world, world.container, step, label));
                    }
                    break;
                  case "unbind":
                    for (const world of worlds) {
                      const { container } = world;
                      const key = KEYS[step.key]!;
                      await call(world, () => (isAsync ? container.unbindAsync(key) : container.unbind(key)));
                    }
                    break;
                  case "unbindById":
                    for (const world of worlds) {
                      const { container, hostIds } = world;
                      const id = hostIds[pick % hostIds.length];
                      if (id !== undefined) {
                        await call(world, () => (isAsync ? container.unbindAsync(id) : container.unbind(id)));
                      }
                    }
                    break;
                  case "unbindAll":
                    references.clear();
                    for (const world of worlds) {
                      const { container } = world;
                      await call(world, () => (isAsync ? container.unbindAllAsync() : container.unbindAll()));
                    }
                    for (const load of running) {
                      load.held.clear();
                    }
                    break;
                  case "load":
                    modules.forEach((loaded) => {
                      references.load(loaded);
                    });
                    for (const { container, shared } of worlds) {
                      const loaded = modules.map((position) => shared[position]!);
                      await (isAsync ? container.loadAsync(...loaded) : container.load(...loaded));
                    }
                    break;
                  case "unload": {
                    const left = references.copy();
                    left.unload(module);
                    // One that a failing load holds too stays until that has failed, and its twin would lose it now.
                    if (running.every(({ held }) => [...held].every((shared) => left.has(shared)))) {
                      references.unload(module);
                      for (const world of worlds) {
                        const { container, shared } = world;
                        const loaded = shared[module]!;
                        await call(world, () => (isAsync ? container.unloadAsync(loaded) : container.unload(loaded)));
                      }
                    }
                    break;
                  }
                  case "failToLoad": {
                    const { container, shared } = troubled;
                    const before = modules.map((position) => shared[position]!);
                    const failed = failingModule(troubled, failing.binds, before.slice(0, 1), label);
                    let hasFailed = false;
                    try {
                      await (isAsync ? container.loadAsync(...before, failed) : container.load(...before, failed));
                    } catch {
                      hasFailed = true;
                    }
                    if (!hasFailed) {
                      throw new Error(`${label}: a setup that threw was reported as loaded`);
                    }
                    break;
                  }
                  case "startToFail":
                    running.push(
                      startFailingLoad(
                        troubled,
                        failing,
                        modules.filter((position) => references.has(position)),
                        helpers,
                        label,
                      ),
                    );
                    await settleMicrotasks();
                    break;
                  case "fail":
                    if (running.length > 0) {
                      await finish(running[pick % running.length]!);
                    }
                    break;
                }
                agree(label);
              }

              while (running.length > 0) {
                await finish(running[0]!);
              }
              agree("once every load has failed");

              for (const world of worlds) {
                await call(world, () => world.container.disposeAsync());
              }
              const leftOwed = worlds.flatMap(({ owed }) => [...owed].filter(([, count]) => count !== 0));
              expect(leftOwed).toStrictEqual([]);
            },
          ),
          { numRuns: 400 },
        ),
      ).resolves.toBeUndefined();
    },
    PROPERTY_TIMEOUT_MS,
  );
});
