import { describe, expect, it } from "vitest";

import { Container } from "#container/container";
import { generateDependencyGraph } from "#container/introspect";
import { slotName, tag } from "#core/tag";
import { token } from "#core/token";
import { inject } from "#decorators/inject";
import { injectable } from "#decorators/injectable";
import { injectAll, injectOptional } from "#injection/descriptor";

function buildContainer(): { container: ReturnType<typeof Container.create> } {
  const configToken = token<number>("config");
  @injectable([configToken])
  class Service {
    constructor(readonly config: number) {}
  }
  const container = Container.create();
  container.bind(configToken).toConstantValue(42);
  container.bind(Service).toSelf().singleton();
  return { container };
}

describe("generateDependencyGraph", () => {
  it("emits one node per binding and edges for class dependencies", () => {
    const { container } = buildContainer();
    const graph = generateDependencyGraph(container);

    const names = graph.nodes.map((node) => node.tokenName);
    expect(names).toContain("config");
    expect(names).toContain("Service");

    const serviceNode = graph.nodes.find((node) => node.tokenName === "Service");
    const configNode = graph.nodes.find((node) => node.tokenName === "config");
    expect(serviceNode?.kind).toBe("class");
    expect(serviceNode?.scope).toBe("singleton");
    expect(configNode?.kind).toBe("constant");
    expect(graph.edges).toContainEqual(expect.objectContaining({ from: serviceNode!.id, to: configNode!.id }));
  });

  it("marks parent-owned bindings when a child includes the parent chain", () => {
    const configToken = token<number>("config");
    const root = Container.create();
    root.bind(configToken).toConstantValue(1);
    const child = root.createChild();
    child.bind(token<string>("local")).toConstantValue("x");

    const withParent = generateDependencyGraph(child, { includeParent: true });
    expect(withParent.includesParent).toBe(true);
    const parentNode = withParent.nodes.find((node) => node.tokenName === "config");
    expect(parentNode?.fromParent).toBe(true);

    const withoutParent = generateDependencyGraph(child);
    expect(withoutParent.nodes.map((node) => node.tokenName)).not.toContain("config");
  });

  it("draws an edge from a child binding to the parent binding that satisfies it", () => {
    const configToken = token<number>("config");
    @injectable([configToken])
    class Service {
      constructor(readonly config: number) {}
    }
    const root = Container.create();
    root.bind(configToken).toConstantValue(1);
    const child = root.createChild();
    child.bind(Service).toSelf().singleton();

    const graph = generateDependencyGraph(child, { includeParent: true });
    const serviceNode = graph.nodes.find((node) => node.tokenName === "Service");
    const configNode = graph.nodes.find((node) => node.tokenName === "config");

    expect(configNode?.fromParent).toBe(true);
    expect(graph.edges).toContainEqual(expect.objectContaining({ from: serviceNode!.id, to: configNode!.id }));
  });

  it("connects to the parent binding when the child's own bindings for the token cannot satisfy the request", () => {
    const logToken = token<string>("log");
    @injectable([logToken])
    class Service {
      constructor(readonly log: string) {}
    }
    const root = Container.create();
    root.bind(logToken).toConstantValue("parent-default");
    const child = root.createChild();
    // Named only: resolution skips it for a hint-less request and walks up to the parent's default.
    child.bind(logToken).whenNamed("audit").toConstantValue("child-named");
    child.bind(Service).toSelf();

    expect(child.resolve(Service).log).toBe("parent-default");
    const graph = generateDependencyGraph(child, { includeParent: true });
    const serviceNode = graph.nodes.find((node) => node.tokenName === "Service");
    const parentLog = graph.nodes.find((node) => node.tokenName === "log" && node.fromParent);

    expect(graph.edges).toContainEqual(expect.objectContaining({ from: serviceNode!.id, to: parentLog!.id }));
  });

  it("walks past the parent to a grandparent binding, as resolution does", () => {
    const configToken = token<number>("config");
    @injectable([configToken])
    class Service {
      constructor(readonly config: number) {}
    }
    const root = Container.create();
    root.bind(configToken).toConstantValue(1);
    const child = root.createChild().createChild();
    child.bind(Service).toSelf();

    expect(child.resolve(Service).config).toBe(1);
    const graph = generateDependencyGraph(child, { includeParent: true });
    const serviceNode = graph.nodes.find((node) => node.tokenName === "Service");
    const configNode = graph.nodes.find((node) => node.tokenName === "config");

    expect(configNode?.fromParent).toBe(true);
    expect(graph.edges).toContainEqual(expect.objectContaining({ from: serviceNode!.id, to: configNode!.id }));
  });

  it("fans an injectAll out across the whole chain, as resolveAll does", () => {
    const pluginToken = token<string>("plugin");
    @injectable([injectAll(pluginToken)])
    class Host {
      constructor(readonly plugins: ReadonlyArray<string>) {}
    }
    const root = Container.create();
    root.bind(pluginToken).many().toConstantValue("root");
    const child = root.createChild();
    child.bind(pluginToken).many().toConstantValue("child");
    child.bind(Host).toSelf();

    expect(child.resolve(Host).plugins).toStrictEqual(["child", "root"]);
    const graph = generateDependencyGraph(child, { includeParent: true });
    const hostNode = graph.nodes.find((node) => node.tokenName === "Host");
    const pluginIds = graph.nodes.filter((node) => node.tokenName === "plugin").map((node) => node.id);

    expect(graph.edges.filter((edge) => edge.from === hostNode!.id).map((edge) => edge.to)).toStrictEqual(pluginIds);
  });

  it("reports an optional dependency as a field, not only in the label", () => {
    const metricsToken = token<number>("metrics");
    @injectable([injectOptional(metricsToken)])
    class Service {
      constructor(readonly metrics: number | undefined) {}
    }
    const container = Container.create();
    container.bind(metricsToken).toConstantValue(1);
    container.bind(Service).toSelf().singleton();

    const graph = generateDependencyGraph(container);
    const serviceNode = graph.nodes.find((node) => node.tokenName === "Service");

    expect(graph.edges).toContainEqual(
      expect.objectContaining({ from: serviceNode!.id, label: "[0] optional", optional: true }),
    );
  });

  it("draws an edge for each @inject accessor, labelled by its name", () => {
    const loggerToken = token<string>("logger");
    const metricsToken = token<number>("metrics");
    @injectable()
    class Service {
      @inject(loggerToken, { name: "audit" }) accessor audit!: string;
      @inject(metricsToken) accessor metrics!: number;
    }
    const container = Container.create();
    container.bind(loggerToken).whenNamed("audit").toConstantValue("audit");
    container.bind(metricsToken).toConstantValue(1);
    container.bind(Service).toSelf().singleton();

    const graph = generateDependencyGraph(container);

    expect(graph.edges.map(({ label, slotName: slot }) => [label, slot])).toEqual([
      ["name:audit", "audit"],
      ["[metrics]", undefined],
    ]);
  });

  it("keeps required edges marked not-optional", () => {
    const { container } = buildContainer();
    const graph = generateDependencyGraph(container);

    expect(graph.edges.every((edge) => edge.optional === false)).toBe(true);
  });

  it("distinguishes two tokens that share a display name", () => {
    const first = token<number>("config");
    const second = token<number>("config");
    const container = Container.create();
    container.bind(first).toConstantValue(1);
    container.bind(second).toConstantValue(2);

    const graph = generateDependencyGraph(container);
    const keys = graph.nodes.filter((node) => node.tokenName === "config").map((node) => node.tokenKey);

    expect(keys).toHaveLength(2);
    expect(new Set(keys).size).toBe(2);
  });

  it("gives the same token the same key across graphs", () => {
    const configToken = token<number>("config");
    const container = Container.create();
    container.bind(configToken).toConstantValue(1);

    const first = generateDependencyGraph(container).nodes[0]!.tokenKey;
    const second = generateDependencyGraph(container).nodes[0]!.tokenKey;

    expect(second).toBe(first);
  });

  it("keeps an optional-but-unbound dependency visible via an unbound placeholder node", () => {
    const metricsToken = token<number>("metrics");
    @injectable([injectOptional(metricsToken)])
    class Service {
      constructor(readonly metrics: number | undefined) {}
    }
    const container = Container.create();
    container.bind(Service).toSelf().singleton();

    const graph = generateDependencyGraph(container);
    const placeholder = graph.nodes.find((node) => node.tokenName === "metrics");
    const serviceNode = graph.nodes.find((node) => node.tokenName === "Service");

    expect(placeholder).toMatchObject({ tokenName: "metrics", kind: "unbound", scope: "unbound" });
    expect(graph.edges).toContainEqual({
      from: serviceNode!.id,
      to: placeholder!.id,
      label: "[0] optional",
      optional: true,
    });
  });

  it("omits a required-but-unbound dependency (validate() owns that story)", () => {
    const missingToken = token<number>("missing");
    @injectable([missingToken])
    class Service {
      constructor(readonly missing: number) {}
    }
    const container = Container.create();
    container.bind(Service).toSelf().singleton();

    const graph = generateDependencyGraph(container);

    expect(graph.nodes.map((node) => node.tokenName)).not.toContain("missing");
    expect(graph.edges).toEqual([]);
  });

  it("draws every multi-binding edge for injectAll, labeled by slot name", () => {
    const validatorToken = token<string>("validator");
    @injectable([injectAll(validatorToken)])
    class Composite {
      constructor(readonly validators: ReadonlyArray<string>) {}
    }
    const container = Container.create();
    container.bind(validatorToken).whenNamed("first").toConstantValue("a");
    container.bind(validatorToken).whenNamed("second").toConstantValue("b");
    container.bind(Composite).toSelf().singleton();

    const graph = generateDependencyGraph(container);
    const compositeNode = graph.nodes.find((node) => node.tokenName === "Composite");
    const validatorIds = graph.nodes.filter((node) => node.tokenName === "validator").map((node) => node.id);
    const fanOut = graph.edges.filter((edge) => edge.from === compositeNode!.id);

    expect(fanOut.map((edge) => edge.to).sort()).toEqual([...validatorIds].sort());
    expect(fanOut.map((edge) => edge.slotName ?? "").sort()).toEqual(["first", "second"]);
    expect(fanOut.map((edge) => edge.label ?? "").sort()).toEqual(["name:first", "name:second"]);
  });

  it("labels a named class-constructor dependency with its slot name", () => {
    const configToken = token<number>("config");
    @injectable([inject(configToken, { name: "primary" })])
    class Service {
      constructor(readonly config: number) {}
    }
    const container = Container.create();
    container.bind(configToken).whenNamed("primary").toConstantValue(1);
    container.bind(configToken).whenNamed("secondary").toConstantValue(2);
    container.bind(Service).toSelf().singleton();

    const graph = generateDependencyGraph(container);
    const serviceNode = graph.nodes.find((node) => node.tokenName === "Service");
    const fanOut = graph.edges.filter((edge) => edge.from === serviceNode!.id);

    expect(fanOut).toHaveLength(1);
    expect(fanOut[0]!.slotName).toBe("primary");
    expect(fanOut[0]!.label).toBe("name:primary");
  });

  it("labels a tagged dependency by its first plain criterion", () => {
    const fuel = tag<string>("graph-fuel");
    const engineToken = token<string>("engine");
    @injectable([inject(engineToken, { tag: fuel.of("gas") })])
    class Service {
      constructor(readonly engine: string) {}
    }
    const container = Container.create();
    container.bind(engineToken).whenTagged(fuel.of("gas")).toConstantValue("gas-engine");
    container.bind(Service).toSelf().singleton();

    const graph = generateDependencyGraph(container);
    const serviceNode = graph.nodes.find((node) => node.tokenName === "Service");
    const edge = graph.edges.find((candidate) => candidate.from === serviceNode!.id);

    expect(edge!.label).toBe("tag:graph-fuel=gas");
  });

  it("keeps the reserved-criterion name on an unbound optional dependency's edge", () => {
    const ghostToken = token<number>("ghost-config");
    @injectable([injectOptional(ghostToken, { tags: [slotName.of("ghost")] })])
    class Service {
      constructor(readonly config?: number) {}
    }
    const container = Container.create();
    container.bind(Service).toSelf().singleton();

    const graph = generateDependencyGraph(container);
    const serviceNode = graph.nodes.find((node) => node.tokenName === "Service");
    const edge = graph.edges.find((candidate) => candidate.from === serviceNode!.id);

    expect(edge!.slotName).toBe("ghost");
    expect(edge!.label).toBe("name:ghost optional");
  });

  it("treats a dependency spelling its name as the reserved criterion like the name spelling", () => {
    const configToken = token<number>("config");
    @injectable([inject(configToken, { tag: slotName.of("primary") })])
    class Service {
      constructor(readonly config: number) {}
    }
    const container = Container.create();
    container.bind(configToken).whenNamed("primary").toConstantValue(1);
    container.bind(configToken).whenNamed("secondary").toConstantValue(2);
    container.bind(Service).toSelf().singleton();

    const graph = generateDependencyGraph(container);
    const serviceNode = graph.nodes.find((node) => node.tokenName === "Service");
    const fanOut = graph.edges.filter((edge) => edge.from === serviceNode!.id);

    expect(fanOut).toHaveLength(1);
    expect(fanOut[0]!.slotName).toBe("primary");
    expect(fanOut[0]!.label).toBe("name:primary");
  });
});
