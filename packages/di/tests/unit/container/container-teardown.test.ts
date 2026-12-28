/**
 * Teardown robustness: one throwing hook must not strand the rest, dispose must drain in-flight
 * async materializations and refuse new ones, and a failed module load must roll back cleanly.
 */
import { describe, expect, it } from "vitest";

import { Container } from "#container/container";
import { Module } from "#core/module";
import { token } from "#core/token";
import { DisposedContainerError, TokenNotBoundError } from "#errors";

describe("dispose with throwing hooks", () => {
  it("runs the remaining deactivations after one throws, and reports the failure", async () => {
    const failingToken = token<string>("teardown.failing");
    const survivorToken = token<string>("teardown.survivor");
    const ran: Array<string> = [];
    const container = Container.create();
    container
      .bind(failingToken)
      .toDynamic(() => "a")
      .singleton()
      .onDeactivation(() => {
        throw new Error("boom in A");
      });
    container
      .bind(survivorToken)
      .toDynamic(() => "b")
      .singleton()
      .onDeactivation(() => {
        ran.push("survivor");
      });
    container.resolve(failingToken);
    container.resolve(survivorToken);

    await expect(container.disposeAsync()).rejects.toThrow("boom in A");
    expect(ran).toEqual(["survivor"]);
  });

  it("reports the failures of several hooks as one AggregateError", async () => {
    const container = Container.create();
    for (const name of ["first", "second"]) {
      container
        .bind(token<string>(`teardown.failing-${name}`))
        .toConstantValue(name)
        .onDeactivation(() => {
          throw new Error(`boom in ${name}`);
        });
    }

    await expect(container.disposeAsync()).rejects.toMatchObject({
      errors: [new Error("boom in first"), new Error("boom in second")],
      name: "AggregateError",
    });
  });

  it("hands every disposeAsync() caller the same teardown run", async () => {
    const serviceToken = token<string>("teardown.same-run");
    const container = Container.create();
    container
      .bind(serviceToken)
      .toDynamic(() => "x")
      .singleton();
    container.resolve(serviceToken);

    const first = container.disposeAsync();
    const second = container.disposeAsync();
    expect(second).toBe(first);
    await first;
  });

  it("deactivates dependents before their dependencies", async () => {
    const depToken = token<string>("teardown.dep");
    const consumerToken = token<{ dep: string }>("teardown.consumer");
    const ran: Array<string> = [];
    const container = Container.create();
    container
      .bind(depToken)
      .toDynamic(() => "dep")
      .singleton()
      .onDeactivation(() => {
        ran.push("dep");
      });
    container
      .bind(consumerToken)
      .toResolved((dep) => ({ dep }), [depToken])
      .singleton()
      .onDeactivation(() => {
        ran.push("consumer");
      });
    container.resolve(consumerToken);

    await container.disposeAsync();
    expect(ran).toEqual(["consumer", "dep"]);
  });
});

describe("dispose vs in-flight async materialization", () => {
  it("drains the in-flight singleton and deactivates it instead of leaking it", async () => {
    const serviceToken = token<{ closed: boolean }>("teardown.inflight");
    const container = Container.create();
    container
      .bind(serviceToken)
      .toDynamicAsync(async () => {
        await new Promise((resolve) => setTimeout(resolve, 5));
        return { closed: false };
      })
      .singleton()
      .onDeactivation((instance) => {
        instance.closed = true;
      });

    const pending = container.resolveAsync(serviceToken);
    await container.disposeAsync();

    const instance = await pending;
    expect(instance.closed).toBe(true);
  });

  it("refuses a child's resolve of a disposed parent's singleton", async () => {
    const serviceToken = token<object>("teardown.zombie");
    let constructed = 0;
    const parent = Container.create();
    parent
      .bind(serviceToken)
      .toDynamic(() => {
        constructed += 1;
        return {};
      })
      .singleton();
    const child = parent.createChild();
    parent.resolve(serviceToken);

    await parent.disposeAsync();

    // Both lanes refuse at the container gate, each in its own form: the sync lane throws, the async lane rejects.
    expect(() => child.resolve(serviceToken)).toThrow(DisposedContainerError);
    await expect(child.resolveAsync(serviceToken)).rejects.toBeInstanceOf(DisposedContainerError);
    expect(constructed).toBe(1);
  });

  it("refuses a held context's async resolves of an unbuilt singleton as rejections, not throws", async () => {
    const depToken = token<string>("teardown.context-dep");
    const holderToken = token<string>("teardown.context-holder");
    let release!: () => void;
    const gate = new Promise<void>((resolve) => {
      release = resolve;
    });
    let outcomes: Array<PromiseSettledResult<unknown>> = [];
    const container = Container.create();
    container
      .bind(depToken)
      .toDynamic(() => "dep")
      .singleton();
    container
      .bind(holderToken)
      .toDynamicAsync(async (ctx) => {
        await gate;
        // A synchronous throw here would reject the holder, which the assertion below would report.
        outcomes = await Promise.allSettled([
          ctx.resolveAsync(depToken),
          ctx.resolveAsync(depToken, {}),
          ctx.resolveOptionalAsync(depToken),
          ctx.resolveAllAsync(depToken),
        ]);
        return "holder";
      })
      .singleton();

    const holder = container.resolveAsync(holderToken);
    const disposed = container.disposeAsync();
    release();

    await expect(holder).resolves.toBe("holder");
    await disposed;
    expect(outcomes).toHaveLength(4);
    for (const outcome of outcomes) {
      expect(outcome).toEqual({ status: "rejected", reason: expect.any(DisposedContainerError) });
    }
  });
});

describe("unbind with throwing hooks", () => {
  it("runs the remaining deactivations for the token, then reports the failure", () => {
    const serviceToken = token<string>("teardown.unbind");
    const ran: Array<string> = [];
    const container = Container.create();
    container
      .bind(serviceToken)
      .toDynamic(() => "a")
      .singleton()
      .onDeactivation(() => {
        throw new Error("boom");
      });
    container
      .bind(serviceToken)
      .whenNamed("x")
      .toConstantValue("b")
      .onDeactivation(() => {
        ran.push("named");
      });
    container.resolve(serviceToken);

    expect(() => container.unbind(serviceToken)).toThrow("boom");
    expect(ran).toEqual(["named"]);
    expect(() => container.resolve(serviceToken)).toThrow(TokenNotBoundError);
  });
});

describe("module load failure", () => {
  it("rolls back a sync module whose setup throws, so a retry can succeed", () => {
    const aToken = token<number>("teardown.module.a");
    const bToken = token<number>("teardown.module.b");
    let shouldFail = true;
    const module = Module.create("failing-module", (builder) => {
      builder.bind(aToken).toConstantValue(1);
      if (shouldFail) {
        throw new Error("setup failed");
      }
      builder.bind(bToken).toConstantValue(2);
    });
    const container = Container.create();

    expect(() => container.load(module)).toThrow("setup failed");
    expect(() => container.resolve(aToken)).toThrow(TokenNotBoundError);

    shouldFail = false;
    container.load(module);
    expect(container.resolve(aToken)).toBe(1);
    expect(container.resolve(bToken)).toBe(2);

    container.unload(module);
    expect(() => container.resolve(aToken)).toThrow(TokenNotBoundError);
  });

  it("rolls back an async module whose setup rejects, so a retry can succeed", async () => {
    const aToken = token<number>("teardown.module.async-a");
    const bToken = token<number>("teardown.module.async-b");
    let shouldFail = true;
    const module = Module.createAsync("failing-async-module", async (builder) => {
      builder.bind(aToken).toConstantValue(1);
      await Promise.resolve();
      if (shouldFail) {
        throw new Error("async setup failed");
      }
      builder.bind(bToken).toConstantValue(2);
    });
    const container = Container.create();

    await expect(container.loadAsync(module)).rejects.toThrow("async setup failed");
    expect(() => container.resolve(aToken)).toThrow(TokenNotBoundError);

    shouldFail = false;
    await container.loadAsync(module);
    expect(container.resolve(aToken)).toBe(1);
    expect(container.resolve(bToken)).toBe(2);
  });

  it("ref-counts a module listed twice in one loadAsync call once", async () => {
    const aToken = token<number>("teardown.module.dup");
    const module = Module.create("dup-module", (builder) => {
      builder.bind(aToken).toConstantValue(1);
    });
    const container = Container.create();

    await container.loadAsync(module, module);
    await container.unloadAsync(module);

    expect(() => container.resolve(aToken)).toThrow(TokenNotBoundError);
  });
});

describe("a container with a disposed ancestor is itself disposed", () => {
  it("answers has() through a live parent chain before any dispose", () => {
    const shared = token<string>("teardown.live-has");
    const parent = Container.create();
    parent.bind(shared).toConstantValue("v");
    const child = parent.createChild();

    // A live chain: has() recurses to the parent's registry without asserting on each hop.
    expect(child.has(shared)).toBe(true);
    expect(child.hasOwn(shared)).toBe(false);
  });

  it("refuses has() and resolve() on a child once its parent is disposed", async () => {
    const shared = token<string>("teardown.child-has");
    const parent = Container.create();
    parent.bind(shared).toConstantValue("v");
    const child = parent.createChild();
    await parent.disposeAsync();

    expect(child.isDisposed).toBe(true);
    expect(() => child.has(shared)).toThrow(DisposedContainerError);
    expect(() => child.resolve(shared)).toThrow(DisposedContainerError);
  });

  it("refuses a grandchild whose grandparent is disposed", async () => {
    const shared = token<string>("teardown.grandchild-has");
    const parent = Container.create();
    parent.bind(shared).toConstantValue("v");
    const grandchild = parent.createChild().createChild();
    await parent.disposeAsync();

    expect(grandchild.isDisposed).toBe(true);
    expect(() => grandchild.has(shared)).toThrow(DisposedContainerError);
  });

  it("still guards a child that is itself disposed", async () => {
    const shared = token<string>("teardown.child-self-disposed");
    const parent = Container.create();
    parent.bind(shared).toConstantValue("v");
    const child = parent.createChild();
    await child.disposeAsync();

    expect(() => child.has(shared)).toThrow(DisposedContainerError);
  });

  it("refuses a transient resolve through a disposed ancestor, building nothing", async () => {
    const service = token<object>("teardown.transient");
    let built = 0;
    const parent = Container.create();
    parent
      .bind(service)
      .toDynamic(() => {
        built += 1;
        return {};
      })
      .transient();
    const child = parent.createChild();
    await parent.disposeAsync();

    expect(() => child.resolve(service)).toThrow(DisposedContainerError);
    expect(built).toBe(0);
  });

  it("refuses a constant resolve through a disposed ancestor", async () => {
    const service = token<string>("teardown.constant");
    const parent = Container.create();
    parent.bind(service).toConstantValue("v");
    const child = parent.createChild();
    await parent.disposeAsync();

    expect(() => child.resolve(service)).toThrow(DisposedContainerError);
  });

  it("refuses a resolve that would run a compiled plan through a disposed ancestor", async () => {
    const depToken = token<string>("teardown.plan-dep");
    const service = token<{ dep: string }>("teardown.plan");
    const parent = Container.create();
    parent.bind(depToken).toConstantValue("d");
    parent
      .bind(service)
      .toResolved((dep: string) => ({ dep }), [depToken])
      .transient();
    // Repeat the resolve so the plan compiles — a compiled plan reads no container field of its own.
    parent.resolve(service);
    parent.resolve(service);
    const child = parent.createChild();
    await parent.disposeAsync();

    expect(() => child.resolve(service)).toThrow(DisposedContainerError);
  });

  it("refuses a child that resolved before its parent was disposed", async () => {
    const shared = token<string>("teardown.confirmed-then-disposed");
    const parent = Container.create();
    parent.bind(shared).toConstantValue("v");
    const child = parent.createChild();
    expect(child.resolve(shared)).toBe("v");
    await parent.disposeAsync();

    expect(() => child.resolve(shared)).toThrow(DisposedContainerError);
  });

  it("keeps a child live when an unrelated container is disposed", async () => {
    const shared = token<string>("teardown.unrelated-dispose");
    const parent = Container.create();
    parent.bind(shared).toConstantValue("v");
    const child = parent.createChild();
    expect(child.resolve(shared)).toBe("v");
    await Container.create().createChild().disposeAsync();

    expect(child.resolve(shared)).toBe("v");
    expect(child.isDisposed).toBe(false);
  });

  it("refuses the child's own binding once the parent is disposed", async () => {
    const own = token<string>("teardown.child-own");
    const parent = Container.create();
    const child = parent.createChild();
    child.bind(own).toConstantValue("child-owned");
    await parent.disposeAsync();

    expect(() => child.resolve(own)).toThrow(DisposedContainerError);
  });

  it("leaves the hooks of a child to the child's own dispose", async () => {
    const serviceToken = token<string>("teardown.child-hooks");
    const ran: Array<string> = [];
    const parent = Container.create();
    const child = parent.createChild();
    child
      .bind(serviceToken)
      .toConstantValue("child")
      .onDeactivation((value) => {
        ran.push(value);
      });

    await parent.disposeAsync();
    expect(ran).toEqual([]);

    await child.disposeAsync();
    expect(ran).toEqual(["child"]);
  });

  it("lets a child dispose after its parent is disposed", async () => {
    const parent = Container.create();
    const child = parent.createChild();
    await parent.disposeAsync();

    // The `using` protocol calls this at scope exit; dispose is ungated, so it must not throw.
    await expect(child[Symbol.asyncDispose]()).resolves.toBeUndefined();
    expect(child.isDisposed).toBe(true);
  });
});
