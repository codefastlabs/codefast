/** What a module binds and imports once its setup has ended goes with it, as what it did before does. */
import { describe, expect, it, vi } from "vitest";

import { Container } from "#container/container";
import type { Binder } from "#core/binding-builders";
import type { AsyncModule, AsyncModuleBuilder, ModuleBuilder, SyncModule } from "#core/module";
import { Module } from "#core/module";
import {
  alpha,
  beta,
  binds,
  boundIn,
  collectRejections,
  createHeld,
  createLog,
  fails,
  gamma,
  settle,
} from "#tests/unit/support/module-lanes";

describe("an import made after the setup has ended", () => {
  const rejections = collectRejections();

  /** A loaded module that binds alpha, and what imports modules on its behalf from then on. */
  async function loadImporter(container: Container): Promise<{
    readonly importer: AsyncModule;
    readonly importLate: (...modules: Array<SyncModule | AsyncModule>) => void;
  }> {
    const builders: Array<AsyncModuleBuilder> = [];
    const importer = Module.createAsync("modules:Importer", async (builder) => {
      binds(alpha, "importer")(builder);
      builders.push(builder);
    });
    await container.loadAsync(importer);
    return {
      importer,
      importLate: (...modules) => {
        builders[0]!.import(...modules);
      },
    };
  }

  it("loads its modules one after the other and binds them in one step, to go with the importing one", async () => {
    const container = Container.create();
    const { importer, importLate } = await loadImporter(container);
    const { promise: ended, resolve: endSetup } = Promise.withResolvers<void>();
    const slow = Module.createAsync("modules:Slow", async (builder) => {
      builder.bind(beta).toConstantValue("slow");
      await ended;
    });
    const setup = vi.fn(binds(gamma, "next"));

    importLate(slow, Module.create("modules:Next", setup));
    await settle();

    expect(setup).not.toHaveBeenCalled();
    expect(boundIn(container)).toStrictEqual(["Alpha"]);
    endSetup();
    await settle();
    expect(boundIn(container)).toStrictEqual(["Alpha", "Beta", "Gamma"]);
    await container.unloadAsync(importer);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it("is made for a module that only another one holds, and goes with that one", async () => {
    const container = Container.create();
    const builders: Array<AsyncModuleBuilder> = [];
    const importer = Module.createAsync("modules:Importer", async (builder) => {
      builders.push(builder);
    });
    const outer = Module.createAsync("modules:Outer", async (builder) => {
      builder.import(importer);
    });
    await container.loadAsync(outer);

    builders[0]!.import(Module.create("modules:Late", binds(beta, "late")));
    await settle();

    expect(boundIn(container)).toStrictEqual(["Beta"]);
    await container.unloadAsync(outer);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it("throws where a sync module makes it when it fails, and leaves the importing module", () => {
    const container = Container.create();
    const builders: Array<ModuleBuilder> = [];
    const importer = Module.create("modules:Importer", (builder) => {
      binds(alpha, "importer")(builder);
      builders.push(builder);
    });
    container.load(importer);

    expect(() => {
      builders[0]!.import(Module.create("modules:Failing", fails));
    }).toThrow("setup failed");

    expect(boundIn(container)).toStrictEqual(["Alpha"]);
  });

  it("leaves out the rest once the setup of one has taken the importing module out", async () => {
    const container = Container.create();
    const { importer, importLate } = await loadImporter(container);
    const removing = Module.create("modules:Removing", (builder) => {
      container.unload(importer as never);
      binds(beta, "removing")(builder);
    });
    const setup = vi.fn<(builder: Binder) => void>();
    const next = Module.create("modules:Next", setup);
    // A call that has yet to get to it lists the next one, too.
    void container.loadAsync(createHeld().held, next);

    importLate(removing, next);
    await settle();

    expect(boundIn(container)).toStrictEqual([]);
    expect(setup).not.toHaveBeenCalled();
  });

  it("leaves out what is unloaded while it loads", async () => {
    const container = Container.create();
    const { importer, importLate } = await loadImporter(container);
    const { held, open, torn } = createHeld();
    const other = Module.create("modules:Other", binds(gamma, "other"));
    importLate(other, held);
    await settle();
    const unloading = container.unloadAsync(held);

    open();

    await unloading;
    await settle();
    expect(torn).toStrictEqual(["held"]);
    expect(container.has(gamma)).toBe(true);
    await container.unloadAsync(importer);
    expect(boundIn(container)).toStrictEqual([]);
    expect(torn).toStrictEqual(["held"]);
  });

  it("is a load of its own when it fails, which nothing waits for and which leaves the importing module", async () => {
    const container = Container.create();
    const { importer, importLate } = await loadImporter(container);
    const loadedBefore = Module.create("modules:LoadedBefore", binds(beta, "loaded before"));
    container.load(loadedBefore);

    importLate(loadedBefore, Module.create("modules:Failing", fails));
    await settle();

    expect(rejections).toStrictEqual([new Error("setup failed")]);
    expect(boundIn(container)).toStrictEqual(["Alpha", "Beta"]);
    await container.unloadAsync(importer);
    // Only its own hold on the module has been given back.
    expect(boundIn(container)).toStrictEqual(["Beta"]);
  });

  it.each([
    { failing: "the importing module", fails: [true, false] },
    { failing: "what that has imported", fails: [false, true] },
  ])("does nothing once $failing has failed, though the load that this fails has yet to end", async (scene) => {
    const { held, open } = createHeld();
    const [isImporterFailing, isImportedFailing] = scene.fails;
    const builders: Array<AsyncModuleBuilder> = [];
    const imported = Module.createAsync("modules:Imported", async () => {
      if (isImportedFailing === true) {
        fails();
      }
    });
    const importer = Module.createAsync("modules:Importer", async (builder) => {
      builders.push(builder);
      builder.import(imported);
      if (isImporterFailing === true) {
        fails();
      }
    });
    const container = Container.create();
    const outer = Module.createAsync("modules:Outer", async (builder) => {
      builder.import(importer, held);
    });
    const loading = container.loadAsync(outer);
    await settle();
    const setup = vi.fn<(builder: Binder) => void>();

    builders[0]!.import(Module.create("modules:Late", setup));

    expect(setup).not.toHaveBeenCalled();
    open();
    await expect(loading).rejects.toThrow("setup failed");
    expect(rejections).toStrictEqual([]);
  });

  it("does nothing once only what has gone holds the importing module, which the next load sets up anew", async () => {
    const { promise: closed, resolve: close } = Promise.withResolvers<void>();
    const builders: Array<AsyncModuleBuilder> = [];
    const importer = Module.createAsync("modules:Importer", async (builder) => {
      binds(alpha, `setup ${String(builders.push(builder))}`)(builder);
    });
    const outer = Module.createAsync("modules:Outer", async (builder) => {
      binds(beta, "outer", () => closed)(builder);
      builder.import(importer);
    });
    const container = Container.create();
    await container.loadAsync(outer);
    const unloading = container.unloadAsync(outer);
    const setup = vi.fn<(builder: Binder) => void>();

    builders[0]!.import(Module.create("modules:Late", setup));

    expect(setup).not.toHaveBeenCalled();
    expect(container.resolve(alpha)).toBe("setup 1");
    await container.loadAsync(importer);
    close();
    await unloading;
    expect(container.resolve(alpha)).toBe("setup 2");
  });

  it("leaves no module bound without what it imports, when the next load finds one that held the importing module", async () => {
    const { promise: closed, resolve: close } = Promise.withResolvers<void>();
    const builders: Array<AsyncModuleBuilder> = [];
    const importer = Module.createAsync("modules:Importer", async (builder) => {
      binds(alpha, `setup ${String(builders.push(builder))}`)(builder);
    });
    const holder = Module.createAsync("modules:Holder", async (builder) => {
      binds(gamma, "holder")(builder);
      builder.import(importer);
    });
    const outer = Module.createAsync("modules:Outer", async (builder) => {
      binds(beta, "outer", () => closed)(builder);
      builder.import(holder);
    });
    const container = Container.create();
    await container.loadAsync(outer);
    const unloading = container.unloadAsync(outer);
    builders[0]!.import(Module.create("modules:Late", () => {}));

    await container.loadAsync(holder);
    await container.loadAsync(importer);
    close();
    await unloading;
    await container.unloadAsync(importer);

    // The holder has it still, whoever else has given it back.
    expect(boundIn(container)).toStrictEqual(["Alpha", "Gamma"]);
    expect(container.resolve(alpha)).toBe("setup 2");
    await container.unloadAsync(holder);
    expect(boundIn(container)).toStrictEqual([]);
  });

  it("is torn down once its setup has ended, when the importing module has gone meanwhile", async () => {
    const { promise: ended, resolve: endSetup } = Promise.withResolvers<void>();
    const { log, logs } = createLog();
    const late = Module.createAsync("modules:Late", async (builder) => {
      binds(beta, "late", logs("bound before"))(builder);
      await ended;
      binds(gamma, "late", logs("bound after"))(builder);
    });
    const container = Container.create();
    const { importer, importLate } = await loadImporter(container);
    importLate(late);

    await container.unloadAsync(importer);

    expect(log).toStrictEqual([]);
    endSetup();
    await settle();
    expect(boundIn(container)).toStrictEqual([]);
    expect(log).toStrictEqual(["bound before", "bound after"]);
    expect(rejections).toStrictEqual([]);
  });

  it("does not keep the importing module, which it imports in turn, from going", async () => {
    const container = Container.create();
    const { importer, importLate } = await loadImporter(container);
    importLate(
      Module.createAsync("modules:Late", async (builder) => {
        builder.import(importer);
        await new Promise(() => {});
      }),
    );
    await settle();

    await container.unloadAsync(importer);

    expect(boundIn(container)).toStrictEqual([]);
  });
});

describe("a binding made after the setup has ended", () => {
  it("is there at once and goes with the module, where what it replaced is torn down by a dispose", async () => {
    const { log, logs } = createLog();
    const container = Container.create();
    binds(beta, "host's", logs("host's"))(container);
    const builders: Array<Binder> = [];
    const module = Module.create("modules:Module", (builder) => {
      builders.push(builder);
    });
    container.load(module);

    binds(beta, "late", logs("late"))(builders[0]!);

    expect(container.resolve(beta)).toBe("late");
    container.unload(module);
    expect(boundIn(container)).toStrictEqual([]);
    expect(log).toStrictEqual(["late"]);
    await container.disposeAsync();
    expect(log).toStrictEqual(["late", "host's"]);
  });
});
