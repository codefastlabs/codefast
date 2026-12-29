/**
 * A module that is taken out while it is loading goes as if it had never been loaded. What its setup still does changes
 * nothing, and no hook closes what a setup still uses.
 */
import { describe, expect, it, vi } from "vitest";

import { Container } from "#container/container";
import type { Binder } from "#core/binding-builders";
import type { AsyncModule, SyncModule } from "#core/module";
import { Module } from "#core/module";
import type { Lane } from "#tests/unit/support/module-lanes";
import {
  alpha,
  beta,
  binds,
  boundIn,
  createHeld,
  createLog,
  describeLanes,
  fails,
  gamma,
  imports,
  settle,
  throwing,
} from "#tests/unit/support/module-lanes";

describeLanes(
  "a module that a setup takes out while it is loading",
  <Loadable>({ create, load, unload }: Lane<Loadable>): void => {
    it("leaves nothing of a module that the setup of its import unloads", async () => {
      const container = Container.create();
      const unloads: Array<Promise<void>> = [];
      const module: Loadable = create("modules:Module", binds(alpha, "module"), (builder) => {
        builder.import(imported);
      });
      const imported = create("modules:Imported", binds(beta, "imported"), () => {
        unloads.push(unload(container, module));
      });

      await load(container, module);
      await Promise.all(unloads);

      expect(boundIn(container)).toStrictEqual([]);
    });

    it("goes though the import whose setup unloads it imports it in turn", async () => {
      const { log, logs } = createLog();
      const container = Container.create();
      const unloads: Array<Promise<void>> = [];
      const module: Loadable = create("modules:Module", binds(alpha, "module", logs("module")), (builder) => {
        builder.import(imported);
      });
      const imported = create("modules:Imported", binds(beta, "imported", logs("imported")), imports(module), () => {
        unloads.push(unload(container, module));
      });

      await load(container, module);
      await Promise.all(unloads);

      expect(boundIn(container)).toStrictEqual([]);
      expect(log.toSorted()).toStrictEqual(["imported", "module"]);
    });

    it("reports what a hook throws of a module that its own setup has unloaded", async () => {
      const container = Container.create();
      const other = Module.create("modules:Other", binds(beta, "other"));
      const module: SyncModule = Module.create("modules:Module", (builder) => {
        container.unload(module);
        binds(alpha, "late", throwing("hook failed"))(builder);
      });

      await expect(load(container, other, module)).rejects.toThrow("hook failed");

      expect(boundIn(container)).toStrictEqual([]);
    });

    it.each<[string, (container: Container, importing: Loadable) => void]>([
      ["everything", (container) => container.unbindAll()],
      ["the importing module", (container, importing) => container.unload(importing as never)],
    ])("imports nothing more once the setup of an import has removed %s", async (_what, remove) => {
      const container = Container.create();
      const removing = create(
        "modules:Removing",
        () => {
          remove(container, importing);
        },
        binds(beta, "removing"),
      );
      const setup = vi.fn<(builder: Binder) => void>();
      const next = create("modules:Next", setup);
      const importing: Loadable = create("modules:Importing", imports(removing, next), binds(gamma, "importing"));
      // A call that has yet to get to it holds the next one, too.
      void container.loadAsync(createHeld().held, next as never);

      await load(container, importing);

      expect(boundIn(container)).toStrictEqual([]);
      expect(setup).not.toHaveBeenCalled();
    });

    it("does not set up a module that the setup before it has removed", async () => {
      const container = Container.create();
      const next = vi.fn<(builder: Binder) => void>(binds(beta, "next"));
      const removing = create("modules:Removing", () => {
        container.unbindAll();
      });

      await load(container, removing, create("modules:Next", next));

      expect(boundIn(container)).toStrictEqual([]);
      expect(next).not.toHaveBeenCalled();
    });

    it("forgets a module that an unbindAll() in its own setup has removed", async () => {
      const imported = create("modules:Imported", binds(gamma, "imported"));
      const container = Container.create();
      const module = create(
        "modules:Module",
        binds(alpha, "module"),
        () => {
          container.unbindAll();
        },
        binds(beta, "module"),
        imports(imported),
      );

      await load(container, module);

      expect(boundIn(container)).toStrictEqual([]);
      await load(container, imported);
      await unload(container, imported);
      expect(boundIn(container)).toStrictEqual([]);
    });
  },
);

describe("a module that a call takes out while it is loading", () => {
  it("goes, though the same unload cuts off an import that had yet to get to it", () => {
    const container = Container.create();
    const module = Module.create("modules:Module", binds(beta, "module"));
    const removing = Module.create("modules:Removing", () => {
      container.unload(module, importing);
    });
    const importing: SyncModule = Module.create("modules:Importing", imports(removing, module));
    container.load(module);

    container.load(importing);

    expect(boundIn(container)).toStrictEqual([]);
  });

  it("takes along at once the import whose setup unloads it, when that imports it in turn", () => {
    const container = Container.create();
    const setup = vi.fn();
    const module: SyncModule = Module.create("modules:Module", (builder) => {
      builder.import(unloading);
    });
    const unloading = Module.create("modules:Unloading", (builder) => {
      builder.import(module);
      container.unload(module);
      builder.import(Module.create("modules:Later", setup));
    });

    container.load(module);

    expect(setup).not.toHaveBeenCalled();
  });

  it("is torn down by unloadAsync() once its setup has ended, and is never bound", async () => {
    const { promise: ended, resolve: endSetup } = Promise.withResolvers<void>();
    const { log, logs } = createLog();
    const module = Module.createAsync("modules:Module", async (builder) => {
      binds(alpha, "module", logs("module closes"))(builder);
      await ended;
      logs("setup ends")();
    });
    const container = Container.create();
    const loading = container.loadAsync(module).then(() => boundIn(container));
    const unloading = container.unloadAsync(module);
    await settle();
    expect(log).toStrictEqual([]);

    endSetup();

    await unloading;
    await expect(loading).resolves.toStrictEqual([]);
    expect(log).toStrictEqual(["setup ends", "module closes"]);
    await container.loadAsync(module);
    expect(boundIn(container)).toStrictEqual(["Alpha"]);
  });

  it("is waited for by an unload of a module that imports it", async () => {
    const { held, open, torn } = createHeld();
    const importing = Module.createAsync("modules:Importing", async (builder) => {
      builder.import(held);
    });
    const container = Container.create();
    const loading = container.loadAsync(importing);
    await settle();
    const unloading = container.unloadAsync(importing).then(() => torn.push("the unload ends"));
    await settle();
    expect(torn).toStrictEqual([]);

    open();

    await Promise.all([loading, unloading]);
    expect(torn).toStrictEqual(["held", "the unload ends"]);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it("goes with an unload of all that a call loads, though the call has not got to the last one", async () => {
    const { held, open } = createHeld();
    const last = Module.create("modules:Last", binds(beta, "last"));
    const container = Container.create();
    const outcomes = Promise.all([container.loadAsync(held, last), container.unloadAsync(held, last)]);

    open();

    await outcomes;
    expect(boundIn(container)).toStrictEqual([]);
    await container.loadAsync(last);
    await container.unloadAsync(last);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it("is not set up at all when it is unloaded before its turn", async () => {
    const { held, open } = createHeld();
    let setups = 0;
    const last = Module.create("modules:Last", () => {
      setups += 1;
    });
    const container = Container.create();
    const loading = container.loadAsync(held, last);

    await container.unloadAsync(last);
    open();

    await loading;
    expect(setups).toBe(0);
    expect(boundIn(container)).toStrictEqual(["Alpha"]);
  });

  it("is imported all the same when it is unloaded before its turn, as no call has loaded it", () => {
    const container = Container.create();
    const imported = Module.create("modules:Imported", binds(beta, "imported"));
    const unloading = Module.create("modules:Unloading", () => {
      container.unload(imported);
    });

    container.load(Module.create("modules:Importing", imports(unloading, imported)));

    expect(boundIn(container)).toStrictEqual(["Beta"]);
  });

  it("is left out by both of two calls that have yet to get to it, when it is unloaded twice", async () => {
    const module = Module.create("modules:Module", binds(beta, "module"));
    const container = Container.create();
    const helds = [createHeld(), createHeld()];
    const loading = Promise.all(helds.map(({ held }) => container.loadAsync(held, module)));

    await container.unloadAsync(module);
    await container.unloadAsync(module);

    for (const { open } of helds) {
      open();
    }
    await loading;
    expect(boundIn(container)).toStrictEqual(["Alpha"]);
  });

  it("is not bound with what had imported it, nor is what the app itself had replaced", async () => {
    const { held, open } = createHeld();
    const imported = Module.create("modules:Imported", binds(beta, "imported"));
    const importing = Module.createAsync("modules:Importing", async (builder) => {
      builder.import(imported, held);
    });
    const container = Container.create();
    binds(gamma, "replaced", () => {})(container);
    binds(gamma, "host's")(container);
    const loading = container.loadAsync(importing);
    await settle();

    await container.unloadAsync(imported);

    open();
    await loading;
    expect(boundIn(container)).toStrictEqual(["Alpha", "Gamma"]);
    expect(container.resolve(gamma)).toBe("host's");
  });

  it("goes with a load that fails, though another call has yet to get to it, which then sets it up", async () => {
    const { log, logs } = createLog();
    const { held, open } = createHeld();
    const listed = Module.create("modules:Listed", binds(beta, "listed", logs("torn down")));
    const failing = Module.createAsync("modules:Failing", async (builder) => {
      builder.import(listed);
      fails();
    });
    const container = Container.create();
    const loading = container.loadAsync(held, listed);

    await expect(container.loadAsync(failing)).rejects.toThrow("setup failed");

    expect(boundIn(container)).toStrictEqual([]);
    expect(log).toStrictEqual(["torn down"]);
    open();
    await loading;
    expect(boundIn(container)).toStrictEqual(["Alpha", "Beta"]);
    await container.unloadAsync(listed);
    expect(boundIn(container)).toStrictEqual(["Alpha"]);
  });

  it("goes at once with the load that has ended, and is set up again for one that had yet to get to it", async () => {
    const { held, open } = createHeld();
    let setups = 0;
    const module = Module.create("modules:Module", (builder) => {
      setups += 1;
      builder.bind(beta).toConstantValue(`setup ${String(setups)}`);
    });
    const container = Container.create();
    container.load(module);
    const loading = container.loadAsync(held, module);

    container.unload(module);

    expect(container.has(beta)).toBe(false);
    open();
    await loading;
    expect(container.resolve(beta)).toBe("setup 2");
    container.unload(module);
    expect(container.has(beta)).toBe(false);
  });

  it.each([
    { failing: "neither", fails: [false, false], bound: true },
    { failing: "the first", fails: [true, false], bound: false },
    { failing: "the last", fails: [false, true], bound: true },
  ])("is left out by the last of two calls that have yet to get to it, when $failing fails", async (scene) => {
    const module = Module.create("modules:Module", binds(beta, "module"));
    const container = Container.create();
    const helds = [createHeld(), createHeld()];
    const outcomes = Promise.allSettled(helds.map(({ held }) => container.loadAsync(held, module)));

    await container.unloadAsync(module);

    helds.forEach((held, index) => {
      (scene.fails[index] === true ? held.fail : held.open)();
    });
    await outcomes;
    expect(container.has(beta)).toBe(scene.bound);
    await container.unloadAsync(module);
    expect(container.has(beta)).toBe(false);
  });

  it.each(
    [true, false].flatMap((isLoaded) =>
      [true, false].flatMap((isFirst) => [true, false].map((isFailing) => ({ isLoaded, isFirst, isFailing }))),
    ),
  )(
    "stays for its other owner when one unloads the list that it is still loading: %j",
    async ({ isLoaded, isFirst, isFailing }) => {
      const { held: slow, open: end } = createHeld();
      const { held, open, fail } = createHeld();
      const shared = Module.create("modules:Shared", binds(beta, "shared"));
      const container = Container.create();
      const first = isLoaded ? container.loadAsync(shared) : container.loadAsync(slow, shared);
      await settle();
      const list = isFirst ? [shared, held] : [held, shared];
      const calls = [container.loadAsync(...list)];
      await settle();
      calls.push(container.unloadAsync(...list));

      (isFailing ? fail : open)();

      await Promise.allSettled(calls);
      end();
      await first;
      expect(container.has(beta)).toBe(true);
      container.unload(shared);
      expect(container.has(beta)).toBe(false);
    },
  );

  it.each([
    { owner: "its other owner", isLoaded: true },
    { owner: "one that is still loading it", isLoaded: false },
  ])("stays for $owner when a list is unloaded whose load has failed, but not told it yet", async ({ isLoaded }) => {
    const { promise: closed, resolve: close } = Promise.withResolvers<void>();
    const { log, logs } = createLog();
    const shared = Module.create("modules:Shared", binds(beta, "shared"));
    const slowToClose = Module.create(
      "modules:SlowToClose",
      binds(gamma, "slow to close", () => {
        logs("closes")();
        return closed;
      }),
    );
    const list = [shared, slowToClose, Module.create("modules:Failing", fails)];
    const container = Container.create();
    const { held, open } = createHeld();
    const other = isLoaded ? container.loadAsync(shared) : container.loadAsync(shared, held);
    await settle();
    const loading = container.loadAsync(...list);
    await settle();
    expect(log).toStrictEqual(["closes"]);

    const unloading = container.unloadAsync(...list);

    close();
    await expect(loading).rejects.toThrow("setup failed");
    await unloading;
    open();
    await other;
    expect(container.has(beta)).toBe(true);
    container.unload(shared);
    expect(container.has(beta)).toBe(false);
  });

  it.each([
    { since: "goes with an unload of the list that was loaded since", isLoaded: true },
    { since: "stays when the list is unloaded that is loading once more", isLoaded: false },
  ])("$since, though a failed load of it has not told yet", async ({ isLoaded }) => {
    const { promise: closed, resolve: close } = Promise.withResolvers<void>();
    const faults = [new Error("setup failed")];
    const hooks = [(): Promise<void> => closed];
    const list = [
      Module.create(
        "modules:SlowToClose",
        binds(beta, "slow to close", () => hooks.pop()?.()),
      ),
      Module.create("modules:Flaky", () => {
        const fault = faults.pop();
        if (fault !== undefined) {
          throw fault;
        }
      }),
    ];
    const container = Container.create();
    const failing = container.loadAsync(...list);
    await settle();
    const loading = container.loadAsync(...list);
    if (isLoaded) {
      await loading;
    }

    await container.unloadAsync(...list);

    await loading;
    // Whose caller has yet to hear of its load can only be told from the order in which they began.
    expect(container.has(beta)).toBe(!isLoaded);
    close();
    await expect(failing).rejects.toThrow("setup failed");
    await container.unloadAsync(...list);
    expect(container.has(beta)).toBe(false);
  });

  it.each([0, 1])(
    "goes with an unload of a load that has ended, though a call is yet to see that an earlier setup failed: %i turns in",
    async (turns) => {
      const faults = [new Error("setup failed")];
      const module = Module.create("modules:Flaky", (builder) => {
        builder.bind(beta).toConstantValue("flaky");
        const fault = faults.pop();
        if (fault !== undefined) {
          throw fault;
        }
      });
      const container = Container.create();
      const failing = Promise.allSettled([container.loadAsync(module)]);
      for (let turn = 0; turn < turns; turn += 1) {
        await Promise.resolve();
      }
      expect(() => {
        container.load(module);
      }).toThrow("setup failed");
      container.load(module);

      container.unload(module);

      expect(container.has(beta)).toBe(false);
      await expect(failing).resolves.toStrictEqual([{ status: "rejected", reason: new Error("setup failed") }]);
    },
  );

  it("is not bound by a call that had imported it and then lost what did", async () => {
    const { held, open } = createHeld();
    const imported = Module.create("modules:Imported", binds(beta, "imported"));
    const importing = Module.create("modules:Importing", imports(imported));
    const container = Container.create();
    const loading = container.loadAsync(imported, held);

    container.load(
      importing,
      Module.create("modules:Removing", () => {
        container.unload(importing);
      }),
    );

    expect(boundIn(container)).toStrictEqual([]);
    open();
    await loading;
    expect(boundIn(container)).toStrictEqual(["Alpha", "Beta"]);
  });

  it.each<[string, (container: Container, module: SyncModule) => void | Promise<void>]>([
    ["unload()", (container, module) => container.unload(module)],
    ["unloadAsync()", (container, module) => container.unloadAsync(module)],
  ])(
    "is torn down at once when %s takes it from a call that still loads, which binds the rest",
    async (_how, unload) => {
      const { held, open } = createHeld();
      const { log, logs } = createLog();
      const module = Module.create("modules:Module", binds(beta, "module", logs("module closes")));
      const container = Container.create();
      const loading = container.loadAsync(module, held);
      await settle();

      await unload(container, module);

      expect(log).toStrictEqual(["module closes"]);
      open();
      await loading;
      expect(boundIn(container)).toStrictEqual(["Alpha"]);
    },
  );

  it("fails the load of what imported it all the same, when it is unloaded after it has failed", async () => {
    const { held, open } = createHeld();
    const failing = Module.createAsync("modules:Failing", async (builder) => {
      builder.bind(beta).toConstantValue("failing");
      fails();
    });
    const module = Module.createAsync("modules:Module", async (builder) => {
      builder.import(failing, held);
    });
    const container = Container.create();
    container.bind(beta).toConstantValue("host's");
    const loading = container.loadAsync(module);

    await container.unloadAsync(failing);
    open();

    await expect(loading).rejects.toThrow("setup failed");
    expect(container.resolve(beta)).toBe("host's");
  });

  it("goes with an unbindAll(), and what its setup still does changes nothing", async () => {
    const { promise: opened, resolve: open } = Promise.withResolvers<void>();
    const { log, logs } = createLog();
    const imported = Module.create("modules:Imported", binds(beta, "imported"));
    const module = Module.createAsync("modules:Module", async (builder) => {
      binds(gamma, "module", logs("what it bound before is torn down"))(builder);
      await opened;
      binds(alpha, "module", logs("what it bound after is torn down"))(builder);
      builder.import(imported);
      logs("setup ends")();
    });
    const container = Container.create();
    const loading = container.loadAsync(module);
    container.unbindAll();
    expect(log).toStrictEqual([]);

    open();

    await loading;
    expect(boundIn(container)).toStrictEqual([]);
    expect(log).toStrictEqual(["setup ends", "what it bound before is torn down", "what it bound after is torn down"]);
    await container.loadAsync(module);
    expect(boundIn(container)).toStrictEqual(["Alpha", "Beta", "Gamma"]);
    await container.unloadAsync(module);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it("goes with an unbindAll(), so that a call that had yet to get to it does not wait for it", async () => {
    const { held, open } = createHeld();
    const endless = Module.createAsync("modules:Endless", () => new Promise<void>(() => {}));
    const container = Container.create();
    void container.loadAsync(endless);
    const loading = container.loadAsync(held, endless);
    container.unbindAll();

    open();

    await expect(loading).resolves.toBeUndefined();
  });

  it("leaves the next load of it alone when it fails after an unbindAll()", async () => {
    const { promise, reject } = Promise.withResolvers<void>();
    let setups = 0;
    const module = Module.createAsync("modules:Module", async (builder) => {
      setups += 1;
      if (setups === 1) {
        await promise;
      }
      builder.bind(alpha).toConstantValue("second load");
    });
    const container = Container.create();
    const first = container.loadAsync(module);
    container.unbindAll();
    await container.loadAsync(module);

    reject(new Error("first load"));

    await expect(first).rejects.toThrow("first load");
    expect(container.resolve(alpha)).toBe("second load");
    await container.unloadAsync(module);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it("is torn down once, though its load fails while the container is disposed", async () => {
    const { promise: failure, reject } = Promise.withResolvers<void>();
    const { promise: closed, resolve: close } = Promise.withResolvers<void>();
    const { log, logs } = createLog();
    const module = Module.create("modules:Module", binds(alpha, "module", logs("module closes")));
    const failing = Module.createAsync("modules:Failing", async (builder) => {
      binds(gamma, "failing", logs("failing closes"))(builder);
      await failure;
    });
    const container = Container.create();
    binds(beta, "slow to close", () => closed)(container);
    const loading = container.loadAsync(module, failing);
    await settle();
    const disposing = container.disposeAsync();
    await settle();

    reject(new Error("setup failed"));

    await expect(loading).rejects.toThrow("setup failed");
    close();
    await disposing;
    expect(log.toSorted()).toStrictEqual(["failing closes", "module closes"]);
  });

  it("has what it bound after it had gone torn down once, though its setup ends while the container is disposed", async () => {
    const { promise: opened, resolve: open } = Promise.withResolvers<void>();
    const { promise: ended, resolve: end } = Promise.withResolvers<void>();
    const torn: Array<string> = [];
    const module = Module.createAsync("modules:Module", async (builder) => {
      await opened;
      // The second takes the slot of the first, which still owes its hook.
      for (const value of ["first", "second"]) {
        binds(alpha, value, () => {
          torn.push(value);
          end();
        })(builder);
      }
      await ended;
    });
    const container = Container.create();
    const loading = container.loadAsync(module);
    container.unload(module as never);
    open();
    await settle();

    await container.disposeAsync();

    await loading;
    expect(torn).toStrictEqual(["first", "second"]);
  });

  it("has its hooks waited for by the load of a module that imports it, which reports them", async () => {
    const { promise: opened, resolve: open } = Promise.withResolvers<void>();
    const imported = Module.createAsync("modules:Imported", async (builder) => {
      await opened;
      binds(alpha, "imported", async () => {
        await settle();
        throw new Error("hook failed");
      })(builder);
    });
    const container = Container.create();
    const loading = container.loadAsync(
      Module.createAsync("modules:Importing", async (builder) => {
        builder.import(imported);
      }),
    );
    container.unload(imported as never);

    open();

    await expect(loading).rejects.toStrictEqual(new Error("hook failed"));
  });

  it("ends with what its setup has left to do when the container is disposed meanwhile", async () => {
    const { held, open, torn } = createHeld();
    let setups = 0;
    const last = Module.create("modules:Last", () => {
      setups += 1;
    });
    const container = Container.create();
    const outcomes = Promise.all([container.loadAsync(held, last), container.unloadAsync(held)]);
    await container.disposeAsync();

    open();

    await outcomes;
    expect(torn).toStrictEqual(["held"]);
    expect(setups).toBe(0);
  });
});

describe("the hook of a module that a setup still uses", () => {
  interface Scene {
    readonly container: Container;
    /** The load that has yet to fail, as it waits for the setup. */
    readonly loading: Promise<void>;
    readonly log: Array<string>;
    readonly logs: (entry: string) => () => void;
    readonly endSetup: () => void;
  }

  /** Lets an import of a module fail, and takes it out with what it imports, while the setup of that module goes on. */
  async function failBesideSetup(): Promise<Scene> {
    const { promise: ended, resolve: endSetup } = Promise.withResolvers<void>();
    const { log, logs } = createLog();
    const used = Module.create("modules:Used", binds(alpha, "used", logs("used import")));
    const failing = Module.createAsync("modules:Failing", async (builder) => {
      binds(beta, "failing", logs("failed module"))(builder);
      builder.import(used);
      fails();
    });
    const using = Module.createAsync("modules:Using", async (builder) => {
      builder.import(failing);
      await ended;
      log.push("setup ends");
    });
    const container = Container.create();
    const loading = container.loadAsync(using);
    await settle();
    return { container, loading, log, logs, endSetup };
  }

  it("waits for that setup, though the module has gone", async () => {
    const { container, loading, log, endSetup } = await failBesideSetup();
    expect(boundIn(container)).toStrictEqual([]);
    expect(log).toStrictEqual([]);

    endSetup();

    await expect(loading).rejects.toThrow("setup failed");
    expect(log).toStrictEqual(["setup ends", "failed module", "used import"]);
  });

  it("waits for that setup too when the module fails as it is imported", async () => {
    const { promise: ended, resolve: endSetup } = Promise.withResolvers<void>();
    const { log, logs } = createLog();
    const failing = Module.create("modules:Failing", (builder) => {
      binds(alpha, "failing", logs("failed module"))(builder);
      fails();
    });
    const using = Module.createAsync("modules:Using", async (builder) => {
      builder.import(failing);
      await ended;
      log.push("setup ends");
    });
    const loading = Container.create().loadAsync(using);

    endSetup();

    await expect(loading).rejects.toThrow("setup failed");
    expect(log).toStrictEqual(["setup ends", "failed module"]);
  });

  it.each<[string, (container: Container) => void | Promise<void>]>([
    ["disposeAsync()", (container) => container.disposeAsync()],
    ["unbindAllAsync()", (container) => container.unbindAllAsync()],
    ["unbindAll()", (container) => container.unbindAll()],
  ])("is run once by %s, which waits for no setup, after those of what is bound", async (_how, remove) => {
    const { container, loading, log, logs, endSetup } = await failBesideSetup();
    binds(gamma, "host's", logs("host's binding"))(container);

    await remove(container);

    const closed = ["host's binding", "failed module", "used import"];
    expect(log).toStrictEqual(closed);
    endSetup();
    await expect(loading).rejects.toThrow("setup failed");
    expect(log).toStrictEqual([...closed, "setup ends"]);
  });

  it("waits for the last of several setups, and the call that waits for that one reports it", async () => {
    const { log, logs } = createLog();
    const container = Container.create();
    const used = Module.create(
      "modules:Used",
      binds(alpha, "used", () => {
        log.push("used import");
        throw new Error("hook failed");
      }),
    );
    const loads = ["first", "second"].map((name) => {
      const { promise: ended, resolve: endSetup } = Promise.withResolvers<void>();
      const using = Module.createAsync(`modules:Using ${name}`, async (builder) => {
        builder.import(used);
        await ended;
        logs(`${name} setup ends`)();
      });
      return { endSetup, using, outcome: container.loadAsync(using) };
    });

    // What the types leave to unloadAsync(), which would wait for the setups.
    container.unload(...loads.map(({ using }) => using as never));

    expect(boundIn(container)).toStrictEqual([]);
    loads[1]!.endSetup();
    await expect(loads[1]!.outcome).resolves.toBeUndefined();
    expect(log).toStrictEqual(["second setup ends"]);
    loads[0]!.endSetup();
    await expect(loads[0]!.outcome).rejects.toStrictEqual(new Error("hook failed"));
    expect(log).toStrictEqual(["second setup ends", "first setup ends", "used import"]);
  });

  it("waits for a setup that fails as well, whose call then reports it", async () => {
    const { promise: ended, resolve: endSetup } = Promise.withResolvers<void>();
    const used = Module.createAsync("modules:Used", async (builder) => {
      binds(beta, "used", throwing("hook failed"))(builder);
      fails();
    });
    const createUsing = (setup: () => Promise<void>): AsyncModule =>
      Module.createAsync("modules:Using", async (builder) => {
        builder.import(used);
        await setup();
      });
    const container = Container.create();
    const last = container.loadAsync(
      createUsing(async () => {
        await ended;
        throw new Error("last setup failed");
      }),
    );

    await expect(container.loadAsync(createUsing(async () => {}))).rejects.toStrictEqual(new Error("setup failed"));

    endSetup();
    await expect(last).rejects.toMatchObject({ errors: [new Error("setup failed"), new Error("hook failed")] });
  });

  it("is run for what a setup binds after an unbindAll(), though it fails and what it loaded imports its module", () => {
    const { log, logs } = createLog();
    const container = Container.create();
    const failing: SyncModule = Module.create("modules:Failing", (builder) => {
      container.load(importing);
      container.unbindAll();
      binds(alpha, "late", logs("late binding"))(builder);
      fails();
    });
    const importing = Module.create("modules:Importing", imports(failing));

    expect(() => {
      container.load(failing);
    }).toThrow("setup failed");

    expect(log).toStrictEqual(["late binding"]);
  });

  it("waits for no other setup once an unbindAll() has removed everything", async () => {
    const { promise: opened, resolve: open } = Promise.withResolvers<void>();
    const { promise: ended, resolve: endSetup } = Promise.withResolvers<void>();
    const { log, logs } = createLog();
    const used = Module.createAsync("modules:Used", async (builder) => {
      await opened;
      binds(alpha, "late", logs("late binding"))(builder);
    });
    const using = Module.createAsync("modules:Using", async (builder) => {
      builder.import(used);
      await ended;
    });
    const container = Container.create();
    const loading = container.loadAsync(using);
    container.unload(using as never);
    container.unbindAll();

    open();
    await settle();

    expect(log).toStrictEqual(["late binding"]);
    endSetup();
    await loading;
  });
});
