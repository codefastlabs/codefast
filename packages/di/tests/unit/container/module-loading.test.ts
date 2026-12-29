/**
 * A load sets up all of its modules and then binds them in one step. When one of them fails it binds none, and the
 * container stays as it was, whatever has run beside the load.
 */
import { describe, expect, it, vi } from "vitest";

import { Container } from "#container/container";
import type { Binder } from "#core/binding-builders";
import { binding } from "#core/binding-declaration";
import type { SyncModule } from "#core/module";
import { Module } from "#core/module";
import { token } from "#core/token";
import { AsyncDeactivationError, AsyncModuleLoadError, RebindUnboundTokenError } from "#errors";
import type { Builder, Lane } from "#tests/unit/support/module-lanes";
import {
  alpha,
  beta,
  binds,
  boundIn,
  collectRejections,
  createHeld,
  createLog,
  describeLanes,
  fails,
  gamma,
  imports,
  settle,
  throwing,
} from "#tests/unit/support/module-lanes";

describeLanes("a load", <Loadable>({ create, load }: Lane<Loadable>): void => {
  it("binds nothing before its last setup has ended, and then all in one step", async () => {
    const seen: Array<Array<string>> = [];
    const container = Container.create();
    const looks = (): void => {
      seen.push(boundIn(container));
    };
    const imported = create("modules:Imported", binds(alpha, "imported"), looks);
    const first = create("modules:First", imports(imported), looks, binds(beta, "first"), looks);
    const second = create("modules:Second", looks, binds(gamma, "second"), looks);

    await load(container, first, second);

    expect(seen).toStrictEqual([[], [], [], [], []]);
    expect(boundIn(container)).toStrictEqual(["Alpha", "Beta", "Gamma"]);
  });

  it("leaves what a setup has bound out of reach until then, also for an unbind or a rebind", async () => {
    const container = Container.create();
    const module = create("modules:Module", (builder) => {
      const id = builder.bind(alpha).toConstantValue("module's").id();
      expect(container.has(alpha)).toBe(false);
      expect(container.resolveAll(alpha)).toStrictEqual([]);
      expect(() => container.rebind(alpha)).toThrow(RebindUnboundTokenError);
      container.unbind(id);
      container.unbind(alpha);
    });

    await load(container, module);

    expect(container.resolve(alpha)).toBe("module's");
  });

  it("binds in the order the setups did, with what each imports in its place", async () => {
    const adds = (value: string) => (builder: Binder) => {
      builder.bind(alpha).many().toConstantValue(value);
    };
    const imported = create("modules:Imported", adds("imported"));
    const first = create("modules:First", adds("first, before"), imports(imported), adds("first, after"));
    const container = Container.create();
    adds("host's")(container);

    await load(container, first, create("modules:Second", adds("second")));

    expect(container.resolveAll(alpha)).toStrictEqual([
      "host's",
      "first, before",
      "imported",
      "first, after",
      "second",
    ]);
  });

  it("lets a setup resolve what a call of its own has loaded", async () => {
    const container = Container.create();
    const config = Module.create("modules:Config", binds(alpha, "config"));
    const module = create("modules:Module", (builder) => {
      container.load(config);
      builder.bind(beta).toConstantValue(`made with ${container.resolve(alpha)}`);
    });

    await load(container, module);

    expect(container.resolve(beta)).toBe("made with config");
  });

  it("runs the setup of each module at its turn, though another load of one has failed before that", async () => {
    let setups = 0;
    const flaky = Module.create("modules:Flaky", (builder) => {
      setups += 1;
      builder.bind(alpha).toConstantValue(`setup ${String(setups)}`);
      if (setups === 1) {
        fails();
      }
    });
    const container = Container.create();
    const first = create("modules:First", () => {
      expect(() => {
        container.load(flaky);
      }).toThrow("setup failed");
    });

    await load(container, first, flaky);

    expect(container.resolve(alpha)).toBe("setup 2");
    container.unload(flaky);
    expect(boundIn(container)).toStrictEqual([]);
  });
});

describeLanes("a load that fails", <Loadable>({ create, fromModules, load, unload }: Lane<Loadable>): void => {
  it("binds nothing of what the setup had bound and imported", async () => {
    const imported = create("modules:Imported", binds(beta, "imported"));
    const failing = create("modules:Failing", binds(alpha, "failing"), imports(imported), fails);
    const container = Container.create();

    await expect(load(container, failing)).rejects.toThrow("setup failed");

    expect(boundIn(container)).toStrictEqual([]);
    // Nor does a count stay behind, so one unload undoes one load.
    await load(container, imported);
    await unload(container, imported);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it("binds nothing of the modules listed before the one that fails, either", async () => {
    const first = create("modules:First", binds(alpha, "first"));
    const container = Container.create();

    await expect(load(container, first, create("modules:Failing", fails))).rejects.toThrow("setup failed");

    expect(boundIn(container)).toStrictEqual([]);
    await load(container, first);
    await unload(container, first);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it("does not set up what is listed after the one that fails", async () => {
    const next = vi.fn<(builder: Binder) => void>();

    await expect(fromModules(create("modules:Failing", fails), create("modules:Next", next))).rejects.toThrow(
      "setup failed",
    );

    expect(next).not.toHaveBeenCalled();
  });

  it("leaves a module that an earlier call had loaded, counted as before", async () => {
    const first = create("modules:First", binds(alpha, "first"));
    const failing = create("modules:Failing", imports(first), fails);
    const container = Container.create();
    await load(container, first);

    await expect(load(container, first, failing)).rejects.toThrow("setup failed");

    expect(container.resolve(alpha)).toBe("first");
    await unload(container, first);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it("binds no module that imports the one that fails", async () => {
    const failing: Loadable = create(
      "modules:Failing",
      binds(alpha, "failing"),
      (builder) => {
        builder.import(partner, otherPartner);
      },
      fails,
    );
    const partner = create("modules:Partner", binds(beta, "partner"), imports(failing));
    const otherPartner = create("modules:OtherPartner", binds(gamma, "other partner"), imports(failing));
    const container = Container.create();

    await expect(load(container, failing)).rejects.toThrow("setup failed");

    expect(boundIn(container)).toStrictEqual([]);
  });

  it("binds no modules that import each other when another import of theirs fails", async () => {
    const failing = create("modules:Failing", fails);
    const first: Loadable = create(
      "modules:First",
      binds(alpha, "first"),
      (builder) => {
        builder.import(second);
      },
      imports(failing),
    );
    const second = create("modules:Second", binds(beta, "second"), imports(first));
    const container = Container.create();

    await expect(load(container, first)).rejects.toThrow("setup failed");

    expect(boundIn(container)).toStrictEqual([]);
  });

  it("binds no imports of the module that import each other or themselves", async () => {
    const first: Loadable = create("modules:First", binds(alpha, "first"), (builder) => {
      builder.import(first, second);
    });
    const second = create("modules:Second", binds(beta, "second"), imports(first));
    const failing = create("modules:Failing", imports(first), fails);
    const container = Container.create();

    await expect(load(container, failing)).rejects.toThrow("setup failed");

    expect(boundIn(container)).toStrictEqual([]);
  });

  it("leaves what its modules would have replaced, each binding in its place", async () => {
    const imported = create("modules:Imported", binds(alpha, "imported"));
    const declared = Module.fromBindings("modules:Declared", [binding(alpha, { toConstantValue: "declared" })]);
    const failing = create(
      "modules:Failing",
      imports(imported),
      binds(alpha, "failing"),
      (builder) => {
        builder.bind(alpha).whenNamed("primary").toConstantValue("failing's primary");
      },
      fails,
    );
    const container = Container.create();
    container.bind(alpha).toConstantValue("host's");
    container.bind(alpha).whenNamed("primary").toConstantValue("host's primary");
    container.bind(alpha).many().toConstantValue("host's member");
    const before = container.resolveAll(alpha);

    await expect(load(container, declared, failing)).rejects.toThrow("setup failed");

    expect(container.resolve(alpha)).toBe("host's");
    expect(container.resolve(alpha, { name: "primary" })).toBe("host's primary");
    expect(container.resolveAll(alpha)).toStrictEqual(before);
  });

  it("leaves the instance of a singleton that it would have replaced, whose hook is still owed once", async () => {
    const { log, logs } = createLog();
    const service = token<{ readonly id: string }>("modules:Service");
    const failing = create(
      "modules:Failing",
      (builder) => {
        builder.bind(service).toConstantValue({ id: "failing" });
      },
      fails,
    );
    const container = Container.create();
    container
      .bind(service)
      .toDynamic(() => ({ id: "host's" }))
      .singleton()
      .onDeactivation(logs("host's instance"));
    const instance = container.resolve(service);

    await expect(load(container, failing)).rejects.toThrow("setup failed");

    expect(container.resolve(service)).toBe(instance);
    expect(log).toStrictEqual([]);
    await container.disposeAsync();
    expect(log).toStrictEqual(["host's instance"]);
  });

  it("leaves what another load needs that a setup has made, down to what that one imports", async () => {
    const seen: Array<Array<string>> = [];
    const loads: Array<Promise<void>> = [];
    const container = Container.create();
    const looks = (): void => {
      seen.push(boundIn(container));
    };
    const imported = create("modules:Imported", binds(alpha, "imported"));
    const host: Loadable = create("modules:Host", imports(imported), binds(beta, "host", looks), () => {
      loads.push(load(container, plugIn));
    });
    const plugIn = create("modules:PlugIn", imports(host), binds(gamma, "plug-in"));

    await expect(load(container, host, create("modules:Failing", fails))).rejects.toThrow("setup failed");
    await Promise.all(loads);

    expect(boundIn(container)).toStrictEqual(["Alpha", "Beta", "Gamma"]);
    await unload(container, plugIn);
    expect(seen).toStrictEqual([["Alpha"]]);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it("runs the hooks of what it has set up, the latest module first and its imports after it in order", async () => {
    const { log, logs } = createLog();
    const first = create("modules:First", binds(alpha, "first", logs("first")));
    const second = create("modules:Second", binds(alpha, "second", logs("second")));
    const failing = create(
      "modules:Failing",
      imports(
        create("modules:Imported", binds(alpha, "imported", logs("imported"))),
        create("modules:OtherImported", binds(alpha, "other imported", logs("other imported"))),
      ),
      binds(alpha, "failing", logs("failing")),
      fails,
    );

    await expect(fromModules(first, second, failing)).rejects.toThrow("setup failed");

    expect(log).toStrictEqual(["failing", "imported", "other imported", "second", "first"]);
  });

  it("runs a hook of the container too for a constant that it has not bound", async () => {
    const { log, logs } = createLog();
    const container = Container.create();
    container.onDeactivation(alpha, (value) => {
      logs(value)();
    });

    await expect(load(container, create("modules:Failing", binds(alpha, "failing"), fails))).rejects.toThrow(
      "setup failed",
    );

    expect(log).toStrictEqual(["failing"]);
  });

  it("runs the hooks of the latest module first when it is one of a circle", async () => {
    const { log, logs } = createLog();
    const first = create("modules:First", binds(alpha, "first", logs("first")));
    const second: Loadable = create("modules:Second", binds(alpha, "second", logs("second")), (builder) => {
      builder.import(partner);
    });
    const partner = create("modules:Partner", binds(alpha, "partner", logs("partner")), imports(second));

    await expect(fromModules(first, second, create("modules:Failing", fails))).rejects.toThrow("setup failed");

    expect(log).toStrictEqual(["second", "partner", "first"]);
  });

  it("tells of each hook that throws after what the setup threw, and still runs the rest", async () => {
    const { log, logs } = createLog();
    const first = create("modules:First", binds(alpha, "first", throwing("first's hook")));
    const failing = create(
      "modules:Failing",
      binds(beta, "failing", throwing("failing's hook")),
      binds(gamma, "failing", logs("the rest")),
      fails,
    );

    await expect(fromModules(first, failing)).rejects.toMatchObject({
      name: "AggregateError",
      message: "module load failed, and deactivation hooks threw",
      errors: [new Error("setup failed"), new Error("failing's hook"), new Error("first's hook")],
    });

    expect(log).toStrictEqual(["the rest"]);
  });

  it("tells of an AggregateError that a setup throws as it is", async () => {
    const reason = new AggregateError([new Error("one reason"), new Error("another")], "setup failed twice");
    const failing = create("modules:Failing", () => {
      throw reason;
    });

    await expect(fromModules(failing)).rejects.toBe(reason);
  });

  it("leaves out what a setup still does once its module has gone, and tears that down at dispose", async () => {
    const { log, logs } = createLog();
    const builders: Array<Builder<Loadable>> = [];
    const keeps = (builder: Builder<Loadable>): void => {
      builders.push(builder);
    };
    const late = create("modules:Late", binds(gamma, "late"));
    const container = Container.create();
    container.bind(alpha).toConstantValue("host's");
    await expect(
      load(container, create("modules:Keeping", keeps), create("modules:Failing", keeps, fails)),
    ).rejects.toThrow("setup failed");

    for (const [index, builder] of builders.entries()) {
      binds([alpha, beta][index]!, "late", logs(`late ${String(index)}`))(builder);
      builder.import(late);
    }
    await settle();

    expect(boundIn(container)).toStrictEqual(["Alpha"]);
    expect(container.resolve(alpha)).toBe("host's");
    expect(log).toStrictEqual([]);
    await container.disposeAsync();
    expect(log).toStrictEqual(["late 0", "late 1"]);
  });
});

describe("what only a synchronous load can meet", () => {
  it("refuses an async module before it sets up any that is listed with it", () => {
    const setup = vi.fn<(builder: Binder) => void>();
    const asyncModule = Module.createAsync("modules:Async", async () => {});
    const container = Container.create();

    expect(() => {
      container.load(Module.create("modules:First", setup), asyncModule as never);
    }).toThrow(AsyncModuleLoadError);

    expect(setup).not.toHaveBeenCalled();
  });

  it("lets a setup go on without an import that fails", () => {
    const optional = Module.create("modules:Optional", (builder) => {
      builder.bind(alpha).toConstantValue("optional");
      fails();
    });
    const module = Module.create("modules:Module", (builder) => {
      builder.bind(beta).toConstantValue("module");
      try {
        builder.import(optional);
      } catch {
        builder.bind(gamma).toConstantValue("instead");
      }
    });
    const container = Container.create();
    container.bind(alpha).toConstantValue("host's");

    container.load(module);

    expect(container.resolve(alpha)).toBe("host's");
    expect(boundIn(container)).toStrictEqual(["Alpha", "Beta", "Gamma"]);
    container.unload(module);
    expect(boundIn(container)).toStrictEqual(["Alpha"]);
  });

  it("gives back what a setup imported with the one that failed, and only that", () => {
    const { log, logs } = createLog();
    const first = Module.create("modules:First", binds(alpha, "first", logs("first")));
    const second = Module.create("modules:Second", binds(beta, "second", logs("second")));
    const failing = Module.create("modules:Failing", fails);
    const module = Module.create("modules:Module", (builder) => {
      builder.import(first, second);
      expect(() => {
        builder.import(first, failing);
      }).toThrow("setup failed");
    });
    const container = Container.create();

    container.load(module);

    expect(boundIn(container)).toStrictEqual(["Alpha", "Beta"]);
    container.unload(module);
    expect(boundIn(container)).toStrictEqual([]);
    expect(log).toStrictEqual(["first", "second"]);
  });

  it("throws what an import threw, the errors of its hooks included, before those of its own hooks", () => {
    const imported = Module.create("modules:Imported", (builder) => {
      binds(alpha, "imported", throwing("imported's hook"))(builder);
      fails();
    });
    const module = Module.create("modules:Module", (builder) => {
      binds(beta, "module", throwing("module's hook"))(builder);
      builder.import(imported);
    });

    expect(() => {
      Container.fromModules(module);
    }).toThrow(
      expect.objectContaining({
        errors: [
          expect.objectContaining({ errors: [new Error("setup failed"), new Error("imported's hook")] }),
          new Error("module's hook"),
        ],
      }),
    );
  });

  it("tells of a hook that returns a promise, for which it cannot wait", () => {
    const failing = Module.create("modules:Failing", (builder) => {
      binds(alpha, "failing", () => Promise.resolve())(builder);
      fails();
    });

    expect(() => {
      Container.fromModules(failing);
    }).toThrow(expect.objectContaining({ errors: [new Error("setup failed"), expect.any(AsyncDeactivationError)] }));
  });

  it("binds nothing of a module that fails after its own setup has loaded it again", () => {
    const container = Container.create();
    const imported = Module.create("modules:Imported", binds(beta, "imported"));
    const failing: SyncModule = Module.create("modules:Failing", (builder) => {
      builder.bind(alpha).toConstantValue("failing");
      builder.import(imported);
      container.load(failing);
      fails();
    });

    expect(() => {
      container.load(failing);
    }).toThrow("setup failed");

    expect(boundIn(container)).toStrictEqual([]);
  });

  it("lets a setup load a module that imports its own, which is bound once that setup has ended", () => {
    const seen: Array<Array<string>> = [];
    const container = Container.create();
    const host: SyncModule = Module.create("modules:Host", (builder) => {
      container.load(plugIn);
      seen.push(boundIn(container));
      builder.bind(alpha).toConstantValue("host");
    });
    const plugIn = Module.create("modules:PlugIn", (builder) => {
      builder.import(host);
      builder.bind(beta).toConstantValue("plug-in");
    });

    container.load(host);

    expect(seen).toStrictEqual([[]]);
    expect(boundIn(container)).toStrictEqual(["Alpha", "Beta"]);
    container.unload(host);
    // The plug-in, which has a load of its own, still imports it.
    expect(boundIn(container)).toStrictEqual(["Alpha", "Beta"]);
    container.unload(plugIn);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it("binds nothing of what a setup has loaded that imports its module, when that setup fails", () => {
    let setups = 0;
    const container = Container.create();
    const failing: SyncModule = Module.create("modules:Failing", (builder) => {
      setups += 1;
      builder.bind(alpha).toConstantValue(`setup ${String(setups)}`);
      if (setups === 1) {
        container.load(outer);
        fails();
      }
    });
    const importing = Module.create("modules:Importing", (builder) => {
      builder.import(failing);
      builder.bind(beta).toConstantValue("importing");
    });
    const outer = Module.create("modules:Outer", (builder) => {
      builder.import(importing);
      builder.bind(gamma).toConstantValue("outer");
    });

    expect(() => {
      container.load(failing);
    }).toThrow("setup failed");

    expect(boundIn(container)).toStrictEqual([]);
    container.load(outer);
    expect(boundIn(container)).toStrictEqual(["Alpha", "Beta", "Gamma"]);
    expect(container.resolve(alpha)).toBe("setup 2");
    container.unload(outer);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it("tells of the hooks of what the setup of a module that fails had loaded", () => {
    const container = Container.create();
    const failing: SyncModule = Module.create("modules:Failing", () => {
      container.load(importing);
      fails();
    });
    const importing = Module.create("modules:Importing", (builder) => {
      builder.import(failing);
      binds(alpha, "importing", throwing("hook failed"))(builder);
    });

    expect(() => {
      container.load(failing);
    }).toThrow(expect.objectContaining({ errors: [new Error("setup failed"), new Error("hook failed")] }));

    expect(boundIn(container)).toStrictEqual([]);
  });
});

describe("an import that fails while the setup that imports it goes on", () => {
  const rejections = collectRejections();

  it("fails the load, and nothing goes unhandled", async () => {
    const imported = Module.createAsync("modules:Imported", () => Promise.reject(new Error("import failed")));
    const module = Module.createAsync("modules:Module", async (builder) => {
      builder.import(imported);
      await settle();
      await settle();
      builder.bind(alpha).toConstantValue("module");
    });
    const container = Container.create();

    await expect(container.loadAsync(module)).rejects.toThrow("import failed");

    expect(rejections).toStrictEqual([]);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it("has the load bind nothing of what that setup goes on to import either, but run its hooks", async () => {
    const { log, logs } = createLog();
    const container = Container.create();
    const module = Module.createAsync("modules:Module", async (builder) => {
      builder.import(
        Module.create("modules:Failing", fails),
        Module.create("modules:Next", binds(alpha, "next", logs("next"))),
      );
      await settle();
      builder.import(Module.create("modules:Later", binds(beta, "later", throwing("later's hook"))));
    });

    await expect(container.loadAsync(module)).rejects.toMatchObject({
      errors: [new Error("setup failed"), new Error("later's hook")],
    });

    expect(boundIn(container)).toStrictEqual([]);
    expect(log).toStrictEqual(["next"]);
  });

  it("is not set up again for what imports it before a call has been told", async () => {
    let setups = 0;
    const failing = Module.create("modules:Failing", (builder) => {
      setups += 1;
      binds(alpha, "failing", throwing("hook failed"))(builder);
      fails();
    });
    const other = Module.createAsync("modules:Other", async (builder) => {
      await settle();
      builder.import(failing);
    });
    const module = Module.createAsync("modules:Module", async (builder) => {
      builder.import(other, failing);
    });
    const container = Container.create();

    const outcomes = Promise.allSettled([container.loadAsync(other), container.loadAsync(module)]);

    // The hook runs once nothing holds the module any more, and is told of by the call that ran it.
    await expect(outcomes).resolves.toMatchObject([
      { reason: new Error("setup failed") },
      { reason: { errors: [new Error("setup failed"), new Error("hook failed")] } },
    ]);
    expect(setups).toBe(1);
  });
});

describeLanes("what the app binds while a load runs", <Loadable>({ create, load, unload }: Lane<Loadable>): void => {
  it("keeps its place among what the load binds, by the order in which all of it was made", async () => {
    const container = Container.create();
    const module = create(
      "modules:Module",
      (builder) => {
        builder.bind(alpha).many().toConstantValue("module's first");
        builder.bind(beta).toConstantValue("module's");
      },
      () => {
        container.bind(alpha).many().toConstantValue("app's");
        container.bind(beta).toConstantValue("app's");
        container.bind(gamma).toConstantValue("app's");
      },
      (builder) => {
        builder.bind(alpha).many().toConstantValue("module's last");
        builder.bind(gamma).toConstantValue("module's");
      },
    );

    await load(container, module);

    expect(container.resolveAll(alpha)).toStrictEqual(["module's first", "app's", "module's last"]);
    // Of two that fill one slot, the one made last wins.
    expect(container.resolve(beta)).toBe("app's");
    expect(container.resolve(gamma)).toBe("module's");
  });

  it("leaves the hook of what it replaces to the unload of the module, though that was never bound", async () => {
    const { log, logs } = createLog();
    const container = Container.create();
    const module = create("modules:Module", binds(beta, "module's", logs("module's hook")), () => {
      container.bind(beta).toConstantValue("app's");
    });
    await load(container, module);
    expect(log).toStrictEqual([]);

    await unload(container, module);

    expect(log).toStrictEqual(["module's hook"]);
    expect(container.resolve(beta)).toBe("app's");
  });
});

describe("a load beside other calls", () => {
  it("leaves what the host has bound and unbound while it ran, when it fails", async () => {
    const { held, fail } = createHeld();
    const container = Container.create();
    container.bind(beta).toConstantValue("host's");
    const loading = container.loadAsync(Module.create("modules:First", binds(beta, "first")), held);
    container.unbind(beta);
    container.bind(gamma).toConstantValue("host's");

    fail();

    await expect(loading).rejects.toThrow("setup failed");
    expect(boundIn(container)).toStrictEqual(["Gamma"]);
  });

  it("has a load() in the same turn fail with it, after which the module can be loaded again", async () => {
    let setups = 0;
    const flaky = Module.create("modules:Flaky", (builder) => {
      setups += 1;
      builder.bind(alpha).toConstantValue(`setup ${String(setups)}`);
      if (setups === 1) {
        fails();
      }
    });
    const container = Container.create();
    const loading = container.loadAsync(flaky);

    expect(() => {
      container.load(flaky);
    }).toThrow("setup failed");

    expect(setups).toBe(1);
    container.load(flaky);
    await expect(loading).rejects.toThrow("setup failed");
    expect(container.resolve(alpha)).toBe("setup 2");
  });
});
