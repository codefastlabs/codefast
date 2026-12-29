/**
 * Modules by the thousand. These tests take a small part of their time, and run out of it when a step walks the whole
 * graph, or all the calls under way, for each module.
 */
import { describe, expect, it } from "vitest";

import { Container } from "#container/container";
import { Module } from "#core/module";
import type { Lane, Step } from "#tests/unit/support/module-lanes";
import { alpha, binds, boundIn, describeLanes, fails, imports } from "#tests/unit/support/module-lanes";

const TIME = { timeout: 5000 };

/** A module that imports 400 layers of ten, each of which imports the whole next layer, down to one with these steps. */
function createCore<Loadable>(create: Lane<Loadable>["create"], ...steps: Array<Step<Loadable>>): Loadable {
  let next = [create("modules:Last", ...steps)];
  for (let layer = 0; layer < 400; layer += 1) {
    const imported = next;
    next = Array.from({ length: 10 }, () => create("modules:Layered", imports(...imported)));
  }
  return create("modules:Core", imports(...next));
}

describeLanes(
  "thousands of modules with ten imports each",
  <Loadable>({ create, load, unload }: Lane<Loadable>): void => {
    it("are loaded and unloaded", TIME, async () => {
      const core = createCore(create, binds(alpha, "last"));
      const container = Container.create();
      await load(container, core);
      expect(boundIn(container)).toStrictEqual(["Alpha"]);

      await unload(container, core);

      expect(boundIn(container)).toStrictEqual([]);
    });

    it("are given back when the last one fails", TIME, async () => {
      const container = Container.create();

      await expect(load(container, createCore(create, binds(alpha, "last"), fails))).rejects.toThrow("setup failed");

      expect(boundIn(container)).toStrictEqual([]);
    });

    it("are given back when the module listed after them fails", TIME, async () => {
      const core = createCore(create, binds(alpha, "last"));
      const container = Container.create();

      await expect(load(container, core, create("modules:Failing", fails))).rejects.toThrow("setup failed");

      expect(boundIn(container)).toStrictEqual([]);
    });
  },
);

describeLanes(
  "thousands of modules that all import such a core",
  <Loadable>({ create, load, unload }: Lane<Loadable>): void => {
    const createFeatures = (): ReadonlyArray<Loadable> => {
      const core = createCore(create, binds(alpha, "last"));
      return Array.from({ length: 10_000 }, () => create("modules:Feature", imports(core)));
    };

    it("are loaded and unloaded by a call each", TIME, async () => {
      const features = createFeatures();
      const container = Container.create();
      for (const feature of features) {
        await load(container, feature);
      }
      expect(boundIn(container)).toStrictEqual(["Alpha"]);

      for (const feature of features) {
        await unload(container, feature);
      }

      expect(boundIn(container)).toStrictEqual([]);
    });

    it("are loaded and unloaded by one call", TIME, async () => {
      const features = createFeatures();
      const container = Container.create();
      await load(container, ...features);
      expect(boundIn(container)).toStrictEqual(["Alpha"]);

      await unload(container, ...features);

      expect(boundIn(container)).toStrictEqual([]);
    });

    it("are imported one after the other by a setup", TIME, async () => {
      const app = create("modules:App", ...createFeatures().map((feature) => imports(feature)));
      const container = Container.create();
      await load(container, app);
      expect(boundIn(container)).toStrictEqual(["Alpha"]);

      await unload(container, app);

      expect(boundIn(container)).toStrictEqual([]);
    });
  },
);

describe("thousands of calls at the same time", () => {
  it("each load and unload a module of their own", TIME, async () => {
    const modules = Array.from({ length: 20_000 }, (_, index) =>
      Module.create("modules:Single", (builder) => {
        builder.bind(alpha).many().toConstantValue(String(index));
      }),
    );
    const container = Container.create();

    await Promise.all(modules.map((module) => container.loadAsync(module)));

    expect(container.resolveAll(alpha)).toHaveLength(modules.length);
    await Promise.all(modules.map((module) => container.unloadAsync(module)));
    expect(boundIn(container)).toStrictEqual([]);
  });
});
