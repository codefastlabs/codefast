/** A load of a module that is still loading waits for it and for all it needs, and ends as they do. */
import { describe, expect, it } from "vitest";

import { Container } from "#container/container";
import { inspect } from "#container/introspect";
import type { Binder } from "#core/binding-builders";
import type { AsyncModule, SyncModule } from "#core/module";
import { Module } from "#core/module";
import type { Token } from "#core/token";
import type { Log } from "#tests/unit/support/module-lanes";
import {
  alpha,
  beta,
  binds,
  boundIn,
  createHeld,
  createLog,
  fails,
  gamma,
  settle,
  throwing,
} from "#tests/unit/support/module-lanes";

describe("modules that load side by side", () => {
  it("keep their bindings in the order in which those were made, whichever load ends first", async () => {
    const { held, open } = createHeld();
    const bindsBoth =
      (name: string) =>
      (builder: Binder): void => {
        builder.bind(beta).many().toConstantValue(name);
        builder.bind(gamma).toConstantValue(name);
      };
    const first = Module.createAsync("modules:First", async (builder) => {
      bindsBoth("first")(builder);
      builder.import(held);
    });
    const container = Container.create();
    const loading = container.loadAsync(first);
    await container.loadAsync(Module.create("modules:Second", bindsBoth("second")));

    open();

    await loading;
    expect(container.resolveAll(beta)).toStrictEqual(["first", "second"]);
    expect(container.resolve(gamma)).toBe("second");
  });

  it("bind in the order of the calls when none waits, though the first one has more to import", async () => {
    const createPlugin = (name: string, ...imported: Array<SyncModule>): SyncModule =>
      Module.create("modules:Plugin", (builder) => {
        builder.import(...imported);
        builder.bind(alpha).many().toConstantValue(name);
      });
    const plugins = [createPlugin("first", createPlugin("imported")), createPlugin("second"), createPlugin("third")];
    const container = Container.create();

    await Promise.all(plugins.map((plugin) => container.loadAsync(plugin)));

    expect(container.resolveAll(alpha)).toStrictEqual(["imported", "first", "second", "third"]);
  });
});

describe("the tokens that a load binds", () => {
  /** Binds a token to an instance that logs when it is made and when it is closed. */
  function starts(
    { logs }: Log,
    key: Token<string>,
    name: string,
    slot: string | undefined,
  ): (builder: Binder) => void {
    return (builder) => {
      const chain = builder.bind(key);
      const start = logs(`${name} starts`);
      (slot === undefined ? chain : chain.whenNamed(slot))
        .toDynamic(() => {
          start();
          return name;
        })
        .singleton()
        .onDeactivation(logs(`${name} closes`));
    };
  }

  it.each([
    { bindings: "plain bindings", slot: undefined, meanwhile: "a load", isLoad: true },
    { bindings: "plain bindings", slot: undefined, meanwhile: "a bind() of the app", isLoad: false },
    { bindings: "named bindings", slot: "primary", meanwhile: "a load", isLoad: true },
    { bindings: "named bindings", slot: "primary", meanwhile: "a bind() of the app", isLoad: false },
  ])("start in the order in which they were bound, though $meanwhile ends first: $bindings", async (row) => {
    const { slot, isLoad } = row;
    const log = createLog();
    const { promise: opened, resolve: open } = Promise.withResolvers<void>();
    const container = Container.create();
    const loading = container.loadAsync(
      Module.createAsync("modules:Database", async (builder) => {
        starts(log, alpha, "database", slot)(builder);
        await opened;
      }),
    );
    const server = starts(log, beta, "server", slot);
    if (isLoad) {
      await container.loadAsync(Module.create("modules:Server", server));
    } else {
      server(container);
    }

    open();
    await loading;
    await container.initializeAsync();
    await container.disposeAsync();

    expect(log.log).toStrictEqual(["database starts", "server starts", "server closes", "database closes"]);
  });

  /** The tokens that have a binding, in the order in which the container lists them. */
  const listed = (container: Container): Array<string> => inspect(container).ownBindings.map((one) => one.tokenName);

  it("have the place that the first load to bind them gave them, whichever load ends first and wins", async () => {
    const { promise: opened, resolve: open } = Promise.withResolvers<void>();
    const container = Container.create();
    const loading = container.loadAsync(
      Module.createAsync("modules:First", async (builder) => {
        builder.bind(alpha).toConstantValue("first");
        await opened;
      }),
    );
    await container.loadAsync(
      Module.create("modules:Second", (builder) => {
        builder.bind(beta).toConstantValue("second");
        builder.bind(alpha).toConstantValue("second");
      }),
    );
    expect(listed(container)).toStrictEqual([alpha.name, beta.name]);

    open();

    await loading;
    expect(listed(container)).toStrictEqual([alpha.name, beta.name]);
    expect(container.resolve(alpha)).toBe("second");
  });

  it("keep it for a load that ends well when another that has bound them too has failed", async () => {
    const { promise: opened, reject: fail } = Promise.withResolvers<void>();
    const container = Container.create();
    const failing = container.loadAsync(
      Module.createAsync("modules:Failing", async (builder) => {
        builder.bind(alpha).toConstantValue("failing");
        await opened;
      }),
    );
    const { promise: held, resolve: open } = Promise.withResolvers<void>();
    const loading = container.loadAsync(
      Module.createAsync("modules:Module", async (builder) => {
        builder.bind(alpha).toConstantValue("module");
        builder.bind(beta).toConstantValue("module");
        await held;
      }),
    );

    fail(new Error("setup failed"));
    await expect(failing).rejects.toThrow("setup failed");
    open();

    await loading;
    expect(listed(container)).toStrictEqual([alpha.name, beta.name]);
  });

  it.each<[string, (container: Container, module: AsyncModule, fail: () => void) => void | Promise<void>]>([
    ["fails", (_container, _module, fail) => fail()],
    ["is unloaded", (container, module) => container.unload(module as never)],
    ["goes with an unbindAll()", (container) => container.unbindAll()],
  ])("leave no place behind when their module %s, though another has ended well", async (_how, end) => {
    const { promise: opened, resolve: open, reject } = Promise.withResolvers<void>();
    const other = Module.create("modules:Other", binds(beta, "other"));
    const module = Module.createAsync("modules:Module", async (builder) => {
      builder.bind(alpha).toConstantValue("module");
      builder.bind(gamma).whenNamed("primary").toConstantValue("module");
      await opened;
    });
    const container = Container.create();
    container.load(other);
    container.unload(other);
    const loading = Promise.allSettled([container.loadAsync(module)]);

    await end(container, module, () => {
      reject(new Error("setup failed"));
    });
    open();
    await loading;

    for (const key of [gamma, beta, alpha]) {
      container.bind(key).toConstantValue("app");
    }
    expect(listed(container)).toStrictEqual([gamma.name, beta.name, alpha.name]);
  });
});

describe("a module that is still loading", () => {
  it("is waited for by a second load, which counts as one", async () => {
    const { held, open } = createHeld();
    const container = Container.create();
    const first = container.loadAsync(held);
    const second = container.loadAsync(held).then(() => container.resolve(alpha));
    await settle();

    open();

    await expect(second).resolves.toBe("held");
    await first;
    await container.unloadAsync(held);
    expect(boundIn(container)).toStrictEqual(["Alpha"]);
    await container.unloadAsync(held);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it.each([false, true].flatMap((isTurned) => [0, 1].map((leaving) => ({ isTurned, leaving }))))(
    "is there once the load of one caller ends, though another has unloaded the same list meanwhile: %j",
    async ({ isTurned, leaving }) => {
      const { held, open } = createHeld();
      const last = Module.create("modules:Last", binds(beta, "last"));
      const container = Container.create();
      const lists = [[held, last], isTurned ? [last, held] : [held, last]];
      const seen = lists.map(async (list) => {
        await container.loadAsync(...list);
        return boundIn(container);
      });
      const unloading = container.unloadAsync(...lists[leaving]!);

      open();

      await expect(seen[1 - leaving]).resolves.toStrictEqual(["Alpha", "Beta"]);
      await unloading;
      await container.unloadAsync(held, last);
      expect(boundIn(container)).toStrictEqual([]);
    },
  );

  it("is not passed over by a load of the same modules in another order, which begins none of them", async () => {
    const { log, logs } = createLog();
    const { held, open } = createHeld();
    const last = Module.create("modules:Last", logs("last is set up"));
    const container = Container.create();
    const loads = [container.loadAsync(held, last), container.loadAsync(last, held)];
    await settle();
    expect(log).toStrictEqual([]);

    open();

    await Promise.all(loads);
    expect(log).toStrictEqual(["last is set up"]);
  });

  it.each<[string, (container: Container, module: AsyncModule) => Promise<void>]>([
    ["a load", (container, module) => container.loadAsync(module)],
    ["an unload", (container, module) => container.unloadAsync(module)],
  ])("never ends when its own setup awaits %s of it", async (_name, call) => {
    const { log, logs } = createLog();
    const container = Container.create();
    const module: AsyncModule = Module.createAsync("modules:Module", async () => {
      logs("setup begins")();
      await call(container, module);
      logs("setup ends")();
    });

    void container.loadAsync(module).then(logs("load ends"));

    await settle();
    await settle();
    expect(log).toStrictEqual(["setup begins"]);
  });

  it("is waited for by a load of it that its own setup makes", async () => {
    const { log, logs } = createLog();
    const container = Container.create();
    const module: AsyncModule = Module.createAsync("modules:Module", async () => {
      void container
        .loadAsync(
          module,
          Module.create("modules:Other", () => {}),
        )
        .then(logs("its own load ends"));
      await settle();
      logs("setup ends")();
    });

    await container.loadAsync(module);

    await settle();
    expect(log).toStrictEqual(["setup ends", "its own load ends"]);
  });

  it("does not fail a load of what is left of a list that it has been unloaded from", async () => {
    const { held, fail } = createHeld();
    const other = Module.create("modules:Other", binds(beta, "other"));
    const container = Container.create();
    const loading = container.loadAsync(held, other);
    const unloading = container.unloadAsync(held);
    const loadingOther = container.loadAsync(other);

    fail();

    await expect(loading).rejects.toThrow("setup failed");
    await Promise.all([unloading, loadingOther]);
    expect(boundIn(container)).toStrictEqual(["Beta"]);
  });

  it("fails every load that waits for it, and leaves nothing of theirs", async () => {
    const { held, fail } = createHeld();
    const other = Module.create("modules:Other", binds(beta, "other"));
    const importing = Module.createAsync("modules:Importing", async (builder) => {
      builder.bind(gamma).toConstantValue("importing");
      builder.import(held);
    });
    const container = Container.create();
    const outcomes = Promise.allSettled([
      container.loadAsync(held),
      container.loadAsync(other, held),
      container.loadAsync(importing),
    ]);

    fail();

    const failed = { status: "rejected", reason: new Error("setup failed") };
    await expect(outcomes).resolves.toStrictEqual([failed, failed, failed]);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it("is waited for by a module that imports it, though another call loads it", async () => {
    const { held, open } = createHeld();
    const importing = Module.createAsync("modules:Importing", async (builder) => {
      builder.import(held);
    });
    const container = Container.create();
    const first = container.loadAsync(held);
    const second = container.loadAsync(importing).then(() => container.resolve(alpha));
    await settle();

    open();

    await expect(second).resolves.toBe("held");
    await first;
  });

  it("waits for none of its imports itself, so a circle of imports loads", async () => {
    const first: AsyncModule = Module.createAsync("modules:First", async (builder) => {
      builder.bind(alpha).toConstantValue("first");
      builder.import(second);
      await settle();
    });
    const second: AsyncModule = Module.createAsync("modules:Second", async (builder) => {
      builder.bind(beta).toConstantValue("second");
      await settle();
      builder.import(third);
    });
    const third: AsyncModule = Module.createAsync("modules:Third", async (builder) => {
      await settle();
      builder.import(first);
      builder.bind(gamma).toConstantValue("third");
    });
    const container = Container.create();

    await Promise.all([container.loadAsync(first), container.loadAsync(third, second)]);

    expect(boundIn(container)).toStrictEqual(["Alpha", "Beta", "Gamma"]);
  });

  it.each([
    ["ends for every call once the last setup has", undefined, ["Alpha", "Beta"]],
    ["leaves nothing in any call when one setup fails", new Error("setup failed"), []],
  ])("is waited for by a call that loads the other half of a circle: %s", async (_what, failure, bound) => {
    const { promise: opened, resolve: open } = Promise.withResolvers<void>();
    const first: AsyncModule = Module.createAsync("modules:First", async (builder) => {
      builder.import(second);
      await opened;
      if (failure !== undefined) {
        throw failure;
      }
      builder.bind(alpha).toConstantValue("first");
    });
    const second: AsyncModule = Module.createAsync("modules:Second", async (builder) => {
      builder.bind(beta).toConstantValue("second");
      builder.import(first);
    });
    const container = Container.create();
    const seen: Array<Array<string>> = [];
    const look = (): void => {
      seen.push(boundIn(container));
    };
    const calls = [container.loadAsync(first).then(look, look), container.loadAsync(second).then(look, look)];
    await settle();

    expect(seen).toStrictEqual([]);
    open();

    await Promise.all(calls);
    expect(seen.at(-1)).toStrictEqual(bound);
  });

  it("is bound by the first load of it to end, and stays when the other one fails", async () => {
    const { held, open } = createHeld();
    const { held: other, fail } = createHeld();
    const shared = Module.create("modules:Shared", binds(beta, "shared"));
    const container = Container.create();
    const second = container.loadAsync(shared, other);
    const first = container.loadAsync(shared, held);

    open();

    await first;
    expect(boundIn(container)).toStrictEqual(["Alpha", "Beta"]);
    fail();
    await expect(second).rejects.toThrow("setup failed");
    expect(boundIn(container)).toStrictEqual(["Alpha", "Beta"]);
  });

  it("fails the next load of it too, after which it loads again though others still wait for what imports it", async () => {
    const { held, open } = createHeld();
    let setups = 0;
    const flaky = Module.createAsync("modules:Flaky", async (builder) => {
      setups += 1;
      builder.bind(beta).toConstantValue(`setup ${String(setups)}`);
      if (setups === 1) {
        fails();
      }
    });
    const container = Container.create();
    const loadImporting = (): Promise<void> =>
      container.loadAsync(
        Module.createAsync("modules:Importing", async (builder) => {
          builder.import(flaky, held);
        }),
      );
    const outcomes = Promise.allSettled([loadImporting(), loadImporting()]);
    await settle();

    await expect(container.loadAsync(flaky)).rejects.toThrow("setup failed");

    expect(setups).toBe(1);
    await container.loadAsync(flaky);
    open();
    const failed = { status: "rejected", reason: new Error("setup failed") };
    await expect(outcomes).resolves.toStrictEqual([failed, failed]);
    expect(container.resolve(beta)).toBe("setup 2");
    await container.unloadAsync(flaky);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it.each([
    { told: "what it imports", isAnew: false },
    { told: "the module itself", isAnew: true },
  ])("is set up anew once a call that loads $told has been told: $isAnew", async ({ isAnew }) => {
    const { held, open } = createHeld();
    const faults = [new Error("setup failed")];
    const flaky = Module.create("modules:Flaky", () => {
      const fault = faults.pop();
      if (fault !== undefined) {
        throw fault;
      }
    });
    let setups = 0;
    const importing = Module.createAsync("modules:Importing", async (builder) => {
      setups += 1;
      builder.bind(beta).toConstantValue(`setup ${String(setups)}`);
      builder.import(flaky);
    });
    const outer = Module.createAsync("modules:Outer", async (builder) => {
      builder.import(importing, held);
    });
    const container = Container.create();
    const waiting = container.loadAsync(outer);
    await settle();
    await expect(container.loadAsync(isAnew ? importing : flaky)).rejects.toThrow("setup failed");

    const [outcome] = await Promise.allSettled([container.loadAsync(importing)]);

    expect(outcome.status).toBe(isAnew ? "fulfilled" : "rejected");
    expect(setups).toBe(isAnew ? 2 : 1);
    expect(boundIn(container)).toStrictEqual(isAnew ? ["Beta"] : []);
    open();
    await expect(waiting).rejects.toThrow("setup failed");
  });

  it("fails all that import it, each set up once however many calls wait for it, and set up anew after that", async () => {
    const { promise: ended, resolve: end } = Promise.withResolvers<void>();
    const { log, logs } = createLog();
    const faults = [new Error("setup failed")];
    const flaky = Module.createAsync("modules:Flaky", async (builder) => {
      logs("flaky")();
      builder.bind(alpha).toConstantValue("flaky");
      const fault = faults.pop();
      if (fault !== undefined) {
        throw fault;
      }
    });
    const importing = Module.createAsync("modules:Importing", async (builder) => {
      logs("importing")();
      builder.bind(beta).toConstantValue("importing");
      builder.import(flaky);
      await ended;
    });
    const outer = Module.createAsync("modules:Outer", async (builder) => {
      logs("outer")();
      builder.bind(gamma).toConstantValue("outer");
      builder.import(importing);
    });
    const container = Container.create();
    const calls = [container.loadAsync(outer), container.loadAsync(importing)];
    await settle();
    calls.push(container.loadAsync(outer));

    end();

    const failed = { status: "rejected", reason: new Error("setup failed") };
    await expect(Promise.allSettled(calls)).resolves.toStrictEqual([failed, failed, failed]);
    expect(log.splice(0)).toStrictEqual(["outer", "importing", "flaky"]);
    expect(boundIn(container)).toStrictEqual([]);
    await container.loadAsync(outer);
    expect(log).toStrictEqual(["outer", "importing", "flaky"]);
    expect(boundIn(container)).toStrictEqual(["Alpha", "Beta", "Gamma"]);
    await container.unloadAsync(outer);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it("is waited for no longer than it needs, though another module that imports it is still loading", async () => {
    const { held, open } = createHeld();
    const importing = Module.createAsync("modules:Importing", async (builder) => {
      builder.import(Module.create("modules:Failing", fails), held);
    });
    const outer = Module.createAsync("modules:Outer", async (builder) => {
      builder.import(importing);
      await new Promise(() => {});
    });
    const container = Container.create();
    void container.loadAsync(outer);
    const loading = container.loadAsync(importing);

    open();

    await expect(loading).rejects.toThrow("setup failed");
  });

  it("is torn down when it fails after all that import it, and those once no setup may use them", async () => {
    const { log, logs } = createLog();
    const { promise: ended, resolve: end } = Promise.withResolvers<void>();
    const failing = Module.createAsync("modules:Failing", async (builder) => {
      binds(alpha, "failing", logs("failing"))(builder);
      fails();
    });
    const importing = Module.createAsync("modules:Importing", async (builder) => {
      binds(beta, "importing", logs("importing"))(builder);
      builder.import(failing);
    });
    const outer = Module.createAsync("modules:Outer", async (builder) => {
      binds(gamma, "outer", logs("outer"))(builder);
      builder.import(importing);
      await ended;
      log.push("outer's setup ends");
    });
    const loading = Container.create().loadAsync(outer);
    await settle();
    expect(log).toStrictEqual([]);

    end();

    await expect(loading).rejects.toThrow("setup failed");
    expect(log).toStrictEqual(["outer's setup ends", "outer", "importing", "failing"]);
  });

  it("tells each call that fails with it only of the hooks that this call ran", async () => {
    const failing = Module.createAsync("modules:Failing", async () => {
      fails();
    });
    const other = Module.create("modules:Other", binds(alpha, "other", throwing("other's hook")));
    const loadImporting = (...modules: Array<AsyncModule | SyncModule>): Promise<void> =>
      container.loadAsync(
        Module.createAsync("modules:Importing", async (builder) => {
          builder.import(...modules);
        }),
      );
    const container = Container.create();

    await expect(Promise.allSettled([loadImporting(failing, other), loadImporting(failing)])).resolves.toMatchObject([
      { reason: { errors: [new Error("setup failed"), new Error("other's hook")] } },
      { reason: new Error("setup failed") },
    ]);
  });

  it("has the hook of one module that fails with it await a load of another", async () => {
    const failing = Module.createAsync("modules:Failing", async () => {
      fails();
    });
    const createImporting = (hook?: () => Promise<void>): AsyncModule =>
      Module.createAsync("modules:Importing", async (builder) => {
        binds(alpha, "importing", hook)(builder);
        builder.import(failing);
      });
    const container = Container.create();
    const second = createImporting();
    const first = createImporting(() => container.loadAsync(second));

    await expect(Promise.allSettled([container.loadAsync(first), container.loadAsync(second)])).resolves.toMatchObject([
      { reason: { errors: [new Error("setup failed"), new Error("setup failed")] } },
      { reason: new Error("setup failed") },
    ]);
  });

  it("is set up once by a call, though it fails and what it imports imports it", async () => {
    const setups: Array<string> = [];
    const createFailing = (name: string, imported: () => AsyncModule): AsyncModule =>
      Module.createAsync(`modules:${name}`, async (builder) => {
        setups.push(name);
        await settle();
        builder.import(imported());
        fails();
      });
    const first: AsyncModule = createFailing("First", () => second);
    const second: AsyncModule = createFailing("Second", () => third);
    const third: AsyncModule = createFailing("Third", () => first);
    const container = Container.create();

    await expect(container.loadAsync(first)).rejects.toThrow("setup failed");

    expect(setups).toStrictEqual(["First", "Second", "Third"]);
  });

  it("is set up again for as long as it fails when its hook loads it again each time", async () => {
    let setups = 0;
    const container = Container.create();
    const flaky: AsyncModule = Module.createAsync("modules:Flaky", async (builder) => {
      setups += 1;
      binds(alpha, `setup ${String(setups)}`, () => container.loadAsync(flaky).catch(() => {}))(builder);
      if (setups < 4) {
        fails();
      }
    });

    await expect(container.loadAsync(flaky)).rejects.toThrow("setup failed");

    expect(container.resolve(alpha)).toBe("setup 4");
  });

  it("is not set up again by what its setup loads once an import has failed, which would go on for ever", async () => {
    let setups = 0;
    const loads: Array<Promise<void>> = [];
    const container = Container.create();
    const host: AsyncModule = Module.createAsync("modules:Host", async (builder) => {
      setups += 1;
      builder.import(Module.create("modules:Config", fails));
      await settle();
      if (setups < 5) {
        loads.push(container.loadAsync(plugIn));
      }
    });
    const plugIn = Module.createAsync("modules:PlugIn", async (builder) => {
      builder.bind(beta).toConstantValue("plug-in");
      builder.import(host);
    });

    await expect(container.loadAsync(host)).rejects.toThrow("setup failed");

    const failed = { status: "rejected", reason: new Error("setup failed") };
    await expect(Promise.allSettled(loads)).resolves.toStrictEqual([failed]);
    expect(setups).toBe(1);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it("neither holds up nor fails a load that needs a setup of its own but not the module, when it fails", async () => {
    const { held, open } = createHeld();
    const { promise: closed, resolve: close } = Promise.withResolvers<void>();
    const failing = Module.createAsync("modules:Failing", async (builder) => {
      binds(beta, "failing", async () => {
        await closed;
        throw new Error("hook failed");
      })(builder);
      builder.import(held);
      fails();
    });
    const container = Container.create();
    const outcome = Promise.allSettled([container.loadAsync(failing)]);
    const other = container.loadAsync(held);
    await settle();

    open();

    await other;
    close();
    await expect(outcome).resolves.toMatchObject([
      { reason: { errors: [new Error("setup failed"), new Error("hook failed")] } },
    ]);
    expect(boundIn(container)).toStrictEqual(["Alpha"]);
  });

  it("fails every call when its own setup has loaded it again", async () => {
    const container = Container.create();
    const calls: Array<Promise<void>> = [];
    const failing: AsyncModule = Module.createAsync("modules:Failing", async (builder) => {
      builder.bind(alpha).toConstantValue("failing");
      calls.push(container.loadAsync(failing));
      await settle();
      fails();
    });
    calls.push(container.loadAsync(failing));

    const failed = { status: "rejected", reason: new Error("setup failed") };
    await expect(Promise.allSettled(calls)).resolves.toStrictEqual([failed, failed]);

    expect(boundIn(container)).toStrictEqual([]);
  });

  it("fails with the import that failed first", async () => {
    const createFailing = (message: string, turns: number): AsyncModule =>
      Module.createAsync("modules:Failing", async () => {
        for (let turn = 0; turn < turns; turn += 1) {
          await settle();
        }
        throw new Error(message);
      });
    const module = Module.createAsync("modules:Module", async (builder) => {
      builder.import(createFailing("second", 2), createFailing("first", 1));
      await settle();
      await settle();
      await settle();
      throw new Error("third");
    });

    await expect(Container.fromModulesAsync(module)).rejects.toThrow("first");
  });

  it.each<[string, (held: AsyncModule) => AsyncModule]>([
    [
      "the setup that imports it has failed",
      (held) =>
        Module.createAsync("modules:Module", async (builder) => {
          builder.import(held);
          fails();
        }),
    ],
    [
      "another import of the same module has failed",
      (held) => {
        const failing = Module.createAsync("modules:Failing", async () => {
          fails();
        });
        return Module.createAsync("modules:Module", async (builder) => {
          builder.import(failing, held);
        });
      },
    ],
  ])("is waited for and torn down though %s", async (_what, createImporting) => {
    const { held, open, torn } = createHeld();
    const container = Container.create();
    const loading = container.loadAsync(createImporting(held)).finally(() => {
      torn.push("the call ends");
    });
    await Promise.race([loading, settle()]);

    open();

    await expect(loading).rejects.toThrow("setup failed");
    expect(torn).toStrictEqual(["held", "the call ends"]);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it("leaves out what its setup still does once the load has failed", async () => {
    const { promise: opened, resolve: open } = Promise.withResolvers<void>();
    const late = Module.create("modules:Late", binds(gamma, "late"));
    const running: Array<Promise<void>> = [];
    const module = Module.createAsync("modules:Module", async (builder) => {
      const started = builder.bind(alpha);
      const other = async (): Promise<void> => {
        await opened;
        started.toConstantValue("late");
        builder.bind(beta).toConstantValue("late");
        builder.import(late);
      };
      running.push(other());
      await settle();
      fails();
    });
    const container = Container.create();
    container.bind(beta).toConstantValue("host's");
    await expect(container.loadAsync(module)).rejects.toThrow("setup failed");

    open();

    await Promise.all(running);
    expect(boundIn(container)).toStrictEqual(["Beta"]);
    expect(container.resolve(beta)).toBe("host's");
  });

  it("fails a load() of a module that has been set up well, but whose import has failed", async () => {
    const { log, logs } = createLog();
    const container = Container.create();
    const { promise: ended, resolve: end } = Promise.withResolvers<void>();
    const failing: SyncModule = Module.create("modules:Failing", (builder) => {
      builder.import(module);
      logs("failing")();
      fails();
    });
    const module = Module.create("modules:Module", (builder) => {
      builder.import(failing);
      binds(alpha, "module")(builder);
      logs("module")();
    });
    const importing = Module.createAsync("modules:Importing", async (builder) => {
      builder.import(failing);
      await ended;
    });
    const loading = container.loadAsync(importing);

    expect(() => {
      container.load(module);
    }).toThrow("setup failed");

    expect(log).toStrictEqual(["module", "failing"]);
    end();
    await expect(loading).rejects.toThrow("setup failed");
    expect(boundIn(container)).toStrictEqual([]);
  });
});
