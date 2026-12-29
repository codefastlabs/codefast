/** An unload takes back one load of each module: with the last one the module goes, and then what it alone imported. */
import { describe, expect, it } from "vitest";

import { Container } from "#container/container";
import type { AsyncModule, SyncModule } from "#core/module";
import { Module } from "#core/module";
import type { Token } from "#core/token";
import { AsyncDeactivationError } from "#errors";
import type { Lane } from "#tests/unit/support/module-lanes";
import {
  alpha,
  beta,
  binds,
  boundIn,
  createLog,
  describeLanes,
  fails,
  gamma,
  imports,
  settle,
  throwing,
} from "#tests/unit/support/module-lanes";

describeLanes("an unload", <Loadable>({ create, load, unbindAll, unload }: Lane<Loadable>): void => {
  it("unloads what a module imports once the hooks of the module have run", async () => {
    const seen: Array<Array<string>> = [];
    const container = Container.create();
    const looks = (): void => {
      seen.push(boundIn(container));
    };
    const imported = create("modules:Imported", binds(beta, "imported", looks));
    const module = create("modules:Module", binds(alpha, "module", looks), imports(imported));
    const other = create("modules:Other", binds(gamma, "other", looks));
    await load(container, module, other);

    await unload(container, module, other);

    expect(seen).toStrictEqual([["Beta", "Gamma"], ["Gamma"], []]);
  });

  it("unloads what a module imports one by one, each with its hooks", async () => {
    const seen: Array<Array<string>> = [];
    const container = Container.create();
    const imported = [alpha, beta, gamma].map((key) =>
      create(
        "modules:Imported",
        binds(key, "imported", () => {
          seen.push(boundIn(container));
        }),
      ),
    );
    const module = create("modules:Module", imports(...imported));
    await load(container, module);

    await unload(container, module);

    expect(seen).toStrictEqual([["Beta", "Gamma"], ["Gamma"], []]);
  });

  it("leaves a module that is loaded only after the call, though the call lists it", async () => {
    const container = Container.create();
    const other = create("modules:Other", binds(beta, "other"));
    const module = create(
      "modules:Module",
      binds(alpha, "module", () => {
        void load(container, other);
      }),
    );
    await load(container, module);

    await unload(container, module, other);
    await settle();

    expect(boundIn(container)).toStrictEqual(["Beta"]);
  });

  it("goes on when hooks throw, and reports the errors together in their order", async () => {
    const imported = create("modules:Imported", binds(beta, "imported", throwing("imported's hook")));
    const module = create("modules:Module", imports(imported), binds(alpha, "module", throwing("module's hook")));
    const other = create("modules:Other", binds(gamma, "other", throwing("other's hook")));
    const container = Container.create();
    await load(container, module, other);

    await expect(unload(container, module, other)).rejects.toMatchObject({
      name: "AggregateError",
      errors: [new Error("module's hook"), new Error("imported's hook"), new Error("other's hook")],
    });

    expect(boundIn(container)).toStrictEqual([]);
    await load(container, module);
    expect(boundIn(container)).toStrictEqual(["Alpha", "Beta"]);
  });

  it("unloads modules that import each other, even twice, once nothing else holds them", async () => {
    const { log, logs } = createLog();
    const shared = create("modules:Shared", binds(gamma, "shared", logs("shared")));
    const first: Loadable = create(
      "modules:First",
      imports(shared),
      binds(alpha, "first", logs("first")),
      (builder) => {
        builder.import(second);
        builder.import(second);
      },
    );
    const second = create(
      "modules:Second",
      imports(shared),
      binds(beta, "second", logs("second")),
      imports(first),
      imports(first),
    );
    const container = Container.create();
    await load(container, shared);
    await load(container, first);
    await load(container, second);

    await unload(container, first);
    expect(boundIn(container)).toStrictEqual(["Alpha", "Beta", "Gamma"]);
    await unload(container, second);
    expect(boundIn(container)).toStrictEqual(["Gamma"]);
    await unload(container, shared);
    expect(boundIn(container)).toStrictEqual([]);
    expect(log).toStrictEqual(["second", "first", "shared"]);
  });

  it("runs the hooks of modules that import each other while an import they share is still there", async () => {
    const container = Container.create();
    const seen: Array<[hook: string, bound: Array<string>]> = [];
    const looks = (hook: string) => (): void => {
      seen.push([hook, boundIn(container)]);
    };
    const shared = create("modules:Shared", binds(gamma, "shared", looks("shared")));
    const first: Loadable = create(
      "modules:First",
      imports(shared),
      binds(alpha, "first", looks("first")),
      (builder) => {
        builder.import(second);
      },
    );
    const second = create("modules:Second", imports(shared), binds(beta, "second", looks("second")), imports(first));
    await load(container, first);

    await unload(container, first);

    expect(seen).toStrictEqual([
      ["first", ["Gamma"]],
      ["second", ["Gamma"]],
      ["shared", []],
    ]);
  });

  it("runs the hooks of modules that import each other along the imports, from the one it is told to unload", async () => {
    const { log, logs } = createLog();
    const first: Loadable = create("modules:First", binds(alpha, "first", logs("first")), (builder) => {
      builder.import(second);
    });
    const second: Loadable = create("modules:Second", binds(beta, "second", logs("second")), (builder) => {
      builder.import(third);
    });
    const third = create("modules:Third", binds(gamma, "third", logs("third")), imports(first));
    const container = Container.create();
    await load(container, third);

    await unload(container, third);

    expect(log).toStrictEqual(["third", "first", "second"]);
  });

  it("runs the hooks of such modules in the order of the imports, where one imports several", async () => {
    const { log, logs } = createLog();
    const first: Loadable = create("modules:First", binds(alpha, "first", logs("first")), (builder) => {
      builder.import(second, third);
    });
    const second = create("modules:Second", binds(beta, "second", logs("second")), imports(first));
    const third = create("modules:Third", binds(gamma, "third", logs("third")), imports(first));
    const container = Container.create();
    await load(container, first);

    await unload(container, first);

    expect(log).toStrictEqual(["first", "second", "third"]);
  });

  it("gives back what such modules import beside each other after that, the imports of the first one first", async () => {
    const { log, logs } = createLog();
    const createLogging = (name: string): Loadable =>
      create(`modules:${name}`, (builder) => {
        builder.bind(alpha).many().toConstantValue(name).onDeactivation(logs(name));
      });
    const first: Loadable = create("modules:First", imports(createLogging("one"), createLogging("two")), (builder) => {
      builder.import(second);
    });
    const second = create("modules:Second", imports(first, createLogging("three")));
    const container = Container.create();
    await load(container, first);

    await unload(container, first);

    expect(log).toStrictEqual(["one", "two", "three"]);
  });

  it("has a hook of one that loads the other again set both up anew", async () => {
    const setups: Array<string> = [];
    const container = Container.create();
    const second: Loadable = create("modules:Second", binds(beta, "second"), (builder) => {
      setups.push("second");
      builder.import(first);
    });
    const first = create(
      "modules:First",
      () => {
        setups.push("first");
      },
      imports(second),
      binds(alpha, "first", () => {
        void load(container, second);
      }),
    );
    await load(container, first);
    expect(setups.splice(0)).toStrictEqual(["first", "second"]);

    await unload(container, first);
    await settle();

    expect(setups).toStrictEqual(["second", "first"]);
    expect(boundIn(container)).toStrictEqual(["Alpha", "Beta"]);
  });

  it("runs the hooks of imports in the order of the imports, though each imports itself", async () => {
    const log: Array<string> = [];
    const createCircle = (key: Token<string>, value: string): Loadable => {
      const circle: Loadable = create(
        `modules:Circle ${value}`,
        binds(key, value, () => {
          log.push(value);
        }),
        (builder) => {
          builder.import(circle);
        },
      );
      return circle;
    };
    const importing = create("modules:Importing", imports(createCircle(alpha, "first"), createCircle(beta, "second")));
    const container = Container.create();
    await load(container, importing);

    await unload(container, importing);

    expect(log).toStrictEqual(["first", "second"]);
  });

  it("takes back a load for each time it lists the module", async () => {
    const module = create("modules:Module", binds(alpha, "module"));
    const container = Container.create();
    await load(container, module);
    await load(container, module);
    await load(container, module);

    await unload(container, module, module);
    expect(boundIn(container)).toStrictEqual(["Alpha"]);
    await unload(container, module);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it("takes the hold of the module that imported it last, when no call has loaded it", async () => {
    const shared = create("modules:Shared", binds(alpha, "shared"));
    const first = create("modules:First", imports(shared));
    const second = create("modules:Second", imports(shared));
    const container = Container.create();
    await load(container, first, second);
    await unload(container, shared);

    await unload(container, second);

    expect(boundIn(container)).toStrictEqual(["Alpha"]);
    await unload(container, first);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it("gives back an import once, though the module lists it twice", async () => {
    const shared = create("modules:Shared", binds(alpha, "shared"));
    const importing = create("modules:Importing", imports(shared, shared));
    const container = Container.create();
    await load(container, shared);
    await load(container, importing);

    await unload(container, importing);

    expect(boundIn(container)).toStrictEqual(["Alpha"]);
  });

  it("gives back as much as a load took that listed the module twice", async () => {
    const imported = create("modules:Imported", binds(beta, "imported"));
    const module = create("modules:Module", imports(imported, imported));
    const container = Container.create();
    await load(container, module, module);
    await load(container, imported);

    await unload(container, module);
    expect(boundIn(container)).toStrictEqual(["Beta"]);
    await unload(container, imported);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it("is not needed for a module that an unbind of everything has removed, though its hook throws", async () => {
    const module = create("modules:Module", binds(alpha, "module", throwing("hook failed")));
    const container = Container.create();
    await load(container, module);

    await expect(unbindAll(container)).rejects.toThrow("hook failed");

    expect(boundIn(container)).toStrictEqual([]);
    await load(container, module);
    expect(container.resolve(alpha)).toBe("module");
  });
});

describe("modules that import each other", () => {
  it("run their hooks in the order of the imports, though the first one imports more than those", async () => {
    const { log, logs } = createLog();
    const others = Array.from({ length: 3 }, () => Module.create("modules:Other", () => {}));
    const first: AsyncModule = Module.createAsync("modules:First", async (builder) => {
      binds(alpha, "first", logs("first"))(builder);
      builder.import(...others, second, third);
    });
    const second = Module.createAsync("modules:Second", async (builder) => {
      binds(beta, "second", logs("second"))(builder);
      // Later than the third one does, whose place among the imports of the first one that does not change.
      await settle();
      builder.import(first);
    });
    const third = Module.createAsync("modules:Third", async (builder) => {
      binds(gamma, "third", logs("third"))(builder);
      builder.import(first);
    });
    const container = Container.create();
    await container.loadAsync(first);

    await container.unloadAsync(first);

    expect(log).toStrictEqual(["first", "second", "third"]);
  });
});

describe("an unbindAll()", () => {
  it("runs the hooks of one load in the order in which its setups bound the tokens, whichever module bound them", () => {
    const { log, logs } = createLog();
    const imported = Module.create("modules:Imported", binds(beta, "imported", logs("second")));
    const container = Container.create();
    container.load(
      Module.create("modules:Module", (builder) => {
        binds(alpha, "module", logs("first"))(builder);
        builder.import(imported);
        binds(gamma, "module", logs("third"))(builder);
      }),
    );

    container.unbindAll();

    expect(log).toStrictEqual(["first", "second", "third"]);
  });

  it("forgets the modules though a hook returns a promise, for which it cannot wait", () => {
    const module = Module.create(
      "modules:Module",
      binds(alpha, "module", () => Promise.resolve()),
    );
    const container = Container.create();
    container.load(module);

    expect(() => {
      container.unbindAll();
    }).toThrow(AsyncDeactivationError);

    container.load(module);
    expect(container.resolve(alpha)).toBe("module");
  });

  it("leaves to a dispose the hook of a module's binding that another had replaced, as for any other", async () => {
    const { log, logs } = createLog();
    const container = Container.create();
    container.load(Module.create("modules:Module", binds(alpha, "module", logs("module"))));
    binds(alpha, "host's", logs("host's"))(container);

    container.unbindAll();

    expect(log).toStrictEqual(["host's"]);
    await container.disposeAsync();
    expect(log).toStrictEqual(["host's", "module"]);
  });
});

describe("an unload() of sync modules", () => {
  it("takes a module of more bindings than a call takes arguments", () => {
    const module = Module.create("modules:Module", (builder) => {
      for (let count = 0; count < 600_000; count += 1) {
        builder.bind(alpha).toConstantValue("module");
      }
    });
    const container = Container.create();
    container.load(module);

    container.unload(module);

    expect(boundIn(container)).toStrictEqual([]);
  });

  it("removes everything when a hook returns a promise it cannot wait for", () => {
    const imported = Module.create("modules:Imported", binds(beta, "imported"));
    const module = Module.create("modules:Module", (builder) => {
      builder.import(imported);
      builder
        .bind(alpha)
        .toConstantValue("module")
        .onDeactivation(() => Promise.resolve());
    });
    const container = Container.create();
    container.load(module);

    expect(() => {
      container.unload(module);
    }).toThrow(AsyncDeactivationError);

    expect(boundIn(container)).toStrictEqual([]);
  });
});

describe("an unload whose hook takes its time", () => {
  interface Scene {
    readonly container: Container;
    readonly importing: SyncModule;
    /** What it imports. */
    readonly imported: SyncModule;
    readonly log: Array<string>;
    /** Lets the hook of the importing module end. */
    readonly endHook: () => void;
  }

  /** Loads a module that imports another, which may import it in turn, and has a hook that ends when it is told to. */
  function loadImporting({ importsBack }: { readonly importsBack: boolean } = { importsBack: false }): Scene {
    const { promise: ended, resolve: endHook } = Promise.withResolvers<void>();
    const { log, logs } = createLog();
    const container = Container.create();
    const imported: SyncModule = Module.create("modules:Imported", (builder) => {
      binds(beta, "imported", logs("imported closes"))(builder);
      if (importsBack) {
        builder.import(importing);
      }
    });
    const importing = Module.create("modules:Importing", (builder) => {
      builder.import(imported);
      binds(alpha, "importing", async () => {
        await ended;
        log.push("importing closes");
      })(builder);
    });
    container.load(importing);
    return { container, importing, imported, log, endHook };
  }

  it("keeps the import for the hook, though another call unloads that meanwhile", async () => {
    const { container, importing, imported, log, endHook } = loadImporting();
    container.load(imported);
    const unloading = container.unloadAsync(importing);

    await container.unloadAsync(imported);

    expect(log).toStrictEqual([]);
    endHook();
    await unloading;
    expect(log).toStrictEqual(["importing closes", "imported closes"]);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it("keeps the import for the hook, though the setup of that has started the unload and fails", async () => {
    const { promise: ended, resolve: endHook } = Promise.withResolvers<void>();
    const { log, logs } = createLog();
    const unloads: Array<Promise<void>> = [];
    const container = Container.create();
    const imported: SyncModule = Module.create("modules:Imported", (builder) => {
      binds(beta, "imported", logs("imported closes"))(builder);
      container.load(importing);
      unloads.push(container.unloadAsync(importing));
      fails();
    });
    const importing = Module.create("modules:Importing", (builder) => {
      builder.import(imported);
      binds(alpha, "importing", async () => {
        await ended;
        log.push("importing closes");
      })(builder);
    });

    expect(() => {
      container.load(imported);
    }).toThrow("setup failed");

    expect(boundIn(container)).toStrictEqual([]);
    expect(log).toStrictEqual([]);
    endHook();
    await Promise.all(unloads);
    expect(log).toStrictEqual(["importing closes", "imported closes"]);
  });

  it("leaves the import, instance and all, to a call that has loaded it meanwhile", async () => {
    const { container, importing, imported, log, endHook } = loadImporting();
    const unloading = container.unloadAsync(importing);

    container.load(imported);

    endHook();
    await unloading;
    expect(log).toStrictEqual(["importing closes"]);
    container.unload(imported);
    expect(log).toStrictEqual(["importing closes", "imported closes"]);
  });

  it("lets the module be loaded again meanwhile, though the hook never ends", () => {
    const { container, importing } = loadImporting();

    void container.unloadAsync(importing);

    expect(boundIn(container)).toStrictEqual(["Beta"]);
    container.load(importing);
    expect(boundIn(container)).toStrictEqual(["Alpha", "Beta"]);
  });

  it("takes modules that import each other out together, so that a load meanwhile sets both up anew", async () => {
    const { container, importing, imported, log, endHook } = loadImporting({ importsBack: true });

    const unloading = container.unloadAsync(importing);

    expect(boundIn(container)).toStrictEqual([]);
    container.load(imported);
    endHook();
    await unloading;
    expect(log).toStrictEqual(["importing closes", "imported closes"]);
    expect(boundIn(container)).toStrictEqual(["Alpha", "Beta"]);
  });

  it.each([
    { what: "what it imports", importsBack: false },
    { what: "what it imports and is imported by", importsBack: true },
  ])("leaves the hook of $what to a dispose, which does not wait for its own", async ({ importsBack }) => {
    const { container, importing, log, endHook } = loadImporting({ importsBack });
    const unloading = container.unloadAsync(importing);

    await container.disposeAsync();

    expect(log).toStrictEqual(["imported closes"]);
    endHook();
    await unloading;
    expect(log).toStrictEqual(["imported closes", "importing closes"]);
  });
});

it("lets a hook unload what its module imports", async () => {
  const { log, logs } = createLog();
  const container = Container.create();
  const imported = Module.create("modules:Imported", binds(beta, "imported", logs("imported closes")));
  const importing = Module.create("modules:Importing", (builder) => {
    builder.import(imported);
    binds(alpha, "importing", async () => {
      await container.unloadAsync(imported);
      log.push("importing closes");
    })(builder);
  });
  container.load(importing, imported);

  await container.unloadAsync(importing);

  expect(log).toStrictEqual(["importing closes", "imported closes"]);
});
