/**
 * Behavioural tests for the container's mutation and module surface: unbinding, module
 * load/unload (including reference counting), auto-registration, and the disposed guard.
 * These paths run deactivation side effects, so a silent regression here leaks instances
 * rather than throwing.
 */
import { describe, expect, it } from "vitest";

import { Container } from "#container/container";
import { lookupBindings } from "#container/introspect";
import { Module } from "#core/module";
import type { ModuleBuilder } from "#core/module";
import { tag } from "#core/tag";
import { token } from "#core/token";
import { AsyncModuleLoadError, DisposedContainerError, RebindUnboundTokenError } from "#errors";

describe("unbinding", () => {
  it("removes the binding and runs deactivation on the cached singleton", () => {
    const serviceToken = token<{ id: string }>("unbind-service");
    const deactivated: Array<string> = [];

    const container = Container.create();
    container.onDeactivation(serviceToken, (instance) => {
      deactivated.push(instance.id);
    });
    container
      .bind(serviceToken)
      .toDynamic(() => ({ id: "first" }))
      .singleton();
    container.resolve(serviceToken);

    container.unbind(serviceToken);

    expect(deactivated).toEqual(["first"]);
    expect(container.has(serviceToken)).toBe(false);
  });

  it("unbinds by binding id, leaving the other binding for the same token", () => {
    const serviceToken = token<string>("unbind-by-id");
    const container = Container.create();
    const first = container.bind(serviceToken).whenNamed("a").toConstantValue("a");
    container.bind(serviceToken).whenNamed("b").toConstantValue("b");

    container.unbind(first.id());

    expect(lookupBindings(container, serviceToken)).toHaveLength(1);
    expect(container.resolve(serviceToken, { name: "b" })).toBe("b");
  });

  it("awaits an async deactivation handler when unbinding asynchronously", async () => {
    const serviceToken = token<{ id: string }>("unbind-async");
    const deactivated: Array<string> = [];

    const container = Container.create();
    container.onDeactivation(serviceToken, async (instance) => {
      await Promise.resolve();
      deactivated.push(instance.id);
    });
    container
      .bind(serviceToken)
      .toDynamic(() => ({ id: "only" }))
      .singleton();
    container.resolve(serviceToken);

    await container.unbindAsync(serviceToken);

    expect(deactivated).toEqual(["only"]);
    expect(container.has(serviceToken)).toBe(false);
  });

  it("clears every binding and deactivates every cached singleton", () => {
    const firstToken = token<{ id: string }>("unbind-all-1");
    const secondToken = token<{ id: string }>("unbind-all-2");
    const deactivated: Array<string> = [];

    const container = Container.create();
    for (const [serviceToken, id] of [
      [firstToken, "one"],
      [secondToken, "two"],
    ] as const) {
      container.onDeactivation(serviceToken, (instance) => {
        deactivated.push(instance.id);
      });
      container
        .bind(serviceToken)
        .toDynamic(() => ({ id }))
        .singleton();
      container.resolve(serviceToken);
    }

    container.unbindAll();

    expect(deactivated.toSorted()).toEqual(["one", "two"]);
    expect(container.has(firstToken)).toBe(false);
    expect(container.has(secondToken)).toBe(false);
  });

  it("awaits async deactivation for every binding when clearing asynchronously", async () => {
    const serviceToken = token<{ id: string }>("unbind-all-async");
    const deactivated: Array<string> = [];

    const container = Container.create();
    container.onDeactivation(serviceToken, async (instance) => {
      await Promise.resolve();
      deactivated.push(instance.id);
    });
    container
      .bind(serviceToken)
      .toDynamic(() => ({ id: "only" }))
      .singleton();
    container.resolve(serviceToken);

    await container.unbindAllAsync();

    expect(deactivated).toEqual(["only"]);
  });
});

describe("what unbinding leaves alone", () => {
  it("leaves the bindings of a parent, which the child falls back on", () => {
    const serviceToken = token<string>("unbind-child-only");
    const parent = Container.create();
    parent.bind(serviceToken).toConstantValue("parent");
    const child = parent.createChild();
    child.bind(serviceToken).toConstantValue("child");

    child.unbind(serviceToken);
    expect(child.resolve(serviceToken)).toBe("parent");

    child.unbindAll();
    expect(child.resolve(serviceToken)).toBe("parent");
  });

  it("keeps the container's hooks for what is bound later", () => {
    const serviceToken = token<string>("unbind-keeps-hooks");
    const container = Container.create();
    container.onActivation(serviceToken, (_ctx, instance) => `${instance}!`);
    container.bind(serviceToken).toConstantValue("first");
    expect(container.resolve(serviceToken)).toBe("first!");

    container.unbindAll();
    container.bind(serviceToken).toConstantValue("second");

    expect(container.resolve(serviceToken)).toBe("second!");
  });
});

describe("rebinding", () => {
  it("replaces every binding of the token, the named ones too", () => {
    const serviceToken = token<string>("rebind-every");
    const container = Container.create();
    container.bind(serviceToken).toConstantValue("default");
    container.bind(serviceToken).whenNamed("a").toConstantValue("named");

    container.rebind(serviceToken).toConstantValue("replacement");

    expect(container.resolveAll(serviceToken)).toEqual(["replacement"]);
  });

  it("refuses a token that only a parent binds, which bind() overrides", () => {
    const serviceToken = token<string>("rebind-parent-only");
    const parent = Container.create();
    parent.bind(serviceToken).toConstantValue("parent");
    const child = parent.createChild();

    expect(() => child.rebind(serviceToken)).toThrow(RebindUnboundTokenError);

    child.bind(serviceToken).toConstantValue("child");
    expect(child.resolve(serviceToken)).toBe("child");
    expect(parent.resolve(serviceToken)).toBe("parent");
  });
});

describe("unbind by the id of a displaced binding", () => {
  it("runs a displaced constant's hook once, on unbind", async () => {
    const serviceToken = token<string>("displaced-unbind-constant");
    const log: Array<string> = [];
    const container = Container.create();
    const displacedId = container
      .bind(serviceToken)
      .toConstantValue("displaced")
      .onDeactivation((value) => {
        log.push(value);
      })
      .id();
    container.bind(serviceToken).toConstantValue("winner");

    container.unbind(displacedId);

    expect(log).toStrictEqual(["displaced"]);
    expect(container.resolve(serviceToken)).toBe("winner");
    await container.disposeAsync();
    expect(log).toStrictEqual(["displaced"]);
  });

  it("deactivates a displaced cached singleton once, on unbind", async () => {
    const serviceToken = token<{ id: string }>("displaced-unbind-singleton");
    const log: Array<string> = [];
    const container = Container.create();
    const displacedId = container
      .bind(serviceToken)
      .toDynamic(() => ({ id: "displaced" }))
      .singleton()
      .onDeactivation((instance) => {
        log.push(instance.id);
      })
      .id();
    container.resolve(serviceToken);
    container.bind(serviceToken).toConstantValue({ id: "winner" });

    container.unbind(displacedId);

    expect(log).toStrictEqual(["displaced"]);
    await container.disposeAsync();
    expect(log).toStrictEqual(["displaced"]);
  });

  it("awaits a displaced singleton's async deactivation on unbindAsync", async () => {
    const serviceToken = token<{ id: string }>("displaced-unbind-async");
    const log: Array<string> = [];
    const container = Container.create();
    const displacedId = container
      .bind(serviceToken)
      .toDynamic(() => ({ id: "displaced" }))
      .singleton()
      .onDeactivation(async (instance) => {
        await Promise.resolve();
        log.push(instance.id);
      })
      .id();
    container.resolve(serviceToken);
    container.bind(serviceToken).toConstantValue({ id: "winner" });

    await container.unbindAsync(displacedId);

    expect(log).toStrictEqual(["displaced"]);
  });
});

describe("sync modules", () => {
  const valueToken = token<string>("module-value");

  const valueModule = Module.create("value-module", (builder) => {
    builder.bind(valueToken).toConstantValue("from-module");
  });

  it("load registers the module's bindings and unload removes them", () => {
    const container = Container.create();

    container.load(valueModule);
    expect(container.resolve(valueToken)).toBe("from-module");

    container.unload(valueModule);
    expect(container.has(valueToken)).toBe(false);
  });

  it("reference-counts repeated loads so one unload does not drop the bindings", () => {
    const container = Container.create();

    container.load(valueModule);
    container.load(valueModule);
    container.unload(valueModule);

    expect(container.resolve(valueToken)).toBe("from-module");

    container.unload(valueModule);
    expect(container.has(valueToken)).toBe(false);
  });

  it("runs deactivation for a module singleton on unload", () => {
    const serviceToken = token<{ id: string }>("module-singleton");
    const deactivated: Array<string> = [];
    const singletonModule = Module.create("singleton-module", (builder) => {
      builder
        .bind(serviceToken)
        .toDynamic(() => ({ id: "module-instance" }))
        .singleton();
    });

    const container = Container.create();
    container.onDeactivation(serviceToken, (instance) => {
      deactivated.push(instance.id);
    });
    container.load(singletonModule);
    container.resolve(serviceToken);

    container.unload(singletonModule);

    expect(deactivated).toEqual(["module-instance"]);
  });

  it("Container.fromModules builds a container with the modules already loaded", () => {
    const container = Container.fromModules(valueModule);
    expect(container.resolve(valueToken)).toBe("from-module");
  });

  it("unload releases only the imports the unloaded module took", () => {
    const sharedToken = token<string>("module-shared");
    const shared = Module.create("shared", (builder) => {
      builder.bind(sharedToken).toConstantValue("shared");
    });
    const moduleA = Module.create("module-a", (builder) => {
      builder.import(shared);
    });
    const app = Module.create("app", (builder) => {
      builder.import(shared);
    });

    const container = Container.create();
    container.load(moduleA);
    container.load(app);
    expect(container.has(sharedToken)).toBe(true);

    container.unload(moduleA);
    expect(container.has(sharedToken)).toBe(true); // ref-count 2 → 1

    container.unload(app);
    expect(container.has(sharedToken)).toBe(false); // ref-count 1 → 0
  });

  it("unload recurses through a chain of imports", () => {
    const leafToken = token<string>("module-leaf");
    const leaf = Module.create("leaf", (builder) => {
      builder.bind(leafToken).toConstantValue("leaf");
    });
    const mid = Module.create("mid", (builder) => {
      builder.import(leaf);
    });
    const top = Module.create("top", (builder) => {
      builder.import(mid);
    });

    const container = Container.create();
    container.load(top);
    expect(container.has(leafToken)).toBe(true);

    container.unload(top);
    expect(container.has(leafToken)).toBe(false);
  });

  it("unbindAll clears module bookkeeping so a later load re-registers", () => {
    const container = Container.create();
    container.load(valueModule);
    expect(container.has(valueToken)).toBe(true);

    container.unbindAll();
    expect(container.has(valueToken)).toBe(false);

    // Before the reset this was a permanent no-op: the ref-count still recorded the module.
    container.load(valueModule);
    expect(container.has(valueToken)).toBe(true);
  });
});

describe("unload of a module whose binding was displaced", () => {
  const displacers: Array<
    [string, (container: Container, displace: (binder: Pick<ModuleBuilder, "bind">) => void) => void]
  > = [
    [
      "the container's bind()",
      (container, displace) => {
        displace(container);
      },
    ],
    [
      "another module's bind",
      (container, displace) => {
        container.load(Module.create("displaced-unload:Displacing", displace));
      },
    ],
  ];

  it.each(displacers)("runs a displaced constant's hook once, on unload (%s)", async (_by, displaceWith) => {
    const serviceToken = token<string>("displaced-unload-constant");
    const log: Array<string> = [];
    const owner = Module.create("displaced-unload:Owner", (builder) => {
      builder
        .bind(serviceToken)
        .toConstantValue("owned")
        .onDeactivation((value) => {
          log.push(value);
        });
    });
    const container = Container.create();
    container.load(owner);
    displaceWith(container, (builder) => {
      builder.bind(serviceToken).toConstantValue("winner");
    });

    container.unload(owner);

    expect(log).toStrictEqual(["owned"]);
    expect(container.resolve(serviceToken)).toBe("winner");
    await container.disposeAsync();
    expect(log).toStrictEqual(["owned"]);
  });

  it.each(displacers)("deactivates a displaced cached singleton once, on unload (%s)", async (_by, displaceWith) => {
    const serviceToken = token<{ id: string }>("displaced-unload-singleton");
    const log: Array<string> = [];
    const owner = Module.create("displaced-unload:Owner", (builder) => {
      builder
        .bind(serviceToken)
        .toDynamic(() => ({ id: "owned" }))
        .singleton()
        .onDeactivation((instance) => {
          log.push(instance.id);
        });
    });
    const container = Container.create();
    container.load(owner);
    container.resolve(serviceToken);
    displaceWith(container, (builder) => {
      builder.bind(serviceToken).toConstantValue({ id: "winner" });
    });

    container.unload(owner);

    expect(log).toStrictEqual(["owned"]);
    await container.disposeAsync();
    expect(log).toStrictEqual(["owned"]);
  });

  it("builds nothing to tear down for a displaced singleton nothing resolved", async () => {
    const serviceToken = token<{ id: string }>("displaced-unload-unbuilt");
    const log: Array<string> = [];
    const owner = Module.create("displaced-unload:Owner", (builder) => {
      builder
        .bind(serviceToken)
        .toDynamic(() => ({ id: "owned" }))
        .singleton()
        .onDeactivation((instance) => {
          log.push(instance.id);
        });
    });
    const container = Container.create();
    container.load(owner);
    container.bind(serviceToken).toConstantValue({ id: "winner" });

    container.unload(owner);
    await container.disposeAsync();

    expect(log).toStrictEqual([]);
  });

  it("awaits a displaced singleton's async deactivation on unloadAsync", async () => {
    const serviceToken = token<{ id: string }>("displaced-unload-async");
    const log: Array<string> = [];
    const owner = Module.create("displaced-unload:Owner", (builder) => {
      builder
        .bind(serviceToken)
        .toDynamic(() => ({ id: "owned" }))
        .singleton()
        .onDeactivation(async (instance) => {
          await Promise.resolve();
          log.push(instance.id);
        });
    });
    const container = Container.create();
    container.load(owner);
    container.resolve(serviceToken);
    container.bind(serviceToken).toConstantValue({ id: "winner" });

    await container.unloadAsync(owner);

    expect(log).toStrictEqual(["owned"]);
  });
});

describe("async modules", () => {
  const asyncToken = token<string>("async-module-value");

  const asyncModule = Module.createAsync("async-module", async (builder) => {
    await Promise.resolve();
    builder.bind(asyncToken).toConstantValue("from-async-module");
  });

  it("loadAsync registers bindings and unloadAsync removes them", async () => {
    const container = Container.create();

    await container.loadAsync(asyncModule);
    expect(container.resolve(asyncToken)).toBe("from-async-module");

    await container.unloadAsync(asyncModule);
    expect(container.has(asyncToken)).toBe(false);
  });

  it("Container.fromModulesAsync builds a container with the modules already loaded", async () => {
    const container = await Container.fromModulesAsync(asyncModule);
    expect(container.resolve(asyncToken)).toBe("from-async-module");
  });

  it("starts the setup of a module when that of the one before it has ended", async () => {
    const order: Array<string> = [];
    const [first, second] = ["first", "second"].map((name) =>
      Module.createAsync(`async-order-${name}`, async () => {
        order.push(`${name} starts`);
        await Promise.resolve();
        order.push(`${name} ends`);
      }),
    );

    await Container.create().loadAsync(first!, second!);

    expect(order).toEqual(["first starts", "first ends", "second starts", "second ends"]);
  });

  it("has an async import bound when the load ends, not when the setup goes on", async () => {
    const boundInSetup: Array<boolean> = [];
    const container = Container.create();
    const importing = Module.createAsync("async-importing", async (builder) => {
      builder.import(asyncModule);
      boundInSetup.push(container.has(asyncToken));
    });

    await container.loadAsync(importing);
    expect(boundInSetup).toEqual([false]);
    expect(container.resolve(asyncToken)).toBe("from-async-module");

    await container.unloadAsync(importing);
    expect(container.has(asyncToken)).toBe(false);
  });

  it("rejects an async module passed to the synchronous load", () => {
    const container = Container.create();
    // @ts-expect-error — load() only accepts sync modules; the runtime guard is what is under test.
    expect(() => container.load(asyncModule)).toThrow(AsyncModuleLoadError);
  });
});

describe("initializeAsync", () => {
  it("warms the singleton binding itself, not a subset binding its criteria also satisfy", async () => {
    const fuel = tag<string>("lifecycle-fuel");
    const serviceToken = token<string>("eager-named-tagged");
    const container = Container.create();
    let hijackBuilt = 0;
    let warmBuilt = 0;
    container
      .bind(serviceToken)
      .whenTagged(fuel.of("x"))
      .when(() => true)
      .toDynamic(() => {
        hijackBuilt += 1;
        return "hijack";
      });
    container
      .bind(serviceToken)
      .whenNamed("a")
      .whenTagged(fuel.of("x"))
      .toDynamic(() => {
        warmBuilt += 1;
        return "warm";
      })
      .singleton();

    await container.initializeAsync();

    expect(warmBuilt).toBe(1);
    expect(hijackBuilt).toBe(0);
  });

  it("eagerly instantiates singletons, including async ones", async () => {
    const built: Array<string> = [];
    const syncToken = token<string>("eager-sync");
    const asyncToken = token<string>("eager-async");
    const transientToken = token<string>("eager-transient");

    const container = Container.create();
    container
      .bind(syncToken)
      .toDynamic(() => {
        built.push("sync");
        return "sync";
      })
      .singleton();
    container
      .bind(asyncToken)
      .toDynamicAsync(async () => {
        await Promise.resolve();
        built.push("async");
        return "async";
      })
      .singleton();
    container
      .bind(transientToken)
      .toDynamic(() => {
        built.push("transient");
        return "transient";
      })
      .transient();

    await container.initializeAsync();

    // Both singletons are warmed exactly once; the transient is left alone.
    expect(built.toSorted()).toEqual(["async", "sync"]);

    await container.resolveAsync(asyncToken);
    container.resolve(syncToken);
    expect(built.toSorted()).toEqual(["async", "sync"]);
  });

  it("leaves a singleton with a predicate to its first resolve", async () => {
    const guardedToken = token<string>("eager-guarded");
    let built = 0;
    const container = Container.create();
    container
      .bind(guardedToken)
      .when(() => true)
      .toDynamic(() => {
        built += 1;
        return "guarded";
      })
      .singleton();

    await container.initializeAsync();
    expect(built).toBe(0);

    expect(container.resolve(guardedToken)).toBe("guarded");
    expect(built).toBe(1);
  });

  it("skips constants that have no activation handler", async () => {
    const constantToken = token<string>("eager-constant");
    const container = Container.create();
    container.bind(constantToken).toConstantValue("value");

    await expect(container.initializeAsync()).resolves.toBeUndefined();
    expect(container.resolve(constantToken)).toBe("value");
  });

  it("warms a constant whose only activation handler is container-level", async () => {
    const constantToken = token<string>("eager-constant-container-hook");
    const activated: Array<string> = [];

    const container = Container.create();
    container.bind(constantToken).toConstantValue("value");
    container.onActivation(constantToken, (_ctx, instance) => {
      activated.push(instance);
      return `${instance}!`;
    });

    await container.initializeAsync();

    // The hook ran during warm-up, and its result is what a later resolve reads.
    expect(activated).toEqual(["value"]);
    expect(container.resolve(constantToken)).toBe("value!");
    expect(activated).toEqual(["value"]);
  });
});

describe("disposed container", () => {
  it("rejects further use after dispose", async () => {
    const serviceToken = token<string>("disposed-guard");
    const container = Container.create();
    container.bind(serviceToken).toConstantValue("value");

    await container.disposeAsync();

    expect(container.isDisposed).toBe(true);
    expect(() => container.resolve(serviceToken)).toThrow(DisposedContainerError);
    expect(() => container.bind(token<string>("late"))).toThrow(DisposedContainerError);
    expect(() => container.unbindAll()).toThrow(DisposedContainerError);
    expect(() => container.has(serviceToken)).toThrow(DisposedContainerError);
  });

  it("is idempotent", async () => {
    const container = Container.create();
    await container.disposeAsync();
    await expect(container.disposeAsync()).resolves.toBeUndefined();
  });
});

describe("disposed container, sync methods", () => {
  const serviceToken = token<string>("disposed-sync-guard");
  const module = Module.create("disposed-sync-module", (builder) => {
    builder.bind(token<string>("disposed-sync-module-value")).toConstantValue("module");
  });
  const syncMethods: ReadonlyArray<readonly [string, (container: Container) => unknown]> = [
    ["resolve", (container) => container.resolve(serviceToken)],
    ["resolveOptional", (container) => container.resolveOptional(serviceToken)],
    ["resolveAll", (container) => container.resolveAll(serviceToken)],
    ["bind", (container) => container.bind(serviceToken)],
    ["rebind", (container) => container.rebind(serviceToken)],
    ["unbind", (container) => container.unbind(serviceToken)],
    ["unbindAll", (container) => container.unbindAll()],
    ["load", (container) => container.load(module)],
    ["unload", (container) => container.unload(module)],
    ["onActivation", (container) => container.onActivation(serviceToken, (_ctx, instance) => instance)],
    ["onDeactivation", (container) => container.onDeactivation(serviceToken, () => {})],
    ["createChild", (container) => container.createChild()],
    ["has", (container) => container.has(serviceToken)],
    ["hasOwn", (container) => container.hasOwn(serviceToken)],
  ];

  it.each(syncMethods)("%s throws on a disposed container", async (_method, call) => {
    const container = Container.create();
    container.bind(serviceToken).toConstantValue("value");
    await container.disposeAsync();

    expect(() => call(container)).toThrow(DisposedContainerError);
  });

  it.each(syncMethods)("%s throws on a child whose parent was disposed", async (_method, call) => {
    const parent = Container.create();
    const child = parent.createChild();
    child.bind(serviceToken).toConstantValue("value");
    await parent.disposeAsync();

    expect(child.isDisposed).toBe(true);
    expect(() => call(child)).toThrow(DisposedContainerError);
  });
});

describe("disposed container, async methods", () => {
  const serviceToken = token<string>("disposed-async-guard");
  const loadedModule = Module.create("disposed-async-module", (builder) => {
    builder.bind(token<string>("disposed-async-module-value")).toConstantValue("module");
  });
  const asyncMethods: ReadonlyArray<readonly [string, (container: Container) => Promise<unknown>]> = [
    ["resolveAsync", (container) => container.resolveAsync(serviceToken)],
    ["resolveAsync with options", (container) => container.resolveAsync(serviceToken, {})],
    ["resolveOptionalAsync", (container) => container.resolveOptionalAsync(serviceToken)],
    ["resolveAllAsync", (container) => container.resolveAllAsync(serviceToken)],
    ["resolveAllAsync with options", (container) => container.resolveAllAsync(serviceToken, {})],
    ["loadAsync", (container) => container.loadAsync(loadedModule)],
    ["unloadAsync", (container) => container.unloadAsync(loadedModule)],
    ["unbindAsync", (container) => container.unbindAsync(serviceToken)],
    ["unbindAllAsync", (container) => container.unbindAllAsync()],
    ["initializeAsync", (container) => container.initializeAsync()],
  ];

  // Each call is made outside `expect`, so a synchronous throw fails the test rather than counting as the refusal.
  it.each(asyncMethods)("%s rejects on a disposed container instead of throwing", async (_method, call) => {
    const container = Container.create();
    container.bind(serviceToken).toConstantValue("value");
    await container.disposeAsync();

    const pending = call(container);

    expect(pending).toBeInstanceOf(Promise);
    await expect(pending).rejects.toBeInstanceOf(DisposedContainerError);
  });

  it.each(asyncMethods)("%s rejects on a child whose parent was disposed", async (_method, call) => {
    const parent = Container.create();
    parent.bind(serviceToken).toConstantValue("value");
    const child = parent.createChild();
    await parent.disposeAsync();

    const pending = call(child);

    expect(pending).toBeInstanceOf(Promise);
    await expect(pending).rejects.toBeInstanceOf(DisposedContainerError);
  });

  it("settles alongside live requests under Promise.allSettled", async () => {
    const live = Container.create();
    live.bind(serviceToken).toConstantValue("value");
    const disposed = Container.create();
    await disposed.disposeAsync();

    const [served, refused] = await Promise.allSettled([
      live.resolveAsync(serviceToken),
      disposed.resolveAsync(serviceToken),
    ]);

    expect(served).toEqual({ status: "fulfilled", value: "value" });
    expect(refused).toEqual({ status: "rejected", reason: expect.any(DisposedContainerError) });
  });
});
