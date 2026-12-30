/**
 * Which modules a container binds, and when it runs their hooks, against a model: it binds what its calls have loaded
 * and not unloaded, and what those import, in the order in which all of it was made, and nothing that only a load needs
 * which fails or has yet to end. The modules import at random, each other and themselves included, some of their setups
 * fail, the calls overlap, and setups and hooks make calls of their own.
 */
import * as fc from "fast-check";
import { describe, expect, it, onTestFinished } from "vitest";

import { Container } from "#container/container";
import { inspect } from "#container/introspect";
import type { Binder } from "#core/binding-builders";
import type { AsyncModule, AsyncModuleBuilder, SyncModule } from "#core/module";
import { isSyncModule, Module } from "#core/module";
import { token } from "#core/token";

const COUNT = 5;
const PROPERTY_TIMEOUT_MS = 120_000;
// The same graphs on every run, so that one fails only for what has changed. Another seed looks for new ones.
const RUNS = { numRuns: 1000, seed: Number(process.env["DIFF_SEED"] ?? "1772") };

/** One run of a setup, which binds the key of its module to this. */
interface SetupRun {
  readonly index: number;
  /** The runs that have imported the module and got this one. */
  readonly importers: Array<SetupRun>;
  /** How often its hook has run. */
  hookRuns: number;
  isSetUp: boolean;
  /** Whether its binding has been seen in the container. */
  wasBound: boolean;
  /** Whether its hook has ended, or runs with nothing to wait for it. Until then it may use what it has imported. */
  isClosed: boolean;
}

const KEYS = Array.from({ length: COUNT }, (_, index) => token<SetupRun>(`module-graph:Key${String(index)}`));
/** Has every run of a setup among its members. */
const EVERY_RUN = token<SetupRun>("module-graph:EveryRun");

type StepKind = "import" | "unload" | "unloadAsync" | "unbindAll";

interface Step {
  /** How many turns other work has before it. */
  readonly after: number;
  readonly kind: StepKind;
  readonly modules: ReadonlyArray<number>;
}

/** A load, and the unload that may follow it. */
interface CallScript {
  readonly startsAfter: number;
  readonly modules: ReadonlyArray<number>;
  /** When it unloads again what it has loaded; `undefined` to keep it. */
  readonly unloadsAfter: number | undefined;
  /** Whether that time runs from the start of the load, so that the load may have yet to end. */
  readonly isImpatient: boolean;
}

interface ModuleScript {
  readonly isAsync: boolean;
  readonly steps: ReadonlyArray<Step>;
  /** A call its setup starts, and does not wait for. */
  readonly setupCall: CallScript | undefined;
  /** What an async module imports when its setup has ended. */
  readonly late: Step | undefined;
  readonly endsAfter: number;
  readonly fails: boolean;
  /** A call its hook starts, and does not wait for. */
  readonly hookCall: CallScript | undefined;
  /** How long its hook takes; `undefined` for one that returns no promise. */
  readonly closesAfter: number | undefined;
  readonly hookFails: boolean;
}

const turns = fc.nat(4);
const someModules = fc.array(fc.nat(COUNT - 1), { minLength: 1, maxLength: 2 });

const callScript: fc.Arbitrary<CallScript> = fc.record({
  startsAfter: fc.nat(8),
  // Often the same two, since calls that list the same modules are told apart by nothing but that.
  modules: fc.oneof(fc.array(fc.nat(COUNT - 1), { minLength: 1, maxLength: 3 }), fc.constantFrom([0, 1], [1, 0])),
  unloadsAfter: fc.option(fc.nat(12), { nil: undefined }),
  isImpatient: fc.boolean(),
});

interface ModuleOptions {
  /** What a setup may do, those listed twice twice as often. */
  readonly kinds: ReadonlyArray<StepKind>;
  readonly importsLate?: boolean;
  readonly hasSlowHooks?: boolean;
  readonly hasFailingHooks?: boolean;
  /** Whether setups and hooks start calls. */
  readonly makesCalls?: boolean;
}

function moduleScripts(options: ModuleOptions): fc.Arbitrary<Array<ModuleScript>> {
  const { kinds, importsLate = false, hasSlowHooks = false, hasFailingHooks = false, makesCalls = false } = options;
  const oneIn = (count: number): fc.Arbitrary<boolean> => fc.nat(count - 1).map((value) => value === 0);
  const innerCall = makesCalls
    ? fc.option(
        fc.record({
          startsAfter: fc.nat(2),
          modules: someModules,
          unloadsAfter: fc.option(turns, { nil: undefined }),
          isImpatient: fc.boolean(),
        }),
        { nil: undefined },
      )
    : fc.constant(undefined);
  const step = fc.record({ after: turns, kind: fc.constantFrom(...kinds), modules: someModules });
  const lateStep = fc.record({ after: turns, kind: fc.constant("import" as const), modules: someModules });
  const script = fc.record({
    isAsync: fc.boolean(),
    steps: fc.array(step, { maxLength: 3 }),
    setupCall: innerCall,
    late: importsLate ? fc.option(lateStep, { nil: undefined }) : fc.constant(undefined),
    endsAfter: turns,
    fails: oneIn(6),
    hookCall: innerCall,
    closesAfter: hasSlowHooks ? turns : fc.constant(undefined),
    hookFails: hasFailingHooks ? oneIn(3) : fc.constant(false),
  });
  return fc.array(script, { minLength: COUNT, maxLength: COUNT });
}

const PLAIN: ModuleScript = {
  isAsync: false,
  steps: [],
  setupCall: undefined,
  late: undefined,
  endsAfter: 0,
  fails: false,
  hookCall: undefined,
  closesAfter: 0,
  hookFails: false,
};

const loadAtOnce = (...modules: Array<number>): CallScript => ({
  startsAfter: 0,
  modules,
  unloadsAfter: undefined,
  isImpatient: false,
});

/**
 * Module 0 imports module 1, which fails, and then module 3, whose setup loads module 1 again for itself. That second
 * run closes before module 0 does, and only the first one may not.
 */
const LOADED_AGAIN: Array<ModuleScript> = [
  { ...PLAIN, isAsync: true, steps: [{ after: 0, kind: "import", modules: [1, 3] }] },
  { ...PLAIN, setupCall: loadAtOnce(1), fails: true },
  PLAIN,
  { ...PLAIN, setupCall: loadAtOnce(1, 0) },
  PLAIN,
];

/**
 * Module 0 imports module 3, which fails after its setup has loaded module 2. The hook of that loads module 3 again at
 * once. Module 0 has the first run, so the second one may close before it.
 */
const LOADED_AGAIN_BY_HOOK: Array<ModuleScript> = [
  { ...PLAIN, isAsync: true, steps: [{ after: 0, kind: "import", modules: [3] }], fails: true },
  PLAIN,
  { ...PLAIN, steps: [{ after: 0, kind: "import", modules: [3] }], hookCall: loadAtOnce(3, 0) },
  { ...PLAIN, setupCall: loadAtOnce(2), fails: true },
  PLAIN,
];

async function letOthersRun(count: number): Promise<void> {
  for (let turn = 0; turn < count; turn += 1) {
    await Promise.resolve();
  }
}

/** Lets everything run that waits for nothing but turns. */
const settle = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

/** Every error there is in an error that a call has thrown, that one included. */
function errorsIn(error: unknown): Array<unknown> {
  return [error, ...(error instanceof AggregateError ? error.errors.flatMap(errorsIn) : [])];
}

interface SceneOptions {
  /** Makes the calls that setups and hooks start. */
  readonly runCall?: (call: CallScript) => Promise<void>;
  /** Looks at the container whenever a setup or a hook gets to do so. */
  readonly look?: () => void;
}

/** A container and its modules, each of which binds a key of its own whenever it is set up. */
class Scene {
  readonly container = Container.create();
  readonly modules: ReadonlyArray<AsyncModule | SyncModule>;
  readonly runs: Array<SetupRun> = [];
  /** What a setup or a hook has met that it never may. */
  readonly faults: Array<string> = [];
  /** What it may meet only among modules that import each other, one of which has to close first. */
  readonly closedTooEarly: Array<string> = [];
  /** The errors that hooks have thrown and no call has told yet. */
  readonly untold = new Set<unknown>();
  /** What setups and hooks have started and do not wait for. */
  readonly started: Array<Promise<void>> = [];
  readonly #runCall: (call: CallScript) => Promise<void>;
  readonly #look: () => void;
  /** Whether the call under way waits for the hooks it runs. */
  #waitsForHooks = true;

  constructor(scripts: ReadonlyArray<ModuleScript>, options: SceneOptions = {}) {
    this.#runCall = options.runCall ?? ((): Promise<void> => Promise.resolve());
    this.#look = options.look ?? ((): void => {});
    this.modules = scripts.map((script, index) =>
      script.isAsync ? this.#createAsyncModule(scripts, index) : this.#createSyncModule(script, index),
    );
  }

  /** Makes a call that waits for the hooks it runs, or one that does not. */
  call<Result>(waitsForHooks: boolean, make: () => Result): Result {
    const outer = this.#waitsForHooks;
    this.#waitsForHooks = waitsForHooks;
    try {
      return make();
    } finally {
      this.#waitsForHooks = outer;
    }
  }

  /** Takes note of what a call has thrown. */
  readonly hear = (thrown: unknown): void => {
    for (const error of errorsIn(thrown)) {
      this.untold.delete(error);
    }
  };

  /** For each module whether its key is bound. */
  bound(): Array<number> {
    this.#checkOrder();
    return KEYS.map((_, index) => (this.#findBound(index) === undefined ? 0 : 1));
  }

  /** What a run binds is made when the run begins, whenever its load may end: the members of a token, and the tokens. */
  #checkOrder(): void {
    if (this.container.isDisposed) {
      return;
    }
    const tokens = inspect(this.container).ownBindings.flatMap(({ tokenName }) => {
      const runs = this.runs.filter(({ index }) => KEYS[index]!.name === tokenName);
      // The token of a module that has been set up again may have the place that an earlier run gave it.
      return runs.length === 1 ? runs : [];
    });
    for (const bound of [this.container.resolveAll(EVERY_RUN), tokens]) {
      const begun = bound.map((run) => this.runs.indexOf(run));
      if (begun.some((place, index) => index > 0 && place < begun[index - 1]!)) {
        this.faults.push(`bound in the order of ${String(begun)}`);
      }
    }
  }

  /** For each module how many of its runs still wait for their hook. */
  live(): Array<number> {
    return KEYS.map((_, index) => this.runs.filter((run) => run.index === index && run.hookRuns === 0).length);
  }

  /** Waits for what setups and hooks have started, and for what that starts. */
  async endStarted(): Promise<void> {
    // An array hands out what is added while it is walked.
    for (const started of this.started) {
      await started;
    }
  }

  pick(indices: ReadonlyArray<number>): Array<AsyncModule | SyncModule> {
    return [...new Set(indices)].map((index) => this.modules[index]!);
  }

  #findBound(index: number): SetupRun | undefined {
    const key = KEYS[index]!;
    if (this.container.isDisposed || !this.container.has(key)) {
      return undefined;
    }
    const run = this.container.resolve(key);
    run.wasBound = true;
    return run;
  }

  #createAsyncModule(scripts: ReadonlyArray<ModuleScript>, index: number): AsyncModule {
    const script = scripts[index]!;
    const { steps, setupCall, late, endsAfter, fails } = script;
    return Module.createAsync(`module-graph:Module${String(index)}`, async (builder) => {
      const run = this.#startRun(builder, script, index);
      try {
        for (const { after, kind, modules } of this.#stepsOf(steps, index)) {
          await letOthersRun(after);
          if (kind === "import") {
            // Each is noted before the setup of the next, which may load again what has just failed here.
            builder.import(...this.pick(modules).flatMap((module) => this.#withNotes(run, module)));
          } else {
            this.#takeOut(kind, modules);
          }
        }
        this.#start(setupCall, index);
        await letOthersRun(endsAfter);
        this.#endSetup(run, fails);
      } finally {
        run.isSetUp = true;
      }
      if (late !== undefined) {
        this.started.push(this.#importLate(late, builder, run, canLoad(scripts, late.modules)));
      }
    });
  }

  async #importLate(late: Step, builder: AsyncModuleBuilder, run: SetupRun, endsWell: boolean): Promise<void> {
    // Two turns for the container to see that the setup has ended.
    await letOthersRun(late.after + 2);
    const imported = this.pick(late.modules);
    builder.import(...imported);
    // It is a load of its own, and the module has what that brings only once it has ended.
    await settle();
    if (endsWell && run.hookRuns === 0) {
      builder.import(...imported.map((module) => this.#noteOf(run, module)));
    }
  }

  #createSyncModule(script: ModuleScript, index: number): SyncModule {
    const { steps, setupCall, fails } = script;
    return Module.create(`module-graph:Module${String(index)}`, (builder) => {
      const run = this.#startRun(builder, script, index);
      try {
        for (const { kind, modules } of this.#stepsOf(steps, index)) {
          if (kind === "import") {
            const imported = this.pick(modules).filter(isSyncModule);
            this.#tellSetup(() => {
              builder.import(...imported);
            });
            // Only now, since an import that throws brings nothing.
            builder.import(...imported.map((module) => this.#noteOf(run, module)));
          } else {
            this.#takeOut(kind, modules);
          }
        }
        this.#start(setupCall, index);
        this.#endSetup(run, fails);
      } finally {
        run.isSetUp = true;
      }
    });
  }

  /** Modules that load or take out each other could do so for ever, so only the first few runs of each do. */
  #isEarly(index: number): boolean {
    return this.runs.filter((run) => run.index === index).length <= 4;
  }

  #stepsOf(steps: ReadonlyArray<Step>, index: number): ReadonlyArray<Step> {
    return this.#isEarly(index) ? steps : steps.filter(({ kind }) => kind === "import");
  }

  #start(call: CallScript | undefined, index: number): void {
    if (call !== undefined && this.#isEarly(index)) {
      this.started.push(this.#runCall(call));
    }
  }

  #startRun(builder: Binder, { closesAfter, hookCall, hookFails }: ModuleScript, index: number): SetupRun {
    this.#look();
    const run: SetupRun = {
      index,
      importers: [],
      hookRuns: 0,
      isSetUp: false,
      wasBound: false,
      isClosed: false,
    };
    this.runs.push(run);
    const startHook = (): void => {
      run.hookRuns += 1;
      this.#look();
      this.#checkUse(run);
      this.#start(hookCall, index);
    };
    const endHook = (): void => {
      run.isClosed = true;
      if (hookFails) {
        const error = new Error(`hook of Module${String(index)} failed`);
        this.untold.add(error);
        throw error;
      }
    };
    builder.bind(EVERY_RUN).many().toConstantValue(run);
    const chain = builder.bind(KEYS[index]!).toConstantValue(run);
    if (closesAfter === undefined) {
      chain.onDeactivation(() => {
        startHook();
        endHook();
      });
    } else {
      chain.onDeactivation(() => {
        const isWaitedFor = this.#waitsForHooks;
        startHook();
        if (!isWaitedFor) {
          endHook();
        }
        return letOthersRun(closesAfter).then(endHook);
      });
    }
    return run;
  }

  /** Whether what a hook closes may be used no more, and what it may use is still there. */
  #checkUse(run: SetupRun): void {
    if (!run.isSetUp || run.importers.some(({ isClosed }) => !isClosed)) {
      this.closedTooEarly.push(`Module${String(run.index)} was closed while it could be used`);
    }
    for (const imported of this.runs.filter(({ importers }) => importers.includes(run))) {
      // Another run may be bound in its place by now, when an import made late has had the container set it up anew.
      if (imported.wasBound && (imported.hookRuns > 0 || this.#findBound(imported.index) === undefined)) {
        this.closedTooEarly.push(`Module${String(run.index)} was closed after Module${String(imported.index)}`);
      }
    }
  }

  /**
   * A module to import, between two others that note which run of it `run` has. It may have failed and been loaded again
   * by the time the import goes on, by a hook that its failure has run.
   */
  #withNotes(run: SetupRun, module: AsyncModule | SyncModule): Array<AsyncModule | SyncModule> {
    let countBefore = 0;
    return [
      Module.create("module-graph:Mark", () => {
        countBefore = this.runs.length;
      }),
      module,
      Module.create("module-graph:Note", () => {
        const isOfModule = ({ index }: SetupRun): boolean => this.modules[index] === module;
        // The first that has begun since is the one that this import has set up. Without one, it has found the last.
        const imported = this.runs.slice(countBefore).find(isOfModule) ?? this.runs.findLast(isOfModule);
        imported?.importers.push(run);
      }),
    ];
  }

  /** To be imported after `module`: it notes that `run` has that, unless the run has gone, which imports nothing. */
  #noteOf(run: SetupRun, module: AsyncModule | SyncModule): SyncModule {
    return Module.create("module-graph:Note", () => {
      // Only the last run of a module can be imported, since none is set up while another can be found.
      this.runs.findLast(({ index }) => this.modules[index] === module)?.importers.push(run);
    });
  }

  #endSetup(run: SetupRun, fails: boolean): void {
    this.#look();
    // Nothing of a load is bound before all its setups have ended.
    if (this.#findBound(run.index) === run) {
      this.faults.push(`Module${String(run.index)} is bound in its own setup`);
    }
    if (fails) {
      throw new Error(`Module${String(run.index)} failed`);
    }
  }

  #takeOut(kind: Exclude<StepKind, "import">, modules: ReadonlyArray<number>): void {
    if (kind === "unloadAsync") {
      this.started.push(this.container.unloadAsync(...this.pick(modules)).catch(this.hear));
      return;
    }
    this.#tellSetup(() => {
      if (kind === "unbindAll") {
        this.container.unbindAll();
      } else {
        this.container.unload(...this.pick(modules).filter(isSyncModule));
      }
    });
  }

  /** Makes a synchronous call in a setup, which hears of what that throws and fails with it. */
  #tellSetup(make: () => void): void {
    try {
      this.call(false, make);
    } catch (error) {
      this.hear(error);
      throw error;
    }
  }
}

/** The listed modules and everything they import, directly or not. A sync module skips the async ones. */
function reachOf(scripts: ReadonlyArray<ModuleScript>, listed: ReadonlyArray<number>): Set<number> {
  const reached = new Set(listed);
  for (const next of reached) {
    const { isAsync, steps } = scripts[next]!;
    for (const imported of steps.flatMap(({ modules }) => modules)) {
      if (isAsync || !scripts[imported]!.isAsync) {
        reached.add(imported);
      }
    }
  }
  return reached;
}

/** Whether a load of the listed modules goes well. */
function canLoad(scripts: ReadonlyArray<ModuleScript>, listed: ReadonlyArray<number>): boolean {
  return ![...reachOf(scripts, listed)].some((index) => scripts[index]!.fails);
}

/** For each module how many of its bindings are there: one when it is in one of these lists or needed for it, or none. */
function expectedCounts(
  scripts: ReadonlyArray<ModuleScript>,
  lists: ReadonlyArray<ReadonlyArray<number>>,
): Array<number> {
  const held = reachOf(scripts, lists.flat());
  return scripts.map((_, index) => (held.has(index) ? 1 : 0));
}

type Call = (container: Container, modules: ReadonlyArray<AsyncModule | SyncModule>) => Promise<void>;

/** Loads with `load()` where it can. */
const load: Call = async (container, modules) => {
  if (modules.every(isSyncModule)) {
    container.load(...modules);
  } else {
    await container.loadAsync(...modules);
  }
};

/** Unloads with `unload()` where it can, which waits for no hook. */
const unload: Call = async (container, modules) => {
  if (modules.every(isSyncModule)) {
    container.unload(...modules);
  } else {
    await container.unloadAsync(...modules);
  }
};

const unloadAndWait: Call = (container, modules) => container.unloadAsync(...modules);

describe("the modules a container binds", () => {
  it.each([
    { hooks: "end at once", hasSlowHooks: false, take: unload },
    { hooks: "take their time", hasSlowHooks: true, take: unloadAndWait },
  ])(
    "are at any time the ones its calls hold, and what those import, when hooks $hooks",
    { timeout: PROPERTY_TIMEOUT_MS },
    async ({ hasSlowHooks, take }) => {
      await fc.assert(
        fc.asyncProperty(
          moduleScripts({ kinds: ["import"], hasSlowHooks, makesCalls: true }),
          fc.array(callScript, { minLength: 1, maxLength: 4 }),
          fc.boolean(),
          async (scripts, calls, unloadsLatestFirst) => {
            /** What each call lists that has yet to end, and what each has loaded that keeps it. */
            const running = new Set<ReadonlyArray<number>>();
            const holding = new Set<ReadonlyArray<number>>();
            const outcomes: Array<{ modules: ReadonlyArray<number>; isLoaded: boolean }> = [];
            let isAmbiguous = false;
            let boundBefore = KEYS.map(() => 0);

            /**
             * What the calls hold is bound, and what others are about to hold may be. One that is going to fail binds
             * nothing, but until it ends it keeps what another has bound.
             */
            const look = (): void => {
              const bound = scene.bound();
              const least = expectedCounts(scripts, [...holding]);
              const most = expectedCounts(scripts, [
                ...holding,
                ...[...running].filter((modules) => canLoad(scripts, modules)),
              ]);
              const kept = expectedCounts(scripts, [...running]).map((count, index) => count * boundBefore[index]!);
              if (bound.some((count, index) => count < least[index]! || count > Math.max(most[index]!, kept[index]!))) {
                scene.faults.push(`bound: ${String(bound)}, at least: ${String(least)}, at most: ${String(most)}`);
              }
              boundBefore = bound;
            };
            const run = async (call: CallScript): Promise<void> => {
              const { startsAfter, unloadsAfter } = call;
              const isAtOnce = startsAfter === 0;
              if (!isAtOnce) {
                await letOthersRun(startsAfter);
              }
              const modules = [...call.modules];
              running.add(modules);
              const loading = load(scene.container, scene.pick(modules)).then(
                () => {
                  look();
                  return true;
                },
                () => false,
              );
              // A `load()` in a setup goes well before that setup has ended, and holds nothing when that one fails.
              const mayBeToldTooEarly = isAtOnce && !canLoad(scripts, modules);
              if (call.isImpatient && unloadsAfter !== undefined && !mayBeToldTooEarly) {
                await leave(modules, loading, unloadsAfter);
                return;
              }
              const isLoaded = await loading;
              if (isLoaded && mayBeToldTooEarly) {
                await settle();
                end(modules);
                return;
              }
              outcomes.push({ modules, isLoaded });
              const kept = isLoaded ? modules : [];
              holding.add(kept);
              look();
              if (unloadsAfter === undefined) {
                end(modules);
              } else {
                await letOthersRun(unloadsAfter);
                await unloadAgain(kept, modules);
              }
            };
            /** Unloads what a load may have yet to bring, unless that is known to have failed. */
            const leave = async (
              modules: ReadonlyArray<number>,
              loading: Promise<boolean>,
              unloadsAfter: number,
            ): Promise<void> => {
              const told: Array<boolean> = [];
              const telling = loading.then((isLoaded) => told.push(isLoaded));
              await letOthersRun(unloadsAfter);
              if (!told.includes(false)) {
                const isTold = told.length > 0;
                const unloading = scene.container.unloadAsync(...scene.pick(modules));
                await letOthersRun(8);
                // It had failed by then and was about to say so, and the unload has taken a load of another call.
                isAmbiguous ||= !isTold && told.includes(false);
                await unloading;
              }
              await telling;
              end(modules);
            };
            const unloadAgain = async (kept: ReadonlyArray<number>, modules = kept): Promise<void> => {
              running.add(modules);
              holding.delete(kept);
              await take(scene.container, scene.pick(kept));
              end(modules);
            };
            /** What no other call needs has gone once a call ends, its hooks included. */
            const end = (modules: ReadonlyArray<number>): void => {
              running.delete(modules);
              const needed = expectedCounts(scripts, [...running, ...holding]);
              const live = scene.live();
              const left = scene.bound().map((count, index) => (needed[index] === 0 ? count + live[index]! : 0));
              if (left.some((count) => count > 0)) {
                scene.faults.push(`left after a call of ${String(modules)}: ${String(left)}`);
              }
            };
            const scene = new Scene(scripts, { runCall: run, look });

            await Promise.all(calls.map(run));
            await scene.endStarted();
            fc.pre(!isAmbiguous);
            running.clear();
            expect(scene.faults).toStrictEqual([]);
            expect(outcomes).toStrictEqual(
              outcomes.map(({ modules }) => ({ modules, isLoaded: canLoad(scripts, modules) })),
            );
            expect(scene.bound()).toStrictEqual(expectedCounts(scripts, [...holding]));
            expect(scene.live()).toStrictEqual(expectedCounts(scripts, [...holding]));

            for (const kept of unloadsLatestFirst ? [...holding].toReversed() : holding) {
              await unloadAgain(kept);
              await scene.endStarted();
              fc.pre(!isAmbiguous);
              expect(scene.faults).toStrictEqual([]);
              expect(scene.bound()).toStrictEqual(expectedCounts(scripts, [...holding]));
              expect(scene.live()).toStrictEqual(expectedCounts(scripts, [...holding]));
            }
          },
        ),
        RUNS,
      );
    },
  );

  it(
    "leave nothing behind and no error of a hook untold, though setups and calls take out what others load",
    { timeout: PROPERTY_TIMEOUT_MS },
    async () => {
      let scene: Scene | undefined;
      // An import made after a setup has ended has no caller to tell.
      const onRejection = (reason: unknown): void => {
        scene?.hear(reason);
      };
      process.on("unhandledRejection", onRejection);
      onTestFinished(() => {
        process.off("unhandledRejection", onRejection);
      });
      await fc.assert(
        fc.asyncProperty(
          moduleScripts({
            kinds: ["import", "import", "unload", "unloadAsync", "unbindAll"],
            importsLate: true,
            hasFailingHooks: true,
          }),
          fc.array(callScript, { minLength: 1, maxLength: 4 }),
          fc.option(fc.nat(12), { nil: undefined }),
          async (scripts, calls, unbindsAllAfter) => {
            scene = new Scene(scripts);
            const { container, faults, hear, runs, untold } = scene;
            const pick = scene.pick.bind(scene);
            const clear = async (): Promise<void> => {
              if (unbindsAllAfter !== undefined) {
                await letOthersRun(unbindsAllAfter);
                container.unbindAll();
              }
            };

            await Promise.all([
              clear().catch(hear),
              ...calls.map(async ({ startsAfter, modules, unloadsAfter }) => {
                await letOthersRun(startsAfter);
                await load(container, pick(modules)).catch(hear);
                if (unloadsAfter !== undefined) {
                  await letOthersRun(unloadsAfter);
                  await unload(container, pick(modules)).catch(hear);
                }
              }),
            ]);
            await settle();
            await scene.endStarted();

            expect(faults).toStrictEqual([]);
            expect(scene.live()).toStrictEqual(scene.bound());
            // One unload for each load is all it may take, since each call holds a module once.
            for (const { modules } of calls) {
              await unload(container, pick(modules)).catch(hear);
            }
            expect(scene.bound()).toStrictEqual(KEYS.map(() => 0));
            expect(runs.filter(({ hookRuns }) => hookRuns !== 1)).toStrictEqual([]);
            await settle();
            expect([...untold]).toStrictEqual([]);
          },
        ),
        RUNS,
      );
    },
  );

  it(
    "run no hook while a setup or a hook may still use what it closes, and find there what they have imported",
    { timeout: PROPERTY_TIMEOUT_MS },
    async () => {
      // Among modules that import each other one has to close first, so here each imports only those after it.
      const importingLater = moduleScripts({
        kinds: ["import"],
        importsLate: true,
        hasSlowHooks: true,
        makesCalls: true,
      }).map((scripts) =>
        scripts.map((script, index) => {
          const importsLater = (step: Step): Step => ({
            ...step,
            modules: step.modules.filter((other) => other > index),
          });
          return { ...script, late: script.late && importsLater(script.late), steps: script.steps.map(importsLater) };
        }),
      );
      // An import made after a setup has ended has no caller to tell when it fails.
      const ignoreRejection = (): void => {};
      process.on("unhandledRejection", ignoreRejection);
      onTestFinished(() => {
        process.off("unhandledRejection", ignoreRejection);
      });
      await fc.assert(
        fc.asyncProperty(
          importingLater,
          fc.array(callScript, { minLength: 1, maxLength: 4 }),
          async (scripts, calls) => {
            const holding: Array<ReadonlyArray<number>> = [];
            const run = async ({ startsAfter, modules, unloadsAfter }: CallScript): Promise<void> => {
              // As much of it at once as can be, since a setup may be under way.
              if (startsAfter > 0) {
                await letOthersRun(startsAfter);
              }
              const listed = scene.pick(modules);
              if (listed.every(isSyncModule)) {
                scene.call(false, () => {
                  scene.container.load(...listed);
                });
              } else {
                await scene.call(true, () => scene.container.loadAsync(...listed));
              }
              if (unloadsAfter === undefined) {
                holding.push(modules);
              } else {
                if (unloadsAfter > 0) {
                  await letOthersRun(unloadsAfter);
                }
                await unloadAgain(modules);
              }
            };
            const unloadAgain = async (modules: ReadonlyArray<number>): Promise<void> => {
              // A `load()` in a setup goes well before that setup has ended, and holds nothing when that one fails.
              if (canLoad(scripts, modules)) {
                await scene.call(true, () => scene.container.unloadAsync(...scene.pick(modules)));
              }
            };
            const scene = new Scene(scripts, { runCall: (call) => run(call).catch(() => undefined) });

            await Promise.allSettled(calls.map(run));
            await scene.endStarted();
            while (holding.length > 0) {
              await Promise.all(holding.splice(0).map(unloadAgain));
              await scene.endStarted();
            }

            expect(scene.faults).toStrictEqual([]);
            expect(scene.closedTooEarly).toStrictEqual([]);
            expect(scene.runs.filter(({ hookRuns }) => hookRuns !== 1)).toStrictEqual([]);
          },
        ),
        {
          ...RUNS,
          examples: [
            [LOADED_AGAIN, [loadAtOnce(0)]],
            [LOADED_AGAIN_BY_HOOK, [loadAtOnce(0)]],
          ],
        },
      );
    },
  );

  it(
    "have no hook left to run when a dispose has ended, whatever it has cut short",
    { timeout: PROPERTY_TIMEOUT_MS },
    async () => {
      await fc.assert(
        fc.asyncProperty(
          moduleScripts({ kinds: ["import"], hasSlowHooks: true }),
          fc.array(callScript, { minLength: 1, maxLength: 4 }),
          fc.nat(30),
          async (scripts, calls, disposesAfter) => {
            const scene = new Scene(scripts);
            const outcomes = Promise.allSettled(
              calls.map(async ({ startsAfter, modules, unloadsAfter }) => {
                await letOthersRun(startsAfter);
                await scene.container.loadAsync(...scene.pick(modules));
                if (unloadsAfter !== undefined) {
                  await letOthersRun(unloadsAfter);
                  await scene.container.unloadAsync(...scene.pick(modules));
                }
              }),
            );
            await letOthersRun(disposesAfter);
            const made = [...scene.runs];

            await scene.container.disposeAsync();

            expect(made.filter(({ hookRuns }) => hookRuns !== 1)).toStrictEqual([]);
            await outcomes;
            await settle();
            expect(scene.runs.filter(({ hookRuns }) => hookRuns !== 1)).toStrictEqual([]);
            expect(scene.faults).toStrictEqual([]);
          },
        ),
        RUNS,
      );
    },
  );
});
