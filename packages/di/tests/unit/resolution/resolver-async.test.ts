/**
 * Async resolution semantics: dynamic-async chains, inflight singleton dedupe,
 * sync/async mixing errors, the `toResolved*` factory lane, the ResolutionContext
 * surface inside factories, and the deep-chain paths.
 */
import { describe, expect, it } from "vitest";

import { Container } from "#container/container";
import { token } from "#core/token";
import { injectable } from "#decorators/injectable";
import { AsyncResolutionError, CircularDependencyError } from "#errors";
import { PLAN_CODEGEN_THRESHOLD } from "#resolution/plan/codegen";
import { whenParentIs } from "#resolution/select/constraints";

describe("async chains", () => {
  it("resolves a dynamic-async chain in order", async () => {
    const CHAIN_DEPTH = 8;
    const tokens = Array.from({ length: CHAIN_DEPTH }, (_value, index) => token<number>(`chain-${String(index)}`));
    const container = Container.create();
    container.bind(tokens[0]!).toConstantValue(0);
    for (let index = 1; index < CHAIN_DEPTH; index += 1) {
      const previousToken = tokens[index - 1]!;
      container
        .bind(tokens[index]!)
        .toDynamicAsync(async (ctx) => (await ctx.resolveAsync(previousToken)) + 1)
        .transient();
    }

    await expect(container.resolveAsync(tokens[CHAIN_DEPTH - 1]!)).resolves.toBe(CHAIN_DEPTH - 1);
  });

  it("rejects a sequential await of the same in-flight token as a cycle, but allows re-resolving after settle", async () => {
    const leafToken = token<number>("leaf");
    const doubleToken = token<number>("double");
    const container = Container.create();
    container
      .bind(leafToken)
      .toDynamicAsync(async () => 21)
      .transient();
    container
      .bind(doubleToken)
      .toDynamicAsync(async (ctx) => {
        const first = await ctx.resolveAsync(leafToken);
        const second = await ctx.resolveAsync(leafToken); // settled → path entry released
        return first + second;
      })
      .transient();

    await expect(container.resolveAsync(doubleToken)).resolves.toBe(42);
  });

  it("detects an async cycle through dynamic factories", async () => {
    const aToken = token<number>("a");
    const bToken = token<number>("b");
    const container = Container.create();
    container
      .bind(aToken)
      .toDynamicAsync(async (ctx) => ctx.resolveAsync(bToken))
      .transient();
    container
      .bind(bToken)
      .toDynamicAsync(async (ctx) => ctx.resolveAsync(aToken))
      .transient();

    await expect(container.resolveAsync(aToken)).rejects.toBeInstanceOf(CircularDependencyError);
  });

  it("names the cycle it detected, which is what the per-level bookkeeping is for", async () => {
    // The alternative to keeping this state is what a container without it does: recurse until the
    // stack overflows, reporting a RangeError that names nothing. The path in the message is the
    // whole return on the async lane's per-level cost.
    const firstToken = token<number>("cycle-first");
    const secondToken = token<number>("cycle-second");
    const thirdToken = token<number>("cycle-third");
    const container = Container.create();
    container
      .bind(firstToken)
      .toDynamicAsync(async (ctx) => ctx.resolveAsync(secondToken))
      .transient();
    container
      .bind(secondToken)
      .toDynamicAsync(async (ctx) => ctx.resolveAsync(thirdToken))
      .transient();
    container
      .bind(thirdToken)
      .toDynamicAsync(async (ctx) => ctx.resolveAsync(firstToken))
      .transient();

    await expect(container.resolveAsync(firstToken)).rejects.toThrow(
      /cycle-first → cycle-second → cycle-third → cycle-first/,
    );
  });
});

describe("concurrent branches of one async chain", () => {
  /** A → (B, C) in parallel, both → D. Two siblings sharing a dependency is not a cycle. */
  function buildDiamondContainer(): { container: Container; rootToken: ReturnType<typeof token<number>> } {
    const sharedToken = token<number>("branch-shared");
    const leftToken = token<number>("branch-left");
    const rightToken = token<number>("branch-right");
    const rootToken = token<number>("branch-root");
    const container = Container.create();
    container
      .bind(sharedToken)
      .toDynamicAsync(async () => 1)
      .transient();
    container
      .bind(leftToken)
      .toDynamicAsync(async (ctx) => ctx.resolveAsync(sharedToken))
      .transient();
    container
      .bind(rightToken)
      .toDynamicAsync(async (ctx) => ctx.resolveAsync(sharedToken))
      .transient();
    container
      .bind(rootToken)
      .toDynamicAsync(async (ctx) => {
        const [left, right] = await Promise.all([ctx.resolveAsync(leftToken), ctx.resolveAsync(rightToken)]);
        return left + right;
      })
      .transient();
    return { container, rootToken };
  }

  it("resolves a diamond started in parallel from one factory", async () => {
    const { container, rootToken } = buildDiamondContainer();
    await expect(container.resolveAsync(rootToken)).resolves.toBe(2);
  });

  it("still reports a cycle inside one branch, with only that branch's path", async () => {
    const siblingToken = token<number>("sibling");
    const loopToken = token<number>("loop");
    const rootToken = token<number>("branch-cycle-root");
    const container = Container.create();
    container
      .bind(siblingToken)
      .toDynamicAsync(async () => 1)
      .transient();
    container
      .bind(loopToken)
      .toDynamicAsync(async (ctx) => ctx.resolveAsync(loopToken))
      .transient();
    container
      .bind(rootToken)
      .toDynamicAsync(async (ctx) => {
        const [sibling, looped] = await Promise.all([ctx.resolveAsync(siblingToken), ctx.resolveAsync(loopToken)]);
        return sibling + looped;
      })
      .transient();

    // The sibling branch must not appear in the path: it is not an ancestor of the cycle.
    await expect(container.resolveAsync(rootToken)).rejects.toThrow(/branch-cycle-root → loop → loop$/);
  });

  it("keeps branches independent past the resolution-set threshold", async () => {
    const DEPTH = 40;
    const chainTokens = Array.from({ length: DEPTH }, (_value, index) => token<number>(`deep-branch-${String(index)}`));
    const sharedToken = token<number>("deep-branch-shared");
    const container = Container.create();
    container
      .bind(sharedToken)
      .toDynamicAsync(async () => 1)
      .transient();
    container.bind(chainTokens[0]!).toConstantValue(0);
    for (let index = 1; index < DEPTH; index += 1) {
      const previous = chainTokens[index - 1]!;
      container
        .bind(chainTokens[index]!)
        .toDynamicAsync(async (ctx) => {
          const [previousValue, left, right] = await Promise.all([
            ctx.resolveAsync(previous),
            ctx.resolveAsync(sharedToken),
            ctx.resolveAsync(sharedToken),
          ]);
          return previousValue + left + right - 1;
        })
        .transient();
    }

    await expect(container.resolveAsync(chainTokens[DEPTH - 1]!)).resolves.toBe(DEPTH - 1);
  });

  it("reports a cycle whose every edge is requested after an await, from the true root", async () => {
    // Every level owns its branch of the path for as long as its factory holds the context, so a
    // continuation's request still carries the root it was started under.
    const firstToken = token<number>("post-first");
    const secondToken = token<number>("post-second");
    const container = Container.create();
    container
      .bind(firstToken)
      .toDynamicAsync(async (ctx) => {
        await Promise.resolve();
        return ctx.resolveAsync(secondToken);
      })
      .transient();
    container
      .bind(secondToken)
      .toDynamicAsync(async (ctx) => {
        await Promise.resolve();
        return ctx.resolveAsync(firstToken);
      })
      .transient();

    await expect(container.resolveAsync(firstToken)).rejects.toThrow(/post-first → post-second → post-first/);
  });

  it("leaves nothing behind between chains", async () => {
    const { container, rootToken } = buildDiamondContainer();
    await Promise.all(Array.from({ length: 8 }, () => container.resolveAsync(rootToken)));
    // A chain that leaked a path entry would make the next one report a cycle that is not there.
    await expect(container.resolveAsync(rootToken)).resolves.toBe(2);
  });
});

describe("async singletons", () => {
  it("dedupes concurrent materialization through the inflight cache", async () => {
    let factoryCalls = 0;
    const connectionToken = token<number>("connection");
    const container = Container.create();
    container
      .bind(connectionToken)
      .toDynamicAsync(async () => {
        factoryCalls += 1;
        await Promise.resolve();
        return factoryCalls;
      })
      .singleton();

    const [first, second, third] = await Promise.all([
      container.resolveAsync(connectionToken),
      container.resolveAsync(connectionToken),
      container.resolveAsync(connectionToken),
    ]);
    expect(factoryCalls).toBe(1);
    expect(first).toBe(1);
    expect(second).toBe(1);
    expect(third).toBe(1);
  });

  it("hands the creator and every joiner a promise of its own over one pending creation", async () => {
    let factoryCalls = 0;
    const connectionToken = token<object>("connection.own-promise");
    const container = Container.create();
    container
      .bind(connectionToken)
      .toDynamicAsync(async () => {
        factoryCalls += 1;
        await Promise.resolve();
        return {};
      })
      .singleton();

    const first = container.resolveAsync(connectionToken);
    const second = container.resolveAsync(connectionToken);
    expect(first).not.toBe(second);
    const [fromFirst, fromSecond] = await Promise.all([first, second]);
    expect(fromSecond).toBe(fromFirst);
    expect(factoryCalls).toBe(1);
  });

  it("rejects the creator and every joiner when one pending creation fails, leaving no rejection unhandled", async () => {
    const unhandled: Array<unknown> = [];
    const record = (reason: unknown): void => {
      unhandled.push(reason);
    };
    process.on("unhandledRejection", record);
    try {
      let factoryCalls = 0;
      const connectionToken = token<object>("connection.rejected");
      const container = Container.create();
      container
        .bind(connectionToken)
        .toDynamicAsync(async () => {
          factoryCalls += 1;
          await Promise.resolve();
          if (factoryCalls === 1) {
            throw new Error("connection refused");
          }
          return {};
        })
        .singleton();

      const first = container.resolveAsync(connectionToken);
      const second = container.resolveAsync(connectionToken);
      await expect(first).rejects.toThrow("connection refused");
      await expect(second).rejects.toThrow("connection refused");
      // The next resolve retries: the failed creation left nothing in flight.
      await expect(container.resolveAsync(connectionToken)).resolves.toEqual({});
      expect(factoryCalls).toBe(2);
      await new Promise((settle) => setImmediate(settle));
      expect(unhandled).toEqual([]);
    } finally {
      process.off("unhandledRejection", record);
    }
  });

  it("throws AsyncResolutionError when a sync resolve hits an async binding", () => {
    const asyncToken = token<number>("async-value");
    const container = Container.create();
    container
      .bind(asyncToken)
      .toDynamicAsync(async () => 1)
      .singleton();

    expect(() => container.resolve(asyncToken)).toThrow(AsyncResolutionError);
  });

  it("reads an async singleton in a sync resolve once it was created, and never an async transient", async () => {
    const singletonToken = token<number>("async-singleton-read");
    const transientToken = token<number>("async-transient-read");
    const container = Container.create();
    container
      .bind(singletonToken)
      .toDynamicAsync(async () => 1)
      .singleton();
    container.bind(transientToken).toDynamicAsync(async () => 2);

    await container.resolveAsync(singletonToken);
    await container.resolveAsync(transientToken);

    expect(container.resolve(singletonToken)).toBe(1);
    expect(() => container.resolve(transientToken)).toThrow(AsyncResolutionError);
  });

  it("resolveAsync returns a cached async singleton without re-running the factory", async () => {
    let factoryCalls = 0;
    const configToken = token<number>("config");
    const container = Container.create();
    container
      .bind(configToken)
      .toDynamicAsync(async () => {
        factoryCalls += 1;
        return 5;
      })
      .singleton();

    await container.resolveAsync(configToken);
    await container.resolveAsync(configToken);
    expect(factoryCalls).toBe(1);
  });
});

describe("optional and resolveAll variants", () => {
  it("resolveOptionalAsync returns undefined on miss and the value on hit", async () => {
    const boundToken = token<number>("bound");
    const unboundToken = token<number>("unbound");
    const container = Container.create();
    container
      .bind(boundToken)
      .toDynamicAsync(async () => 9)
      .transient();

    await expect(container.resolveOptionalAsync(boundToken)).resolves.toBe(9);
    await expect(container.resolveOptionalAsync(unboundToken)).resolves.toBeUndefined();
  });

  it("resolveAllAsync resolves every candidate, sync and async alike", async () => {
    const handlerToken = token<string>("handler");
    const container = Container.create();
    container.bind(handlerToken).toConstantValue("sync");
    container
      .bind(handlerToken)
      .whenNamed("late")
      .toDynamicAsync(async () => "async");

    await expect(container.resolveAllAsync(handlerToken)).resolves.toEqual(expect.arrayContaining(["sync", "async"]));
  });
});

describe("a collection whose selection throws", () => {
  it("rejects on the options-less lane when a predicate throws, root and child alike", async () => {
    const members = token<string>("selection-throws-predicate");
    const container = Container.create();
    container
      .bind(members)
      .when(() => {
        throw new Error("predicate boom");
      })
      .toConstantValue("guarded");
    container.bind(members).toConstantValue("plain");

    for (const host of [container, container.createChild()]) {
      // Called outside `expect`, so a synchronous throw fails here rather than counting as the rejection.
      const pending = host.resolveAllAsync(members);
      await expect(pending).rejects.toThrow("predicate boom");
    }
  });

  it("rejects on the options-less lane when an alias cycle is followed", async () => {
    const first = token<string>("selection-throws-alias-first");
    const second = token<string>("selection-throws-alias-second");
    const container = Container.create();
    container.bind(first).toAlias(second);
    container.bind(second).toAlias(first);

    const pending = container.resolveAllAsync(first);
    await expect(pending).rejects.toBeInstanceOf(CircularDependencyError);
  });
});

describe("the toResolved factory lane on the async path", () => {
  // `requiresResolutionContext()` answers only for the two factory kinds handed a context, so a
  // `resolved` binding legitimately reaches instantiation with none — every scope, every entry.
  it.each(["transient", "singleton", "scoped"] as const)("resolves a %s toResolved binding", async (scope) => {
    const dependencyToken = token<number>("dependency");
    const madeToken = token<string>("made");
    const container = Container.create();
    container.bind(dependencyToken).toConstantValue(41);
    const chain = container.bind(madeToken).toResolved((value: number) => `v${String(value + 1)}`, [dependencyToken]);
    if (scope === "singleton") {
      chain.singleton();
    } else if (scope === "scoped") {
      chain.scoped();
    }
    const resolver = scope === "scoped" ? container.createChild() : container;

    await expect(resolver.resolveAsync(madeToken)).resolves.toBe("v42");
  });

  it("resolves a toResolved binding reached from inside an async factory", async () => {
    const dependencyToken = token<number>("dependency");
    const madeToken = token<string>("made");
    const rootToken = token<{ value: string }>("root");
    const container = Container.create();
    container.bind(dependencyToken).toConstantValue(41);
    container.bind(madeToken).toResolved((value: number) => `v${String(value + 1)}`, [dependencyToken]);
    container
      .bind(rootToken)
      .toDynamicAsync(async (ctx) => ({ value: await ctx.resolveAsync(madeToken) }))
      .transient();

    await expect(container.resolveAsync(rootToken)).resolves.toEqual({ value: "v42" });
  });

  it("keeps activation running on a toResolved binding, which does take a context", async () => {
    const madeToken = token<string>("made");
    const container = Container.create();
    container
      .bind(madeToken)
      .toResolved(() => "base", [])
      .transient()
      .onActivation((_ctx, instance) => `${instance}+activated`);

    await expect(container.resolveAsync(madeToken)).resolves.toBe("base+activated");
  });

  it("resolves a toResolved binding through resolveAllAsync and resolveOptionalAsync", async () => {
    const madeToken = token<string>("made");
    const container = Container.create();
    container.bind(madeToken).toResolved(() => "only", []);

    await expect(container.resolveAllAsync(madeToken)).resolves.toEqual(["only"]);
    await expect(container.resolveOptionalAsync(madeToken)).resolves.toBe("only");
  });
});

describe("ResolutionContext surface inside factories", () => {
  it("exposes resolveOptional, resolveAll, and the constraint graph", () => {
    const missingToken = token<number>("missing");
    const itemToken = token<string>("item");
    const probeToken = token<{
      optionalMiss: number | undefined;
      all: ReadonlyArray<string>;
      path: ReadonlyArray<string>;
      parentName: string | undefined;
    }>("probe");

    const container = Container.create();
    container.bind(itemToken).toConstantValue("one");
    container.bind(itemToken).whenNamed("second").toConstantValue("two");
    container
      .bind(probeToken)
      .toDynamic((ctx) => ({
        optionalMiss: ctx.resolveOptional(missingToken),
        all: ctx.resolveAll(itemToken),
        path: [...ctx.graph.resolutionPath],
        parentName: ctx.graph.parent?.tokenName,
      }))
      .transient();

    const probe = container.resolve(probeToken);
    expect(probe.optionalMiss).toBeUndefined();
    expect(probe.all).toEqual(expect.arrayContaining(["one", "two"]));
    expect(probe.path).toContain("probe");
  });
});

describe("deep chains past the resolution-set threshold", () => {
  function bindDeepChain(
    container: ReturnType<typeof Container.create>,
    depth: number,
  ): ReturnType<typeof token<number>> {
    const tokens = Array.from({ length: depth }, (_value, index) => token<number>(`deep-${String(index)}`));
    container.bind(tokens[0]!).toConstantValue(0);
    for (let index = 1; index < depth; index += 1) {
      const previousToken = tokens[index - 1]!;
      container
        .bind(tokens[index]!)
        .toDynamic((ctx) => ctx.resolve(previousToken) + 1)
        .transient();
    }
    return tokens[depth - 1]!;
  }

  it("resolves a 64-deep sync dynamic chain (deep path engaged)", () => {
    const container = Container.create();
    const leafToken = bindDeepChain(container, 64);
    expect(container.resolve(leafToken)).toBe(63);
  });

  it("detects a cycle introduced at depth beyond the threshold", () => {
    const DEPTH = 40;
    const tokens = Array.from({ length: DEPTH }, (_value, index) => token<number>(`cyclic-${String(index)}`));
    const container = Container.create();
    // Leaf points back to the top of the chain → cycle spans the whole depth.
    container
      .bind(tokens[0]!)
      .toDynamic((ctx) => ctx.resolve(tokens[DEPTH - 1]!))
      .transient();
    for (let index = 1; index < DEPTH; index += 1) {
      const previousToken = tokens[index - 1]!;
      container
        .bind(tokens[index]!)
        .toDynamic((ctx) => ctx.resolve(previousToken) + 1)
        .transient();
    }

    expect(() => container.resolve(tokens[DEPTH - 1]!)).toThrow(CircularDependencyError);
  });

  it("resolves a shared transient dep twice at deep level without a false cycle (diamond past threshold)", () => {
    // A deep node resolves the same transient-dynamic dependency twice in sequence. This is a
    // diamond, not a cycle: cycle detection must clear a binding's in-flight mark once its factory
    // returns, or the second resolve is wrongly rejected as circular.
    const DEPTH = 35;
    const container = Container.create();
    const chain = Array.from({ length: DEPTH }, (_value, index) => token<number>(`diamond-${String(index)}`));
    const sharedToken = token<number>("diamond-shared");
    container
      .bind(sharedToken)
      .toDynamic(() => 7)
      .transient();
    container.bind(chain[0]!).toConstantValue(0);
    for (let index = 1; index < DEPTH; index += 1) {
      const previousToken = chain[index - 1]!;
      if (index === 1) {
        // Deep level (resolved at path length >= threshold): resolve the shared dep twice.
        container
          .bind(chain[index]!)
          .toDynamic((ctx) => ctx.resolve(previousToken) + ctx.resolve(sharedToken) + ctx.resolve(sharedToken))
          .transient();
      } else {
        container
          .bind(chain[index]!)
          .toDynamic((ctx) => ctx.resolve(previousToken) + 1)
          .transient();
      }
    }

    expect(() => container.resolve(chain[DEPTH - 1]!)).not.toThrow();
  });

  it("resolves a 40-deep async dynamic chain (deep async fallback)", async () => {
    const DEPTH = 40;
    const tokens = Array.from({ length: DEPTH }, (_value, index) => token<number>(`deep-async-${String(index)}`));
    const container = Container.create();
    container.bind(tokens[0]!).toConstantValue(0);
    for (let index = 1; index < DEPTH; index += 1) {
      const previousToken = tokens[index - 1]!;
      container
        .bind(tokens[index]!)
        .toDynamicAsync(async (ctx) => (await ctx.resolveAsync(previousToken)) + 1)
        .transient();
    }

    await expect(container.resolveAsync(tokens[DEPTH - 1]!)).resolves.toBe(DEPTH - 1);
  });
});

describe("sibling failures are reported in declaration order, as the sync lanes report them", () => {
  it("names the first declared failing dependency on the interpreted, closure and generated tiers", async () => {
    const slowToken = token<string>("fan-out-slow");
    const missingToken = token<string>("fan-out-missing");

    @injectable([slowToken, missingToken])
    class Root {
      constructor(
        readonly slow: string,
        readonly missing: string,
      ) {}
    }

    const container = Container.create();
    container
      .bind(slowToken)
      .toDynamicAsync(async () => {
        // Settles after the unbound sibling has already rejected, so settlement order would name the sibling.
        await Promise.resolve();
        await Promise.resolve();
        throw new Error("slow boom");
      })
      .transient();
    container.bind(Root).toSelf().transient();

    for (let index = 0; index < PLAN_CODEGEN_THRESHOLD + 4; index += 1) {
      await expect(container.resolveAsync(Root)).rejects.toThrow("slow boom");
    }
    await expect(container.resolveAsync(Root, {})).rejects.toThrow("slow boom");
  });

  it("names the first declared failing member of a collection", async () => {
    const members = token<string>("fan-out-members");
    const container = Container.create();
    container
      .bind(members)
      .many()
      .toDynamicAsync(async () => {
        await Promise.resolve();
        throw new Error("first boom");
      })
      .transient();
    container
      .bind(members)
      .many()
      .toDynamic(() => {
        throw new Error("second boom");
      })
      .transient();

    await expect(container.resolveAllAsync(members)).rejects.toThrow("first boom");
    await expect(container.resolveAllAsync(members, {})).rejects.toThrow("first boom");
  });

  it("still starts every sibling before reporting", async () => {
    const failingToken = token<string>("fan-out-failing");
    const laterToken = token<string>("fan-out-later");
    let laterStarted = false;

    @injectable([failingToken, laterToken])
    class Root {
      constructor(
        readonly failing: string,
        readonly later: string,
      ) {}
    }

    const container = Container.create();
    container
      .bind(failingToken)
      .toDynamic(() => {
        throw new Error("failing boom");
      })
      .transient();
    container
      .bind(laterToken)
      .toDynamicAsync(async () => {
        laterStarted = true;
        return "later";
      })
      .transient();
    container.bind(Root).toSelf().transient();

    await expect(container.resolveAsync(Root, {})).rejects.toThrow("failing boom");
    expect(laterStarted).toBe(true);
  });
});

describe("a factory's context after an await", () => {
  it("still selects by the level's own parent on the options-less root lane", async () => {
    const selectedToken = token<string>("post-await-selected");
    const rootToken = token<string>("post-await-root");
    const container = Container.create();
    container.bind(selectedToken).toConstantValue("top");
    container.bind(selectedToken).when(whenParentIs(rootToken)).toConstantValue("under-root");
    container
      .bind(rootToken)
      .toDynamicAsync(async (ctx) => {
        await Promise.resolve();
        return ctx.resolve(selectedToken);
      })
      .transient();

    await expect(container.resolveAsync(rootToken, {})).resolves.toBe("under-root");
    await expect(container.resolveAsync(rootToken)).resolves.toBe("under-root");
  });

  it("never reads another chain's frames as its own ancestors", async () => {
    const selectedToken = token<string>("post-await-selected-2");
    const rootToken = token<string>("post-await-root-2");
    const otherToken = token<string>("post-await-other-2");
    const container = Container.create();
    container.bind(selectedToken).toConstantValue("top");
    container.bind(selectedToken).when(whenParentIs(otherToken)).toConstantValue("under-other");
    let release: () => void = () => {};
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    container
      .bind(rootToken)
      .toDynamicAsync(async (ctx) => {
        await gate;
        return ctx.resolve(selectedToken);
      })
      .transient();
    container
      .bind(otherToken)
      .toDynamicAsync((ctx) => {
        release();
        return Promise.resolve(ctx.resolve(selectedToken));
      })
      .transient();

    const rootPromise = container.resolveAsync(rootToken);
    await expect(container.resolveAsync(otherToken)).resolves.toBe("under-other");
    await expect(rootPromise).resolves.toBe("top");
  });

  it("reports the level's own path after an await", async () => {
    const leafToken = token<ReadonlyArray<string>>("post-await-path-leaf");
    const rootToken = token<ReadonlyArray<string>>("post-await-path-root");
    const container = Container.create();
    container
      .bind(leafToken)
      .toDynamicAsync(async (ctx) => {
        await Promise.resolve();
        return ctx.graph.resolutionPath;
      })
      .transient();
    container
      .bind(rootToken)
      .toDynamicAsync(async (ctx) => {
        await Promise.resolve();
        return ctx.resolveAsync(leafToken);
      })
      .transient();

    await expect(container.resolveAsync(rootToken)).resolves.toEqual(["post-await-path-root", "post-await-path-leaf"]);
  });
});
