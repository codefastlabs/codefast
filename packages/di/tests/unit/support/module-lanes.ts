/**
 * What the tests of module loading share: three keys, the steps of a setup, and the two ways to load modules, so that
 * one test can hold the synchronous and the asynchronous one to the same.
 */
import { afterEach, beforeEach, describe } from "vitest";

import { Container } from "#container/container";
import type { Binder } from "#core/binding-builders";
import type { AsyncModule, SyncModule } from "#core/module";
import { Module } from "#core/module";
import type { Token } from "#core/token";
import { token } from "#core/token";

export const alpha = token<string>("modules:Alpha");
export const beta = token<string>("modules:Beta");
export const gamma = token<string>("modules:Gamma");

/** The keys the container has a binding for, by name. */
export function boundIn(container: Container): Array<string> {
  return [alpha, beta, gamma].filter((key) => container.has(key)).map((key) => key.name.replace("modules:", ""));
}

export type Builder<Loadable> = Binder & { import(...modules: Array<Loadable>): void };
export type Step<Loadable> = (builder: Builder<Loadable>) => void;

export function binds(key: Token<string>, value: string, hook?: () => void | Promise<void>): (builder: Binder) => void {
  return (builder) => {
    const chain = builder.bind(key).toConstantValue(value);
    if (hook !== undefined) {
      chain.onDeactivation(hook);
    }
  };
}

export function imports<Loadable>(...modules: Array<Loadable>): Step<Loadable> {
  return (builder) => {
    builder.import(...modules);
  };
}

export function fails(): never {
  throw new Error("setup failed");
}

export function throwing(message: string): () => never {
  return () => {
    throw new Error(message);
  };
}

export interface Log {
  readonly log: Array<string>;
  /** Makes a function that adds an entry. */
  readonly logs: (entry: string) => () => void;
}

export function createLog(): Log {
  const log: Array<string> = [];
  return {
    log,
    logs: (entry) => () => {
      log.push(entry);
    },
  };
}

/** Lets everything run that waits for nothing but promises already settled. */
export const settle = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

/** What goes unhandled in each test of the block that calls this, where it does not fail the run as it does elsewhere. */
export function collectRejections(): ReadonlyArray<unknown> {
  const rejections: Array<unknown> = [];
  const onRejection = (reason: unknown): void => {
    rejections.push(reason);
  };
  beforeEach(() => {
    rejections.length = 0;
    process.on("unhandledRejection", onRejection);
  });
  afterEach(() => {
    process.off("unhandledRejection", onRejection);
  });
  return rejections;
}

export interface Held {
  readonly held: AsyncModule;
  readonly open: () => void;
  readonly fail: () => void;
  /** Gets an entry each time the hook of its binding runs. */
  readonly torn: Array<string>;
}

/** A module that binds alpha, once told to; or fails instead. */
export function createHeld(): Held {
  const { promise, resolve, reject } = Promise.withResolvers<void>();
  const torn: Array<string> = [];
  const held = Module.createAsync("modules:Held", async (builder) => {
    await promise;
    binds(alpha, "held", () => {
      torn.push("held");
    })(builder);
  });
  const fail = (): void => {
    reject(new Error("setup failed"));
  };
  return { held, open: resolve, fail, torn };
}

/** One of the two ways to load, each with the modules it takes. */
export interface Lane<Loadable> {
  readonly name: string;
  /** Creates a module whose setup takes these steps; an async one lets other work run after each. */
  readonly create: (name: string, ...steps: Array<Step<Loadable>>) => Loadable;
  readonly load: (container: Container, ...modules: Array<Loadable | SyncModule>) => Promise<void>;
  readonly unload: (container: Container, ...modules: Array<Loadable>) => Promise<void>;
  readonly unbindAll: (container: Container) => Promise<void>;
  readonly fromModules: (...modules: Array<Loadable>) => Promise<Container>;
}

const syncLane: Lane<SyncModule> = {
  name: "load() and unload()",
  create: (name, ...steps) =>
    Module.create(name, (builder) => {
      for (const step of steps) {
        step(builder);
      }
    }),
  load: async (container, ...modules) => {
    container.load(...modules);
  },
  unload: async (container, ...modules) => {
    container.unload(...modules);
  },
  unbindAll: async (container) => {
    container.unbindAll();
  },
  fromModules: async (...modules) => Container.fromModules(...modules),
};

const asyncLane: Lane<SyncModule | AsyncModule> = {
  name: "loadAsync() and unloadAsync()",
  create: (name, ...steps) =>
    Module.createAsync(name, async (builder) => {
      for (const step of steps) {
        step(builder);
        await Promise.resolve();
      }
    }),
  load: (container, ...modules) => container.loadAsync(...modules),
  unload: (container, ...modules) => container.unloadAsync(...modules),
  unbindAll: (container) => container.unbindAllAsync(),
  fromModules: (...modules) => Container.fromModulesAsync(...modules),
};

/** Runs a block of tests for each of the two ways to load. */
export function describeLanes(title: string, define: <Loadable>(lane: Lane<Loadable>) => void): void {
  describe(`${title}, with ${syncLane.name}`, () => {
    define(syncLane);
  });
  describe(`${title}, with ${asyncLane.name}`, () => {
    define(asyncLane);
  });
}
