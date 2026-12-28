/**
 * Inspector contract: `has`/`hasOwn` answer with a boolean even when resolution would be
 * ambiguous, and snapshots never alias live registry state.
 */
import { describe, expect, it } from "vitest";

import { Container } from "#container/container";
import { lookupBindings } from "#container/introspect";
import { tag } from "#core/tag";
import { token } from "#core/token";
import { NoMatchingBindingError } from "#errors";

describe("has and hasOwn as existence probes", () => {
  it("answers true when several bindings match instead of throwing AmbiguousBindingError", () => {
    const serviceToken = token<string>("inspector.ambiguous");
    const container = Container.create();
    container
      .bind(serviceToken)
      .when(() => true)
      .toDynamic(() => "first");
    container
      .bind(serviceToken)
      .when(() => true)
      .toDynamic(() => "second");

    expect(container.has(serviceToken, {})).toBe(true);
    expect(container.hasOwn(serviceToken, {})).toBe(true);
  });

  it("counts a token that has nothing but named or tagged bindings, which a plain resolve() refuses", () => {
    const regionTag = tag<string>("inspector.region");
    const namedToken = token<string>("inspector.only-named");
    const taggedToken = token<string>("inspector.only-tagged");
    const container = Container.create();
    container.bind(namedToken).whenNamed("a").toConstantValue("named");
    container.bind(taggedToken).whenTagged(regionTag.of("eu")).toConstantValue("tagged");

    for (const onlyNarrowed of [namedToken, taggedToken]) {
      expect(container.has(onlyNarrowed)).toBe(true);
      expect(container.hasOwn(onlyNarrowed)).toBe(true);
      expect(() => container.resolve(onlyNarrowed)).toThrow(NoMatchingBindingError);
    }
  });

  it("looks at the parents in has(), and at the container alone in hasOwn()", () => {
    const serviceToken = token<string>("inspector.parent-only");
    const parent = Container.create();
    parent.bind(serviceToken).whenNamed("a").toConstantValue("parent");
    const child = parent.createChild();

    expect(child.has(serviceToken, { name: "a" })).toBe(true);
    expect(child.hasOwn(serviceToken, { name: "a" })).toBe(false);
  });

  it("still answers false when nothing matches the options", () => {
    const serviceToken = token<string>("inspector.no-match");
    const container = Container.create();
    container.bind(serviceToken).toConstantValue("x");

    expect(container.has(serviceToken, { name: "missing" })).toBe(false);
    expect(container.hasOwn(serviceToken, { name: "missing" })).toBe(false);
  });
});

describe("binding snapshots", () => {
  it("hands out a frozen tag list, so mutating it throws instead of corrupting the registry", () => {
    const serviceToken = token<string>("inspector.snapshot");
    const regionTag = tag<string>("region");
    const container = Container.create();
    container.bind(serviceToken).whenTagged(regionTag.of("eu")).toConstantValue("eu-value");

    const [snapshot] = lookupBindings(container, serviceToken);
    expect(() => {
      (snapshot!.slot.tags as Array<unknown>).length = 0;
    }).toThrow(TypeError);

    expect(container.resolve(serviceToken, { tags: [regionTag.of("eu")] })).toBe("eu-value");
    const [fresh] = lookupBindings(container, serviceToken);
    expect(fresh!.slot.tags).toHaveLength(1);
  });
});
