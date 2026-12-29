/**
 * Registry-level removal semantics, reached through the container's public surface:
 * dropping every binding for a token in one pass, dropping a single binding by id, and the
 * slot summary a failed lookup reports back.
 */
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";

import type { BindingRegistration } from "#container/binding-chain";
import { BindingChain } from "#container/binding-chain";
import { Container } from "#container/container";
import { inspect, lookupBindings } from "#container/introspect";
import type { Binding } from "#core/binding";
import { BindingRegistry } from "#core/registry";
import { slotName, tag } from "#core/tag";
import type { Token } from "#core/token";
import { token } from "#core/token";
import type { BindingIdentifier } from "#core/types";
import { NoMatchingBindingError, RebindUnboundTokenError } from "#errors";
import { ScopeManager } from "#lifecycle/scopes";

const ENV_TAG = tag("env");

describe("removing every binding for a token", () => {
  it("drops each slot, including the named and tagged indexes", () => {
    const serviceToken = token<string>("registry-multi-slot");
    const container = Container.create();
    container.bind(serviceToken).toConstantValue("default");
    container.bind(serviceToken).whenNamed("primary").toConstantValue("named");
    container.bind(serviceToken).whenTagged(ENV_TAG.of("prod")).toConstantValue("tagged");

    expect(lookupBindings(container, serviceToken)).toHaveLength(3);

    container.unbind(serviceToken);

    expect(lookupBindings(container, serviceToken)).toHaveLength(0);
    expect(container.has(serviceToken)).toBe(false);
    // Every index is cleared, not just the default one.
    expect(container.resolveOptional(serviceToken, { name: "primary" })).toBeUndefined();
    expect(container.resolveOptional(serviceToken, { tag: ENV_TAG.of("prod") })).toBeUndefined();
  });

  it("leaves other tokens untouched", () => {
    const removedToken = token<string>("registry-removed");
    const keptToken = token<string>("registry-kept");
    const container = Container.create();
    container.bind(removedToken).toConstantValue("gone");
    container.bind(keptToken).toConstantValue("stays");

    container.unbind(removedToken);

    expect(container.has(removedToken)).toBe(false);
    expect(container.resolve(keptToken)).toBe("stays");
  });

  it("is a no-op for a token that was never bound", () => {
    const container = Container.create();
    expect(() => container.unbind(token<string>("registry-never-bound"))).not.toThrow();
  });
});

describe("removing a single binding by id", () => {
  it("keeps the token's remaining slots and their indexes usable", () => {
    const serviceToken = token<string>("registry-by-id");
    const container = Container.create();
    const named = container.bind(serviceToken).whenNamed("primary").toConstantValue("named");
    container.bind(serviceToken).whenTagged(ENV_TAG.of("prod")).toConstantValue("tagged");

    container.unbind(named.id());

    expect(container.resolveOptional(serviceToken, { name: "primary" })).toBeUndefined();
    expect(container.resolve(serviceToken, { tag: ENV_TAG.of("prod") })).toBe("tagged");
    expect(lookupBindings(container, serviceToken)).toHaveLength(1);
  });

  it("drops the token entirely once its last binding is removed", () => {
    const serviceToken = token<string>("registry-last-binding");
    const container = Container.create();
    const only = container.bind(serviceToken).whenNamed("solo").toConstantValue("only");

    container.unbind(only.id());

    expect(container.has(serviceToken)).toBe(false);
  });

  it("is a no-op for an unknown binding id", () => {
    const container = Container.create();
    expect(() => container.unbind(-1 as BindingIdentifier)).not.toThrow();
  });
});

describe("failed lookups report the slots that do exist", () => {
  it("lists each registered slot on the error", () => {
    const serviceToken = token<string>("registry-slot-summary");
    const container = Container.create();
    container.bind(serviceToken).whenNamed("primary").toConstantValue("named");
    container.bind(serviceToken).whenTagged(ENV_TAG.of("prod")).toConstantValue("tagged");

    let thrown: unknown;
    try {
      container.resolve(serviceToken, { name: "missing" });
    } catch (error) {
      thrown = error;
    }

    expect(thrown).toBeInstanceOf(NoMatchingBindingError);
    const slots = (thrown as NoMatchingBindingError).availableSlots;
    expect(slots).toContain("name:primary");
    expect(slots.some((slot) => slot.includes("env=prod"))).toBe(true);
  });
});

describe("the id index is built on first use and kept in step afterwards", () => {
  it("answers an id-keyed unbind after many token-keyed binds", () => {
    const container = Container.create();
    const tokens = Array.from({ length: 16 }, (_value, index) => token<number>(`registry-lazy-${String(index)}`));
    const chains = tokens.map((each, index) => container.bind(each).toConstantValue(index));

    container.unbind(chains[7]!.id());

    expect(container.has(tokens[7]!)).toBe(false);
    expect(container.resolve(tokens[8]!)).toBe(8);
  });

  it("sees a binding added after the first id-keyed operation", () => {
    const first = token<number>("registry-lazy-first");
    const second = token<number>("registry-lazy-second");
    const container = Container.create();
    const firstChain = container.bind(first).toConstantValue(1);
    container.unbind(firstChain.id());
    const secondChain = container.bind(second).toConstantValue(2);

    container.unbind(secondChain.id());

    expect(container.has(second)).toBe(false);
  });

  it("forgets a displaced binding's id once last-wins replaced it", () => {
    const serviceToken = token<number>("registry-lazy-displaced");
    const container = Container.create();
    const displaced = container.bind(serviceToken).toConstantValue(1);
    container.bind(serviceToken).toConstantValue(2);

    expect(() => container.unbind(displaced.id())).not.toThrow();
    expect(container.resolve(serviceToken)).toBe(2);
  });
});

describe("a token nobody bound", () => {
  it("reports no bindings without allocating a list the caller could mutate", () => {
    const container = Container.create();
    const unbound = token<number>("registry-unbound");

    expect(lookupBindings(container, unbound)).toEqual([]);
    expect(container.has(unbound)).toBe(false);
  });

  it("tears down, rebinds and inspects a container that never bound anything", () => {
    const container = Container.create();
    const unbound = token<number>("registry-never-bound");

    expect(() => {
      container.unbindAll();
    }).not.toThrow();
    expect(inspect(container).ownBindings).toEqual([]);
    expect(() => container.rebind(unbound)).toThrow(RebindUnboundTokenError);
    expect(container.resolveOptional(unbound)).toBeUndefined();

    container.bind(unbound).toConstantValue(1);

    expect(container.resolve(unbound)).toBe(1);
  });
});

describe("a lone default-slot binding and the record it grows into", () => {
  it("keeps the default binding resolvable when a tagged slot joins the token", () => {
    const serviceToken = token<string>("registry-lone-promote");
    const container = Container.create();
    container.bind(serviceToken).toConstantValue("default");
    container.bind(serviceToken).whenTagged(ENV_TAG.of("prod")).toConstantValue("prod");

    expect(lookupBindings(container, serviceToken)).toHaveLength(2);
    expect(container.resolve(serviceToken)).toBe("default");
    expect(container.resolve(serviceToken, { tags: [ENV_TAG.of("prod")] })).toBe("prod");
  });

  it("goes back to a lone binding once the record shrinks to the default slot", () => {
    const serviceToken = token<string>("registry-lone-demote");
    const container = Container.create();
    container.bind(serviceToken).toConstantValue("default");
    const tagged = container.bind(serviceToken).whenTagged(ENV_TAG.of("prod")).toConstantValue("prod");

    container.unbind(tagged.id());

    expect(lookupBindings(container, serviceToken)).toHaveLength(1);
    expect(container.resolve(serviceToken)).toBe("default");
    expect(() => container.resolve(serviceToken, { tags: [ENV_TAG.of("prod")] })).toThrow(NoMatchingBindingError);

    // The token can grow a record again after it went back to being lone.
    container.bind(serviceToken).whenTagged(ENV_TAG.of("staging")).toConstantValue("staging");

    expect(container.resolve(serviceToken, { tags: [ENV_TAG.of("staging")] })).toBe("staging");
    expect(container.resolve(serviceToken)).toBe("default");
  });

  it("lets a later default-slot binding take the lone seat under last-wins", () => {
    const serviceToken = token<string>("registry-lone-last-wins");
    const container = Container.create();
    const first = container.bind(serviceToken).toConstantValue("first");
    container.bind(serviceToken).toConstantValue("second");

    expect(lookupBindings(container, serviceToken)).toHaveLength(1);
    expect(container.resolve(serviceToken)).toBe("second");
    // The displaced binding's id is gone with it.
    expect(() => container.unbind(first.id())).not.toThrow();
    expect(container.resolve(serviceToken)).toBe("second");
  });

  it("keeps a predicate binding beside the default one instead of displacing it", () => {
    const serviceToken = token<string>("registry-lone-predicate");
    const container = Container.create();
    container.bind(serviceToken).toConstantValue("default");
    const guarded = container
      .bind(serviceToken)
      .when(() => false)
      .toConstantValue("guarded");

    expect(lookupBindings(container, serviceToken)).toHaveLength(2);
    expect(container.resolve(serviceToken)).toBe("default");

    container.unbind(guarded.id());

    expect(lookupBindings(container, serviceToken)).toHaveLength(1);
    expect(container.resolve(serviceToken)).toBe("default");
  });

  it("removes a whole token whether it is lone or keeps a record", () => {
    const loneToken = token<string>("registry-lone-remove");
    const recordToken = token<string>("registry-record-remove");
    const container = Container.create();
    container.bind(loneToken).toConstantValue("lone");
    container.bind(recordToken).whenNamed("a").toConstantValue("a");
    container.bind(recordToken).whenNamed("b").toConstantValue("b");

    container.unbind(loneToken);
    container.unbind(recordToken);

    expect(container.has(loneToken)).toBe(false);
    expect(container.has(recordToken)).toBe(false);
    expect(inspect(container).ownBindings).toEqual([]);
  });
});

describe("last-wins displacement inside a record is answered by slot index", () => {
  const TIER_TAG = tag("tier");

  it("displaces the default occupant even while collection members share the token", () => {
    const serviceToken = token<string>("registry-default-among-members");
    const container = Container.create();
    // The member forms the record first, so the default binding lands in it rather than the lone seat.
    container.bind(serviceToken).many().toConstantValue("member");
    container.bind(serviceToken).toConstantValue("first");
    container.bind(serviceToken).toConstantValue("second");

    // The member is untouched; the second default binding took the first's slot through the index.
    expect(container.resolve(serviceToken)).toBe("second");
    expect(container.resolveAll(serviceToken)).toContain("member");
    expect(lookupBindings(container, serviceToken)).toHaveLength(2);
  });

  it("displaces a two-criterion slot in either declaration order", () => {
    const serviceToken = token<string>("registry-two-criterion-last-wins");
    const container = Container.create();
    container.bind(serviceToken).whenNamed("primary").whenTagged(TIER_TAG.of("gold")).toConstantValue("first");
    container.bind(serviceToken).whenTagged(TIER_TAG.of("gold")).whenNamed("primary").toConstantValue("second");

    expect(container.resolve(serviceToken, { name: "primary", tags: [TIER_TAG.of("gold")] })).toBe("second");
    expect(lookupBindings(container, serviceToken)).toHaveLength(1);
  });

  it("re-indexes a displaced default binding restored when a member takes the token", () => {
    const serviceToken = token<string>("registry-default-restore");
    const container = Container.create();
    container.bind(serviceToken).toConstantValue("first-default");
    // The member's own registration displaces the lone default, then membership restores it.
    container.bind(serviceToken).many().toConstantValue("member");

    expect(container.resolve(serviceToken)).toBe("first-default");
    expect(container.resolveAll(serviceToken)).toContain("member");

    // The restore re-indexed the default, so a later default displaces it instead of coexisting.
    container.bind(serviceToken).toConstantValue("second-default");

    expect(container.resolve(serviceToken)).toBe("second-default");
    expect(lookupBindings(container, serviceToken)).toHaveLength(2);
  });

  it("displaces a three-criterion slot declared in a different order", () => {
    const serviceToken = token<string>("registry-three-criterion");
    const alpha = tag("alpha");
    const beta = tag("beta");
    const gamma = tag("gamma");
    const container = Container.create();
    container
      .bind(serviceToken)
      .whenTagged(alpha.of("1"))
      .whenTagged(beta.of("2"))
      .whenTagged(gamma.of("3"))
      .toConstantValue("first");
    container
      .bind(serviceToken)
      .whenTagged(gamma.of("3"))
      .whenTagged(alpha.of("1"))
      .whenTagged(beta.of("2"))
      .toConstantValue("second");

    expect(container.resolve(serviceToken, { tags: [alpha.of("1"), beta.of("2"), gamma.of("3")] })).toBe("second");
    expect(lookupBindings(container, serviceToken)).toHaveLength(1);
  });
});

describe("a binding added after one that was made later", () => {
  const key = token<string>("registry-added-late");
  const other = token<string>("registry-added-late-too");

  interface Load {
    /** Has each binding wait, as a module that is loading does. */
    readonly late: BindingRegistration;
    /** The ones that wait. */
    readonly staged: ReadonlyArray<Binding>;
    /** Adds what has waited, and returns what that displaces. */
    readonly addLate: () => Array<Binding | undefined>;
    /** Has what has waited never be added, as when the load fails. */
    readonly dropLate: () => void;
  }

  interface Filing extends Load {
    readonly registry: BindingRegistry;
    /** Adds each binding as it is made. */
    readonly now: BindingRegistration;
  }

  function startLoad(now: BindingRegistration): Load {
    const { registry } = now;
    const staged: Array<Binding> = [];
    return {
      late: { ...now, moduleBindingIds: [], staged },
      staged,
      addLate: () => staged.map((binding) => registry.addAwaited(binding)),
      dropLate: () => {
        for (const binding of staged) {
          registry.releasePlace(binding);
        }
      },
    };
  }

  function createFiling(): Filing {
    const registry = new BindingRegistry();
    const now: BindingRegistration = { registry, scope: new ScopeManager(), moduleBindingIds: undefined };
    return { registry, now, ...startLoad(now) };
  }

  const bind = (registration: BindingRegistration, bound = key): BindingChain<string> =>
    new BindingChain<string>(bound, registration);
  const valueOf = (binding: Binding | undefined): unknown => (binding?.kind === "constant" ? binding.value : undefined);
  const valuesOf = (bindings: ReadonlyArray<Binding>): Array<unknown> => bindings.map(valueOf);

  it("takes its place among the members of the token, and leaves a list that is being walked as it was", () => {
    const { registry, now, late, addLate } = createFiling();
    bind(late).many().toConstantValue("first");
    bind(now).many().toConstantValue("second");
    bind(late).many().toConstantValue("third");
    bind(now).many().toConstantValue("fourth");
    const walked = registry.getAll(key);

    addLate();

    expect(valuesOf(registry.getAll(key))).toStrictEqual(["first", "second", "third", "fourth"]);
    expect(valuesOf(walked)).toStrictEqual(["second", "fourth"]);
  });

  it.each<[string, (chain: BindingChain<string>) => BindingChain<string>]>([
    ["the default slot", (chain) => chain],
    ["a named slot", (chain) => chain.whenNamed("primary")],
    ["a slot of two criteria", (chain) => chain.whenNamed("primary").whenTagged(ENV_TAG.of("prod"))],
  ])("leaves %s to that one, and is itself what is displaced", (_name, choose) => {
    const { registry, now, late, addLate } = createFiling();
    const early = choose(bind(late)).toConstantValue("early").id();
    const kept = choose(bind(now)).toConstantValue("kept").id();

    expect(valuesOf(addLate().filter((displaced) => displaced !== undefined))).toStrictEqual(["early"]);

    expect(valuesOf(registry.getAll(key))).toStrictEqual(["kept"]);
    expect(registry.getById(early)).toBeUndefined();
    expect(valueOf(registry.getById(kept))).toBe("kept");
  });

  const choices: ReadonlyArray<[string, (chain: BindingChain<string>) => BindingChain<string>]> = [
    ["the default slot", (chain) => chain],
    ["a named slot", (chain) => chain.whenNamed("primary")],
  ];

  describe("in any program of binds, unbinds and loads", () => {
    type Shape = (chain: BindingChain<string>) => BindingChain<string>;

    /** A binding as each of three registries has it, and the load that it still waits for. */
    interface Made {
      readonly bound: Token<string>;
      readonly atOnce: BindingIdentifier;
      readonly inPlace: BindingIdentifier;
      readonly unforeseen: Binding;
      load: 0 | 1 | undefined;
    }

    const plain: Shape = (chain) => chain;
    const shape = fc.constantFrom<Array<Shape>>(
      // More often than the others, since a token that has any of those keeps more than a lone binding.
      plain,
      plain,
      plain,
      (chain) => chain.many(),
      (chain) => chain.when(() => true),
      (chain) => chain.whenNamed("primary"),
      (chain) => chain.whenNamed("primary").when(() => true),
      (chain) => chain.whenTagged(ENV_TAG.of("prod")).whenNamed("primary"),
    );
    const load = fc.constantFrom(0 as const, 1 as const);
    const bound = fc.constantFrom(key, other);
    const steps = fc.array(
      fc.oneof(
        { weight: 3, arbitrary: fc.record({ does: fc.constant("bind" as const), bound, shape }) },
        { weight: 3, arbitrary: fc.record({ does: fc.constant("stage" as const), bound, shape, load }) },
        { weight: 1, arbitrary: fc.record({ does: fc.constant("end" as const), load }) },
        { weight: 2, arbitrary: fc.record({ does: fc.constant("unbind" as const), index: fc.nat() }) },
      ),
      { maxLength: 14 },
    );

    /** All that a registry says of a token. */
    const answersOf = ({ registry }: Filing, asked: Token<string>): ReadonlyArray<unknown> => [
      registry.has(asked),
      valuesOf(registry.getAll(asked)),
      valueOf(registry.getFastDefault(asked)),
      valueOf(registry.getDefaultSlotBinding(asked)),
      valueOf(registry.getSimpleTagged(asked, slotName.of("primary"))),
      valueOf(registry.getPairTagged(asked, slotName.of("primary"), ENV_TAG.of("prod"))),
      registry.hasPredicateCandidate(asked),
    ];

    it("is not there until it is added, has the place then that it would have had at once, and leaves none", async () => {
      await fc.assert(
        fc.property(steps, fc.constantFrom([0, 1] as const, [1, 0] as const), (program, lastEnds) => {
          const atOnce = createFiling();
          const inPlace = createFiling();
          const unforeseen = createFiling();
          const loads = [startLoad(inPlace.now), startLoad(inPlace.now)];
          const made: Array<Made> = [];
          const endLoad = (ended: 0 | 1): void => {
            loads[ended]!.addLate();
            loads[ended] = startLoad(inPlace.now);
            for (const one of made.filter((candidate) => candidate.load === ended)) {
              one.load = undefined;
              unforeseen.registry.add(one.unforeseen);
            }
          };
          const make = (made_: Pick<Made, "bound" | "load"> & { readonly shape: Shape }): void => {
            const value = String(made.length);
            const apart = createFiling();
            const [first, second] = [atOnce.now, made_.load === undefined ? inPlace.now : loads[made_.load]!.late].map(
              (registration) => made_.shape(bind(registration, made_.bound)).toConstantValue(value).id(),
            );
            made_.shape(bind(apart.late, made_.bound)).toConstantValue(value);
            const [binding] = apart.staged;
            if (made_.load === undefined) {
              unforeseen.registry.add(binding!);
            }
            made.push({ ...made_, atOnce: first!, inPlace: second!, unforeseen: binding! });
          };
          const unbind = (one: Made): void => {
            // Neither reaches one that waits. Nor can the first bring back what waits and has been displaced there.
            const waiting = made.filter((candidate) => candidate.bound === one.bound && candidate.load !== undefined);
            if (
              one.load === undefined &&
              waiting.every(({ atOnce: id }) => atOnce.registry.getById(id) !== undefined)
            ) {
              atOnce.registry.removeById(one.atOnce);
              inPlace.registry.removeById(one.inPlace);
              unforeseen.registry.removeById(one.unforeseen.identifier);
            }
          };

          for (const step of program) {
            if (step.does === "end") {
              endLoad(step.load);
            } else if (step.does === "unbind") {
              made
                .slice(0, 1 + (step.index % Math.max(made.length, 1)))
                .slice(-1)
                .forEach(unbind);
            } else {
              make({ load: undefined, ...step });
            }
            for (const asked of [key, other]) {
              expect(answersOf(inPlace, asked)).toStrictEqual(answersOf(unforeseen, asked));
            }
            // By its id, a binding is found exactly as long as its token has it.
            expect(made.map((one) => inPlace.registry.getById(one.inPlace) !== undefined)).toStrictEqual(
              made.map((one) => inPlace.registry.getAll(one.bound).some((has) => has.identifier === one.inPlace)),
            );
          }
          lastEnds.forEach(endLoad);

          for (const asked of [key, other]) {
            expect(answersOf(inPlace, asked)).toStrictEqual(answersOf(atOnce, asked));
          }
          expect(valuesOf(inPlace.registry.allBindings())).toStrictEqual(valuesOf(atOnce.registry.allBindings()));
          for (const [, choose] of choices) {
            for (const asked of [other, key]) {
              inPlace.registry.removeByToken(asked);
            }
            choose(bind(inPlace.now, other)).toConstantValue("other");
            choose(bind(inPlace.now)).toConstantValue("key");
            expect(valuesOf(inPlace.registry.allBindings())).toStrictEqual(["other", "key"]);
          }
        }),
        { numRuns: 2500 },
      );
    });
  });

  it.each(choices)("is found by nothing until then: %s", (_name, choose) => {
    const { registry, late } = createFiling();
    const id = choose(bind(late)).toConstantValue("late").id();

    expect(registry.has(key)).toBe(false);
    expect(registry.getAll(key)).toStrictEqual([]);
    expect(registry.getDefaultSlotBinding(key)).toBeUndefined();
    expect(registry.getById(id)).toBeUndefined();
    expect(registry.allBindings()).toStrictEqual([]);
    expect(registry.removeByToken(key)).toStrictEqual([]);
    expect(registry.clear()).toStrictEqual([]);
  });

  it.each(choices)("leaves its token no place when it never comes: %s", (_name, choose) => {
    const { registry, now, late, dropLate } = createFiling();
    choose(bind(late)).toConstantValue("late");

    dropLate();

    choose(bind(now, other)).toConstantValue("other");
    choose(bind(now)).toConstantValue("now");
    expect(valuesOf(registry.allBindings())).toStrictEqual(["other", "now"]);
  });

  const removals: ReadonlyArray<[string, (registry: BindingRegistry, ids: ReadonlyArray<BindingIdentifier>) => void]> =
    [
      ["its token is unbound", (registry) => void registry.removeByToken(key)],
      [
        "all that is bound to its token is unbound by id",
        (registry, ids) => void ids.map((id) => registry.removeById(id)),
      ],
    ];

  it.each(
    removals.flatMap(([meanwhile, remove]) => choices.map(([slot, choose]) => ({ meanwhile, remove, slot, choose }))),
  )("keeps the place, and nothing else, when $meanwhile meanwhile: $slot", ({ remove, choose }) => {
    const { registry, now, late, addLate } = createFiling();
    choose(bind(late)).toConstantValue("late");
    const ids = [choose(bind(now)).toConstantValue("now").id(), bind(now).toConstantValue("plain").id()];
    choose(bind(now, other)).toConstantValue("other");

    remove(registry, ids);

    expect(registry.getAll(key)).toStrictEqual([]);
    expect(registry.getDefaultSlotBinding(key)).toBeUndefined();
    expect(registry.getSimpleTagged(key, slotName.of("primary"))).toBeUndefined();
    addLate();
    expect(valuesOf(registry.allBindings())).toStrictEqual(["late", "other"]);
  });

  it.each(choices)("keeps the place of its token when another that has it too never comes: %s", (_name, choose) => {
    const { registry, now, late, dropLate } = createFiling();
    const second = startLoad(now);
    choose(bind(late)).toConstantValue("dropped");
    choose(bind(second.late)).toConstantValue("late");
    choose(bind(second.late, other)).toConstantValue("other");

    dropLate();
    second.addLate();

    expect(valuesOf(registry.allBindings())).toStrictEqual(["late", "other"]);
  });
});

describe("the version is a strictly increasing count of mutations", () => {
  // Every version-stamped memo in the engine compares a sum of registry versions across a chain for
  // equality, which is sound only while each version can never take a value it already took.
  it("rises on every mutation the registry accepts, in any order", async () => {
    const tokens = [token<string>("mono-a"), token<string>("mono-b")];
    const criterion = ENV_TAG.of("mono");

    await expect(
      fc.assert(
        fc.property(fc.array(fc.tuple(fc.nat(8), fc.nat(64)), { maxLength: 40 }), (steps) => {
          const registry = new BindingRegistry();
          const scope = new ScopeManager();
          const registration: BindingRegistration = { registry, scope, moduleBindingIds: undefined };
          const chains: Array<BindingChain<string>> = [];
          let previous = registry.version;

          const expectRose = (what: string): void => {
            if (registry.version <= previous) {
              throw new Error(`${what}: version ${String(registry.version)} did not rise past ${String(previous)}`);
            }
            previous = registry.version;
          };
          // A hook goes on a chain the registry still holds, the one whose mutation the version must count.
          const liveChain = (pick: number): BindingChain<string> | undefined => {
            const chain = chains[pick % Math.max(chains.length, 1)];
            return chain !== undefined && registry.getById(chain.identifier) === chain ? chain : undefined;
          };

          for (const [operation, pick] of steps) {
            switch (operation) {
              case 0:
              case 1:
              case 2:
              case 3: {
                // A bind in each final shape: plain, tagged, predicate-only, and a collection member.
                const chain = new BindingChain<string>(tokens[pick % tokens.length]!, registration);
                if (operation === 1) {
                  chain.whenTagged(criterion);
                } else if (operation === 2) {
                  chain.when(() => true);
                } else if (operation === 3) {
                  chain.many();
                }
                chain.toConstantValue(`v${String(pick)}`);
                chains.push(chain);
                expectRose("bind");
                break;
              }
              case 4: {
                const chain = liveChain(pick);
                if (chain !== undefined) {
                  chain.onActivation((_ctx, instance) => instance);
                  expectRose("onActivation");
                }
                break;
              }
              case 5:
                registry.removeByToken(tokens[pick % tokens.length]!);
                expectRose("removeByToken");
                break;
              case 6: {
                const chain = chains[pick % Math.max(chains.length, 1)];
                if (chain !== undefined && registry.removeById(chain.identifier) !== undefined) {
                  expectRose("removeById");
                }
                break;
              }
              case 7:
                registry.clear();
                expectRose("clear");
                break;
              default:
                registry.touch();
                expectRose("touch");
            }
          }
        }),
        { numRuns: 200 },
      ),
    ).resolves.toBeUndefined();
  });
});
