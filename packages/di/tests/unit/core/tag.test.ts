/**
 * A tag key is told by its identity: its name only labels it in messages, and its mask only rules a slot out early.
 */
import { describe, expect, it } from "vitest";

import { Container } from "#container/container";
import { tag } from "#core/tag";
import { token } from "#core/token";
import { NoMatchingBindingError } from "#errors";

describe("two tag keys of one name", () => {
  it("are two keys, so a binding under one does not answer for the other", () => {
    const region = tag<string>("test:region");
    const sameName = tag<string>("test:region");
    const serviceToken = token<string>("test:Service");
    const container = Container.create();
    container.bind(serviceToken).whenTagged(region.of("eu")).toConstantValue("eu");

    expect(sameName.name).toBe(region.name);
    expect(container.resolve(serviceToken, { tags: [region.of("eu")] })).toBe("eu");
    expect(() => container.resolve(serviceToken, { tags: [sameName.of("eu")] })).toThrow(NoMatchingBindingError);
  });
});
